import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm,readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {reviewCollectedSource} from "./collected-source-review.mjs";
import {reassessCollectedMechanism} from "./mechanism-reassessment.mjs";
import {readMechanismHistory,recordMechanismReassessment,replayMechanismHistory} from "./mechanism-history.mjs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {heatCase} from "./public-heat-case.mjs";
import {emptyResearchAgenda,enqueueResearch,enqueueMechanismResearch,changeResearch} from "./research-agenda.mjs";
import {openResearchJournal,runPreparationRound,runSourceCollectionRound} from "./research-worker-journal.mjs";
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce heat exposure.",bridge:"Cooling and vulnerability are distinct.",limitation:"No measured local outcome.",alternative:"Indoor cooling may help.",next_check:"Compare local cooling interventions."};
const surface={id:"innsiktsmotor",products:["premisser"],ownerRepository:"EchoNetAHA/AHA-EchoNet",sourceRequirements:["traceable-source","claim-evidence","revision"],publicationGate:"owner-review-and-required-ci",adapter:null,schemaStatus:"unverified",coverage:null,writeEnabled:false,blocker:"Unverified adapter."};
async function context(p=proposal){
 const c={...(await prepareHeatCase()).context,curation:heatCase.reference,proposal:p};
 const a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 const b=changeResearch({agenda:a.agenda,documents:c.documents,id:a.id,to:"queued",now:4});
 return {agenda:b.agenda,documents:c.documents,id:a.id,targets:[{surface_id:surface.id,product:"premisser"}],editorialApproval:true,registry:{version:1,mode:"inventory-only",policy:{writeEnabled:false,networkEnabled:false,privateDataEnabled:false},surfaces:[surface]},validateRegistry:()=>true};
}
async function fixture(t,options={}){
 const directory=await mkdtemp(join(tmpdir(),"aha-research-journal-"));
 let journal=await openResearchJournal(directory,options);
 t.after(async()=>{await journal.close();await rm(directory,{recursive:true,force:true});});
 return {directory,get journal(){return journal;},async reopen(){await journal.close();journal=await openResearchJournal(directory,options);return journal;}};
}
test("Node preparation survives reopen and records no source text or production",async t=>{
 const f=await fixture(t),c=await context(),q=f.journal;
 assert.equal((await q.enqueue(c)).status,"registered");
 assert.equal((await q.enqueue(c)).status,"already_registered");
 const r=await runPreparationRound(q,[c]);assert.equal(r.prepared,1);assert.equal(r.model_calls,0);assert.equal(r.source_requests,0);
 const raw=await readFile(join(f.directory,"research.json"),"utf8");assert.ok(!raw.includes(c.documents[0].text));assert.ok(!raw.includes(proposal.next_check));
 const reopened=await f.reopen();assert.equal((await reopened.snapshot()).rows[0].state,"prepared");
 assert.equal((await runPreparationRound(reopened,[c])).prepared,0);
});
test("exclusive process lock and single reservation",async t=>{
 const f=await fixture(t),c=await context(),q=f.journal;
 await assert.rejects(()=>openResearchJournal(f.directory),e=>e.code==="EEXIST");
 await q.enqueue(c);const r=await q.reserve([c]);assert.ok(r);
 assert.equal(await q.reserve([c]),null);
 await assert.rejects(()=>q.finish({...r,reservation:"wrong",outcome:"prepared"}),/reservation_mismatch/);
 await q.finish({...r,outcome:"prepared"});
});
test("interrupted reservation is held after reopening, not replayed",async t=>{
 const f=await fixture(t),c=await context();await f.journal.enqueue(c);await f.journal.reserve([c]);
 const q=await f.reopen(),s=await q.snapshot();assert.equal(s.rows[0].state,"held");assert.equal(s.stopped,true);assert.equal(s.attempts,1);
 assert.equal(await q.reserve([c]),null);
});
test("revoked, stale and same-revision changed text cannot be reserved",async t=>{
 const f=await fixture(t),c=await context(),q=f.journal;await q.enqueue(c);
 for(const patch of [{public_research_approved:false},{revision:"2"},{text:"Changed excerpt."}]){
  assert.equal(await q.reserve([{...c,documents:[{...c.documents[0],...patch},c.documents[1]]}]),null);
 }
 assert.equal((await q.snapshot()).attempts,0);
 assert.ok(await q.reserve([c]));
});
test("attempt budget and manual stop are durable",async t=>{
 const f=await fixture(t,{maxAttempts:1}),a=await context(),b=await context({...proposal,next_check:"Compare indoor cooling."});
 await f.journal.enqueue(a);await f.journal.enqueue(b);
 assert.equal((await runPreparationRound(f.journal,[a,b])).prepared,1);
 assert.equal((await f.journal.snapshot()).attempts,1);
 assert.equal(await f.journal.reserve([a,b]),null);
 await f.journal.stop();assert.equal((await (await f.reopen()).snapshot()).stopped,true);
});
test("conflicting request parameters cannot silently replace a durable identity",async t=>{
 const f=await fixture(t),c=await context();await f.journal.enqueue(c);
 await assert.rejects(()=>f.journal.enqueue({...c,sourceBudget:8}),/research_identity_conflict/);
});

