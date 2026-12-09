import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {deflateSync} from 'node:zlib';
import {crc32} from '../scripts/bildefabrikken-quality.mjs';
import {runApprovedRunwayBatch} from '../scripts/bildefabrikken-authorized-runway.mjs';
const model='gpt_image_2_6_flare',providerId='17f20503-6c24-4c16-946b-35dbbce2af2f';
function png(){
 const n=1920,header=Buffer.alloc(13);header.writeUInt32BE(n,0);header.writeUInt32BE(n,4);header[8]=8;header[9]=6;
 const raw=Buffer.alloc((n*4+1)*n);raw[(n*4+1)*20+20*4+1]=200;raw[(n*4+1)*20+20*4+4]=255;
 function chunk(type,body){const name=Buffer.from(type),crc=Buffer.alloc(4),size=Buffer.alloc(4);size.writeUInt32BE(body.length);crc.writeUInt32BE(crc32(Buffer.concat([name,body])));return Buffer.concat([size,name,body,crc]);}
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
}
const options=root=>({enabled:true,storageRoot:root,accountLimitMicros:110000,apiKey:'test-only',maxDurationMs:60000,allowedOutputHosts:['images.example.invalid'],manifest:{model:'gpt-image-2.5-flare',formatProvider:'runway',quality:'medium',existing:[],maxImages:2,candidates:['a','b'].map(id=>({project:'fysen',id,size:'1920x1920',prompt:'Reviewed fixture dish'}))},approval:{model,approvedBy:'fixture-only',limitMicros:110000,expiresAt:Date.now()+60000,priceVerifiedAt:Date.now(),extraMicrosPerImage:20000}});
async function fixture(fn){const d=await mkdtemp(join(tmpdir(),'bf-approved-'));try{await fn(d)}finally{await rm(d,{recursive:true,force:true})}}
test('authorized worker reserves exact cost before mocked POST, archives and checks image, then stops at limit',()=>fixture(async root=>{
 let posts=0;const opts=options(root);
 opts.fetchImpl=async(url,req)=>{
  if(req.method==='POST'){posts++;const ledger=JSON.parse(await readFile(join(root,'cost','cost.json'),'utf8'));assert.equal(ledger.reservations.length,1);assert.equal(ledger.reservations[0].maxMicros,110000);assert.equal(JSON.parse(req.body).model,model);return new Response(JSON.stringify({id:providerId}));}
  if(url.startsWith('https://api.dev.runwayml.com/'))return new Response(JSON.stringify({id:providerId,status:'SUCCEEDED',output:['https://images.example.invalid/fixture.png']}));
  assert.equal(url,'https://images.example.invalid/fixture.png');return new Response(png(),{headers:{'content-type':'image/png'}});
 };
 const result=await runApprovedRunwayBatch(opts);
 assert.equal(posts,1);assert.equal(result.completed,1);assert.equal(result.reservedMicros,110000);assert.equal(result.stopReason,'budget-limit');assert.equal(result.counts.cancelled,1);assert.equal(result.publicationApproved,false);
 const [folder]=await readdir(join(root,'originals'));const report=JSON.parse(await readFile(join(root,'originals',folder,'technical-review.json'),'utf8'));
 assert.equal(report.status,'technical-pass');assert.equal(report.visualApproval,false);assert.equal(report.publicationApproved,false);
}));
test('ambiguous mocked POST preserves reservation and prevents further paid orders after reopen',()=>fixture(async root=>{
 let posts=0;const opts={...options(root),fetchImpl:async()=>{posts++;throw Error('fixture timeout')}};
 const r=await runApprovedRunwayBatch(opts);assert.equal(r.counts.uncertain,1);assert.equal(r.reservedMicros,110000);assert.equal(posts,1);
 await assert.rejects(runApprovedRunwayBatch(opts),/Unresolved prior work/);assert.equal(posts,1);
}));
test('missing enablement or explicit budget rejects before provider access',()=>fixture(async root=>{
 let posts=0;const opts={...options(root),fetchImpl:async()=>{posts++;throw Error('unexpected')}};
 await assert.rejects(runApprovedRunwayBatch({...opts,enabled:false}),/Explicit live configuration/);
 await assert.rejects(runApprovedRunwayBatch({...opts,approval:null}),/approval required/);
 assert.equal(posts,0);
}));
