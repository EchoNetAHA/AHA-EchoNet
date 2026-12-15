"use strict";
const {DatabaseSync}=require("node:sqlite");
const {createHash}=require("node:crypto");
const {isAbsolute}=require("node:path");
const {catalog,MAX_BYTES}=require("./knowledge-generator-source-acquisition.cjs");
const {buildRequest,envelope}=require("./knowledge-generator-model-worker.cjs");
const dossier=require("../data/kunnskapsgenerator/model-dossier.v13.json");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
function prepare(report){
 if(!report||report.version!==16||report.mode!=="fixed-catalog-live"||report.stage!=="source-receipts-ready-for-review"||report.sourceJobs!==catalog.length||report.completedSources!==catalog.length||report.newModelCalls!==0||report.publicationAllowed!==false||report.productionEnabled!==false||!Array.isArray(report.sources)||report.sources.length!==catalog.length)throw Error("Complete live V16 report required");
 const evidence=catalog.map(spec=>{
  const matches=report.sources.filter(x=>x&&x.id===spec.id);
  const row=matches[0],s=row?.receipt;
  if(matches.length!==1||row.status!=="done"||!Number.isSafeInteger(row.attempts)||row.attempts<1||row.attempts>3||!s||s.id!==spec.id||s.url!==spec.url||s.title!==spec.title||s.revision!==spec.revision||s.locator!==spec.locator||s.excerpt!==spec.anchor||s.truthStatus!=="not-reviewed"||s.sourceAuthenticity!=="not-established-by-hash"||s.hashScope!=="decoded-http-response-body-bytes"||typeof s.retrievedAt!=="string"||!Number.isFinite(Date.parse(s.retrievedAt))||!Number.isSafeInteger(s.byteCount)||s.byteCount<1||s.byteCount>MAX_BYTES||typeof s.sha256!=="string"||!/^[a-f0-9]{64}$/.test(s.sha256))throw Error("Invalid V16 evidence");
  return {id:s.id,url:s.url,title:s.title,revision:s.revision,locator:s.locator,excerpt:s.excerpt,retrievedAt:s.retrievedAt,byteCount:s.byteCount,sha256:s.sha256,hashScope:s.hashScope,truthStatus:s.truthStatus,sourceAuthenticity:s.sourceAuthenticity};
 });
 return {version:17,dossierId:dossier.id,dossierDigest:hash(dossier),evidence,evidenceDigest:hash(evidence),stage:"awaiting-factual-review-and-budget",publicationAllowed:false,productionEnabled:false};
}
function prepareRequest(report,config,approval){
 const prepared=prepare(report),req=buildRequest(dossier,config);
 // An attestation from a trusted host, not independent verification of identity or cost.
 if(!approval||approval.evidenceDigest!==prepared.evidenceDigest||approval.dossierDigest!==prepared.dossierDigest||approval.model!==config.model||approval.budgetId!==config.budgetId||approval.factualReview!=="approved-for-draft-only"||approval.costApproval!=="approved-single-call"||typeof approval.reviewerId!=="string"||!/^[a-zA-Z0-9._:-]{1,96}$/.test(approval.reviewerId))throw Error("Explicit bound review and budget approval required");
 req.input.push({role:"user",content:JSON.stringify({sourceReceipts:prepared.evidence,limitations:"Receipts record anchor observations and byte hashes, not authenticity or independent factual verification. Use only V13 premises. Do not claim the full texts were supplied or independently verified."})});
 return {prepared,req,approvalBinding:{reviewerId:approval.reviewerId,model:approval.model,budgetId:approval.budgetId}};
}
async function runRehearsal({filename,report,config,approval,client}){
 if(typeof filename!=="string"||!isAbsolute(filename)||typeof client?.responses?.create!=="function")throw Error("Trusted host configuration required");
 const {prepared,req,approvalBinding}=prepareRequest(report,config,approval);
 const binding=hash({prepared,req,approvalBinding}),db=new DatabaseSync(filename);
 try{
  db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS kg_model_v17(id INTEGER PRIMARY KEY CHECK(id=1),binding TEXT NOT NULL,state TEXT NOT NULL,result TEXT);");
  db.exec("BEGIN IMMEDIATE");
  let prior;
  try{
   prior=db.prepare("SELECT binding,state,result FROM kg_model_v17 WHERE id=1").get();
   if(prior&&prior.binding!==binding)throw Error("Rehearsal binding mismatch");
   if(!prior)db.prepare("INSERT INTO kg_model_v17 VALUES(1,?,'reserved',NULL)").run(binding);
   db.exec("COMMIT");
  }catch(e){db.exec("ROLLBACK");throw e;}
  if(prior){
   if(prior.state==="completed"&&prior.result)return JSON.parse(prior.result);
   throw Error("Model attempt already reserved; reconcile manually, no automatic retry");
  }
  // Reservation is durable before external I/O. A crash or ambiguous provider failure
  // deliberately consumes the attempt; this ledger does not guarantee exactly-once billing.
  const response=await client.responses.create(req,{maxRetries:0,timeout:30000});
  if(!response||response.status!=="completed"||typeof response.output_text!=="string"||response.output_text.length>30000)throw Error("Incomplete model result; attempt reserved");
  let draft;try{draft=JSON.parse(response.output_text)}catch{throw Error("Malformed model result; attempt reserved")}
  const result={version:17,stage:"candidate-awaiting-independent-review",draft:envelope(dossier,draft,"provider-response"),evidence:prepared.evidence,evidenceDigest:prepared.evidenceDigest,dossierDigest:prepared.dossierDigest,execution:{model:config.model,budgetId:config.budgetId,providerResponseId:typeof response.id==="string"?response.id:null,modelCalls:1},independentReview:"not-reviewed",publicationAllowed:false,productionEnabled:false};
  const changed=db.prepare("UPDATE kg_model_v17 SET state='completed',result=? WHERE id=1 AND binding=? AND state='reserved'").run(JSON.stringify(result),binding);
  if(changed.changes!==1)throw Error("Could not finalize reserved attempt");
  return result;
 }finally{db.close();}
}
module.exports={prepare,prepareRequest,runRehearsal};