const mockSource=()=>new Response("<html><body>Public test material. Not a real source.</body></html>",{status:200,headers:{"content-type":"text/html"}});
test("collection is bound to the approved plan and is not repeated after reopening",async t=>{
 const f=await fixture(t),c={...await context(),sourcePlan:["epa-adapting-heat"]},q=f.journal;
 await q.enqueue(c);assert.equal((await runPreparationRound(q,[c])).prepared,0);
 let calls=0;const options={archiveDirectory:join(f.directory,"archive"),networkApproved:true,fetcher:async(url,opts)=>{calls++;assert.equal(url,"https://www.epa.gov/heatislands/adapting-heat");assert.equal(opts.redirect,"error");assert.equal(opts.credentials,"omit");assert.equal((await q.snapshot()).attempts,1);return mockSource();}};
 const r=await runSourceCollectionRound(q,[c],options);assert.equal(r.archived,1);assert.equal(r.source_requests,1);assert.equal(r.receipts[0].claim_status,"not_reviewed");
 assert.equal((await q.snapshot()).rows[0].state,"collected");assert.match(await readFile(join(options.archiveDirectory,r.receipts[0].archive_ref),"utf8"),/Public test material/);
 assert.equal((await runSourceCollectionRound(await f.reopen(),[c],options)).archived,0);assert.equal(calls,1);
});
test("collection refuses unapproved plans, changed context and missing network authorization",async t=>{
 const f=await fixture(t),c={...await context(),sourcePlan:["epa-adapting-heat"]},q=f.journal;
 await assert.rejects(async()=>q.enqueue({...c,sourcePlan:["http://127.0.0.1"]}),/unapproved_source_plan/);
 await q.enqueue(c);
 const options={archiveDirectory:join(f.directory,"archive"),fetcher:async()=>{throw Error("unexpected request");}};
 await assert.rejects(()=>runSourceCollectionRound(q,[c],options),/explicit_source_retrieval/);
 const r=await runSourceCollectionRound(q,[{...c,sourceBudget:2}],{...options,networkApproved:true});
 assert.equal(r.source_requests,0);assert.equal((await q.snapshot()).attempts,0);
});
test("failed network response consumes the reservation, holds and stops without retry",async t=>{
 const f=await fixture(t),c={...await context(),sourcePlan:["epa-adapting-heat"]},q=f.journal;await q.enqueue(c);
 let calls=0;const options={archiveDirectory:join(f.directory,"archive"),networkApproved:true,fetcher:async()=>{calls++;return new Response("Forbidden",{status:403});}};
 const r=await runSourceCollectionRound(q,[c],options);assert.equal(r.archived,0);assert.equal(r.held,1);
 assert.equal((await q.snapshot()).rows[0].state,"held");assert.equal((await q.snapshot()).stopped,true);
 assert.equal((await runSourceCollectionRound(q,[c],options)).source_requests,0);assert.equal(calls,1);
});

