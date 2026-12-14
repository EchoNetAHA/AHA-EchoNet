"use strict";
const {DatabaseSync}=require("node:sqlite");
const {createHash}=require("node:crypto");
const {isAbsolute}=require("node:path");
const {prepareOfflineRequest,validateOfflineDraft}=require("./knowledge-generator-dossier-model-contract.cjs");
const {previewRevision}=require("./knowledge-generator-premise-revision.cjs");
const {validatePacket}=require("./knowledge-generator-review-entry.cjs");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const identifier=(s,min=1)=>typeof s==="string"&&s.length>=min&&s.length<=96&&/^[a-zA-Z0-9._:-]+$/.test(s);
const MAX_INPUT_BYTES=24000,MAX_OUTPUT_TOKENS=2400;
function inspectJob(args,decision){
 const p=prepareOfflineRequest(args,decision),packet=validatePacket(args.packet);
 const blockers=[];
 if(!decision||p.contract.unresolvedPremiseIds.length)blockers.push("explicit-premise-decision-required");
 if(decision){
  const v=previewRevision(args,decision);
  if(v.agendaDigest!==p.contract.agendaDigest)throw Error("History changed during preflight");
  if(v.working.some(x=>x.dispositions.some(d=>d.status==="unresolved")))blockers.push("unresolved-source-review");
  if(v.working.some(x=>x.action==="propose-replacement"||x.action==="propose-suspension"))blockers.push("revision-not-activated");
 }
 const inputBytes=Buffer.byteLength(JSON.stringify(p.request.input)+JSON.stringify(p.request.text),"utf8");
 if(inputBytes>MAX_INPUT_BYTES)blockers.push("input-byte-limit");
 const result={version:29,mode:"provider-job-preflight",contractDigest:p.contract.contractDigest,candidateDigest:p.contract.candidateDigest,historyHead:p.contract.historyHead,reviewPacketDigest:packet.reviewPacketDigest,decisionDigest:p.contract.decisionDigest,premiseIds:p.contract.premises.map(x=>x.id),inputBytes,maxInputBytes:MAX_INPUT_BYTES,maxOutputTokens:MAX_OUTPUT_TOKENS,maximumAttemptsPerLedger:1,blockers,approvalRequired:["full-text-and-premise-review","explicit-single-paid-call","provider-project-budget-confirmation"],providerCalls:0,publicationAllowed:false,productionEnabled:false};
 return {...result,preflightDigest:hash(result)};
}
function prepareProviderJob(args,decision,approval){
 const preflight=inspectJob(args,decision);
 if(preflight.blockers.length)throw Error("Preflight blocked: "+preflight.blockers.join(","));
 if(!approval||approval.version!==29||approval.preflightDigest!==preflight.preflightDigest||approval.contractDigest!==preflight.contractDigest||approval.reviewPacketDigest!==preflight.reviewPacketDigest||approval.factualReview!=="reviewed-full-text-and-allowed-premises-for-draft"||approval.costApproval!=="approved-single-paid-call"||approval.projectBudget!=="provider-project-budget-confirmed-by-host"||!identifier(approval.reviewerId)||!identifier(approval.budgetId,8)||!identifier(approval.model)||approval.maxInputBytes!==MAX_INPUT_BYTES||approval.maxOutputTokens!==MAX_OUTPUT_TOKENS)throw Error("Explicit bound factual and cost approval required");
 const p=prepareOfflineRequest(args,decision);
 if(p.contract.contractDigest!==preflight.contractDigest)throw Error("History changed during approval");
 const req={model:approval.model,store:false,max_output_tokens:MAX_OUTPUT_TOKENS,input:p.request.input,text:p.request.text};
 const binding=hash({preflight,request:req,approval:{reviewerId:approval.reviewerId,budgetId:approval.budgetId,model:approval.model}});
 return {preflight,req,binding,approval:{reviewerId:approval.reviewerId,budgetId:approval.budgetId,model:approval.model}};
}
function withLedger(filename,fn){
 if(typeof filename!=="string"||!isAbsolute(filename))throw Error("Absolute persistent model ledger required");
 const db=new DatabaseSync(filename);
 try{
 db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS kg_v29_job(id INTEGER PRIMARY KEY CHECK(id=1),binding TEXT NOT NULL,state TEXT NOT NULL,result TEXT,result_digest TEXT);");
 return fn(db);
 }finally{db.close();}
}
function transaction(db,fn){db.exec("BEGIN IMMEDIATE");try{const r=fn();db.exec("COMMIT");return r;}catch(e){db.exec("ROLLBACK");throw e;}}
function enqueueJob({modelLedger,decision,approval,...args}){
 if(modelLedger===args.filename)throw Error("Separate model ledger required");
 const p=prepareProviderJob(args,decision,approval);
 return withLedger(modelLedger,db=>transaction(db,()=>{
 const prior=db.prepare("SELECT binding,state FROM kg_v29_job WHERE id=1").get();
 if(prior&&prior.binding!==p.binding)throw Error("Model ledger binding mismatch");
 if(!prior)db.prepare("INSERT INTO kg_v29_job VALUES(1,?,'queued',NULL,NULL)").run(p.binding);
 return {version:29,binding:p.binding,state:prior?.state||"queued",preflight:p.preflight,providerCalls:0,publicationAllowed:false};
 }));
}
function usageFrom(response){
 const u=response.usage;
 if(!u||!Number.isSafeInteger(u.input_tokens)||u.input_tokens<0||!Number.isSafeInteger(u.output_tokens)||u.output_tokens<0||u.output_tokens>MAX_OUTPUT_TOKENS||u.total_tokens!==u.input_tokens+u.output_tokens)throw Error("Missing or invalid provider token accounting");
 return {inputTokens:u.input_tokens,outputTokens:u.output_tokens,totalTokens:u.total_tokens};
}
async function executeJob({modelLedger,decision,approval,enabled,clientFactory,...args}){
 if(enabled!==true||typeof clientFactory!=="function"||modelLedger===args.filename)throw Error("Explicit paid execution and separate persistent ledger required");
 const p=prepareProviderJob(args,decision,approval);
 const claim=withLedger(modelLedger,db=>transaction(db,()=>{
  const row=db.prepare("SELECT binding,state,result,result_digest FROM kg_v29_job WHERE id=1").get();
  if(!row||row.binding!==p.binding)throw Error("Matching queued job required");
  if(row.state==="completed"){
   const result=JSON.parse(row.result);
   if(row.result_digest!==hash(result)||result.binding!==p.binding||result.publicationAllowed!==false)throw Error("Stored model result integrity mismatch");
   return {cached:result};
  }
  if(row.state!=="queued")throw Error("Model attempt already reserved; reconcile manually");
  const n=db.prepare("UPDATE kg_v29_job SET state='reserved' WHERE id=1 AND state='queued' AND binding=?").run(p.binding);
  if(n.changes!==1)throw Error("Model reservation failed");
  return {reserved:true};
 }));
 if(claim.cached)return claim.cached;
 // Any failure after reservation consumes the one attempt, even if no provider call occurred.
 const client=clientFactory();
 if(typeof client?.responses?.create!=="function")throw Error("Model client unavailable; attempt reserved");
 const response=await client.responses.create(p.req,{maxRetries:0,timeout:30000});
 if(response?.status!=="completed"||typeof response.output_text!=="string"||response.output_text.length>30000)throw Error("Incomplete provider result; attempt reserved");
 const usage=usageFrom(response),current=prepareProviderJob(args,decision,approval);
 if(current.binding!==p.binding)throw Error("History changed during provider call; attempt reserved");
 const content=validateOfflineDraft(args,decision,JSON.parse(response.output_text));
 const after=prepareProviderJob(args,decision,approval);
 if(after.binding!==p.binding)throw Error("History changed during validation; attempt reserved");
 const result={version:29,mode:"provider-draft-awaiting-independent-review",binding:p.binding,contractDigest:p.preflight.contractDigest,candidateDigest:p.preflight.candidateDigest,reviewPacketDigest:p.preflight.reviewPacketDigest,decisionDigest:p.preflight.decisionDigest,content,execution:{model:p.approval.model,budgetId:p.approval.budgetId,providerResponseId:typeof response.id==="string"?response.id:null,providerReportedModel:typeof response.model==="string"?response.model:null,usage,clientInvocations:1},independentReview:"not-reviewed",targetDuplicateCheck:"not-performed",publicationAllowed:false,productionEnabled:false};
 withLedger(modelLedger,db=>transaction(db,()=>{
 const n=db.prepare("UPDATE kg_v29_job SET state='completed',result=?,result_digest=? WHERE id=1 AND binding=? AND state='reserved'").run(JSON.stringify(result),hash(result),p.binding);
 if(n.changes!==1)throw Error("Model result finalization failed");
 }));
 return result;
}
function readJson(f){
 const fs=require("node:fs"),fd=fs.openSync(f,"r");
 try{const s=fs.fstatSync(fd);if(!s.isFile()||s.size<1||s.size>8*1024*1024)throw Error("Invalid input size");return JSON.parse(fs.readFileSync(fd,"utf8"));}finally{fs.closeSync(fd);}
}
async function cli(argv,env=process.env){
 const [action,packetPath,queuePath,filename,reviewPath,decisionPath,approvalPath,modelLedger,flag]=argv;
 if(action==="inspect"&&[4,6].includes(argv.length)){
  const args={packet:readJson(packetPath),queue:readJson(queuePath),filename,...(reviewPath?{review:readJson(reviewPath)}:{})};
  return inspectJob(args,decisionPath?readJson(decisionPath):undefined);
 }
 if(!["enqueue","execute"].includes(action)||argv.length!==(action==="enqueue"?8:9))throw Error("Usage: inspect PACKET QUEUE HISTORY [REVIEW DECISION] | enqueue PACKET QUEUE HISTORY REVIEW DECISION APPROVAL MODEL_LEDGER | execute PACKET QUEUE HISTORY REVIEW DECISION APPROVAL MODEL_LEDGER --execute-paid-once");
 const args={packet:readJson(packetPath),queue:readJson(queuePath),filename,review:readJson(reviewPath),decision:readJson(decisionPath),approval:readJson(approvalPath),modelLedger};
 if(action==="enqueue")return enqueueJob(args);
 if(flag!=="--execute-paid-once"||env.AHA_KG_ENABLE_PAID_MODEL!=="1"||typeof env.OPENAI_API_KEY!=="string"||!env.OPENAI_API_KEY.trim())throw Error("Paid model execution is disabled");
 return executeJob({...args,enabled:true,clientFactory:()=>{const {OpenAI}=require("openai");return new OpenAI({apiKey:env.OPENAI_API_KEY,baseURL:"https://api.openai.com/v1",maxRetries:0,timeout:30000});}});
}
module.exports={inspectJob,prepareProviderJob,enqueueJob,executeJob,cli};
if(require.main===module)cli(process.argv.slice(2)).then(x=>console.log(JSON.stringify(x,null,2))).catch(()=>{console.error("Provider job stopped. Check approval, current history and ledger. Never retry a reserved attempt automatically.");process.exitCode=1;});
