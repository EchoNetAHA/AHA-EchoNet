import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {prepareHeatCase} from "../experiments/insight-reasoning/hosted-tankekraft-heat.mjs";
import {heatCase} from "../experiments/insight-reasoning/public-heat-case.mjs";
import {emptyResearchAgenda} from "../experiments/insight-reasoning/research-agenda.mjs";
import {delegateCognitiveResearch} from "../experiments/insight-reasoning/cognitive-cycle.mjs";
import {registerMemoryTrial,runRegisteredMemoryCase,finalizeMemoryTrial,reportMemoryTrial,bindTrialContext} from "../experiments/insight-reasoning/registered-memory-trial.mjs";
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce older residents' heat exposure.",bridge:"The sources identify cooling and vulnerability.",limitation:"No local outcome was measured.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare heat exposure across cooling measures."};
async function fixture(t){
 const directory=await mkdtemp(join(tmpdir(),"aha-trial-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 const base=(await prepareHeatCase()).context,contexts=[],corpus=[],labels=[];
 for(let i=1;i<=40;i++){
  const id="H"+String(i).padStart(2,"0"),c=structuredClone(base);
  c.documents=c.documents.map(d=>({...d,url:"https://example.invalid/"+id+"/"+d.id,text:d.text+" Synthetic fixture "+id+"."}));
  const refs=c.documents.map(({id,revision,url})=>({id,revision,url}));
  c.task_id=JSON.stringify(["association_v1",...refs.map(r=>[r.id,r.revision,r.url])]);
  c.state.associations.rows=[{...c.state.associations.rows[0],id:c.task_id,refs}];
  c.opened_sources=c.documents.map((d,j)=>({id:["A","B"][j],record_id:d.id,revision:d.revision,url:d.url,text:d.text}));
  c.question="Synthetic fixture "+id+": "+base.question;c.curation=heatCase.reference;c.agenda=emptyResearchAgenda();
  const r=await delegateCognitiveResearch({readCurrent:async()=>c,delegate:async()=>proposal,publicResearchOptIn:true,now:3});
  assert.equal(r.status,"research_review_pending");c.agenda=r.agenda;
  contexts.push({id,context:c});corpus.push({id,public_sources:true,question:c.question,sources:c.opened_sources.map(({id,url,text})=>({id,url,text,section:"Synthetic fixture",verified_on:"2026-12-14"}))});
  labels.push({id,expected:i<=20?"insight":"abstain",basis:"Synthetic only"});
 }
 const attestation={schema:"aha_external_holdout_attestation_v1",independentSelection:true,noPromptTuning:true,originalSourcesReviewed:true,publicSourcesOnly:true,evaluatorReference:"Synthetic fixture",memoryFrozenBeforeResponses:true,memoryCuratedWithoutRubric:true};
 const put=(name,data)=>writeFile(join(directory,name),JSON.stringify(data),{mode:0o600});
 for(const [name,data] of [["corpus.json",corpus],["rubric.json",labels],["attestation.json",attestation],["contexts.json",contexts]])await put(name,data);
 return {directory,contexts,corpus,labels,attestation,put};
}
test("registered trial runs a real paired route with injected transport, rejects replay, finalizes and reports all planned cases",async t=>{
 const f=await fixture(t),registration=await registerMemoryTrial({directory:f.directory,now:4}),args={directory:f.directory,registrationSha256:registration.registrationSha256};
 let calls=0;
 const request={...args,caseId:"H01",publicResearchOptIn:true,comparisonOptIn:true,fetcher:async()=>{calls++;return {ok:true,status:200,json:async()=>({ok:true,model:"gpt-4.1-mini-2025-04-14",reply:JSON.stringify(proposal)})};}};
 assert.equal((await runRegisteredMemoryCase(request)).requests,2);assert.equal(calls,2);
 await assert.rejects(()=>runRegisteredMemoryCase(request),/EEXIST/);assert.equal(calls,2);
 const final=await finalizeMemoryTrial(args);assert.equal(final.pairedCases,1);assert.equal(final.unavailableCases,39);
 await assert.rejects(()=>runRegisteredMemoryCase({...request,caseId:"H02"}),/trial_finalized/);
 const sheet=JSON.parse(await readFile(join(f.directory,"reviewer-sheet.json"),"utf8"));
 assert.equal(sheet.length,1);assert.equal(sheet[0].id,"H01");
 const ratings=["X","Y"].map(label=>({id:"H01",label,novelty:2,both_sources:2,correctness:2,scope:2,usefulness:2,serious:false,abstained:false}));
 for(const [name,reviewerReference] of [["review-a.json","fixture-a"],["review-b.json","fixture-b"]])await f.put(name,{reviewerReference,independentReview:true,blindToArm:true,sheetSha256:final.sheetSha256,ratings});
 const report=await reportMemoryTrial(args);assert.equal(report.status,"ratings_incomplete");assert.equal(report.plannedCases,40);assert.equal(report.unavailableCases,39);assert.equal(report.reviewers[0].positiveUsefulGap,null);assert.equal(report.publicationAllowed,false);
});
test("changed corpus, registration digest or missing consent blocks before transport",async t=>{
 const f=await fixture(t),r=await registerMemoryTrial({directory:f.directory,now:4}),args={directory:f.directory,registrationSha256:r.registrationSha256,caseId:"H01",publicResearchOptIn:true,comparisonOptIn:true,fetcher:async()=>assert.fail("transport must not run")};
 await assert.rejects(()=>runRegisteredMemoryCase({...args,comparisonOptIn:false}),/explicit_case_opt_in_required/);
 await assert.rejects(()=>runRegisteredMemoryCase({...args,registrationSha256:"0".repeat(64)}),/trial_registration_changed/);
 f.labels[0].basis+=" changed";await f.put("rubric.json",f.labels);
 await assert.rejects(()=>runRegisteredMemoryCase(args),/trial_input_changed/);
});
test("registration rejects mismatched catalog and missing independent memory declaration",async t=>{
 const f=await fixture(t);
 assert.throws(()=>bindTrialContext({...f.corpus[0],question:"different"},f.contexts[0].context),/holdout_catalog_mismatch/);
 f.attestation.memoryCuratedWithoutRubric=false;await f.put("attestation.json",f.attestation);
 await assert.rejects(()=>registerMemoryTrial({directory:f.directory,now:4}),/memory_provenance_declaration_required/);
});