test("mechanism investigation traverses reviewed queue and approved source collector without model calls",async t=>{
 const f=await fixture(t),q=f.journal,base=await context();
 const c={...(await prepareHeatCase()).context,curation:heatCase.reference,proposal};
 const mechanism={mechanism_id:"bottleneck",domain:"urban heat",claim:proposal.claim,roles:{system:"Urban cooling",limiting_resource:"Cooling access",throughput:"Residents reached"},boundary:proposal.limitation,alternative:proposal.alternative,next_check:proposal.next_check};
 const a=enqueueMechanismResearch({...c,agenda:emptyResearchAgenda(),mechanism,editorialApproval:true,now:3});
 assert.equal(a.registered,4);
 const task=a.agenda.rows.find(row=>row.question.includes("Kontroll: capacity_constraint."));
 assert.ok(task);
 const request={...base,agenda:a.agenda,documents:c.documents,id:task.id,sourcePlan:["epa-adapting-heat"],sourceBudget:1};
 assert.throws(()=>q.enqueue(request),/research_not_approved_for_collection/);
 const approved=changeResearch({agenda:a.agenda,documents:c.documents,id:task.id,to:"queued",now:4});
 const ready={...request,agenda:approved.agenda};
 assert.equal((await q.enqueue(ready)).status,"registered");
 let calls=0;
 const options={archiveDirectory:join(f.directory,"archive"),networkApproved:true,fetcher:async(url,opts)=>{
  calls++;assert.equal(url,"https://www.epa.gov/heatislands/adapting-heat");
  assert.equal(opts.method,"GET");assert.equal(opts.body,undefined);return mockSource();
 }};
 const result=await runSourceCollectionRound(q,[ready],options);
 assert.equal(result.archived,1);assert.equal(result.model_calls,0);assert.equal(result.source_requests,1);
 assert.equal(result.receipts[0].claim_status,"not_reviewed");assert.equal(result.publication_allowed,false);
 assert.equal(approved.agenda.rows.filter(row=>row.state==="proposed").length,3);
 assert.equal((await runSourceCollectionRound(await f.reopen(),[ready],options)).source_requests,0);
 assert.equal(calls,1);
});

