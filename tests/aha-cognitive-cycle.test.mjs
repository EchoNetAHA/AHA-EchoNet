import test from "node:test";
import assert from "node:assert/strict";
import {prepareHeatCase} from "../experiments/insight-reasoning/hosted-tankekraft-heat.mjs";
import {heatCase} from "../experiments/insight-reasoning/public-heat-case.mjs";
import {emptyResearchAgenda} from "../experiments/insight-reasoning/research-agenda.mjs";
import {delegateCognitiveResearch,delegateToHostedAha,approveCognitiveResearch,prepareCognitiveResearchContext} from "../experiments/insight-reasoning/cognitive-cycle.mjs";
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce older residents' heat exposure.",bridge:"The sources identify cooling and vulnerability.",limitation:"No local outcome was measured.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare heat exposure across cooling measures."};
async function context(){return {...(await prepareHeatCase()).context,curation:heatCase.reference,agenda:emptyResearchAgenda()};}
const call=(c,patch={})=>delegateCognitiveResearch({readCurrent:async()=>c,delegate:async()=>proposal,publicResearchOptIn:true,now:3,...patch});
test("ordinary AHA delegation produces a pending research task, not verified knowledge",async()=>{
 const c=await context();let calls=0;
 const r=await call(c,{delegate:async input=>{calls++;assert.equal(input.sources.length,2);return proposal;}});
 assert.equal(calls,1);assert.equal(r.status,"research_review_pending");assert.equal(r.agenda.rows.length,1);assert.equal(r.agenda.rows[0].state,"proposed");
 assert.equal(r.semantic_conclusion,"not_verified");assert.equal(r.canonical_write,false);assert.equal(c.agenda.rows.length,0);
 const again=await call({...c,agenda:r.agenda});assert.equal(again.agenda.rows.length,1);assert.equal(again.id,r.id);
});
test("explicit public opt-in and source approval required before delegation",async()=>{
 const c=await context();const deny=async()=>{assert.fail("provider must not run");};
 assert.equal((await call(c,{publicResearchOptIn:false,delegate:deny})).reason,"explicit_opt_in_required");
 c.documents=c.documents.map(d=>({...d,public_research_approved:false}));
 assert.equal((await call(c,{delegate:deny})).reason,"public_editorial_sources_required");
});
test("changed source approval or agenda during AHA reasoning blocks handoff",async()=>{
 const c=await context();let current=c;
 const r=await call(c,{readCurrent:async()=>current,delegate:async()=>{current={...c,documents:c.documents.map(d=>({...d,public_research_approved:false}))};return proposal;}});
 assert.equal(r.reason,"context_changed_during_reasoning");assert.equal(r.delegations,1);
});
test("invalid evidence basis and provider failure do not generate research",async()=>{
 const c=await context();
 assert.equal((await call(c,{delegate:async()=>({...proposal,basis_ids:["invented"]})})).reason,"unavailable_basis");
 let n=0;const failure=await call(c,{delegate:async()=>{n++;throw Error("provider");}});
 assert.equal(failure.reason,"aha_ai_failed");assert.equal(n,1);
});
test("insufficient evidence produces no new research task",async()=>{
 const c=await context(),r=await call(c,{delegate:async()=>({...proposal,stance:"insufficient"})});
 assert.equal(r.status,"insufficient_basis");assert.equal(r.agenda.rows.length,0);
});
test("hosted AHA uses existing chat endpoint and one model request",async()=>{
 const c=await context();let requests=0;
 const r=await delegateToHostedAha({readCurrent:async()=>c,publicResearchOptIn:true,now:3,fetcher:async(url,options)=>{
  requests++;assert.match(url,/\/api\/aha-agent\/chat$/);assert.match(JSON.parse(options.body).message,/premise_1/);
  return {ok:true,status:200,json:async()=>({ok:true,model:"gpt-4.1-mini-2025-04-14",reply:JSON.stringify(proposal)})};
 }});
 assert.equal(requests,1);assert.equal(r.status,"research_review_pending");
});
test("generator routing retains manual review and refuses unknown destinations",async()=>{
 const c=await context(),r=await call(c);
 const surface={id:"innsiktsmotor",products:["premisser"],ownerRepository:"EchoNetAHA/AHA-EchoNet",sourceRequirements:["traceable-source"],publicationGate:"owner-review-and-required-ci",adapter:null,schemaStatus:"unverified",coverage:null,writeEnabled:false,blocker:"not activated"};
 const registry={version:1,mode:"inventory-only",policy:{writeEnabled:false,networkEnabled:false,privateDataEnabled:false},surfaces:[surface]};
 const args={agenda:r.agenda,documents:c.documents,id:r.id,now:4,registry,validateRegistry:()=>true,targets:[{surface_id:"innsiktsmotor",product:"premisser"}]};
 assert.equal(approveCognitiveResearch(args).reason,"explicit_editorial_approval_required");
 const rejected=approveCognitiveResearch({...args,editorialApproval:true,targets:[{surface_id:"missing",product:"premisser"}]});
 assert.equal(rejected.status,"blocked");assert.equal(rejected.agenda.rows[0].state,"proposed");
 const ok=approveCognitiveResearch({...args,editorialApproval:true});assert.equal(ok.status,"ready_for_generator_review");assert.equal(ok.agenda.rows[0].state,"queued");assert.equal(ok.request.requires_owner_review,true);assert.equal(ok.policy.automatic_publication,false);
});

