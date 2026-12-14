"use strict";
const assert=require("node:assert/strict");
const {mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path");
const {catalog}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {prepare,prepareRequest,runRehearsal}=require("../scripts/knowledge-generator-model-rehearsal.cjs");
const draft=require("../data/kunnskapsgenerator/model-reference-draft.v13.json").content;
// Synthetic report with live-mode shape: no network or paid API call.
const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:catalog.map((s,i)=>({id:s.id,status:"done",attempts:1,receipt:{id:s.id,url:s.url,title:s.title,revision:s.revision,locator:s.locator,excerpt:s.anchor,retrievedAt:"2026-12-14T09:00:00.000Z",byteCount:100,sha256:String(i+1).repeat(64),hashScope:"decoded-http-response-body-bytes",truthStatus:"not-reviewed",sourceAuthenticity:"not-established-by-hash"}}))};
const config={enabled:true,mode:"explicit-single-call",model:"mock-model",budgetId:"mock-budget-001",maxOutputTokens:2400};
(async()=>{
 const dir=mkdtempSync(join(tmpdir(),"kg-v17-"));
 try{
 const p=prepare(report);
 const approval={evidenceDigest:p.evidenceDigest,dossierDigest:p.dossierDigest,model:config.model,budgetId:config.budgetId,factualReview:"approved-for-draft-only",costApproval:"approved-single-call",reviewerId:"mock-reviewer"};
 assert.equal(p.evidence.length,2);
 assert.equal(p.publicationAllowed,false);
 assert.deepEqual(prepare({...report,sources:[...report.sources].reverse()}),p);
 assert.throws(()=>prepare({...report,mode:"injected-test"}),/Complete live/);
 assert.throws(()=>prepare({...report,sources:[report.sources[0],report.sources[0]]}),/Invalid V16/);
 const altered=structuredClone(report);altered.sources[0].receipt.sha256="bad";
 assert.throws(()=>prepare(altered),/Invalid V16/);
 assert.throws(()=>prepareRequest(report,config,{...approval,budgetId:"another-budget"}),/approval/);
 assert.throws(()=>prepareRequest(report,config,{...approval,evidenceDigest:"wrong"}),/approval/);
 assert.throws(()=>prepareRequest(report,{...config,enabled:false},approval),/configuration/);
 const req=prepareRequest(report,config,approval).req;
 assert.equal(req.store,false);assert.equal(req.max_output_tokens,2400);
 assert.equal(Object.hasOwn(req,"tools"),false);
 assert.equal(JSON.parse(req.input[2].content).sourceReceipts[0].sha256,p.evidence[0].sha256);
 let calls=0;
 const client={responses:{create:async(req,opts)=>{calls++;assert.equal(opts.maxRetries,0);assert.equal(opts.timeout,30000);return {status:"completed",id:"mock-response",output_text:JSON.stringify(draft)}}}};
 const args={filename:join(dir,"run.sqlite"),report,config,approval,client};
 const result=await runRehearsal(args);
 assert.equal(result.stage,"candidate-awaiting-independent-review");assert.equal(result.publicationAllowed,false);assert.equal(result.draft.writeEnabled,false);
 assert.deepEqual(await runRehearsal(args),result);assert.equal(calls,1);
 const changed={...approval,reviewerId:"other-reviewer"};
 await assert.rejects(()=>runRehearsal({...args,approval:changed}),/binding mismatch/);
 let failed=0;
 const broken={...args,filename:join(dir,"failed.sqlite"),client:{responses:{create:async()=>{failed++;throw Error("ambiguous provider failure")}}}};
 await assert.rejects(()=>runRehearsal(broken),/ambiguous provider failure/);
 await assert.rejects(()=>runRehearsal(broken),/already reserved/);assert.equal(failed,1);
 let concurrent=0;
 const race={...args,filename:join(dir,"race.sqlite"),client:{responses:{create:async()=>{concurrent++;return {status:"completed",output_text:JSON.stringify(draft)}}}}};
 const outcomes=await Promise.allSettled([runRehearsal(race),runRehearsal(race)]);
 assert.equal(concurrent,1);assert.equal(outcomes.filter(x=>x.status==="fulfilled").length,1);
 console.log("Knowledge generator V17: receipt, approval, replay, failure and concurrency checks passed (mock provider)");
 }finally{rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