const returnedText="Synthetic test: access to cooling spaces changes the number of residents reached. This is not a real source claim.";
async function returnedFixture(t){
 const f=await fixture(t),c={...await context(),sourcePlan:["epa-adapting-heat"],sourceBudget:1};
 await f.journal.enqueue(c);
 const result=await runSourceCollectionRound(f.journal,[c],{archiveDirectory:join(f.directory,"raw-sources"),networkApproved:true,fetcher:async()=>new Response("<html><main><h2>Test</h2><p>"+returnedText+"</p></main></html>",{status:200,headers:{"content-type":"text/html"}})});
 assert.equal(result.archived,1);
 const review={question:c.agenda.rows[0].question,reviewer_id:"test-editor",review_id:"test-review",statement:"Synthetic capacity claim.",reason:"Synthetic editorial assessment.",relation:"supports",strength:"observation",scope:{population:"test population",setting:"test setting",outcome:"test outcome",period:"test period",condition:"test condition"},locator:{block_id:"epa-adapting-heat:1",block_sha256:createHash("sha256").update(returnedText).digest("hex"),offset:0,length:returnedText.length,quote:returnedText}};
 return {f,c,review,receipt:result.receipts[0],request:{archiveRoot:f.directory,context:c,source_id:"epa-adapting-heat",review,editorialApproval:true}};
}
test("collected archive returns exact editorial premise draft through existing attribution checker",async t=>{
 const {request,receipt}=await returnedFixture(t),r=await reviewCollectedSource(request);
 assert.equal(r.status,"editorial_assessment_ready_for_review");assert.equal(r.attribution.status,"supported");
 assert.equal(r.source_revision,receipt.sha256);assert.equal(r.assessment.quotes[0],returnedText);
 assert.equal(r.explanation_status,"not_reassessed");assert.equal(r.automatic_binding,false);assert.equal(r.requires_independent_review,true);assert.equal(r.canonical_write,false);
 assert.equal(r.model_calls,0);assert.equal(r.source_requests,0);
});
test("returned source can contradict a premise or leave it unassessed",async t=>{
 const {request,review}=await returnedFixture(t);
 for(const [relation,status] of [["contradicts","contradicted"],["not_addressed","unsupported"],["uncertain","unknown"]]){
  const r=await reviewCollectedSource({...request,review:{...review,relation,locator:relation==="contradicts"?review.locator:null}});
  assert.equal(r.status,"editorial_assessment_ready_for_review");assert.equal(r.attribution.status,status);assert.equal(r.automatic_binding,false);
 }
});
test("source review refuses missing approval, changed question and fabricated quote",async t=>{
 const {request,review}=await returnedFixture(t);
 for(const patch of [{editorialApproval:false},{review:{...review,question:"Different question"}},{review:{...review,locator:{...review.locator,quote:"Invented quote"}}},{review:{...review,locator:null}}]){
  assert.equal((await reviewCollectedSource({...request,...patch})).status,"blocked");
 }
});
test("source review refuses changed or revoked original sources",async t=>{
 const {request,c}=await returnedFixture(t);
 for(const patch of [{text:"Replaced excerpt."},{public_research_approved:false},{revision:"changed"}]){
  const r=await reviewCollectedSource({...request,context:{...c,documents:[{...c.documents[0],...patch},c.documents[1]]}});
  assert.equal(r.status,"blocked");
 }
});
test("tampered archived bytes cannot generate a returned assessment",async t=>{
 const {request,f,receipt}=await returnedFixture(t);
 await writeFile(join(f.directory,"raw-sources",receipt.archive_ref),"Changed archive.");
 assert.equal((await reviewCollectedSource(request)).status,"blocked");
});

