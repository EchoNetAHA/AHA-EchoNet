import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildBatchPlan} from '../scripts/bildefabrikken-plan.mjs';
import {prepareRunwayRequest} from '../scripts/bildefabrikken-runway.mjs';
import {estimateRunwayBaseMicros,prepareRunwayQuote,openCostLedger} from '../scripts/bildefabrikken-cost-ledger.mjs';
const model='gpt_image_2_6_flare';
const manifest=(ids=['a','b'])=>({model:'gpt-image-2.5-flare',formatProvider:'runway',quality:'medium',existing:[],maxImages:ids.length,candidates:ids.map(id=>({project:'fysen',id,prompt:'Reviewed dish'}))});
const options=(extra={})=>({model,limitMicros:300000,expiresAt:Date.now()+60000,approvedBy:'fixture-operator',priceVerifiedAt:Date.now(),extraMicrosPerImage:20000,...extra});
function payload(m,i=0,taskId='task-'+i){const r=buildBatchPlan(m).requests[i];return {provider:'runway',taskId,assetId:r.custom_id,body:prepareRunwayRequest(r,model)};}
async function fixture(fn){const d=await mkdtemp(join(tmpdir(),'aha-cost-'));let l;try{l=await openCostLedger(d,{accountLimitMicros:300000});await fn(l,d);}finally{await l?.close();await rm(d,{recursive:true,force:true});}}
test('documented Runway base rates for approved project sizes',()=>{
 const p=payload(manifest()).body;assert.equal(estimateRunwayBaseMicros(p),130000);
 assert.equal(estimateRunwayBaseMicros({...p,ratio:'1920:1280',quality:'low'}),30000);
 assert.equal(estimateRunwayBaseMicros({...p,ratio:'2560:1440',quality:'high'}),60000);
 assert.throws(()=>estimateRunwayBaseMicros({...p,outputCount:2}));assert.throws(()=>estimateRunwayBaseMicros({...p,referenceImages:[]}));
});
test('requires fresh explicit quote and blocks OpenAI estimates from authorization',()=>{
 assert.throws(()=>prepareRunwayQuote({...manifest(),formatProvider:'openai'},options()));
 assert.throws(()=>prepareRunwayQuote(manifest(),options({priceVerifiedAt:0})));
 assert.throws(()=>prepareRunwayQuote(manifest(),options({extraMicrosPerImage:undefined})));
 const q=prepareRunwayQuote(manifest(),options());assert.equal(q.entries[0].maxMicros,150000);assert.equal(q.provider,'runway');
});
test('authorizes only exact provider, model, prompt, asset and single attempt',()=>fixture(async l=>{
 const m=manifest(),q=await l.approveRunway(m,options()),p=payload(m);
 for(const change of [{provider:'openai'},{assetId:'fysen:unknown'},{body:{...p.body,promptText:'Changed'}},{body:{...p.body,quality:'high'}},{body:{...p.body,model:'gpt_image_2_6_sunburst'}}])assert.equal(await l.authorize(q.id,{...p,...change}),false);
 assert.equal(await l.authorize(q.id,p),true);
 assert.equal(await l.authorize(q.id,p),false);
 assert.equal(await l.authorize(q.id,{...p,taskId:'other-task'}),false);
 assert.equal((await l.snapshot()).reservedMicros,150000);
}));
test('atomic cumulative cap applies across independent quotes and survives reopen',()=>fixture(async(l,d)=>{
 const a=manifest(['a','b']),b=manifest(['c','d']),qa=await l.approveRunway(a,options()),qb=await l.approveRunway(b,options());
 const results=await Promise.all([l.authorize(qa.id,payload(a,0,'task-a')),l.authorize(qb.id,payload(b,0,'task-c')),l.authorize(qa.id,payload(a,1,'task-b'))]);
 assert.equal(results.filter(Boolean).length,2);assert.equal((await l.snapshot()).reservedMicros,300000);
 await l.close();const reopened=await openCostLedger(d,{accountLimitMicros:300000});
 try{assert.equal(await reopened.authorize(qb.id,payload(b,1,'task-d')),false);assert.equal((await reopened.snapshot()).reservedMicros,300000);}
 finally{await reopened.close();}
 await assert.rejects(openCostLedger(d,{accountLimitMicros:400000}),/configuration mismatch/);
}));
test('per-quote cap is enforced and failed authorization is not charged',()=>fixture(async l=>{
 const m=manifest(),q=await l.approveRunway(m,options({limitMicros:150000}));
 assert.equal(await l.authorize(q.id,payload(m)),true);
 assert.equal(await l.authorize(q.id,payload(m,1)),false);
 assert.equal((await l.snapshot()).reservedMicros,150000);
}));
