import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFile,mkdtemp,rm,writeFile,chmod} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {reviewCognitiveReceipts} from "../server/ahaResearchCognitiveReview.js";
import {previewCognitiveAcquisition,runCognitiveAcquisition} from "../server/ahaResearchCognitiveAcquisition.js";
import {prepareHeatCase} from "../experiments/insight-reasoning/hosted-tankekraft-heat.mjs";
import {heatCase} from "../experiments/insight-reasoning/public-heat-case.mjs";
import {emptyResearchAgenda,enqueueResearch,changeResearch} from "../experiments/insight-reasoning/research-agenda.mjs";
import {previewCognitiveResearchQueue,planCognitiveResearchPortfolio} from "../server/ahaResearchCognitiveHandoff.js";
const require=createRequire(import.meta.url);
const {validateRegistry}=require("../scripts/knowledge-generator-registry.cjs");
const registry=JSON.parse(await readFile(new URL("../data/kunnskapsgenerator/registry.v1.json",import.meta.url),"utf8"));
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce older residents' exposure.",bridge:"The two sources describe cooling and vulnerability.",limitation:"No measured local health outcome.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare exposure and health outcomes for different cooling measures."};
const targets=[{surface_id:"innsiktsmotor",product:"premisser"},{surface_id:"regjeringsbibliotek",product:"forskning"}];
async function fixture(){
 const c={...(await prepareHeatCase()).context,curation:heatCase.reference,proposal};
 const a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 assert.equal(a.status,"registered");
 const b=changeResearch({agenda:a.agenda,documents:c.documents,id:a.id,to:"queued",now:4});
 assert.equal(b.status,"updated");
 return {agenda:b.agenda,documents:c.documents,registry,validateRegistry,selections:[{id:a.id,targets}],asOf:"2026-12-15",editorialApproval:true};
}
test("approved cognitive question reaches real shared queue and actual registry, without evidence or writes",async()=>{
 const c=await fixture(),before=JSON.stringify(c.agenda),r=previewCognitiveResearchQueue(c);
 assert.equal(r.status,"awaiting_resource_assessment");assert.equal(r.queue.unassessed.length,1);assert.equal(r.queue.assessed.length,0);
 assert.equal(r.queue.unassessed[0].question,proposal.next_check);assert.equal(r.queue.unassessed[0].products.length,2);
 assert.equal(r.bindings[0].gapId,r.queue.unassessed[0].id);assert.equal(r.bindings[0].researchId,c.selections[0].id);
 assert.equal(r.verifiedObservations,0);assert.equal(r.modelCalls,0);assert.equal(r.sourceRequests,0);assert.equal(r.writeEnabled,false);assert.equal(r.publicationAllowed,false);
 assert.equal(JSON.stringify(c.agenda),before);
});
test("exact repeated request and reordered routes preserve identities",async()=>{
 const c=await fixture(),a=previewCognitiveResearchQueue(c),b=previewCognitiveResearchQueue({...c,selections:[{...c.selections[0],targets:[...targets].reverse()}]});
 assert.deepEqual(a,b);
});
test("changed budget keeps gap identity but changes request digest",async()=>{
 const c=await fixture(),a=previewCognitiveResearchQueue(c),b=previewCognitiveResearchQueue({...c,selections:[{...c.selections[0],sourceBudget:5}]});
 assert.equal(a.bindings[0].gapId,b.bindings[0].gapId);assert.notEqual(a.bindings[0].requestDigest,b.bindings[0].requestDigest);
});
test("private, revoked, edited or incomplete source inventory cannot project a gap",async()=>{
 const c=await fixture();
 for(const patch of [{public_research_approved:false},{revision:"different"},{meta:{private:true}}]){
  const r=previewCognitiveResearchQueue({...c,documents:[{...c.documents[0],...patch},c.documents[1]]});
  assert.equal(r.status,"blocked");assert.equal(r.queue,null);
 }
 assert.equal(previewCognitiveResearchQueue({...c,documents:c.documents.slice(0,1)}).status,"blocked");
});
test("unapproved and nonqueued tasks never reach shared queue",async()=>{
 const c=await fixture();
 assert.equal(previewCognitiveResearchQueue({...c,editorialApproval:false}).status,"blocked");
 assert.equal(previewCognitiveResearchQueue({...c,agenda:{...c.agenda,rows:c.agenda.rows.map(r=>({...r,state:"proposed"}))}}).status,"blocked");
});
test("unknown destination, repeated or unknown task and invalid date fail closed",async()=>{
 const c=await fixture();
 for(const patch of [{selections:[{...c.selections[0],targets:[{surface_id:"missing",product:"premisser"}]}]},{selections:[...c.selections,...c.selections]},{selections:[{...c.selections[0],id:"unknown"}]},{asOf:"bad"}]){
  const r=previewCognitiveResearchQueue({...c,...patch});assert.equal(r.status,"blocked");assert.equal(r.queue,null);assert.deepEqual(r.bindings,[]);
 }
});

const resources={cost:2,time:3,effort:1};
const units={cost:"credits",time:"minutes",effort:"points"};
async function planFixture(){
 const c=await fixture(),p=previewCognitiveResearchQueue(c),{gapId,requestDigest}=p.bindings[0];
 const refs={gapId,requestDigest};
 return {...c,assessments:[{...refs,consequence:4,knowledgeValue:3,sourceReadiness:2,resources,evidenceRef:"explicit-estimate",reviewerRef:"synthetic-editor"}],investigations:[{id:"pilot",covers:[refs],resources,evidenceRef:"estimated-option",reviewerRef:"synthetic-editor"}],budgets:resources,units};
}
test("reviewed cognitive request uses existing assessed queue and portfolio planner",async()=>{
 const c=await planFixture(),r=planCognitiveResearchPortfolio(c);
 assert.equal(r.status,"awaiting_execution_review");assert.equal(r.queue.assessed.length,1);assert.equal(r.portfolio.plan.selected.length,1);
 assert.equal(r.portfolio.plan.coveredGapIds[0],r.bindings[0].gapId);
 assert.deepEqual(r.portfolio.plan.remaining,{cost:0,time:0,effort:0});
 assert.equal(r.options[0].id,r.portfolio.plan.selected[0].id);
 assert.equal(r.verifiedObservations,0);assert.equal(r.resolvedGaps,0);assert.equal(r.sourceRequests,0);assert.equal(r.writeEnabled,false);
});
test("no invented assessments and no options for unassessed gaps",async()=>{
 const c=await planFixture(),r=planCognitiveResearchPortfolio({...c,assessments:[],investigations:[]});
 assert.equal(r.queue.unassessed.length,1);assert.equal(r.portfolio.plan.selected.length,0);
 assert.equal(planCognitiveResearchPortfolio({...c,assessments:[]}).reason,"invalid_or_stale_investigation");
});
test("changed request invalidates prior assessment and coverage binding",async()=>{
 const c=await planFixture(),changed={...c,selections:[{...c.selections[0],sourceBudget:5}]};
 assert.equal(planCognitiveResearchPortfolio(changed).reason,"invalid_or_stale_assessment");
 const fresh=previewCognitiveResearchQueue(changed).bindings[0];
 assert.equal(planCognitiveResearchPortfolio({...changed,assessments:[{...c.assessments[0],requestDigest:fresh.requestDigest}]}).reason,"invalid_or_stale_investigation");
});
test("budget caps prevent selection and invalid values fail closed",async()=>{
 const c=await planFixture(),r=planCognitiveResearchPortfolio({...c,budgets:{cost:1,time:3,effort:1}});
 assert.equal(r.portfolio.plan.selected.length,0);
 assert.equal(planCognitiveResearchPortfolio({...c,budgets:{cost:-1,time:3,effort:1}}).status,"blocked");
 assert.equal(planCognitiveResearchPortfolio({...c,assessments:[{...c.assessments[0],consequence:5}]}).status,"blocked");
});
test("existing running reservation prevents duplicate work and preserves budget",async()=>{
 const c=await planFixture(),a=planCognitiveResearchPortfolio(c),option=a.portfolio.plan.selected[0];
 const events=[{id:"e1",action:"start",runId:"run1",reviewRef:"synthetic-approval",option}];
 const b=planCognitiveResearchPortfolio({...c,events,previousSelectedIds:[option.id]});
 assert.equal(b.portfolio.plan.selected.length,0);assert.deepEqual(b.portfolio.ledger.reserved,resources);
 assert.deepEqual(b.portfolio.deferredGapIds,[a.bindings[0].gapId]);assert.deepEqual(b.portfolio.changes.startedSincePrevious,[option.id]);
});
test("changed option terms have distinct identity; replay remains deterministic",async()=>{
 const c=await planFixture(),a=planCognitiveResearchPortfolio(c);
 assert.deepEqual(planCognitiveResearchPortfolio(c),a);
 const b=planCognitiveResearchPortfolio({...c,investigations:[{...c.investigations[0],resources:{...resources,cost:1}}]});
 assert.notEqual(a.options[0].id,b.options[0].id);
 assert.equal(planCognitiveResearchPortfolio({...c,investigations:[...c.investigations,...c.investigations]}).status,"blocked");
});

test("source text change under unchanged revision invalidates the resource assessment",async()=>{
 const c=await planFixture(),changed={...c,documents:c.documents.map((d,i)=>i?d:{...d,text:d.text+" Changed."})};
 assert.equal(planCognitiveResearchPortfolio(changed).reason,"invalid_or_stale_assessment");
});