async function reassessmentFixture(t,{existing=false}={}){
 const f=await fixture(t),base=await context(),c={...(await prepareHeatCase()).context,curation:heatCase.reference,proposal};
 const mechanism={mechanism_id:"bottleneck",domain:"urban heat",claim:proposal.claim,roles:{system:"Urban cooling",limiting_resource:"Cooling access",throughput:"Residents reached"},boundary:proposal.limitation,alternative:proposal.alternative,next_check:proposal.next_check};
 const a=enqueueMechanismResearch({...c,agenda:emptyResearchAgenda(),mechanism,editorialApproval:true,now:3});
 const task=a.agenda.rows.find(row=>row.question.includes("Kontroll: capacity_constraint."));
 const approved=changeResearch({agenda:a.agenda,documents:c.documents,id:task.id,to:"queued",now:4});
 const request={...base,agenda:approved.agenda,documents:c.documents,id:task.id,sourcePlan:["epa-adapting-heat"],sourceBudget:1};
 await f.journal.enqueue(request);
 const result=await runSourceCollectionRound(f.journal,[request],{archiveDirectory:join(f.directory,"raw-sources"),networkApproved:true,fetcher:async()=>new Response("<html><main><h2>Test</h2><p>"+returnedText+"</p></main></html>",{status:200,headers:{"content-type":"text/html"}})});
 assert.equal(result.archived,1);
 const scope={population:"test population",setting:"test setting",outcome:"test outcome",period:"test period",condition:"test condition"};
 const statement="Synthetic capacity claim.";
 const review={question:task.question,reviewer_id:"test-editor",review_id:"test-reassessment",statement,reason:"Synthetic editorial assessment.",relation:"supports",strength:"observation",scope,locator:{block_id:"epa-adapting-heat:1",block_sha256:createHash("sha256").update(returnedText).digest("hex"),offset:0,length:returnedText.length,quote:returnedText}};
 const catalog={domain:mechanism.domain,sources:c.documents.map((d,i)=>({id:"original-"+i,url:d.url,text:d.text})),premises:[],assessments:[],bindings:[]};
 if(existing){
  catalog.premises.push({id:"capacity",statement,scope,strength:"observation"});
  catalog.assessments.push({premise_id:"capacity",source_id:catalog.sources[0].id,relation:"supports",reason:"Synthetic prior mapping.",quotes:[catalog.sources[0].text],scope,strength:"observation"});
  catalog.bindings.push({check_id:"capacity_constraint",premise_id:"capacity",source_ids:[catalog.sources[0].id],scope,strength:"observation"});
 }
 return {proposal:mechanism,catalog,check_id:"capacity_constraint",collection:{archiveRoot:f.directory,context:request,source_id:"epa-adapting-heat",review,editorialApproval:true},mappingApproval:true};
}
test("new collected evidence updates one hypothesis check without mutating the original catalog",async t=>{
 const c=await reassessmentFixture(t),original=JSON.stringify(c.catalog);
 const r=await reassessCollectedMechanism(c);
 assert.equal(r.status,"reassessment_ready_for_review");assert.equal(r.previous_state,"not_assessed");assert.equal(r.current_state,"curated_support");
 assert.equal(r.change,"curated_support_added");assert.equal(JSON.stringify(c.catalog),original);
 assert.equal(r.catalog.bindings.length,1);assert.equal(r.after.plan.tasks.length,3);
 assert.notEqual(r.revision.previous_digest,r.revision.next_digest);
 assert.equal(r.requires_independent_review,true);assert.equal(r.publication_allowed,false);assert.equal(r.model_calls,0);
});
test("new contradictory evidence changes prior support into an unresolved counterevidence task",async t=>{
 const c=await reassessmentFixture(t,{existing:true});
 c.collection.review.relation="contradicts";
 const r=await reassessCollectedMechanism(c);
 assert.equal(r.status,"reassessment_ready_for_review");assert.equal(r.previous_state,"curated_support");assert.equal(r.current_state,"contradicted");
 assert.equal(r.change,"counterevidence_added");
 assert.equal(r.after.plan.tasks.find(x=>x.check_id==="capacity_constraint").task_type,"resolve_counterevidence");
 assert.equal(r.catalog.assessments.length,2);assert.equal(c.catalog.assessments.length,1);
});
test("irrelevant and uncertain collected excerpts cannot satisfy a missing check",async t=>{
 const c=await reassessmentFixture(t);
 for(const relation of ["not_addressed","uncertain"]){
  const r=await reassessCollectedMechanism({...c,collection:{...c.collection,review:{...c.collection.review,relation,locator:null}}});
  assert.equal(r.status,"reassessment_ready_for_review");assert.equal(r.current_state,"not_assessed");assert.equal(r.change,"unchanged");
  assert.equal(r.catalog.bindings.length,0);assert.equal(r.catalog.assessments.length,1);
 }
});
test("returned review cannot be attached to another mechanism check or changed hypothesis",async t=>{
 const c=await reassessmentFixture(t);
 for(const patch of [{check_id:"throughput_response"},{proposal:{...c.proposal,claim:"Changed claim"}},{mappingApproval:false}]){
  assert.equal((await reassessCollectedMechanism({...c,...patch})).status,"blocked");
 }
});
test("existing premise mapping must preserve exact statement, strength and scope",async t=>{
 const c=await reassessmentFixture(t,{existing:true});
 for(const patch of [{statement:"Other premise."},{strength:"causal"},{scope:{...c.collection.review.scope,period:"Other period"}}]){
  assert.equal((await reassessCollectedMechanism({...c,collection:{...c.collection,review:{...c.collection.review,...patch}}})).reason,"premise_mapping_mismatch");
 }
});
test("reassessment rejects changed original catalog and duplicate evidence",async t=>{
 const c=await reassessmentFixture(t),r=await reassessCollectedMechanism(c);
 assert.equal(r.status,"reassessment_ready_for_review");
 assert.equal((await reassessCollectedMechanism({...c,catalog:r.catalog})).reason,"duplicate_source_assessment");
 const stale=structuredClone(c.catalog);stale.sources[0].text+=" Changed.";
 assert.equal((await reassessCollectedMechanism({...c,catalog:stale})).reason,"original_catalog_snapshot_mismatch");
});