test("explicit memory opt-in sends prior research as context, not evidence",async()=>{
 const c=await context(),r=await call(c),current={...c,agenda:r.agenda};
 let requests=0;
 const result=await delegateToHostedAha({readCurrent:async()=>current,publicResearchOptIn:true,researchMemoryOptIn:true,now:4,fetcher:async(url,opts)=>{
  requests++;const body=JSON.parse(opts.body);
  assert.match(body.message,/research_context_not_evidence/);
  assert.match(body.message,/review_context_only_not_evidence/);
  assert.match(body.message,/ikke et motbevis/);
  assert.match(body.message,/Compare heat exposure across cooling measures/);
  assert.equal(body.memory_context,null);
  return {ok:true,status:200,json:async()=>({ok:true,model:"gpt-4.1-mini-2025-04-14",reply:JSON.stringify(proposal)})};
 }});
 assert.equal(requests,1);assert.equal(result.status,"research_review_pending");assert.equal(result.agenda.rows.length,1);
});
test("memory is absent by default and cannot introduce a new basis ID",async()=>{
 const c=await context(),r=await call(c),current={...c,agenda:r.agenda};
 await call(current,{delegate:async(input,memory)=>{assert.equal(memory,undefined);return proposal;}});
 const out=await call(current,{researchMemoryOptIn:true,delegate:async(input,memory)=>{
  assert.equal(memory.previous_work.length,1);
  return {...proposal,basis_ids:["previous_work"]};
 }});
 assert.equal(out.reason,"unavailable_basis");
});
test("memory scope excludes other parent tasks and unavailable source revisions",async()=>{
 const c=await context(),r=await call(c),current={...c,agenda:r.agenda};
 assert.equal(prepareCognitiveResearchContext(current).previous_work.length,1);
 assert.equal(prepareCognitiveResearchContext({...current,task_id:"other"}).previous_work.length,0);
 const documents=current.documents.map((d,i)=>i===0?{...d,revision:"new"}:d);
 assert.equal(prepareCognitiveResearchContext({...current,documents}).previous_work.length,0);
});
test("changed or invalid history during reasoning prevents registration",async()=>{
 const c=await context();let current=c;
 const r=await call(c,{researchMemoryOptIn:true,readCurrent:async()=>current,delegate:async(input,memory)=>{
  assert.equal(memory.previous_hypotheses.length,0);
  current={...c,hypothesisHistories:[{schema:"broken"}]};return proposal;
 }});
 assert.equal(r.reason,"context_changed_during_reasoning");assert.equal(r.delegations,1);
});

test("local-discovery-only source cannot be delegated to hosted reasoning",async()=>{
 const c=await context();c.documents=c.documents.map(d=>({...d,local_discovery_only:true}));
 const result=await call(c,{delegate:async()=>assert.fail("local-only source must not leave worker")});
 assert.equal(result.reason,"public_editorial_sources_required");assert.equal(result.delegations,0);
});
