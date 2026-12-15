import test from "node:test";
import assert from "node:assert/strict";
import {prepareHeatCase} from "../experiments/insight-reasoning/hosted-tankekraft-heat.mjs";
import {heatCase} from "../experiments/insight-reasoning/public-heat-case.mjs";
import {emptyResearchAgenda} from "../experiments/insight-reasoning/research-agenda.mjs";
import {delegateCognitiveResearch} from "../experiments/insight-reasoning/cognitive-cycle.mjs";
import {prepareInvestigationCatalog} from "../experiments/insight-reasoning/investigation-catalog.mjs";
import {compareResearchMemory,blindMemoryComparison} from "../experiments/insight-reasoning/memory-comparison.mjs";
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce older residents' heat exposure.",bridge:"The sources identify cooling and vulnerability.",limitation:"No local outcome was measured.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare heat exposure across cooling measures."};
async function fixture(){
 const c={...(await prepareHeatCase()).context,curation:heatCase.reference,agenda:emptyResearchAgenda()};
 const r=await delegateCognitiveResearch({readCurrent:async()=>c,delegate:async()=>proposal,publicResearchOptIn:true,now:3});
 const current={...c,agenda:r.agenda};
 const requests=[];
 const fetcher=async(url,opts)=>{requests.push(JSON.parse(opts.body));return {ok:true,status:200,json:async()=>({ok:true,model:"gpt-4.1-mini-2025-04-14",reply:JSON.stringify(proposal)})};};
 const args={caseId:"fixture",readCurrent:async()=>current,fetcher,publicResearchOptIn:true,comparisonOptIn:true,orderKey:"private-test-order-key-123",now:4};
 return {c,current,requests,fetcher,args};
}
test("paired research route changes only memory content, not prompt or evidence",async()=>{
 const f=await fixture(),before=JSON.stringify(f.current),r=await compareResearchMemory(f.args);
 assert.equal(r.status,"comparison_ready_for_blind_review");assert.equal(r.requests,2);assert.equal(r.publicationAllowed,false);assert.equal(JSON.stringify(f.current),before);
 const parse=body=>{const split=body.message.split("\n\nKildedata:\n");return {prefix:split[0],data:JSON.parse(split[1])};};
 const [a,b]=f.requests.map(parse);assert.equal(a.prefix,b.prefix);
 const memories=[a.data.research_context_not_evidence,b.data.research_context_not_evidence];assert.deepEqual(memories.map(m=>m.previous_work.length).sort(),[0,1]);
 delete a.data.research_context_not_evidence;delete b.data.research_context_not_evidence;assert.deepEqual(a.data,b.data);
 assert.deepEqual(f.requests.map(x=>x.memory_context),[null,null]);
 const catalog=prepareInvestigationCatalog(f.current);
 const blind=blindMemoryComparison({comparison:r,secret:"review-private-test-key"});
 assert.equal(blind.sheet.question,catalog.input.question);assert.deepEqual(blind.sheet.sources,catalog.input.sources);
 assert.deepEqual(Object.keys(blind.sheet).sort(),["answers","catalog","id","question","sources"]);
 assert.throws(()=>blindMemoryComparison({comparison:{...r,review_input:{...r.review_input,question:"Changed"}},secret:"review-private-test-key"}),/invalid_memory_review_input/);assert.deepEqual(blind.sheet.answers.map(x=>x.label),["X","Y"]);assert.deepEqual([blind.key.X,blind.key.Y].sort(),["control","memory"]);
});
test("opt-in and nonempty current memory are required before any model call",async()=>{
 const f=await fixture();assert.equal((await compareResearchMemory({...f.args,comparisonOptIn:false})).requests,0);
 assert.equal((await compareResearchMemory({...f.args,readCurrent:async()=>f.c})).reason,"nonempty_current_memory_required");
 assert.equal(f.requests.length,0);
});
test("changed permission after first arm blocks second arm and discards outputs",async()=>{
 const f=await fixture();let current=f.current;
 const r=await compareResearchMemory({...f.args,readCurrent:async()=>current,fetcher:async(...args)=>{
  const out=await f.fetcher(...args);current={...current,documents:current.documents.map(d=>({...d,public_research_approved:false}))};return out;
 }});
 assert.equal(r.reason,"comparison_context_changed");assert.equal(r.requests,1);assert.equal(r.arms,undefined);
});
test("provider failure and invented evidence cannot become a comparison",async()=>{
 const f=await fixture();let n=0;
 const failure=await compareResearchMemory({...f.args,fetcher:async()=>{n++;throw Error("provider");}});
 assert.equal(failure.reason,"comparison_arm_unavailable");assert.equal(n,1);
 const invalid=await compareResearchMemory({...f.args,fetcher:async()=>({ok:true,status:200,json:async()=>({ok:true,model:"gpt-4.1-mini-2025-04-14",reply:JSON.stringify({...proposal,basis_ids:["invented"]})})})});
 assert.equal(invalid.status,"comparison_blocked");assert.equal(invalid.requests,1);
});