const historyOptions=(request,patch={})=>({directory:request.collection.archiveRoot,expectedHead:null,request,historyApproval:true,now:10,...patch});
test("mechanism history persists a verified reassessment with no source text or reviewer names",async t=>{
 const c=await reassessmentFixture(t),options=historyOptions(c);
 assert.equal((await readMechanismHistory(options.directory)).count,0);
 const r=await recordMechanismReassessment(options);
 assert.equal(r.status,"history_recorded");assert.equal(r.entry.previous_state,"not_assessed");assert.equal(r.entry.current_state,"curated_support");
 assert.equal(r.entry.previous_entry,null);assert.equal(r.entry.sequence,1);
 const reopened=await readMechanismHistory(options.directory);
 assert.equal(reopened.head,r.head);assert.deepEqual(reopened.history,r.history);
 const raw=await readFile(join(options.directory,"mechanism-history.json"),"utf8");
 for(const text of [returnedText,c.proposal.claim,c.collection.review.question,c.collection.review.reviewer_id,c.collection.review.review_id])assert.ok(!raw.includes(text));
 assert.equal(r.canonical_write,false);assert.equal(r.model_calls,0);
});
test("mechanism history preserves a linked sequence without overwriting an inconclusive first review",async t=>{
 const c=await reassessmentFixture(t);
 const first={...c,collection:{...c.collection,review:{...c.collection.review,relation:"uncertain",locator:null}}};
 const a=await recordMechanismReassessment(historyOptions(first));
 assert.equal(a.status,"history_recorded");assert.equal(a.entry.current_state,"not_assessed");
 const second={...c,catalog:a.reassessment.catalog,collection:{...c.collection,review:{...c.collection.review,review_id:"second-review",statement:"A different synthetic capacity premise."}}};
 const b=await recordMechanismReassessment(historyOptions(second,{expectedHead:a.head,now:11}));
 assert.equal(b.status,"history_recorded");assert.equal(b.history.entries.length,2);
 assert.deepEqual(b.history.entries[0],a.entry);
 assert.equal(b.entry.previous_entry,a.head);assert.equal(b.entry.previous_digest,a.entry.next_digest);assert.equal(b.entry.current_state,"curated_support");
});
test("history rejects stale head, changed catalog, different hypothesis and backward time",async t=>{
 const c=await reassessmentFixture(t),o=historyOptions(c),a=await recordMechanismReassessment(o);
 assert.equal(a.status,"history_recorded");
 assert.equal((await recordMechanismReassessment(o)).reason,"stale_history_head");
 assert.equal((await recordMechanismReassessment({...o,expectedHead:a.head})).reason,"history_catalog_mismatch");
 assert.equal((await recordMechanismReassessment({...o,expectedHead:a.head,now:9})).reason,"history_time_reversal");
 assert.equal((await recordMechanismReassessment({...o,expectedHead:a.head,request:{...c,proposal:{...c.proposal,claim:"Changed hypothesis"}}})).reason,"history_proposal_mismatch");
 assert.equal((await readMechanismHistory(o.directory)).count,1);
});
test("history write requires explicit consent and valid collected evidence",async t=>{
 const c=await reassessmentFixture(t),o=historyOptions(c);
 assert.equal((await recordMechanismReassessment({...o,historyApproval:false})).reason,"explicit_history_approval_required");
 const bad={...c,collection:{...c.collection,editorialApproval:false}};
 assert.equal((await recordMechanismReassessment({...o,request:bad})).reason,"explicit_editorial_review_required");
 assert.equal((await readMechanismHistory(o.directory)).count,0);
});
test("modified history and existing exclusive lock cannot be silently overwritten",async t=>{
 const c=await reassessmentFixture(t),o=historyOptions(c);
 await writeFile(join(o.directory,"mechanism-history.lock"),"held");
 assert.equal((await recordMechanismReassessment(o)).reason,"history_locked");
 await rm(join(o.directory,"mechanism-history.lock"));
 const a=await recordMechanismReassessment(o);assert.equal(a.status,"history_recorded");
 const path=join(o.directory,"mechanism-history.json"),tampered=structuredClone(a.history);
 tampered.entries[0].current_state="contradicted";
 await writeFile(path,JSON.stringify(tampered));
 await assert.rejects(()=>readMechanismHistory(o.directory),/history_integrity_failure/);
 assert.equal((await recordMechanismReassessment({...o,expectedHead:a.head})).status,"blocked");
 assert.deepEqual(JSON.parse(await readFile(path,"utf8")),tampered);
});
test("concurrent history writers cannot commit two revisions against the same head",async t=>{
 const c=await reassessmentFixture(t),o=historyOptions(c);
 const results=await Promise.all([recordMechanismReassessment(o),recordMechanismReassessment(o)]);
 assert.equal(results.filter(r=>r.status==="history_recorded").length,1);
 assert.ok(results.some(r=>["history_locked","stale_history_head"].includes(r.reason)));
 assert.equal((await readMechanismHistory(o.directory)).count,1);
});

