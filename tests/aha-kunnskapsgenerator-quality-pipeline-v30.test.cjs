"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path"),{DatabaseSync}=require("node:sqlite");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {createReviewPacket}=require("../scripts/knowledge-generator-review-entry.cjs");
const {fetchCandidate,runQueue}=require("../scripts/knowledge-generator-research-queue.cjs");
const {buildSourceReview}=require("../scripts/knowledge-generator-source-review.cjs");
const {revisionAgenda}=require("../scripts/knowledge-generator-premise-revision.cjs");
const {inspectJob,enqueueJob,executeJob}=require("../scripts/knowledge-generator-provider-queue.cjs");
const {blobHash}=require("../scripts/knowledge-generator-target-preview.cjs");
const {evaluateCompleted,evaluateReference}=require("../scripts/knowledge-generator-quality-pipeline.cjs");
const observed=require("../data/kunnskapsgenerator/target-observation.v20.json"),draft=require("../data/kunnskapsgenerator/model-reference-draft.v13.json").content;
(async()=>{
 const dir=mkdtempSync(join(tmpdir(),"kg-v30-"));
 try{
 const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\n"+(s.id==="rfc8493"?"hash security RFC 1321 RFC 3174":"JSON serialization RFC 8259 RFC 7493"));};
 const acquisition=(id,o)=>acquire(id,{...o,transport});
 const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquisition(s.id)});
 const packet=await createReviewPacket(report,{acquisition}),queue=await runQueue({packet,filename:join(dir,"queue.sqlite"),acquisition:c=>fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic JSON serialization and hash integrity security discussion.\nSynthetic fixture, not actual evidence.")})});
 const snapshot={repository:observed.repository,chapterId:observed.chapterId,commit:"1".repeat(40),files:observed.files.map((f,i)=>{
 const obj={chapter_id:observed.chapterId};
 if(i===0)obj.existing=draft.article[0].text;
 if(i===6)Object.assign(obj,{schema:"history_go_fagverk_editorial_coverage_supplement_v1",sections:[{id:observed.sectionId,paragraphs:["Existing paragraph."],paragraphClaimIds:[["existing"]]}]});
 if(i===9)Object.assign(obj,{schema:"history_go_fagverk_claim_registry_v1",claims:[],sources:[]});
 const raw=JSON.stringify(obj);return {path:f.path,raw,blob:blobHash(raw)};
 })};
 const args={packet,queue,filename:join(dir,"history.sqlite")};
 const ref=await evaluateReference({...args,snapshot});assert.equal(ref.origin,"v13-reference-fixture-not-model-generated");assert.equal(ref.reviewedItems,0);assert.equal(ref.assessment,null);assert.equal(ref.targetPreview.items.length,12);assert.ok(ref.targetPreview.items.find(i=>i.key==="article:0").matches.some(m=>m.kind==="normalized-exact"));
 const q=buildSourceReview(packet,queue),review={version:24,reviewDigest:q.reviewDigest,method:"editorial-attestation-not-independently-authenticated",reviewerId:"mock-editor",checks:q.items.map(i=>({itemDigest:i.itemDigest,status:"insufficient",reason:"Synthetic review only",limitation:"Synthetic",excerptDigests:[]}))};
 const reviewed={...args,review},agenda=revisionAgenda(reviewed),decision={version:26,agendaDigest:agenda.agendaDigest,method:"editorial-decision-not-independently-authenticated",reviewerId:"mock-decision",items:agenda.items.map(i=>({premiseId:i.premiseId,action:"retain",reason:"Synthetic decision only",dispositions:i.proposals.map(p=>({proposalId:p.proposalId,status:"considered",reason:"Synthetic consideration"}))}))};
 const p=inspectJob(reviewed,decision),approval={version:29,preflightDigest:p.preflightDigest,contractDigest:p.contractDigest,reviewPacketDigest:p.reviewPacketDigest,reviewerId:"mock-reviewer",budgetId:"mock-budget-v30",model:"mock-model",factualReview:"reviewed-full-text-and-allowed-premises-for-draft",costApproval:"approved-single-paid-call",projectBudget:"provider-project-budget-confirmed-by-host",maxInputBytes:p.maxInputBytes,maxOutputTokens:p.maxOutputTokens};
 const job={...reviewed,decision,approval,modelLedger:join(dir,"model.sqlite")};
 enqueueJob(job);assert.throws(()=>evaluateCompleted({...job,snapshot}),/Matching completed/);
 let calls=0;await executeJob({...job,enabled:true,clientFactory:()=>({responses:{create:async()=>{calls++;return {status:"completed",id:"mock",output_text:JSON.stringify(draft),usage:{input_tokens:1000,output_tokens:800,total_tokens:1800}};}}})});
 const a=evaluateCompleted({...job,snapshot});assert.equal(calls,1);assert.equal(a.origin,"completed-v29-ledger-unverified-provider-identity");assert.equal(a.providerIdentityVerified,false);assert.notEqual(a.evaluation.evaluationDigest,ref.evaluation.evaluationDigest);
 const editorialReview={version:19,evaluationDigest:a.evaluation.evaluationDigest,reviewerId:"mock-reviewer",method:"editorial-attestation-not-independently-authenticated",checks:a.evaluation.items.map(i=>({key:i.key,itemDigest:i.itemDigest,status:"needs-revision",reason:"Synthetic evaluation",evidence:[]}))};
 const b=evaluateCompleted({...job,snapshot,editorialReview});assert.equal(b.reviewedItems,a.evaluation.items.length);assert.equal(b.assessment.summary.needsRevision,b.reviewedItems);assert.equal(b.publicationAllowed,false);assert.equal(b.targetPreview.canonicalPatch,null);assert.equal(calls,1);
 assert.throws(()=>evaluateCompleted({...job,snapshot,editorialReview:{...editorialReview,evaluationDigest:ref.evaluation.evaluationDigest}}),/Complete bound/);
 const db=new DatabaseSync(job.modelLedger);db.exec("UPDATE kg_v29_job SET result_digest='tampered'");db.close();
 assert.throws(()=>evaluateCompleted({...job,snapshot}),/binding mismatch/);
 console.log("Knowledge generator V30: completed ledger binding, origin separation, editorial queue and target preview passed (synthetic provider)");
 }finally{rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