const worker=require("../scripts/knowledge-generator-research-queue.cjs");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {createReviewPacket}=require("../scripts/knowledge-generator-review-entry.cjs");
const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
async function acquisitionFixture(){
 const context=await planFixture(),p=planCognitiveResearchPortfolio(context),b=p.bindings[0],o=p.portfolio.plan.selected[0];
 // Synthetic mapping exercises plumbing only; not a claim that RFCs answer the heat hypothesis.
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\nRFC 2119\n\n\n\n"+(s.id==="rfc8493"?"SHA hash integrity RFC 6234 and RFC 3174":"JSON canonicalization RFC 8259 and RFC 7493"));};
 const acquisition=(id,options)=>acquire(id,{...options,transport});
 const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquisition(s.id)});
 const packet=await createReviewPacket(report,{acquisition});
 const mappings=worker.planQueue(packet).candidates.slice(0,3).map(c=>({candidateId:c.id,generatorGapId:c.gapIds[0],researchGapId:b.gapId,requestDigest:b.requestDigest,optionId:o.id,evidenceRef:"synthetic-mapping",reviewerRef:"synthetic-editor"}));
 return {context,packet,mappings,workerRef:"ef71f4a236c988005480c85afddf9744f54b1221"};
}
test("actual V23 worker returns three review items and replays without refetch",async()=>{
 const f=await acquisitionFixture(),p=await previewCognitiveAcquisition(f);
 assert.equal(p.status,"awaiting_execution_review");assert.equal(p.preview.maxRequests,3);
 const dir=await mkdtemp(join(tmpdir(),"aha-cognitive-acq-"));let calls=0;
 const acquisition=async c=>{calls++;return worker.fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic test only.")});};
 const args={...f,readCurrent:async()=>f.context,approval:{...p.preview,reviewRef:"synthetic-execution"},filename:join(dir,"queue.sqlite"),acquisition};
 try{
  assert.equal((await runCognitiveAcquisition({...args,approval:{...args.approval,approvalDigest:"0".repeat(64)}})).status,"blocked");assert.equal(calls,0);
  const a=await runCognitiveAcquisition(args);
  assert.equal(a.status,"awaiting-factual-review");assert.equal(a.reviewItems.length,3);assert.equal(calls,3);
  assert.ok(a.reviewItems.every(i=>i.researchId===f.context.selections[0].id&&i.status==="retrieved-awaiting-factual-review"&&i.independence==="not-established"));
  assert.equal(a.verifiedObservations,0);assert.equal(a.resolvedGaps,0);assert.equal(a.publicationAllowed,false);
  assert.deepEqual(await runCognitiveAcquisition(args),a);assert.equal(calls,3);
  assert.equal((await runCognitiveAcquisition({...args,acquisition:undefined})).reason,"explicit_injected_execution_required");
 }finally{await rm(dir,{recursive:true,force:true});}
});
test("stale mapping, missing candidate, unselected option and duplicate linkage are rejected",async()=>{
 const f=await acquisitionFixture();
 for(const mappings of [f.mappings.slice(0,2),[...f.mappings,f.mappings[0]],f.mappings.map(m=>({...m,requestDigest:"0".repeat(64)})),f.mappings.map(m=>({...m,optionId:"missing"}))]){
  assert.equal((await previewCognitiveAcquisition({...f,mappings})).status,"blocked");
 }
});
test("source budget is enforced even when the worker allows more requests",async()=>{
 const f=await acquisitionFixture(),context={...f.context,selections:[{...f.context.selections[0],sourceBudget:2}]};
 const b=previewCognitiveResearchQueue(context).bindings[0];
 context.assessments=context.assessments.map(a=>({...a,requestDigest:b.requestDigest}));
 context.investigations=context.investigations.map(i=>({...i,covers:i.covers.map(c=>({...c,requestDigest:b.requestDigest}))}));
 const p=planCognitiveResearchPortfolio(context),mappings=f.mappings.map(m=>({...m,requestDigest:b.requestDigest,optionId:p.portfolio.plan.selected[0].id}));
 assert.equal((await previewCognitiveAcquisition({...f,context,mappings})).reason,"research_source_budget_exceeded");
});
test("revocation during acquisition suppresses return to the cognitive agenda",async()=>{
 const f=await acquisitionFixture(),p=await previewCognitiveAcquisition(f),dir=await mkdtemp(join(tmpdir(),"aha-cognitive-revoke-"));let context=f.context;
 try{
  const r=await runCognitiveAcquisition({...f,readCurrent:async()=>context,approval:{...p.preview,reviewRef:"synthetic"},filename:join(dir,"queue.sqlite"),acquisition:async c=>{
   context={...f.context,documents:f.context.documents.map(d=>({...d,public_research_approved:false}))};
   return worker.fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic test.")});
  }});
  assert.equal(r.reason,"context_changed_during_acquisition");assert.deepEqual(r.receipts,[]);assert.equal(r.resolvedGaps,0);
 }finally{await rm(dir,{recursive:true,force:true});}
});

const reviewScope={population:"older residents",setting:"urban heat",outcome:"exposure",period:"heat waves",condition:"cooling measures"};
async function reviewedFixture(t){
 const f=await acquisitionFixture(),p=await previewCognitiveAcquisition(f),dir=await mkdtemp(join(tmpdir(),"aha-cognitive-review-"));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const approval={...p.preview,reviewRef:"synthetic-execution"},filename=join(dir,"queue.sqlite");
 const result=await runCognitiveAcquisition({...f,readCurrent:async()=>f.context,approval,filename,acquisition:async c=>worker.fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic review excerpt only.")})});
 assert.equal(result.status,"awaiting-factual-review");
 const researchId=f.context.selections[0].id,requestDigest=p.preview.requestBindings[0].requestDigest;
 const assessment=(i,relation,strength="causal",scope=reviewScope)=>({sourceId:result.reviewItems[i].sourceId,sha256:result.reviewItems[i].sha256,relation,strength,scope,reason:"Synthetic classification only.",quotes:["Synthetic review excerpt only."]});
 const review={claim:f.context.agenda.rows[0].hypothesis_to_test,requestDigest,scope:reviewScope,minimumStrength:"causal",reviewerRef:"synthetic-reviewer",assessments:[assessment(0,"supports"),assessment(1,"contradicts")]};
 return {...f,approval,filename,researchId,review,editorialApproval:true,assessment};
}
test("real SQLite source receipts feed existing premise register; mixed evidence is contested",async t=>{
 const f=await reviewedFixture(t),r=await reviewCognitiveReceipts(f);
 assert.equal(r.status,"reviewed_pending_independent_decision");assert.equal(r.disposition,"contested");
 assert.equal(r.counts.support,1);assert.equal(r.counts.counter,1);assert.equal(r.counts.unassessed,1);
 assert.equal(r.verifiedObservations,0);assert.equal(r.resolvedGaps,0);assert.equal(r.publicationAllowed,false);
 assert.deepEqual(await reviewCognitiveReceipts(f),r);
});
test("weak counterevidence and scope mismatch cannot count as comparable evidence",async t=>{
 const f=await reviewedFixture(t),r=await reviewCognitiveReceipts({...f,review:{...f.review,assessments:[f.assessment(0,"contradicts","observation"),f.assessment(1,"supports","causal",{...reviewScope,setting:"different"})]}});
 assert.equal(r.disposition,"evidence_not_established");assert.equal(r.counts.counter,0);assert.equal(r.counts.support,0);
 assert.equal(r.matrix[0].status,"insufficient_strength");assert.equal(r.matrix[1].status,"scope_unresolved");
});
test("absence of coverage and uncertainty are not counterevidence",async t=>{
 const f=await reviewedFixture(t),r=await reviewCognitiveReceipts({...f,review:{...f.review,assessments:[f.assessment(0,"not_addressed"),f.assessment(1,"uncertain")]}});
 assert.equal(r.disposition,"evidence_not_established");assert.equal(r.counts.counter,0);
});
test("invented quote, incorrect receipt hash and wrong claim or approval are blocked",async t=>{
 const f=await reviewedFixture(t);
 for(const review of [{...f.review,claim:"another claim"},{...f.review,assessments:[{...f.review.assessments[0],quotes:["invented quotation not in source"]}]},{...f.review,assessments:[{...f.review.assessments[0],sha256:"0".repeat(64)}]}]){
  assert.equal((await reviewCognitiveReceipts({...f,review})).status,"blocked");
 }
 assert.equal((await reviewCognitiveReceipts({...f,editorialApproval:false})).status,"blocked");
 assert.equal((await reviewCognitiveReceipts({...f,approval:{...f.approval,approvalDigest:"0".repeat(64)}})).status,"blocked");
});
test("source revocation invalidates old receipt review without removing stored receipt",async t=>{
 const f=await reviewedFixture(t),context={...f.context,documents:f.context.documents.map(d=>({...d,public_research_approved:false}))};
 assert.equal((await reviewCognitiveReceipts({...f,context})).status,"blocked");
 assert.equal((await reviewCognitiveReceipts(f)).status,"reviewed_pending_independent_decision");
});

import {previewCognitiveKnowledgeRevision} from "../server/ahaResearchCognitiveRevision.js";
async function revisionFixture(t){
 const receiptContext=await reviewedFixture(t),review=await reviewCognitiveReceipts(receiptContext);
 assert.equal(review.disposition,"contested");
 const events=[
  {id:"v1",claim:"claim1",scope:"heat",action:"register",expected:null,statement:review.claim,dependsOn:[],evidenceRef:"original",reviewRef:"original-review",reason:"original"},
  {id:"v2",claim:"claim2",scope:"heat",action:"register",expected:null,statement:"Derived planning claim",dependsOn:["v1"],evidenceRef:"original2",reviewRef:"original-review",reason:"derived"},
  {id:"v3",claim:"claim3",scope:"heat",action:"register",expected:null,statement:"Downstream claim",dependsOn:["v2"],evidenceRef:"original3",reviewRef:"original-review",reason:"derived"}
 ];
 const subscriptions=events.map(e=>({claim:e.claim,product:"AHA",item:e.id}));
 const binding={claim:"claim1",version:"v1",scope:"heat",reviewDigest:review.reviewDigest};
 const decision={action:"contest",id:"v4",reviewRef:"independent-decision",reviewerRef:"another-editor",reason:"Comparable counterevidence requires review",reviewDigest:review.reviewDigest};
 return {receiptContext,events,subscriptions,binding,decision,editorialApproval:true};
}
test("receipt review previews contested claim and transitive dependent knowledge",async t=>{
 const f=await revisionFixture(t),before=JSON.stringify(f.events),r=await previewCognitiveKnowledgeRevision(f);
 assert.equal(r.status,"revision_preview");assert.equal(r.event.action,"contest");
 assert.deepEqual(r.changes.map(x=>[x.claim,x.to.status]),[["claim1","contested"],["claim2","stale"],["claim3","stale"]]);
 assert.equal(r.notices.length,3);assert.equal(r.reopened.length,3);assert.equal(r.canonicalWrite,false);assert.equal(JSON.stringify(f.events),before);
 assert.deepEqual(await previewCognitiveKnowledgeRevision(f),r);
});
test("no decision yields review request without changing the ledger",async t=>{
 const f=await revisionFixture(t),r=await previewCognitiveKnowledgeRevision({...f,decision:undefined});
 assert.equal(r.status,"review_required");assert.deepEqual(r.notices,[]);assert.equal(r.event,undefined);
});
test("stale receipt digest, mismatched claim and same reviewer are refused",async t=>{
 const f=await revisionFixture(t);
 for(const patch of [{binding:{...f.binding,reviewDigest:"0".repeat(64)}},{binding:{...f.binding,version:"v2"}},{decision:{...f.decision,reviewerRef:f.receiptContext.review.reviewerRef}},{decision:{...f.decision,action:"withdraw"}},{editorialApproval:false}]){
  assert.equal((await previewCognitiveKnowledgeRevision({...f,...patch})).status,"blocked");
 }
});
test("support alone cannot contest or withdraw knowledge",async t=>{
 const f=await revisionFixture(t);
 const receiptContext={...f.receiptContext,review:{...f.receiptContext.review,assessments:[f.receiptContext.assessment(0,"supports")]}};
 const review=await reviewCognitiveReceipts(receiptContext);
 const r=await previewCognitiveKnowledgeRevision({...f,receiptContext,binding:{...f.binding,reviewDigest:review.reviewDigest},decision:{...f.decision,reviewDigest:review.reviewDigest}});
 assert.equal(r.reason,"comparable_counterevidence_required");
});
test("revoked source prevents even a previously prepared impact preview",async t=>{
 const f=await revisionFixture(t),c=f.receiptContext.context;
 const receiptContext={...f.receiptContext,context:{...c,documents:c.documents.map(d=>({...d,public_research_approved:false}))}};
 assert.equal((await previewCognitiveKnowledgeRevision({...f,receiptContext})).reason,"current_receipt_review_required");
});

import {createResearchRegister} from "../server/ahaResearchRegister.js";
import {previewResearchContinuation,commitResearchContinuation} from "../server/ahaResearchCognitiveContinuation.js";
async function continuationFixture(t){
 const f=await revisionFixture(t),dir=await mkdtemp(join(tmpdir(),"aha-continuation-"));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const file=join(dir,"register.json"),register=createResearchRegister(file);
 for(const event of f.events)assert.equal((await register.appendReviewedEvent(event,(await register.snapshot()).revision)).status,"appended");
 assert.equal((await register.setSubscriptions(f.subscriptions,(await register.snapshot()).revision)).status,"updated");
 assert.equal((await register.registerGap({id:"existing",claim:"claim2",scope:"heat",question:"Existing question",products:["AHA"]})).status,"registered");
 const followups=[{claim:"claim1",scope:"heat",version:"v4",question:"Reassess disputed claim",products:["AHA"]},{claim:"claim3",scope:"heat",version:"v3",question:"Reassess downstream conclusion",products:["AHA"]}];
 return {file,register,context:{receiptContext:f.receiptContext,binding:f.binding,decision:f.decision,editorialApproval:true,followups}};
}
test("reviewed contest and missing followups persist atomically in existing register",async t=>{
 const f=await continuationFixture(t),p=await previewResearchContinuation({...f.context,register:f.register});
 assert.equal(p.status,"awaiting_local_commit_review");assert.equal((await f.register.snapshot()).events.length,3);
 const result=await commitResearchContinuation({register:f.register,readCurrent:async()=>f.context,approval:p,localCommitApproved:true});
 assert.equal(result.status,"appended");assert.equal(result.registered.length,2);assert.equal(result.notices.length,3);
 const s=await createResearchRegister(f.file).snapshot();
 assert.equal(s.events.length,4);assert.equal(s.gaps.length,3);assert.equal(s.revision,p.revision+1);
 assert.ok(s.gaps.every(g=>g.status==="open"));assert.equal(s.gaps.find(g=>g.id==="existing").question,"Existing question");
 assert.equal(s.projection.heads.find(h=>h.claim==="claim3").status,"stale");
 assert.equal((await commitResearchContinuation({register:f.register,readCurrent:async()=>f.context,approval:p,localCommitApproved:true})).status,"blocked");
 assert.equal((await f.register.snapshot()).events.length,4);
});
test("incomplete and unrelated followups do not commit any ledger changes",async t=>{
 const f=await continuationFixture(t),before=await f.register.snapshot();
 for(const followups of [[],f.context.followups.slice(0,1),[...f.context.followups,{claim:"unrelated",scope:"heat",version:"v9",question:"Other",products:["AHA"]}]]){
  const r=await previewResearchContinuation({...f.context,register:f.register,followups});assert.equal(r.reason,"explicit_followups_required");
 }
 assert.deepEqual(await f.register.snapshot(),before);
});
test("explicit approval and current register revision are required",async t=>{
 const f=await continuationFixture(t),p=await previewResearchContinuation({...f.context,register:f.register});
 assert.equal((await commitResearchContinuation({register:f.register,readCurrent:async()=>f.context,approval:p})).status,"blocked");
 await f.register.registerGap({id:"unrelated",claim:"unrelated",scope:"other",question:"Other question",products:["AHA"]});
 assert.equal((await commitResearchContinuation({register:f.register,readCurrent:async()=>f.context,approval:p,localCommitApproved:true})).reason,"continuation_approval_mismatch");
 assert.equal((await f.register.snapshot()).events.length,3);
});
test("changed receipt permission before commit prevents durable revision",async t=>{
 const f=await continuationFixture(t),p=await previewResearchContinuation({...f.context,register:f.register});let calls=0;
 const receiptContext=f.context.receiptContext;
 const r=await commitResearchContinuation({register:f.register,approval:p,localCommitApproved:true,readCurrent:async()=>{
  if(++calls===1)return f.context;
  return {...f.context,receiptContext:{...receiptContext,context:{...receiptContext.context,documents:receiptContext.context.documents.map(d=>({...d,public_research_approved:false}))}}};
 }});
 assert.equal(r.reason,"continuation_context_changed");assert.equal((await f.register.snapshot()).events.length,3);
});
test("register rejects incomplete followup transaction and stale revision without partial append",async t=>{
 const f=await continuationFixture(t),p=await previewResearchContinuation({...f.context,register:f.register});
 assert.equal((await f.register.appendReviewedContestWithFollowups(p.event,p.followups.slice(0,1),p.revision)).status,"followup_coverage_mismatch");
 assert.equal((await f.register.appendReviewedContestWithFollowups(p.event,p.followups,p.revision-1)).status,"conflict");
 assert.equal((await f.register.snapshot()).events.length,3);
});

import {previewPublicResearchCollection,runPublicResearchCollection} from "../server/ahaResearchPublicCollection.js";
async function publicCollectionFixture(t){
 const context=await planFixture(),p=planCognitiveResearchPortfolio(context),directory=await mkdtemp(join(tmpdir(),"aha-public-collection-"));
 t.after(()=>rm(directory,{recursive:true,force:true}));
 const input={context,researchId:p.bindings[0].researchId,optionId:p.portfolio.plan.selected[0].id,sourcePlan:["epa-adapting-heat"],reviewRef:"synthetic-source-plan"};
 const preview=previewPublicResearchCollection(input);
 assert.equal(preview.status,"awaiting_collection_review");
 return {input,directory,approval:{...preview.preview,executionReviewRef:"synthetic-execution"}};
}
test("selected non-RFC public source archives once through existing journal and replays",async t=>{
 const f=await publicCollectionFixture(t);let calls=0;
 const args={...f,readCurrent:async()=>f.input,networkApproved:true,fetcher:async(url,opts)=>{
  calls++;assert.equal(url,"https://www.epa.gov/heatislands/adapting-heat");assert.equal(opts.redirect,"error");assert.equal(opts.credentials,"omit");
  return new Response("<html><main><p>Synthetic public research fixture only.</p></main></html>",{headers:{"content-type":"text/html"}});
 }};
 const a=await runPublicResearchCollection(args),b=await runPublicResearchCollection(args);
 assert.equal(a.status,"awaiting_factual_review");assert.equal(a.receipts.length,1);assert.equal(a.sourceRequests,1);assert.equal(b.sourceRequests,0);assert.deepEqual(b.receipts,a.receipts);assert.equal(calls,1);
 assert.equal(a.verifiedObservations,0);assert.equal(a.publicationAllowed,false);
});
test("unselected options, arbitrary URLs and missing approval cannot collect",async t=>{
 const f=await publicCollectionFixture(t);
 assert.equal(previewPublicResearchCollection({...f.input,optionId:"unknown"}).status,"blocked");
 assert.equal(previewPublicResearchCollection({...f.input,sourcePlan:["https://example.org/"]}).status,"blocked");
 assert.equal((await runPublicResearchCollection({...f,readCurrent:async()=>f.input,fetcher:()=>{throw Error("unexpected");}})).status,"blocked");
});
test("revocation before transport prevents source request and holds reservation",async t=>{
 const f=await publicCollectionFixture(t);let reads=0,calls=0;
 const result=await runPublicResearchCollection({...f,networkApproved:true,readCurrent:async()=>{
  if(++reads===1)return f.input;
  return {...f.input,context:{...f.input.context,documents:f.input.context.documents.map(d=>({...d,public_research_approved:false}))}};
 },fetcher:async()=>{calls++;throw Error("unexpected");}});
 assert.equal(result.status,"blocked");assert.equal(calls,0);
});
test("revocation during transport suppresses return without deleting archive",async t=>{
 const f=await publicCollectionFixture(t);let input=f.input;
 const result=await runPublicResearchCollection({...f,networkApproved:true,readCurrent:async()=>input,fetcher:async()=>{
  input={...f.input,context:{...f.input.context,documents:f.input.context.documents.map(d=>({...d,public_research_approved:false}))}};
  return new Response("<html><main><p>Synthetic archive only.</p></main></html>",{headers:{"content-type":"text/html"}});
 }});
 assert.equal(result.status,"blocked");assert.equal(result.sourceRequests,1);assert.deepEqual(result.receipts,[]);
});

import {previewResearchSourceDiscovery,runResearchSourceDiscovery} from "../server/ahaResearchSourceDiscovery.js";
async function discoveryFixture(t){
 const context=await planFixture(),p=planCognitiveResearchPortfolio(context),dir=await mkdtemp(join(tmpdir(),"aha-discovery-"));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const input={context,researchId:p.bindings[0].researchId,optionId:p.portfolio.plan.selected[0].id,query:"urban heat cooling older adults",limit:4,queryReviewRef:"synthetic-public-query",publicQueryApproved:true};
 const preview=previewResearchSourceDiscovery(input);
 assert.equal(preview.status,"awaiting_discovery_approval");
 return {input,filename:join(dir,"discovery.sqlite"),approval:{...preview.preview,executionReviewRef:"synthetic-execution"}};
}
const crossrefResponse=(url,items)=>{const r=new Response(JSON.stringify({status:"ok","message-type":"work-list",message:{items}}),{headers:{"content-type":"application/json"}});Object.defineProperty(r,"url",{value:url});return r;};
test("Crossref metadata discovery is bounded, deduplicated, and durable across replay",async t=>{
 const f=await discoveryFixture(t);let calls=0;
 const args={...f,readCurrent:async()=>f.input,networkApproved:true,fetcher:async(url,opts)=>{
  calls++;const u=new URL(url);assert.equal(u.origin,"https://api.crossref.org");assert.equal(u.pathname,"/works");
  assert.equal(u.searchParams.get("query.bibliographic"),f.input.query);assert.equal(u.searchParams.get("rows"),"4");assert.equal(opts.redirect,"error");assert.equal(opts.credentials,"omit");assert.equal(opts.body,undefined);
  return crossrefResponse(url,[{DOI:"10.1234/ABC",title:["Synthetic article"],publisher:"Synthetic publisher",type:"journal-article"},{DOI:"10.1234/abc",title:["Duplicate"]},{DOI:"https://example.org",title:["Invalid"]},{DOI:"10.1234/def",title:["Another synthetic article"]}]);
 }};
 const a=await runResearchSourceDiscovery(args),b=await runResearchSourceDiscovery(args);
 assert.equal(a.status,"awaiting_source_review");assert.equal(a.candidates.length,2);assert.equal(a.sourceRequests,1);assert.equal(b.sourceRequests,0);assert.equal(calls,1);assert.deepEqual(a.candidates,b.candidates);
 assert.equal(a.candidates[0].url,"https://doi.org/10.1234/abc");assert.ok(a.candidates.every(c=>!c.fullTextRetrieved&&!c.publicationAllowed));assert.equal(a.verifiedObservations,0);
 assert.ok(a.catalogCandidates.every(c=>!f.input.context.documents.some(d=>d.url===c.url)));
});
test("unapproved query, changed selection or excess budget cannot initiate search",async t=>{
 const f=await discoveryFixture(t);
 for(const patch of [{publicQueryApproved:false},{optionId:"missing"},{limit:5},{query:""}])assert.equal(previewResearchSourceDiscovery({...f.input,...patch}).status,"blocked");
 let calls=0;const a=await runResearchSourceDiscovery({...f,networkApproved:true,readCurrent:async()=>({...f.input,query:"changed"}),fetcher:async()=>{calls++;throw Error("unexpected");}});
 assert.equal(a.status,"blocked");assert.equal(calls,0);
});
test("revoked context before transport consumes no network request",async t=>{
 const f=await discoveryFixture(t);let reads=0,calls=0;
 const a=await runResearchSourceDiscovery({...f,networkApproved:true,readCurrent:async()=>++reads===1?f.input:{...f.input,publicQueryApproved:false},fetcher:async()=>{calls++;throw Error("unexpected");}});
 assert.equal(a.status,"blocked");assert.equal(calls,0);assert.equal(a.sourceRequests,0);
});
test("revocation during transport holds reservation and prevents replay",async t=>{
 const f=await discoveryFixture(t);let c=f.input,calls=0;
 const args={...f,networkApproved:true,readCurrent:async()=>c,fetcher:async url=>{calls++;c={...f.input,publicQueryApproved:false};return crossrefResponse(url,[{DOI:"10.1234/abc",title:["Synthetic"]}]);}};
 const a=await runResearchSourceDiscovery(args);assert.equal(a.status,"blocked");assert.deepEqual(a.candidates,[]);
 c=f.input;assert.equal((await runResearchSourceDiscovery(args)).reason,"discovery_reserved_or_held");assert.equal(calls,1);
});
test("invalid or oversized metadata is not silently retried",async t=>{
 const f=await discoveryFixture(t);let calls=0;
 const args={...f,networkApproved:true,readCurrent:async()=>f.input,fetcher:async url=>{calls++;const r=new Response("x".repeat(512001),{headers:{"content-type":"application/json"}});Object.defineProperty(r,"url",{value:url});return r;}};
 assert.equal((await runResearchSourceDiscovery(args)).status,"blocked");assert.equal((await runResearchSourceDiscovery(args)).reason,"discovery_reserved_or_held");assert.equal(calls,1);
});
test("missing network approval and transport never invoke provider",async t=>{
 const f=await discoveryFixture(t);let calls=0;
 const a=await runResearchSourceDiscovery({...f,readCurrent:async()=>f.input,fetcher:async()=>{calls++;throw Error("unexpected");}});
 assert.equal(a.status,"blocked");assert.equal(calls,0);
});

import {previewOpenFullText,runOpenFullText} from "../server/ahaResearchOpenFullText.js";
async function fulltextFixture(t,doi="10.1234/abc"){
 const d=await discoveryFixture(t);
 const discovered=await runResearchSourceDiscovery({...d,readCurrent:async()=>d.input,networkApproved:true,fetcher:async url=>crossrefResponse(url,[{DOI:doi,title:["Synthetic OA article"]}])});
 assert.equal(discovered.status,"awaiting_source_review");
 const input={discoveryContext:d.input,discoveryFilename:d.filename,candidateId:discovered.candidates[0].id,reviewRef:"synthetic-source-approval",editorialApproval:true};
 const p=previewOpenFullText(input);assert.equal(p.status,"awaiting_fulltext_approval");
 return {input,filename:d.filename+".fulltext",approval:{...p.preview,executionReviewRef:"synthetic-archive-approval"}};
}
const epmcResponse=(url,body,type)=>{const r=new Response(body,{headers:{"content-type":type}});Object.defineProperty(r,"url",{value:url});return r;};
const oaMetadata=JSON.stringify({resultList:{result:[{doi:"10.1234/abc",pmcid:"PMC123",isOpenAccess:"Y"}]}});
const jats=(license="https://creativecommons.org/licenses/by/4.0/",doi="10.1234/abc",pmc="123")=>'<article xmlns:xlink="http://www.w3.org/1999/xlink"><front><article-meta><article-id pub-id-type="doi">'+doi+'</article-id><article-id pub-id-type="pmc">'+pmc+'</article-id><permissions><license xlink:href="'+license+'"/></permissions></article-meta></front><body><p>Synthetic article body only.</p></body></article>';
test("open access lookup and XML archive replay without refetch or publication",async t=>{
 const f=await fulltextFixture(t);let calls=0;
 const args={...f,readCurrent:async()=>f.input,networkApproved:true,fetcher:async(url,opts)=>{
  calls++;const u=new URL(url);assert.equal(u.origin,"https://www.ebi.ac.uk");assert.equal(opts.redirect,"error");assert.equal(opts.credentials,"omit");
  if(calls===1){assert.equal(u.searchParams.get("query"),'DOI:"10.1234/abc"');return epmcResponse(url,oaMetadata,"application/json");}
  assert.equal(u.pathname,"/europepmc/webservices/rest/PMC123/fullTextXML");return epmcResponse(url,jats(),"application/xml");
 }};
 const a=await runOpenFullText(args),b=await runOpenFullText(args);
 assert.equal(a.status,"awaiting_factual_review");assert.equal(a.receipt.license,"CC-BY-4.0");assert.equal(a.sourceRequests,2);assert.equal(b.sourceRequests,0);assert.equal(calls,2);
 assert.deepEqual(a.receipt,b.receipt);assert.equal(a.verifiedObservations,0);assert.equal(a.publicationAllowed,false);
});
test("unapproved candidate cannot initiate fulltext retrieval",async t=>{
 const f=await fulltextFixture(t);
 assert.equal(previewOpenFullText({...f.input,candidateId:"missing"}).status,"blocked");
 assert.equal(previewOpenFullText({...f.input,editorialApproval:false}).status,"blocked");
 let calls=0;const a=await runOpenFullText({...f,readCurrent:async()=>f.input,fetcher:async()=>{calls++;throw Error("unexpected");}});
 assert.equal(a.status,"blocked");assert.equal(calls,0);
});
test("closed or ambiguous access prevents XML request",async t=>{
 const f=await fulltextFixture(t);let calls=0;
 const a=await runOpenFullText({...f,readCurrent:async()=>f.input,networkApproved:true,fetcher:async url=>{
  calls++;return epmcResponse(url,JSON.stringify({resultList:{result:[{doi:"10.1234/abc",pmcid:"PMC123",isOpenAccess:"N"}]}}),"application/json");
 }});
 assert.equal(a.status,"blocked");assert.equal(calls,1);assert.equal(a.receipt,null);
});
test("mismatched article identity, restricted license and unsafe XML are refused",async t=>{
 for(const xml of [jats("https://creativecommons.org/licenses/by-nc/4.0/"),jats(undefined,"10.1234/other"),jats(undefined,undefined,"999"),'<!DOCTYPE article [<!ENTITY a "bad">]>'+jats()]){
  const f=await fulltextFixture(t);let calls=0;
  const args={...f,readCurrent:async()=>f.input,networkApproved:true,fetcher:async url=>++calls===1?epmcResponse(url,oaMetadata,"application/json"):epmcResponse(url,xml,"text/xml")};
  assert.equal((await runOpenFullText(args)).status,"blocked");assert.equal((await runOpenFullText(args)).reason,"fulltext_reserved_held_or_approval_changed");assert.equal(calls,2);
 }
});
test("revocation after lookup prevents XML request",async t=>{
 const f=await fulltextFixture(t);let c=f.input,calls=0;
 const a=await runOpenFullText({...f,readCurrent:async()=>c,networkApproved:true,fetcher:async url=>{calls++;c={...f.input,editorialApproval:false};return epmcResponse(url,oaMetadata,"application/json");}});
 assert.equal(a.status,"blocked");assert.equal(calls,1);
});

import {readOpenFullTextBlocks} from "../server/ahaResearchOpenFullText.js";
import {reviewOpenFullText} from "../server/ahaResearchFullTextReview.js";
import {DatabaseSync} from "node:sqlite";
async function fulltextReviewFixture(t,doi="10.1234/abc",pmc="123"){
 const f=await fulltextFixture(t,doi);let calls=0;
 const xml=jats(undefined,doi,pmc).replace("<p>Synthetic article body only.</p>","<sec><title>Results</title><p>Synthetic article body only.</p><fig><caption><p>Excluded figure caption evidence.</p></caption></fig></sec>");
 const meta=JSON.stringify({resultList:{result:[{doi,pmcid:"PMC"+pmc,isOpenAccess:"Y"}]}});
 const a=await runOpenFullText({...f,readCurrent:async()=>f.input,networkApproved:true,fetcher:async url=>++calls===1?epmcResponse(url,meta,"application/json"):epmcResponse(url,xml,"application/xml")});
 assert.equal(a.status,"awaiting_factual_review");
 const archiveContext={context:f.input,approval:f.approval,filename:f.filename},b=readOpenFullTextBlocks({...archiveContext,editorialApproval:true});
 assert.equal(b.status,"archive_blocks_ready");
 const scope={population:"older residents",setting:"urban heat",outcome:"exposure",period:"heat waves",condition:"cooling measures"};
 const block=b.blocks[0];
 const review={claim:proposal.claim,requestDigest:b.requestDigest,archiveDigest:b.archiveDigest,sourceSha256:b.receipt.sha256,scope,minimumStrength:"causal",reviewerRef:"synthetic-editor",assessment:{relation:"contradicts",reason:"Synthetic classification only.",scope,strength:"causal",locators:[{blockId:block.id,blockSha256:block.sha256,offset:0,length:block.text.length,quote:block.text}]}};
 return {kind:"open-fulltext",archiveContext,review,editorialApproval:true,blocks:b.blocks,filename:f.filename};
}
test("JATS review returns exact body anchors through existing premise register",async t=>{
 const f=await fulltextReviewFixture(t),r=reviewOpenFullText(f);
 assert.equal(f.blocks.length,1);assert.deepEqual(f.blocks[0].section,["Results"]);
 assert.equal(r.status,"reviewed_pending_independent_decision");assert.equal(r.disposition,"counterevidence_requires_review");
 assert.equal(r.matrix[0].locators[0].quote,"Synthetic article body only.");assert.equal(r.verifiedObservations,0);assert.equal(r.publicationAllowed,false);
 assert.deepEqual(reviewOpenFullText(f),r);
});
test("weak counterevidence, unknown scope and noncoverage do not imply contradiction",async t=>{
 const f=await fulltextReviewFixture(t);
 for(const assessment of [{...f.review.assessment,strength:"observation"},{...f.review.assessment,scope:{...f.review.scope,period:null}},{...f.review.assessment,relation:"not_addressed",locators:[],strength:null}]){
  const r=reviewOpenFullText({...f,review:{...f.review,assessment}});assert.equal(r.disposition,"evidence_not_established");
 }
});
test("fabricated quote and changed approval or bytes cannot produce review",async t=>{
 const f=await fulltextReviewFixture(t);
 const locators=f.review.assessment.locators.map(l=>({...l,quote:"Invented text."}));
 assert.equal(reviewOpenFullText({...f,review:{...f.review,assessment:{...f.review.assessment,locators}}}).status,"blocked");
 assert.equal(reviewOpenFullText({...f,editorialApproval:false}).status,"blocked");
 const db=new DatabaseSync(f.filename);try{db.prepare("UPDATE aha_fulltext_v1 SET raw=?").run(Buffer.from("tampered"));}finally{db.close();}
 assert.equal(reviewOpenFullText(f).status,"blocked");
});
test("fulltext counterevidence previews existing knowledge revision with separate review",async t=>{
 const receiptContext=await fulltextReviewFixture(t),r=reviewOpenFullText(receiptContext);
 const events=[{id:"oa-v1",claim:"oa-claim",scope:"heat",action:"register",expected:null,statement:r.claim,dependsOn:[],evidenceRef:"original",reviewRef:"original-review",reason:"fixture"}];
 const binding={claim:"oa-claim",version:"oa-v1",scope:"heat",reviewDigest:r.reviewDigest};
 const decision={id:"oa-v2",action:"contest",reviewDigest:r.reviewDigest,reviewRef:"synthetic-independent",reviewerRef:"another-reviewer",reason:"Synthetic counterevidence requires review"};
 const out=await previewCognitiveKnowledgeRevision({receiptContext,events,binding,decision,editorialApproval:true});
 assert.equal(out.status,"revision_preview");assert.equal(out.changes[0].to.status,"contested");assert.equal(out.canonicalWrite,false);
 assert.equal(events.length,1);
});

import {previewResearchLibraryEntry,commitResearchLibraryEntry,searchResearchLibrary} from "../server/ahaResearchLibrary.js";
async function libraryFixture(t){
 const receiptContext=await fulltextReviewFixture(t),input={receiptContext,reviewRef:"synthetic-library-review",editorialApproval:true},filename=receiptContext.filename+".library";
 const p=previewResearchLibraryEntry(input);assert.equal(p.status,"awaiting_library_commit");
 return {input,filename,approval:p};
}
test("reviewed article and evidence index persist once without duplicating full text",async t=>{
 const f=await libraryFixture(t),args={...f,readCurrent:async()=>f.input,localCommitApproved:true};
 const a=await commitResearchLibraryEntry(args),b=await commitResearchLibraryEntry(args);
 assert.equal(a.status,"registered");assert.equal(b.status,"already_registered");assert.equal(a.versionId,b.versionId);
 const out=searchResearchLibrary({filename:f.filename,doi:"10.1234/abc",localReadApproved:true});
 assert.equal(out.matches.length,1);assert.equal(out.matches[0].currentAuthorization,"not-revalidated");assert.equal(out.matches[0].reuse,"requires-new-review");
 assert.equal(out.matches[0].evidence.locators[0].quote,undefined);assert.equal(out.matches[0].evidence.locators[0].quoteSha256.length,64);
 assert.equal(out.verifiedObservations,0);
});
test("independent editorial assessment remains a separate immutable review of same article",async t=>{
 const f=await libraryFixture(t);
 assert.equal((await commitResearchLibraryEntry({...f,readCurrent:async()=>f.input,localCommitApproved:true})).status,"registered");
 const c=f.input.receiptContext;
 const input={...f.input,receiptContext:{...c,review:{...c.review,reviewerRef:"second-curator",assessment:{...c.review.assessment,relation:"supports"}}}};
 const approval=previewResearchLibraryEntry(input);
 assert.equal((await commitResearchLibraryEntry({...f,approval,readCurrent:async()=>input,localCommitApproved:true})).status,"registered");
 const r=searchResearchLibrary({filename:f.filename,doi:"10.1234/abc",localReadApproved:true});
 assert.equal(r.matches.length,2);assert.equal(new Set(r.matches.map(m=>m.article.versionId)).size,1);
 assert.deepEqual(new Set(r.matches.map(m=>m.evidence.disposition)),new Set(["support_requires_review","counterevidence_requires_review"]));
});
test("library commit rejects stale approval and revocation, leaves previous history untouched",async t=>{
 const f=await libraryFixture(t);let reads=0;
 const r=await commitResearchLibraryEntry({...f,localCommitApproved:true,readCurrent:async()=>++reads===1?f.input:{...f.input,editorialApproval:false}});
 assert.equal(r.reason,"library_context_changed");
 assert.equal((await commitResearchLibraryEntry({...f,readCurrent:async()=>f.input})).status,"blocked");
 assert.equal((await commitResearchLibraryEntry({...f,localCommitApproved:true,readCurrent:async()=>({...f.input,reviewRef:"different"})})).reason,"library_approval_mismatch");
});
test("library requires explicit filtered search and never treats old review as current",async t=>{
 const f=await libraryFixture(t);
 await commitResearchLibraryEntry({...f,readCurrent:async()=>f.input,localCommitApproved:true});
 assert.equal(searchResearchLibrary({filename:f.filename,localReadApproved:true}).status,"blocked");
 assert.equal(searchResearchLibrary({filename:f.filename,doi:"10.1234/abc"}).status,"blocked");
 assert.equal(searchResearchLibrary({filename:f.filename,claim:"different",localReadApproved:true}).matches.length,0);
 assert.equal(searchResearchLibrary({filename:f.filename,requestDigest:f.approval.evidence.requestDigest,localReadApproved:true}).matches.length,1);
});

import {previewResearchSynthesis} from "../server/ahaResearchSynthesis.js";
async function synthesisFixture(t,{sameArticle=false}={}){
 const a=await fulltextReviewFixture(t),b=sameArticle?a:await fulltextReviewFixture(t,"10.1234/def","456");
 const second={...b,review:{...b.review,reviewerRef:"second-curator",assessment:{...b.review.assessment,relation:"supports"}}};
 const filename=a.filename+".synthesis-library";
 for(const receiptContext of [a,second]){
  const input={receiptContext,reviewRef:"synthetic-library-review",editorialApproval:true},approval=previewResearchLibraryEntry(input);
  assert.equal((await commitResearchLibraryEntry({filename,readCurrent:async()=>input,approval,localCommitApproved:true})).status,"registered");
 }
 return {filename,receiptContexts:[a,second],reviewRef:"synthetic-synthesis-review",editorialApproval:true};
}
test("synthesis compares revalidated distinct articles, not counts of independent studies",async t=>{
 const f=await synthesisFixture(t),r=previewResearchSynthesis(f);
 assert.equal(r.status,"synthesis_pending_independent_review");assert.equal(r.disposition,"contested");
 assert.deepEqual(r.counts,{reviews:2,articles:2,support:1,counter:1,disagreements:0});
 assert.equal(r.audit.pairs[0].status,"unresolved");assert.equal(r.audit.documentedDisjointCount,0);
 assert.equal(r.statisticalIndependence,"not-established");assert.equal(r.verifiedObservations,0);
 assert.equal(previewResearchSynthesis({...f,receiptContexts:[...f.receiptContexts].reverse()}).synthesisDigest,r.synthesisDigest);
});
test("shared study root is counted once by existing lineage audit",async t=>{
 const f=await synthesisFixture(t),r=previewResearchSynthesis(f);
 const records=[{claim:r.claimId,id:"study-root",kind:"primary",parents:[],risks:[],lineageComplete:true,risksComplete:true,evidence:"synthetic-root"},...r.articles.map(a=>({claim:r.claimId,id:a.articleId,kind:"derived",parents:["study-root"],risks:[],lineageComplete:true,risksComplete:true,evidence:"synthetic-lineage"}))];
 const s=previewResearchSynthesis({...f,lineageRecords:records});
 assert.equal(s.audit.pairs[0].status,"shared-lineage");assert.equal(s.audit.documentedDisjointCount,1);assert.deepEqual(s.audit.knownRootIds,["study-root"]);assert.equal(s.statisticalIndependence,"not-established");
});
test("different reviews of same article are not counted as two independent articles",async t=>{
 const f=await synthesisFixture(t,{sameArticle:true}),r=previewResearchSynthesis(f);
 assert.equal(r.counts.articles,1);assert.equal(r.counts.reviews,2);assert.equal(r.counts.disagreements,1);assert.equal(r.counts.support,0);assert.equal(r.counts.counter,0);assert.equal(r.disposition,"article_review_conflict_requires_review");
});
test("missing library registration, revoked permission and duplicate review block synthesis",async t=>{
 const f=await synthesisFixture(t),[a,b]=f.receiptContexts;
 assert.equal(previewResearchSynthesis({...f,receiptContexts:[a,a]}).reason,"duplicate_review");
 assert.equal(previewResearchSynthesis({...f,receiptContexts:[a,{...b,editorialApproval:false}]}).reason,"current_article_reviews_required");
 assert.equal(previewResearchSynthesis({...f,receiptContexts:[a,{...b,review:{...b.review,reviewerRef:"unregistered"}}]}).reason,"review_not_in_library");
 assert.equal(previewResearchSynthesis({...f,editorialApproval:false}).status,"blocked");
});

import {previewResearchMap,stageResearchMapFollowups} from "../server/ahaResearchMap.js";
async function mapFixture(t,{multiple=false}={}){
 const synthesisContext=await synthesisFixture(t);
 const one={synthesisContext,domains:["urban planning"],products:["AHA"],domainReviewRef:"synthetic-domain-review",followupQuestion:"Reassess conflicting cooling evidence"};
 const cases=[one];
 if(multiple){
  const receiptContexts=synthesisContext.receiptContexts.map(c=>{
   const scope={...c.review.scope,setting:"different synthetic setting"};
   return {...c,review:{...c.review,scope,assessment:{...c.review.assessment,scope}}};
  });
  for(const receiptContext of receiptContexts){
   const input={receiptContext,reviewRef:"synthetic-library-review",editorialApproval:true},approval=previewResearchLibraryEntry(input);
   assert.equal((await commitResearchLibraryEntry({filename:synthesisContext.filename,readCurrent:async()=>input,approval,localCommitApproved:true})).status,"registered");
  }
  cases.push({...one,synthesisContext:{...synthesisContext,receiptContexts},domains:["public health"],followupQuestion:"Reassess scope of public health evidence"});
 }
 return {cases,asOf:"2026-12-15",editorialApproval:true};
}
test("research map projects verified current review links without canonical graph write",async t=>{
 const f=await mapFixture(t),r=previewResearchMap(f);
 assert.equal(r.status,"research_map_ready_for_review");assert.equal(r.counts.hypotheses,1);assert.equal(r.counts.articles,2);assert.equal(r.counts.followups,1);
 assert.equal(r.graph.nodes.filter(n=>n.nodeType==="research_review").length,2);
 assert.ok(r.graph.edges.some(e=>e.relationType==="curated_counterevidence"));
 assert.ok(r.graph.nodes.every(n=>n.truth_status==="not_evaluated"));
 assert.equal(r.graphWrite,false);assert.equal(r.verifiedObservations,0);
});
test("shared publications across explicitly different scopes are investigation candidates only",async t=>{
 const f=await mapFixture(t,{multiple:true}),r=previewResearchMap(f);
 assert.equal(r.status,"research_map_ready_for_review");assert.equal(r.counts.hypotheses,2);assert.equal(r.counts.articles,2);assert.equal(r.counts.crossDomainCandidates,2);
 assert.ok(r.sharedPublications.every(p=>p.transferability==="not-evaluated"));
 assert.equal(previewResearchMap({...f,cases:[...f.cases].reverse()}).mapDigest,r.mapDigest);
});
test("duplicate scope and revoked source review cannot produce map",async t=>{
 const f=await mapFixture(t),c=f.cases[0];
 assert.equal(previewResearchMap({...f,cases:[c,c]}).reason,"duplicate_research_scope");
 const synthesisContext={...c.synthesisContext,receiptContexts:c.synthesisContext.receiptContexts.map(x=>({...x,editorialApproval:false}))};
 assert.equal(previewResearchMap({...f,cases:[{...c,synthesisContext}]}).reason,"current_synthesis_required");
 assert.equal(previewResearchMap({...f,editorialApproval:false}).status,"blocked");
});
test("explicit map gap staging uses existing durable register and is idempotent",async t=>{
 const f=await mapFixture(t),p=previewResearchMap(f),dir=await mkdtemp(join(tmpdir(),"aha-map-register-"));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const register=createResearchRegister(join(dir,"register.json")),approval={mapDigest:p.mapDigest,gapIds:[p.scan.gaps[0].id]};
 const args={register,readCurrent:async()=>f,approval,editorialApproval:true};
 assert.equal((await stageResearchMapFollowups(args)).results[0].status,"registered");
 assert.equal((await stageResearchMapFollowups(args)).results[0].status,"existing");
 assert.equal((await register.snapshot()).gaps.length,1);assert.equal((await register.snapshot()).sessions.length,0);
 const changed={...f,cases:f.cases.map(c=>({...c,followupQuestion:"Changed question"}))};
 assert.equal((await stageResearchMapFollowups({...args,readCurrent:async()=>changed})).reason,"map_approval_mismatch");
});

import {exportResearchMap} from "../server/ahaResearchMap.js";
test("browser export is derived from actual revalidated map and omits review payloads",async t=>{
 const input=await mapFixture(t),p=previewResearchMap(input),x=exportResearchMap(input);
 assert.equal(x.schema,"aha_research_map_export_v1");assert.equal(x.mapDigest,p.mapDigest);assert.equal(x.nodes.length,p.graph.nodes.length);
 assert.ok(x.nodes.every(n=>Object.keys(n).sort().join(",")==="id,label,nodeType,revision"));assert.ok(x.edges.every(e=>Object.keys(e).sort().join(",")==="from,id,relationType,to"));
 assert.equal(exportResearchMap({...input,editorialApproval:false}).status,"blocked");
});

import {previewResearchCycle,runResearchCycleRound,setResearchCyclePaused,inspectResearchCycle} from "../server/ahaResearchCycleRunner.js";
async function cycleFixture(t,{maxRequests=2}={}){
 const a=await discoveryFixture(t),b=await discoveryFixture(t);
 // Explicit distinct search terms, same reviewed scientific question.
 b.input={...b.input,query:"cooling interventions exposure"};
 const v=previewResearchSourceDiscovery(b.input);b.approval={...v.preview,executionReviewRef:"synthetic-execution"};
 const jobs=[a,b].map(f=>({kind:"discovery",approvalDigest:f.approval.approvalDigest,executionReviewRef:f.approval.executionReviewRef,filename:f.filename}));
 const plan={jobs,maxRequests,reviewRef:"synthetic-cycle-approval",editorialApproval:true},p=previewResearchCycle(plan);
 assert.equal(p.status,"awaiting_cycle_approval");
 const contexts=new Map(p.jobs.map((j,i)=>[j.jobId,[a,b][i].input]));
 return {filename:a.filename+".cycle",plan,approvalDigest:p.approvalDigest,operatorApproved:true,readCurrent:async job=>contexts.get(job),contexts,jobIds:p.jobs.map(j=>j.jobId)};
}
test("cycle persists request budget across separate rounds without repeating completed jobs",async t=>{
 const f=await cycleFixture(t);let calls=0;
 const args={...f,maxJobs:1,fetcher:async url=>{calls++;return crossrefResponse(url,[{DOI:"10.1234/abc",title:["Synthetic"]}]);}};
 const a=await runResearchCycleRound(args),b=await runResearchCycleRound(args),c=await runResearchCycleRound(args);
 assert.equal(a.processed,1);assert.equal(b.processed,1);assert.equal(c.processed,0);assert.equal(calls,2);
 assert.deepEqual(c.budget,{limit:2,charged:2,reserved:0,available:0});assert.ok(c.attempts.every(x=>x.state==="completed"));assert.equal(c.publicationAllowed,false);
});
test("cycle budget prevents starting a second job",async t=>{
 const f=await cycleFixture(t,{maxRequests:1});let calls=0;
 const a=await runResearchCycleRound({...f,fetcher:async url=>{calls++;return crossrefResponse(url,[]);}});
 assert.equal(a.attempts.length,1);assert.equal(a.budget.available,0);assert.equal(calls,1);
});
test("pause persists across rounds and explicit resume preserves prior work",async t=>{
 const f=await cycleFixture(t);let calls=0;
 const args={...f,maxJobs:1,fetcher:async url=>{calls++;return crossrefResponse(url,[]);}};
 await runResearchCycleRound(args);
 assert.equal(setResearchCyclePaused({...f,paused:true}).status,"paused");
 assert.equal((await runResearchCycleRound(args)).processed,0);
 assert.equal(inspectResearchCycle(f).status,"paused");assert.equal(calls,1);
 assert.equal(setResearchCyclePaused({...f,paused:false}).status,"ready");
 assert.equal((await runResearchCycleRound(args)).processed,1);assert.equal(calls,2);
});
test("pause during transport suppresses return and holds conservative request charge",async t=>{
 const f=await cycleFixture(t);let calls=0;
 const a=await runResearchCycleRound({...f,fetcher:async url=>{calls++;setResearchCyclePaused({...f,paused:true});return crossrefResponse(url,[]);}});
 assert.equal(a.status,"paused");assert.equal(a.attempts[0].state,"held");assert.equal(a.budget.charged,1);assert.equal(calls,1);
 setResearchCyclePaused({...f,paused:false});
 const b=await runResearchCycleRound({...f,fetcher:async url=>{calls++;return crossrefResponse(url,[]);}});
 assert.equal(b.attempts.length,2);assert.equal(calls,2);
});
test("an interrupted reservation stops further rounds without blind retry",async t=>{
 const f=await cycleFixture(t);
 const args={...f,maxJobs:1,fetcher:async url=>crossrefResponse(url,[])};
 await runResearchCycleRound(args);
 const db=new DatabaseSync(f.filename);try{db.prepare("UPDATE aha_cycle_attempt_v1 SET state='reserved'").run();}finally{db.close();}
 let calls=0;const out=await runResearchCycleRound({...args,fetcher:async()=>{calls++;throw Error("unexpected");}});
 assert.equal(out.status,"in_progress_or_interrupted");assert.equal(out.processed,0);assert.equal(out.budget.reserved,1);assert.equal(calls,0);
});
test("stale context and edited approved plan never start a provider call",async t=>{
 const f=await cycleFixture(t);let calls=0;
 const fetcher=async()=>{calls++;throw Error("unexpected");};
 assert.equal((await runResearchCycleRound({...f,plan:{...f.plan,maxRequests:10},fetcher})).status,"blocked");
 assert.equal((await runResearchCycleRound({...f,readCurrent:async job=>({...f.contexts.get(job),publicQueryApproved:false}),fetcher})).status,"blocked");
 assert.equal(calls,0);
});

import {previewResearchSchedule,tickResearchSchedule,inspectResearchSchedule,setResearchSchedulePaused} from "../server/ahaResearchSchedule.js";
async function scheduleFixture(t){
 const f=await cycleFixture(t),schedule={cycleFilename:f.filename,plan:f.plan,cycleApprovalDigest:f.approvalDigest,intervalMinutes:30,maxJobs:1,reviewRef:"synthetic-schedule",editorialApproval:true};
 const p=previewResearchSchedule(schedule);assert.equal(p.status,"awaiting_schedule_approval");
 return {filename:f.filename+".schedule",schedule,approvalDigest:p.approvalDigest,operatorApproved:true,networkApproved:true,readCurrent:f.readCurrent,now:1000000};
}
test("scheduled rounds survive restart and run only when due",async t=>{
 const f=await scheduleFixture(t);let calls=0;const args={...f,fetcher:async url=>{calls++;return crossrefResponse(url,[]);}};
 const a=await tickResearchSchedule(args);assert.equal(a.status,"ready");assert.equal(a.rounds,1);assert.equal(a.nextDue,f.now+1800000);
 assert.equal((await tickResearchSchedule({...args,now:f.now+1799999})).status,"not_due");
 const b=await tickResearchSchedule({...args,now:a.nextDue});assert.equal(b.status,"finished");assert.equal(b.rounds,2);assert.equal(b.lastResult.completed,2);
 assert.equal((await tickResearchSchedule({...args,now:a.nextDue+1800000})).status,"finished");assert.equal(calls,2);
 assert.equal(inspectResearchSchedule(f).status,"finished");
});
test("schedule pauses before first round and resumes only by explicit operator action",async t=>{
 const f=await scheduleFixture(t);let calls=0;const args={...f,fetcher:async url=>{calls++;return crossrefResponse(url,[]);}};
 assert.equal(setResearchSchedulePaused({...f,paused:true}).status,"paused");
 assert.equal((await tickResearchSchedule(args)).status,"paused");assert.equal(calls,0);
 assert.equal(setResearchSchedulePaused({...f,paused:false}).status,"ready");
 assert.equal((await tickResearchSchedule(args)).rounds,1);assert.equal(calls,1);
});
test("held provider result stops later scheduled rounds",async t=>{
 const f=await scheduleFixture(t);let calls=0;
 const args={...f,fetcher:async()=>{calls++;throw Error("synthetic failure");}};
 const a=await tickResearchSchedule(args);assert.equal(a.status,"review_required");assert.equal(a.lastResult.held,1);
 assert.equal((await tickResearchSchedule({...args,now:f.now+3600000})).status,"review_required");assert.equal(calls,1);
 assert.equal(setResearchSchedulePaused({...f,paused:false}).reason,"schedule_reconciliation_required");
});
test("overlapping ticks are blocked by durable reservation",async t=>{
 const f=await scheduleFixture(t);let calls=0,unblock,entered;
 const gate=new Promise(ok=>unblock=ok),started=new Promise(ok=>entered=ok);
 const args={...f,fetcher:async url=>{calls++;entered();await gate;return crossrefResponse(url,[]);}};
 const a=tickResearchSchedule(args);await started;
 try{assert.equal((await tickResearchSchedule(args)).status,"in_progress_or_interrupted");assert.equal(calls,1);}finally{unblock();await a;}
});
test("schedule rejects edited approval and missing network authorization",async t=>{
 const f=await scheduleFixture(t);let calls=0;const args={...f,fetcher:async()=>{calls++;throw Error("unexpected");}};
 assert.equal((await tickResearchSchedule({...args,schedule:{...f.schedule,intervalMinutes:5}})).status,"blocked");
 assert.equal((await tickResearchSchedule({...args,networkApproved:false})).status,"blocked");assert.equal(calls,0);
});

import {exportResearchOperation} from "../server/ahaResearchSchedule.js";
test("status export contains actual durable round history and bounded budget only",async t=>{
 const f=await scheduleFixture(t),args={...f,fetcher:async url=>crossrefResponse(url,[])};
 await tickResearchSchedule(args);await tickResearchSchedule({...args,now:f.now+1800000});
 const x=exportResearchOperation({...f,now:f.now+1800001});
 assert.equal(x.schema,"aha_research_operation_v1");assert.equal(x.status,"finished");assert.equal(x.rounds,2);assert.deepEqual(x.history.map(h=>h.round),[2,1]);assert.equal(x.lastResult.budget.charged,2);
 assert.ok(!JSON.stringify(x).includes(f.filename));assert.ok(!JSON.stringify(x).includes("synthetic-schedule"));
 assert.equal(exportResearchOperation({...f,operatorApproved:false}).status,"blocked");
});

import {previewNorwegianResearchText,reopenNorwegianResearchText} from "../server/ahaResearchNorwegianTranslation.js";
test("Norwegian display preserves original archive anchors and keeps translation separate",async t=>{
 const f=await fulltextReviewFixture(t),b=f.blocks[0],translation={language:"nb-NO",sourceSha256:f.review.sourceSha256,archiveDigest:f.review.archiveDigest,translatorRef:"synthetic-translator",reviewerRef:"synthetic-language-review",reviewed:true,blocks:[{blockId:b.id,blockSha256:b.sha256,norwegianText:"Kun syntetisk artikkeltekst.",norwegianSection:["Resultater"]}]};
 const args={archiveContext:f.archiveContext,translation,editorialApproval:true},p=previewNorwegianResearchText(args);
 assert.equal(p.status,"norwegian_display_ready");assert.equal(p.display[0].displayText,"Kun syntetisk artikkeltekst.");assert.equal(p.display[0].originalText,b.text);assert.equal(p.display[0].quoteAuthority,"original-only");assert.equal(p.coverage.untranslated,0);assert.equal(p.verifiedObservations,0);
 assert.deepEqual(reopenNorwegianResearchText({archiveContext:f.archiveContext,record:p.record,expectedDigest:p.translationDigest,editorialApproval:true}),p);
 const fallback=previewNorwegianResearchText({...args,translation:{...translation,blocks:[]}});
 assert.equal(fallback.display[0].displayStatus,"original-untranslated");assert.equal(fallback.display[0].displayText,b.text);assert.equal(fallback.coverage.untranslated,1);
 assert.equal(previewNorwegianResearchText({...args,translation:{...translation,reviewerRef:translation.translatorRef}}).status,"blocked");
 assert.equal(previewNorwegianResearchText({...args,translation:{...translation,blocks:[{...translation.blocks[0],blockSha256:"0".repeat(64)}]}}).status,"blocked");
 assert.equal(reopenNorwegianResearchText({archiveContext:f.archiveContext,record:{...p.record,blocks:[{...p.record.blocks[0],norwegianText:"Endret"}]},expectedDigest:p.translationDigest,editorialApproval:true}).status,"blocked");
});

import {previewTranslationQueue,runTranslationRound,exportTranslationDrafts,reviewTranslationDrafts} from "../server/ahaResearchTranslationQueue.js";
test("local translation drafts survive restart and require separate exact review",async t=>{
 const f=await fulltextReviewFixture(t),dir=await mkdtemp(join(tmpdir(),"aha-translation-queue-"));t.after(()=>rm(dir,{recursive:true,force:true}));
 const input={archiveContext:f.archiveContext,blockIds:f.blocks.map(b=>b.id),translatorRef:"synthetic-local-translator",reviewRef:"synthetic-plan",editorialApproval:true};
 const p=previewTranslationQueue(input);assert.equal(p.status,"awaiting_translation_approval");
 let calls=0;const args={readCurrent:async()=>input,approvalDigest:p.approvalDigest,filename:join(dir,"drafts.sqlite"),operatorApproved:true,localAdapterApproved:true,translateLocal:async b=>{calls++;return {norwegianText:"Syntetisk oversettelse.",norwegianSection:b.originalSection.map(()=>"Resultater")};}};
 assert.equal((await runTranslationRound({...args,localAdapterApproved:false})).status,"blocked");assert.equal(calls,0);
 const a=await runTranslationRound(args);assert.equal(a.status,"drafts_ready");assert.equal(a.processed,f.blocks.length);
 const b=await runTranslationRound(args);assert.equal(b.processed,0);assert.equal(calls,f.blocks.length);
 const d=exportTranslationDrafts({input,approvalDigest:p.approvalDigest,filename:args.filename,operatorApproved:true});assert.equal(d.status,"drafts_awaiting_review");assert.equal(d.record.blocks[0].blockSha256,f.blocks[0].sha256);assert.equal(d.publicationAllowed,false);
 const review={input,approvalDigest:p.approvalDigest,filename:args.filename,expectedDraftDigest:d.draftDigest,reviewerRef:"synthetic-reviewer",editorialApproval:true};
 assert.equal(reviewTranslationDrafts({...review,reviewerRef:input.translatorRef}).status,"blocked");
 assert.equal(reviewTranslationDrafts({...review,expectedDraftDigest:"0".repeat(64)}).status,"blocked");
 const approved=reviewTranslationDrafts(review);assert.equal(approved.status,"norwegian_display_ready");assert.equal(approved.display[0].originalText,f.blocks[0].text);assert.equal(approved.publicationAllowed,false);
});
test("failed local translation reservation is held and never blindly retried",async t=>{
 const f=await fulltextReviewFixture(t),dir=await mkdtemp(join(tmpdir(),"aha-translation-held-"));t.after(()=>rm(dir,{recursive:true,force:true}));
 const input={archiveContext:f.archiveContext,blockIds:f.blocks.map(b=>b.id),translatorRef:"synthetic-local",reviewRef:"synthetic-plan",editorialApproval:true};
 const p=previewTranslationQueue(input);let calls=0;
 const args={readCurrent:async()=>input,approvalDigest:p.approvalDigest,filename:join(dir,"drafts.sqlite"),operatorApproved:true,localAdapterApproved:true,translateLocal:async()=>{calls++;throw Error("synthetic failure");}};
 assert.equal((await runTranslationRound(args)).status,"review_required");
 assert.equal((await runTranslationRound(args)).status,"review_required");assert.equal(calls,1);
 assert.equal((await runTranslationRound({...args,readCurrent:async()=>({...input,translatorRef:"changed"})})).status,"blocked");assert.equal(calls,1);
});

import {previewLanguageReview,previewCorrectedTranslation} from "../server/ahaResearchLanguageReview.js";
test("language reviewer can correct or hold anchored machine drafts without rewriting originals",async t=>{
 const f=await fulltextReviewFixture(t),dir=await mkdtemp(join(tmpdir(),"aha-language-review-"));t.after(()=>rm(dir,{recursive:true,force:true}));
 const input={archiveContext:f.archiveContext,blockIds:f.blocks.map(b=>b.id),translatorRef:"synthetic-machine",reviewRef:"synthetic-plan",editorialApproval:true};
 const p=previewTranslationQueue(input),filename=join(dir,"drafts.sqlite");
 const args={input,approvalDigest:p.approvalDigest,filename,operatorApproved:true};
 assert.equal((await runTranslationRound({...args,readCurrent:async()=>input,localAdapterApproved:true,translateLocal:async b=>({norwegianText:"Maskinens utkast.",norwegianSection:b.originalSection.map(()=>"Resultater")})})).status,"drafts_ready");
 const draft=exportTranslationDrafts(args),reviewArgs={...args,expectedDraftDigest:draft.draftDigest,editorialApproval:true};
 const preview=previewLanguageReview(reviewArgs);assert.equal(preview.status,"language_review_ready");assert.equal(preview.blocks[0].originalText,f.blocks[0].text);
 const b=preview.blocks[0],decision={blockId:b.blockId,blockSha256:b.blockSha256,machineDraftSha256:b.machineDraftSha256,action:"correct",reason:"Syntetisk språkrettelse.",norwegianText:"Redaksjonelt rettet tekst.",norwegianSection:b.originalSection.map(()=>"Resultater")};
 const review={...reviewArgs,reviewerRef:"synthetic-editor",decisions:[decision]};
 const corrected=previewCorrectedTranslation(review);assert.equal(corrected.status,"language_review_complete");assert.equal(corrected.counts.corrected,1);assert.equal(corrected.display.display[0].displayText,"Redaksjonelt rettet tekst.");assert.equal(corrected.display.display[0].originalText,f.blocks[0].text);assert.equal(corrected.publicationAllowed,false);
 assert.equal(exportTranslationDrafts(args).draftDigest,draft.draftDigest);
 const libraryFilename=join(dir,"norwegian-library.sqlite");
 const reg={libraryFilename,review,expectedReviewDigest:corrected.reviewDigest,localCommitApproved:true};
 const registered=registerNorwegianReview(reg);assert.equal(registered.status,"registered");
 assert.equal(registerNorwegianReview(reg).status,"already_registered");
 const binding={reviewDigest:corrected.reviewDigest,recordDigest:registered.recordDigest,current:reviewArgs};
 const search={libraryFilename,archiveBindings:[binding],query:"RETTET",localReadApproved:true};
 const found=searchNorwegianResearch(search);assert.equal(found.status,"reviewed_norwegian_matches");assert.equal(found.matches.length,1);assert.equal(found.matches[0].quoteAuthority,"original-only");assert.equal(found.verifiedObservations,0);
 assert.equal(searchNorwegianResearch({...search,query:"Maskinens"}).matches.length,0);
 const nav=previewNorwegianEvidence({search,editorialApproval:true});assert.equal(nav.status,"evidence_candidates_ready");assert.equal(nav.record.candidates.length,1);assert.equal(nav.record.candidates[0].originalText,f.blocks[0].text);assert.equal(nav.verifiedObservations,0);
 const candidate=nav.record.candidates[0];
 const scientific={...f.review,reviewerRef:"synthetic-scientific-reviewer",assessment:{...f.review.assessment,locators:[{blockId:candidate.blockId,blockSha256:candidate.blockSha256,offset:0,length:candidate.originalText.length,quote:candidate.originalText}]}};
 const assess={search,navigationDigest:nav.navigationDigest,reviewDigest:corrected.reviewDigest,review:scientific,editorialApproval:true};
 const assessed=reviewNavigatedEvidence(assess);assert.equal(assessed.status,"scientific_review_candidate");assert.equal(assessed.verifiedObservations,0);assert.equal(assessed.publicationAllowed,false);
 assert.equal(reviewNavigatedEvidence({...assess,navigationDigest:"0".repeat(64)}).status,"blocked");
 assert.equal(reviewNavigatedEvidence({...assess,review:{...scientific,assessment:{...scientific.assessment,locators:[{...scientific.assessment.locators[0],quote:candidate.norwegianText}]}}}).status,"blocked");
 assert.equal(previewNorwegianEvidence({search,editorialApproval:false}).status,"blocked");
 const rd=assessed.scientificReview.reviewDigest;
 const events=[{id:"nav-v1",claim:"nav-claim",scope:"heat",action:"register",expected:null,statement:scientific.claim,dependsOn:[],evidenceRef:"initial",reviewRef:"initial-review",reason:"synthetic fixture"},{id:"nav-derived-v1",claim:"nav-derived",scope:"heat",action:"register",expected:null,statement:"Synthetic derived conclusion.",dependsOn:["nav-v1"],evidenceRef:"initial",reviewRef:"initial-review",reason:"synthetic dependency"}];
 const subscriptions=[{claim:"nav-claim",product:"AHA",item:"source"},{claim:"nav-derived",product:"AHA",item:"derived"}];
 const impact={assessment:assess,expectedScientificReviewDigest:rd,events,subscriptions,binding:{claim:"nav-claim",version:"nav-v1",scope:"heat",reviewDigest:rd},editorialApproval:true};
 const awaiting=await previewNavigatedKnowledgeImpact(impact);assert.equal(awaiting.status,"review_required");assert.equal(awaiting.canonicalWrite,false);
 const decisionImpact={id:"nav-v2",action:"contest",reviewDigest:rd,reviewRef:"independent-impact-review",reviewerRef:"synthetic-independent",reason:"Synthetic counterevidence review."};
 const change=await previewNavigatedKnowledgeImpact({...impact,decision:decisionImpact});assert.equal(change.status,"revision_preview");assert.equal(change.changes.find(x=>x.claim==="nav-claim").to.status,"contested");assert.equal(change.changes.find(x=>x.claim==="nav-derived").to.status,"stale");assert.equal(change.notices.length,2);assert.equal(change.reopened.length,2);assert.equal(change.canonicalWrite,false);assert.equal(events.length,2);
 assert.equal((await previewNavigatedKnowledgeImpact({...impact,decision:{...decisionImpact,reviewerRef:scientific.reviewerRef}})).status,"blocked");
 assert.equal((await previewNavigatedKnowledgeImpact({...impact,expectedScientificReviewDigest:"0".repeat(64)})).status,"blocked");
 assert.equal((await previewNavigatedKnowledgeImpact({...impact,binding:{...impact.binding,version:"missing"}})).status,"blocked");
 const journalImpact={...impact,decision:decisionImpact};
 const journalPlan=await previewImpactJournal({impact:journalImpact,editorialApproval:true});assert.equal(journalPlan.status,"awaiting_local_journal_commit");
 const journalFile=join(dir,"impact-journal.sqlite");
 const jc={filename:journalFile,readCurrent:async()=>journalImpact,approvalDigest:journalPlan.approvalDigest,localCommitApproved:true};
 assert.equal((await commitImpactJournal({...jc,localCommitApproved:false})).status,"blocked");
 let reads=0;assert.equal((await commitImpactJournal({...jc,readCurrent:async()=>++reads===1?journalImpact:{...journalImpact,subscriptions:[]}})).status,"blocked");
 const stored=await commitImpactJournal(jc);assert.equal(stored.status,"journaled");assert.equal(stored.affectedClaims,2);assert.equal(stored.pendingNotices,2);assert.equal(stored.canonicalWrite,false);
 assert.equal((await commitImpactJournal(jc)).status,"already_journaled");
 const jr={filename:journalFile,recordDigest:stored.recordDigest,localReadApproved:true};
 const reopened=readImpactJournal(jr);assert.equal(reopened.status,"historical_impact_record");assert.equal(reopened.noticeDelivery,"not-delivered");assert.equal(reopened.record.reopened.length,2);
 assert.equal(readImpactJournal({...jr,recordDigest:"0".repeat(64)}).status,"blocked");
 const selection=[{claim:"nav-claim",version:"nav-v2",question:"Revurder den omstridte påstanden.",products:["AHA"]},{claim:"nav-derived",version:"nav-derived-v1",question:"Revurder den avhengige konklusjonen.",products:["AHA"]}];
 const queueArgs={filename:journalFile,recordDigest:stored.recordDigest,impact:journalImpact,selections:selection,asOf:"2026-12-17",editorialApproval:true};
 const qp=await previewImpactResearchQueue(queueArgs);assert.equal(qp.status,"awaiting_resource_assessment");assert.equal(qp.queue.unassessed.length,2);assert.equal(qp.queue.assessed.length,0);assert.equal(qp.canonicalWrite,false);assert.equal(qp.verifiedObservations,0);
 assert.equal(qp.bindings.find(x=>x.knowledgeClaim==="nav-derived").reason,"stale");
 assert.equal((await previewImpactResearchQueue(queueArgs)).approvalDigest,qp.approvalDigest);
 assert.equal((await previewImpactResearchQueue({...queueArgs,selections:[{...selection[0],version:"nav-v1"}]})).status,"blocked");
 assert.equal((await previewImpactResearchQueue({...queueArgs,impact:{...journalImpact,subscriptions:[]}})).status,"blocked");
 assert.equal((await previewImpactResearchQueue({...queueArgs,editorialApproval:false})).status,"blocked");
 const high=qp.bindings.find(x=>x.knowledgeClaim==="nav-claim").gapId,low=qp.bindings.find(x=>x.knowledgeClaim==="nav-derived").gapId;
 const res={cost:0,time:2,effort:1};
 const estimates=[high,low].map((gapId,i)=>({gapId,queueDigest:qp.approvalDigest,consequence:i===0?4:2,knowledgeValue:3,sourceReadiness:2,resources:res,evidenceRef:"synthetic-resource-estimate",reviewerRef:"synthetic-resource-review"}));
 const options=[high,low].map((gapId,i)=>({id:"option-"+i,covers:[{gapId,queueDigest:qp.approvalDigest}],resources:res,evidenceRef:"synthetic-investigation",reviewerRef:"synthetic-planner"}));
 const planArgs={context:queueArgs,queueDigest:qp.approvalDigest,assessments:estimates,investigations:options,budgets:{cost:0,time:2,effort:1},units:{cost:"NOK",time:"minutes",effort:"units"},editorialApproval:true};
 const portfolio=await planImpactResearchPortfolio(planArgs);assert.equal(portfolio.status,"awaiting_execution_review");assert.deepEqual(portfolio.portfolio.plan.coveredGapIds,[high]);assert.equal(portfolio.verifiedObservations,0);
 assert.equal((await planImpactResearchPortfolio(planArgs)).approvalDigest,portfolio.approvalDigest);
 const selected=portfolio.portfolio.plan.selected[0];
 const active=await planImpactResearchPortfolio({...planArgs,events:[{id:"start-impact",runId:"impact-run",action:"start",reviewRef:"synthetic-execution-review",option:selected}],previousSelectedIds:[selected.id]});
 assert.equal(active.status,"awaiting_execution_review");assert.deepEqual(active.portfolio.deferredGapIds,[high]);assert.equal(active.portfolio.plan.selected.length,0);assert.equal(active.portfolio.ledger.reserved.time,2);
 assert.equal((await planImpactResearchPortfolio({...planArgs,assessments:[{...estimates[0],queueDigest:"0".repeat(64)}]})).status,"blocked");
 assert.equal((await planImpactResearchPortfolio({...planArgs,context:{...queueArgs,asOf:"2026-12-18"}})).status,"blocked");
 assert.equal((await planImpactResearchPortfolio({...planArgs,budgets:{cost:-1,time:2,effort:1}})).status,"blocked");
 const execFile=join(dir,"local-execution.sqlite");
 const execArgs={filename:execFile,readCurrent:async()=>planArgs,portfolioDigest:portfolio.approvalDigest,optionId:selected.id,executionRef:"synthetic-local-audit",operatorApproved:true};
 assert.equal((await executeLocalImpactAudit({...execArgs,operatorApproved:false})).status,"blocked");
 const executed=await executeLocalImpactAudit(execArgs);assert.equal(executed.status,"executed_awaiting_review");assert.equal(executed.findings.length,1);assert.equal(executed.findings[0].status,"existing_source_review_revalidated");assert.equal(executed.findings[0].source[0].locators[0].quoteSha256.length,64);assert.equal(executed.resolvedGaps,0);
 const replayed=await executeLocalImpactAudit(execArgs);assert.equal(replayed.status,"already_executed");assert.equal(replayed.resultDigest,executed.resultDigest);
 assert.equal((await executeLocalImpactAudit({...execArgs,executionRef:"different"})).status,"blocked");
 assert.equal((await executeLocalImpactAudit({...execArgs,portfolioDigest:"0".repeat(64)})).status,"blocked");
 const bothArgs={...planArgs,budgets:{cost:0,time:4,effort:2},investigations:[{...options[0],covers:[...options[0].covers,...options[1].covers],resources:{cost:0,time:4,effort:2}}]};
 const both=await planImpactResearchPortfolio(bothArgs);assert.equal(both.status,"awaiting_execution_review");
 const bothResult=await executeLocalImpactAudit({...execArgs,filename:join(dir,"both-execution.sqlite"),readCurrent:async()=>bothArgs,portfolioDigest:both.approvalDigest,optionId:both.portfolio.plan.selected[0].id});
 assert.equal(bothResult.status,"executed_awaiting_review");assert.equal(bothResult.findings.find(x=>x.gapId===low).status,"additional_evidence_required");assert.equal(bothResult.findings.find(x=>x.gapId===low).source.length,0);
 const exdb=new DatabaseSync(execFile);try{exdb.exec("UPDATE aha_impact_execution_v1 SET result='{}'");}finally{exdb.close();}
 assert.equal((await executeLocalImpactAudit(execArgs)).status,"blocked");
 const budgetFile=join(dir,"impact-budget.sqlite"),budgetInit={filename:budgetFile,periodRef:"synthetic-period",budgets:planArgs.budgets,units:planArgs.units,operatorApproved:true};
 const bi=initializeImpactBudget(budgetInit);assert.equal(bi.status,"budget_initialized");
 assert.equal(initializeImpactBudget({...budgetInit,budgets:{cost:0,time:10,effort:1}}).status,"blocked");
 const bpArgs={filename:budgetFile,readCurrent:async()=>planArgs,operatorApproved:true};
 const bp=await previewBudgetedImpact(bpArgs);assert.equal(bp.status,"awaiting_execution_review");assert.equal(bp.budgetDigest,bi.budgetDigest);
 const be={...bpArgs,budgetDigest:bp.budgetDigest,portfolioDigest:bp.approvalDigest,optionId:bp.portfolio.plan.selected[0].id,executionRef:"synthetic-budget-execution"};
 const run=await executeBudgetedImpactAudit(be);assert.equal(run.status,"executed_awaiting_settlement");
 assert.equal((await executeBudgetedImpactAudit(be)).status,"blocked");
 const reservedPlan=await previewBudgetedImpact(bpArgs);assert.equal(reservedPlan.portfolio.ledger.reserved.time,2);assert.equal(reservedPlan.portfolio.plan.selected.length,0);
 const settle={filename:budgetFile,runId:run.runId,resultDigest:run.resultDigest,budgetDigest:reservedPlan.budgetDigest,consumed:{cost:0,time:1,effort:1},reviewerRef:"synthetic-accounting-review",operatorApproved:true};
 assert.equal(settleBudgetedImpact({...settle,reviewerRef:be.executionRef}).status,"blocked");
 assert.equal(settleBudgetedImpact({...settle,consumed:{cost:0,time:3,effort:1}}).status,"blocked");
 const settled=settleBudgetedImpact(settle);assert.equal(settled.status,"settled");assert.equal(settled.ledger.spent.time,1);assert.equal(settled.ledger.reserved.time,0);assert.equal(settled.ledger.available.time,1);assert.equal(settled.resolvedGaps,0);
 assert.equal(settleBudgetedImpact(settle).status,"already_settled");
 assert.equal(readBudgetedImpactResult({...settle}).status,"historical_execution_result");
 const afterBudget=await previewBudgetedImpact(bpArgs);assert.equal(afterBudget.portfolio.plan.selected.length,0);assert.equal(afterBudget.portfolio.ledger.spent.time,1);
 const collectFile=join(dir,"source-budget.sqlite"),archiveDirectory=join(dir,"new-source-archive");
 await import("node:fs/promises").then(fs=>fs.mkdir(archiveDirectory,{mode:0o700}));
 const sourceArgs={...planArgs,assessments:[estimates[1]],investigations:[options[1]]};
 assert.equal(initializeImpactBudget({...budgetInit,filename:collectFile}).status,"budget_initialized");
 const sourceContext={filename:collectFile,readCurrent:async()=>sourceArgs,operatorApproved:true};
 const sourcePortfolio=await previewBudgetedImpact(sourceContext);
 const sourceOption=sourcePortfolio.portfolio.plan.selected[0].id;
 const discoveryQuestion="How does urban heat exposure affect older adults?";
 const sourcePlanArgs={...sourceContext,optionId:sourceOption,discoveryQuestion};
 const sp=await previewBudgetedSourceCollection(sourcePlanArgs);assert.equal(sp.status,"awaiting_source_approval");assert.ok(sp.record.candidates.some(c=>c.id==="cdc-heat-older-adults"));
 let sourceCalls=0;
 const collectArgs={...sourcePlanArgs,archiveDirectory,budgetDigest:sp.budgetDigest,sourcePlanDigest:sp.sourcePlanDigest,sourceId:"cdc-heat-older-adults",executionRef:"synthetic-source-run",networkApproved:true,fetcher:async url=>{sourceCalls++;const response=new Response("<html><body><p>Synthetic source text for a retrieval regression.</p></body></html>",{headers:{"content-type":"text/html"}});Object.defineProperty(response,"url",{value:url});return response;}};
 assert.equal((await executeBudgetedSourceCollection({...collectArgs,networkApproved:false})).status,"blocked");assert.equal(sourceCalls,0);
 assert.equal((await executeBudgetedSourceCollection({...collectArgs,sourceId:"arbitrary-url"})).status,"blocked");assert.equal(sourceCalls,0);
 const collected=await executeBudgetedSourceCollection(collectArgs);assert.equal(collected.status,"source_archived_awaiting_review_and_settlement");assert.equal(collected.sourceRequests,1);assert.equal(collected.receipt.claim_status,"not_reviewed");assert.equal(collected.verifiedObservations,0);
 assert.equal((await executeBudgetedSourceCollection(collectArgs)).status,"blocked");assert.equal(sourceCalls,1);
 const reservedSource=await previewBudgetedImpact(sourceContext);assert.equal(reservedSource.portfolio.ledger.reserved.time,2);
 assert.equal(readBudgetedImpactResult({filename:collectFile,runId:collected.runId,resultDigest:collected.resultDigest,operatorApproved:true}).status,"historical_execution_result");
 assert.equal(settleBudgetedImpact({filename:collectFile,runId:collected.runId,resultDigest:collected.resultDigest,budgetDigest:reservedSource.budgetDigest,consumed:{cost:0,time:1,effort:1},reviewerRef:"synthetic-source-accounting",operatorApproved:true}).status,"settled");
 const failFile=join(dir,"source-failure.sqlite");assert.equal(initializeImpactBudget({...budgetInit,filename:failFile}).status,"budget_initialized");
 const failPlan=await previewBudgetedSourceCollection({...sourcePlanArgs,filename:failFile});assert.equal(failPlan.status,"awaiting_source_approval");
 const failed=await executeBudgetedSourceCollection({...collectArgs,filename:failFile,budgetDigest:failPlan.budgetDigest,sourcePlanDigest:failPlan.sourcePlanDigest,fetcher:async()=>{sourceCalls++;throw Error("synthetic transport failure");}});
 assert.equal(failed.status,"blocked");assert.equal(failed.sourceRequests,1);
 const heldPlan=await previewBudgetedImpact({...sourceContext,filename:failFile});assert.equal(heldPlan.portfolio.ledger.reserved.time,2);assert.equal(heldPlan.portfolio.plan.selected.length,0);
 const scholarlyFile=join(dir,"scholarly-budget.sqlite"),scholarlyBudgets={cost:0,time:4,effort:2},scholarlyArgs={...sourceArgs,budgets:scholarlyBudgets};assert.equal(initializeImpactBudget({...budgetInit,filename:scholarlyFile,budgets:scholarlyBudgets}).status,"budget_initialized");
 const scholarlyContext={...sourceContext,filename:scholarlyFile,readCurrent:async()=>scholarlyArgs,optionId:sourceOption,query:"urban heat exposure older adults",queryReviewRef:"synthetic-public-query-review",publicQueryApproved:true,limit:4};
 const scholarlyPlan=await previewBudgetedScholarlyDiscovery(scholarlyContext);assert.equal(scholarlyPlan.status,"awaiting_scholarly_discovery_approval");
 let metadataCalls=0;
 const metadataArgs={...scholarlyContext,budgetDigest:scholarlyPlan.budgetDigest,sourcePlanDigest:scholarlyPlan.sourcePlanDigest,networkApproved:true,executionRef:"synthetic-metadata-run",fetcher:async url=>{
  metadataCalls++;assert.equal(new URL(url).origin,"https://api.crossref.org");assert.equal(new URL(url).searchParams.get("query.bibliographic"),scholarlyContext.query);
  const response=new Response(JSON.stringify({status:"ok","message-type":"work-list",message:{items:[{DOI:"10.1234/abc",title:["Already reviewed"]},{DOI:"10.5555/synthetic-new",title:["Synthetic new article"]},{DOI:"10.5555/SYNTHETIC-NEW",title:["Duplicate"]},{DOI:"invalid",title:["Invalid"]}]}}),{headers:{"content-type":"application/json"}});Object.defineProperty(response,"url",{value:url});return response;
 }};
 assert.equal((await executeBudgetedScholarlyDiscovery({...metadataArgs,publicQueryApproved:false})).status,"blocked");assert.equal(metadataCalls,0);
 assert.equal((await executeBudgetedScholarlyDiscovery({...metadataArgs,query:"changed"})).status,"blocked");assert.equal(metadataCalls,0);
 const metadataResult=await executeBudgetedScholarlyDiscovery(metadataArgs);assert.equal(metadataResult.status,"metadata_candidates_awaiting_review_and_settlement");assert.equal(metadataResult.candidates.length,1);assert.equal(metadataResult.candidates[0].doi,"10.5555/synthetic-new");assert.equal(metadataResult.candidates[0].fullTextRetrieved,false);assert.equal(metadataResult.verifiedObservations,0);
 assert.equal((await executeBudgetedScholarlyDiscovery(metadataArgs)).status,"blocked");assert.equal(metadataCalls,1);
 const metadataReserved=await previewBudgetedImpact({...sourceContext,filename:scholarlyFile,readCurrent:async()=>scholarlyArgs});assert.equal(metadataReserved.portfolio.ledger.reserved.time,2);
 assert.equal(settleBudgetedImpact({filename:scholarlyFile,runId:metadataResult.runId,resultDigest:metadataResult.resultDigest,budgetDigest:metadataReserved.budgetDigest,consumed:{cost:0,time:1,effort:1},reviewerRef:"synthetic-metadata-accounting",operatorApproved:true}).status,"settled");
 const articleArgs={...scholarlyArgs,investigations:[{...options[1],id:"candidate-fulltext-option"}]};
 const articleContext={filename:scholarlyFile,readCurrent:async()=>articleArgs,operatorApproved:true};
 const articlePortfolio=await previewBudgetedImpact(articleContext);assert.equal(articlePortfolio.status,"awaiting_execution_review");
 const articlePlanArgs={...articleContext,optionId:articlePortfolio.portfolio.plan.selected[0].id,metadataRunId:metadataResult.runId,metadataDigest:metadataResult.resultDigest,candidateId:metadataResult.candidates[0].id,reviewRef:"synthetic-article-review"};
 const articlePlan=await previewBudgetedFullText(articlePlanArgs);assert.equal(articlePlan.status,"awaiting_fulltext_approval");
 let articleCalls=0;
 const articleExec={...articlePlanArgs,archiveDirectory,budgetDigest:articlePlan.budgetDigest,sourcePlanDigest:articlePlan.sourcePlanDigest,executionRef:"synthetic-article-execution",networkApproved:true,fetcher:async url=>{
  articleCalls++;
  if(articleCalls===1)return epmcResponse(url,JSON.stringify({resultList:{result:[{doi:"10.5555/synthetic-new",pmcid:"PMC123",isOpenAccess:"Y"}]}}),"application/json");
  return epmcResponse(url,jats(undefined,"10.5555/synthetic-new","123"),"application/xml");
 }};
 assert.equal((await executeBudgetedFullText({...articleExec,candidateId:"unknown"})).status,"blocked");assert.equal(articleCalls,0);
 const article=await executeBudgetedFullText(articleExec);assert.equal(article.status,"fulltext_archived_awaiting_review_and_settlement");assert.equal(article.sourceRequests,2);assert.equal(article.receipt.license,"CC-BY-4.0");assert.equal(article.anchors.length,1);assert.equal(article.verifiedObservations,0);
 assert.equal((await executeBudgetedFullText(articleExec)).status,"blocked");assert.equal(articleCalls,2);
 const evidenceArgs={...articleContext,archiveDirectory,runId:article.runId,resultDigest:article.resultDigest,reviewerRef:"synthetic-independent-reviewer"};
 assert.equal((await readBudgetedFullTextEvidence(evidenceArgs)).status,"blocked");
 const articleReserved=await previewBudgetedImpact(articleContext);assert.equal(articleReserved.portfolio.ledger.reserved.time,2);
 assert.equal(settleBudgetedImpact({filename:scholarlyFile,runId:article.runId,resultDigest:article.resultDigest,budgetDigest:articleReserved.budgetDigest,consumed:{cost:0,time:1,effort:1},reviewerRef:"synthetic-article-accounting",operatorApproved:true}).status,"settled");
 const evidence=await readBudgetedFullTextEvidence(evidenceArgs);
 assert.equal(evidence.status,"evidence_ready_for_independent_review");assert.equal(evidence.packet.blocks[0].text,"Synthetic article body only.");assert.equal(evidence.packet.blocks[0].sha256,article.anchors[0].sha256);assert.equal(evidence.packet.sourceRequests,0);assert.equal(evidence.packet.modelCalls,0);assert.equal(evidence.packet.publicationAllowed,false);assert.equal(evidence.packet.verifiedObservations,0);
 assert.equal((await readBudgetedFullTextEvidence(evidenceArgs)).packetDigest,evidence.packetDigest);
 for(const change of [{operatorApproved:false},{reviewerRef:article.executionRef},{resultDigest:"0".repeat(64)},{readCurrent:async()=>({...articleArgs,queueDigest:"0".repeat(64)})}])assert.equal((await readBudgetedFullTextEvidence({...evidenceArgs,...change})).status,"blocked");
 const archiveFile=join(archiveDirectory,article.archiveRef),original=await readFile(archiveFile);
 await chmod(archiveFile,0o644);assert.equal((await readBudgetedFullTextEvidence(evidenceArgs)).status,"blocked");await chmod(archiveFile,0o600);
 await writeFile(archiveFile,Buffer.alloc(original.length,32));assert.equal((await readBudgetedFullTextEvidence(evidenceArgs)).status,"blocked");await writeFile(archiveFile,original);
 assert.equal((await readBudgetedFullTextEvidence(evidenceArgs)).packetDigest,evidence.packetDigest);
 const block=evidence.packet.blocks[0];
 const assessment={claim:evidence.packet.statement,claimScope:evidence.packet.claimScope,reviewerRef:evidence.packet.reviewerRef,relation:"uncertain",scopeMatch:"unresolved",strength:null,reason:"Synthetic text does not establish a scientific finding.",method:"Synthetic fixture, no empirical method.",limitations:"No actual data.",alternativeExplanation:"No real inference is possible.",locators:[{blockId:block.id,blockSha256:block.sha256,offset:0,length:block.text.length,quote:block.text}]};
 const assessmentArgs={evidenceContext:evidenceArgs,packetDigest:evidence.packetDigest,assessment,operatorApproved:true};
 const ap=await previewBudgetedScientificAssessment(assessmentArgs);assert.equal(ap.status,"scientific_assessment_candidate");assert.equal(ap.record.disposition,"insufficient_or_uncertain_evidence");assert.equal(ap.record.resolvedGaps,0);assert.equal(ap.record.canonicalWrite,false);
 for(const change of [{claim:"different"},{reviewerRef:article.executionRef},{limitations:""},{locators:[{...assessment.locators[0],quote:"Invented quotation"}]},{relation:"supports",locators:[]}])assert.equal((await previewBudgetedScientificAssessment({...assessmentArgs,assessment:{...assessment,...change}})).status,"blocked");
 assert.equal((await previewBudgetedScientificAssessment({...assessmentArgs,packetDigest:"0".repeat(64)})).status,"blocked");
 const conditional=await previewBudgetedScientificAssessment({...assessmentArgs,assessment:{...assessment,relation:"contradicts",strength:"association",scopeMatch:"partial"}});assert.equal(conditional.record.disposition,"scope_requires_reassessment");
 const registration={...assessmentArgs,expectedReviewDigest:ap.reviewDigest,registrationApproved:true};
 assert.equal((await registerBudgetedScientificAssessment({...registration,registrationApproved:false})).status,"blocked");
 assert.equal((await registerBudgetedScientificAssessment({...registration,expectedReviewDigest:"0".repeat(64)})).status,"blocked");
 assert.equal((await registerBudgetedScientificAssessment(registration)).status,"assessment_registered_awaiting_independent_decision");
 assert.equal((await registerBudgetedScientificAssessment(registration)).status,"assessment_already_registered");
 await writeFile(archiveFile,Buffer.alloc(original.length,32));assert.equal((await registerBudgetedScientificAssessment(registration)).status,"blocked");await writeFile(archiveFile,original);
 const secondContext={...evidenceArgs,reviewerRef:"synthetic-second-reviewer"};
 const secondPacket=await readBudgetedFullTextEvidence(secondContext);
 const secondArgs={evidenceContext:secondContext,packetDigest:secondPacket.packetDigest,assessment:{...assessment,reviewerRef:secondContext.reviewerRef,relation:"supports",scopeMatch:"full",strength:"association"},operatorApproved:true};
 const second=await previewBudgetedScientificAssessment(secondArgs);assert.equal(second.status,"scientific_assessment_candidate");
 const synthArgs={filename:scholarlyFile,archiveDirectory,readCurrent:articleContext.readCurrent,reviewDigests:[ap.reviewDigest,second.reviewDigest],synthesizerRef:"synthetic-synthesis-reviewer",operatorApproved:true};
 assert.equal((await previewBudgetedEvidenceSynthesis(synthArgs)).status,"blocked");
 assert.equal((await registerBudgetedScientificAssessment({...secondArgs,expectedReviewDigest:second.reviewDigest,registrationApproved:true})).status,"assessment_registered_awaiting_independent_decision");
 const synth=await previewBudgetedEvidenceSynthesis(synthArgs);assert.equal(synth.status,"evidence_synthesis_candidate");assert.equal(synth.record.counts.assessments,2);assert.equal(synth.record.counts.distinctArticles,1);assert.equal(synth.record.disposition,"single_article_requires_additional_sources");assert.equal(synth.record.resolvedGaps,0);
 assert.equal((await previewBudgetedEvidenceSynthesis({...synthArgs,reviewDigests:[...synthArgs.reviewDigests].reverse()})).synthesisDigest,synth.synthesisDigest);
 for(const change of [{operatorApproved:false},{synthesizerRef:assessment.reviewerRef},{reviewDigests:[ap.reviewDigest,ap.reviewDigest]},{reviewDigests:[ap.reviewDigest,"0".repeat(64)]},{readCurrent:async()=>({...articleArgs,queueDigest:"0".repeat(64)})}])assert.equal((await previewBudgetedEvidenceSynthesis({...synthArgs,...change})).status,"blocked");
 const thirdArgs={...secondArgs,assessment:{...secondArgs.assessment,relation:"contradicts"}};
 const third=await previewBudgetedScientificAssessment(thirdArgs);assert.equal((await registerBudgetedScientificAssessment({...thirdArgs,expectedReviewDigest:third.reviewDigest,registrationApproved:true})).status,"assessment_registered_awaiting_independent_decision");
 const disagreement=await previewBudgetedEvidenceSynthesis({...synthArgs,reviewDigests:[second.reviewDigest,third.reviewDigest]});assert.equal(disagreement.record.counts.distinctArticles,1);assert.equal(disagreement.record.counts.conflictedArticles,1);assert.equal(disagreement.record.disposition,"conflicting_evidence_requires_review");
 await writeFile(archiveFile,Buffer.alloc(original.length,32));assert.equal((await previewBudgetedEvidenceSynthesis(synthArgs)).status,"blocked");await writeFile(archiveFile,original);
 const kd={reviewerRef:"synthetic-decision-reviewer",reviewRef:"synthetic-decision",knowledgeClaim:synth.record.knowledgeClaim,knowledgeVersion:synth.record.knowledgeVersion,claimScope:synth.record.claimScope,action:"request-additional-evidence",reason:"One synthetic article cannot establish the conclusion.",nextCheck:"Identify a distinct independent data source."};
 const kdArgs={synthesisContext:synthArgs,synthesisDigest:synth.synthesisDigest,decision:kd,operatorApproved:true};
 const open=await previewBudgetedKnowledgeDecision(kdArgs);assert.equal(open.status,"knowledge_gap_remains_open");assert.equal(open.record.event,null);assert.equal(open.record.previousStatus,"stale");assert.equal(open.record.resolvedGaps,0);assert.equal(open.record.canonicalWrite,false);
 assert.equal((await previewBudgetedKnowledgeDecision(kdArgs)).decisionDigest,open.decisionDigest);
 for(const change of [{reviewerRef:synthArgs.synthesizerRef},{reviewerRef:assessment.reviewerRef},{knowledgeVersion:"wrong"},{reason:""},{statement:"unauthorized change"},{action:"propose-revision",statement:"Synthetic alternative",eventId:"new-version",dependsOn:[]}])assert.equal((await previewBudgetedKnowledgeDecision({...kdArgs,decision:{...kd,...change}})).status,"blocked");
 assert.equal((await previewBudgetedKnowledgeDecision({...kdArgs,synthesisDigest:"0".repeat(64)})).status,"blocked");
 assert.equal((await previewBudgetedKnowledgeDecision({...kdArgs,operatorApproved:false})).status,"blocked");
 const disputedContext={...synthArgs,reviewDigests:[second.reviewDigest,third.reviewDigest]};
 const disputed=await previewBudgetedKnowledgeDecision({...kdArgs,synthesisContext:disputedContext,synthesisDigest:disagreement.synthesisDigest,decision:{...kd,action:"hold"}});assert.equal(disputed.status,"knowledge_gap_remains_open");assert.equal(disputed.record.event,null);
 await writeFile(archiveFile,Buffer.alloc(original.length,32));assert.equal((await previewBudgetedKnowledgeDecision(kdArgs)).status,"blocked");await writeFile(archiveFile,original);
 assert.equal(articleCalls,2);








 const journalDb=new DatabaseSync(journalFile);try{journalDb.exec("UPDATE aha_impact_journal_v1 SET body='{}'");}finally{journalDb.close();}
 assert.equal(readImpactJournal(jr).status,"blocked");
 assert.equal(events.length,2);



 assert.equal(searchNorwegianResearch({...search,archiveBindings:[{...binding,recordDigest:"0".repeat(64)}]}).status,"blocked");
 const {norwegianText,norwegianSection,...anchor}=decision;
 const held=previewCorrectedTranslation({...review,decisions:[{...anchor,action:"hold"}]});assert.equal(held.status,"language_review_partial");assert.equal(held.counts.held,1);assert.equal(held.display.display[0].displayStatus,"original-untranslated");
 const h=registerNorwegianReview({...reg,review:{...review,decisions:[{...anchor,action:"hold"}]},expectedReviewDigest:held.reviewDigest});assert.equal(h.status,"registered");
 assert.equal(searchNorwegianResearch({...search,query:"syntetisk",archiveBindings:[{...binding,reviewDigest:held.reviewDigest,recordDigest:h.recordDigest}]}).matches.length,0);
 const accepted=previewCorrectedTranslation({...review,decisions:[{...anchor,action:"accept"}]});assert.equal(accepted.counts.accepted,1);assert.equal(accepted.display.display[0].displayText,"Maskinens utkast.");
 for(const change of [{reviewerRef:input.translatorRef},{expectedDraftDigest:"0".repeat(64)},{decisions:[]},{decisions:[{...decision,machineDraftSha256:"0".repeat(64)}]},{decisions:[{...decision,norwegianText:"Maskinens utkast."}]},{editorialApproval:false}])assert.equal(previewCorrectedTranslation({...review,...change}).status,"blocked");
});

import {registerNorwegianReview,searchNorwegianResearch} from "../server/ahaResearchNorwegianLibrary.js";

import {previewNorwegianEvidence,reviewNavigatedEvidence,previewNavigatedKnowledgeImpact} from "../server/ahaResearchNorwegianEvidence.js";

import {previewImpactJournal,commitImpactJournal,readImpactJournal} from "../server/ahaResearchImpactJournal.js";

import {previewImpactResearchQueue,planImpactResearchPortfolio} from "../server/ahaResearchImpactQueue.js";

import {executeLocalImpactAudit,initializeImpactBudget,previewBudgetedImpact,executeBudgetedImpactAudit,settleBudgetedImpact,readBudgetedImpactResult,previewBudgetedSourceCollection,executeBudgetedSourceCollection,previewBudgetedScholarlyDiscovery,executeBudgetedScholarlyDiscovery,previewBudgetedFullText,executeBudgetedFullText,readBudgetedFullTextEvidence,previewBudgetedScientificAssessment,registerBudgetedScientificAssessment,previewBudgetedEvidenceSynthesis,previewBudgetedKnowledgeDecision} from "../server/ahaResearchImpactExecution.js";