async function replayFixture(t){
 const c=await reassessmentFixture(t),first={...c,collection:{...c.collection,review:{...c.collection.review,relation:"uncertain",locator:null}}};
 const a=await recordMechanismReassessment(historyOptions(first));assert.equal(a.status,"history_recorded");
 const second={...c,catalog:a.reassessment.catalog,collection:{...c.collection,review:{...c.collection.review,review_id:"replay-second-review",statement:"A second synthetic capacity premise."}}};
 const b=await recordMechanismReassessment(historyOptions(second,{expectedHead:a.head,now:11}));assert.equal(b.status,"history_recorded");
 const steps=[first,second].map(({check_id,collection,mappingApproval,discrimination})=>({check_id,collection,mappingApproval,discrimination}));
 return {c,a,b,options:{directory:c.collection.archiveRoot,expectedHead:b.head,proposal:c.proposal,baseCatalog:c.catalog,steps,replayApproval:true}};
}
test("history replay reproduces two revisions from original archives and base catalog without writes",async t=>{
 const {b,options}=await replayFixture(t),path=join(options.directory,"mechanism-history.json"),original=await readFile(path,"utf8");
 const r=await replayMechanismHistory(options);
 assert.equal(r.status,"history_reproduced");assert.equal(r.verified_count,2);assert.deepEqual(r.catalog,b.reassessment.catalog);
 assert.equal(r.verified[0].current_state,"not_assessed");assert.equal(r.verified[1].current_state,"curated_support");
 assert.equal(await readFile(path,"utf8"),original);assert.equal(r.scientific_validation,false);assert.equal(r.model_calls,0);assert.equal(r.source_requests,0);
});
test("history replay rejects unapproved, incomplete and wrong-base reconstruction",async t=>{
 const {options}=await replayFixture(t);
 for(const [patch,reason] of [[{replayApproval:false},"explicit_replay_approval_required"],[{steps:options.steps.slice(0,1)},"replay_step_count_mismatch"],[{expectedHead:"a".repeat(64)},"stale_history_head"],[{baseCatalog:{...options.baseCatalog,domain:"wrong"}},"replay_base_mismatch"]]){
  assert.equal((await replayMechanismHistory({...options,...patch})).reason,reason);
 }
});
test("history replay cannot silently substitute a different editorial review",async t=>{
 const {options}=await replayFixture(t);
 const steps=structuredClone(options.steps.map(({collection,...rest})=>({...rest,collection:{...collection,context:undefined}})));
 steps[0].collection.context=options.steps[0].collection.context;steps[1].collection.context=options.steps[1].collection.context;
 steps[1].collection.review.review_id="substitute";
 const r=await replayMechanismHistory({...options,steps});
 assert.equal(r.reason,"replay_result_mismatch");assert.equal(r.verified_count,1);assert.equal(r.failed_sequence,2);assert.equal(r.catalog,undefined);
});
test("history replay revalidates original source approval and rejects revoked source",async t=>{
 const {options}=await replayFixture(t),first=options.steps[0],context=first.collection.context;
 const steps=[{...first,collection:{...first.collection,context:{...context,documents:context.documents.map((d,i)=>i===0?{...d,public_research_approved:false}:d)}}},options.steps[1]];
 const r=await replayMechanismHistory({...options,steps});
 assert.equal(r.status,"blocked");assert.equal(r.verified_count,0);assert.equal(r.failed_sequence,1);assert.equal(r.catalog,undefined);
});
test("history replay detects reordered steps and changed archived bytes",async t=>{
 const {options}=await replayFixture(t);
 const reordered=await replayMechanismHistory({...options,steps:options.steps.slice().reverse()});
 assert.equal(reordered.status,"blocked");assert.equal(reordered.verified_count,0);
 const journal=JSON.parse(await readFile(join(options.directory,"research.json"),"utf8"));
 const receipt=journal.rows.find(r=>r.state==="collected").receipts[0];
 await writeFile(join(options.directory,"raw-sources",receipt.archive_ref),"Modified test archive.");
 const r=await replayMechanismHistory(options);
 assert.equal(r.status,"blocked");assert.equal(r.verified_count,0);assert.equal(r.catalog,undefined);
});

test("multiple catalog sources are archived and individually returned; original basis is not new evidence",async t=>{
 const f=await fixture(t),c={...await context(),sourcePlan:["epa-adapting-heat","cdc-heat-older-adults"],sourceBudget:2};
 await f.journal.enqueue(c);let calls=0;
 const result=await runSourceCollectionRound(f.journal,[c],{archiveDirectory:join(f.directory,"raw-sources"),networkApproved:true,fetcher:async()=>{calls++;return new Response("<main><p>"+returnedText+"</p></main>",{headers:{"content-type":"text/html"}});}});
 assert.equal(result.archived,2);assert.equal(calls,2);
 const review={question:c.agenda.rows[0].question,reviewer_id:"test-editor",review_id:"test-review",statement:"Synthetic capacity claim.",reason:"Synthetic assessment.",relation:"supports",strength:"observation",scope:{population:"test",setting:"test",outcome:"test",period:"test",condition:"test"},locator:{block_id:"epa-adapting-heat:1",block_sha256:createHash("sha256").update(returnedText).digest("hex"),offset:0,length:returnedText.length,quote:returnedText}};
 const input={archiveRoot:f.directory,context:c,source_id:"epa-adapting-heat",review,editorialApproval:true};
 assert.equal((await reviewCollectedSource(input)).status,"editorial_assessment_ready_for_review");
 assert.equal((await reviewCollectedSource({...input,source_id:"cdc-heat-older-adults",review:{...review,locator:{...review.locator,block_id:"cdc-heat-older-adults:1"}}})).reason,"source_already_in_original_basis");
});
