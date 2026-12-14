"use strict";
const {DatabaseSync}=require("node:sqlite");
const {createHash}=require("node:crypto");
const {isAbsolute}=require("node:path");
const {prepareProviderJob}=require("./knowledge-generator-provider-queue.cjs");
const {prepareOfflineRequest,validateOfflineDraft,rehearseOffline}=require("./knowledge-generator-dossier-model-contract.cjs");
const {buildContentEvaluation,assessContentEvaluation}=require("./knowledge-generator-evaluation.cjs");
const {previewAssessed,readSnapshot}=require("./knowledge-generator-target-preview.cjs");
const {captureTarget}=require("./knowledge-generator-target-snapshot.cjs");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function readCompleted(args,decision,approval,modelLedger){
 if(typeof modelLedger!=="string"||!isAbsolute(modelLedger)||modelLedger===args.filename)throw Error("Separate absolute model ledger required");
 const p=prepareProviderJob(args,decision,approval),db=new DatabaseSync(modelLedger,{readOnly:true});
 let row;
 try{row=db.prepare("SELECT binding,state,result,result_digest FROM kg_v29_job WHERE id=1").get();}finally{db.close();}
 if(!row||row.state!=="completed"||row.binding!==p.binding||typeof row.result!=="string"||row.result.length>60000)throw Error("Matching completed model job required");
 const x=JSON.parse(row.result),u=x.execution?.usage;
 if(row.result_digest!==hash(x)||x.version!==29||x.mode!=="provider-draft-awaiting-independent-review"||x.binding!==p.binding||x.contractDigest!==p.preflight.contractDigest||x.candidateDigest!==p.preflight.candidateDigest||x.reviewPacketDigest!==p.preflight.reviewPacketDigest||x.decisionDigest!==p.preflight.decisionDigest||x.execution?.model!==p.approval.model||x.execution?.budgetId!==p.approval.budgetId||x.execution?.clientInvocations!==1||!u||!Number.isSafeInteger(u.inputTokens)||u.inputTokens<0||!Number.isSafeInteger(u.outputTokens)||u.outputTokens<0||u.outputTokens>2400||u.totalTokens!==u.inputTokens+u.outputTokens||x.independentReview!=="not-reviewed"||x.targetDuplicateCheck!=="not-performed"||x.publicationAllowed!==false||x.productionEnabled!==false)throw Error("Completed model result binding mismatch");
 if(!equal(validateOfflineDraft(args,decision,x.content),x.content))throw Error("Stored draft mismatch");
 if(prepareProviderJob(args,decision,approval).binding!==p.binding)throw Error("History changed during evaluation");
 return x;
}
function qualityFor(args,decision,origin,result,snapshot,review){
 const content=validateOfflineDraft(args,decision,result.content);
 const p=prepareOfflineRequest(args,decision);
 if(result.contractDigest!==p.contract.contractDigest||result.candidateDigest!==p.contract.candidateDigest)throw Error("Draft contract mismatch");
 const evaluation=buildContentEvaluation(args.packet,content,{origin,result});
 // An unreviewed draft still gets a lexical scan, but never an editorial approval.
 const pending={evaluationDigest:evaluation.evaluationDigest,items:evaluation.items.map(i=>({...i,status:"pending-review"}))};
 const assessed=review===undefined?null:assessContentEvaluation(args.packet,evaluation,review);
 const preview=previewAssessed(assessed||pending,snapshot);
 const report={version:30,mode:"read-only-quality-pipeline",origin,contractDigest:p.contract.contractDigest,draftDigest:hash(result),evaluation,assessment:assessed,targetPreview:preview,reviewedItems:assessed?.reviewedItems||0,semanticClearance:false,providerIdentityVerified:false,independentApprovals:0,publicationAllowed:false,writeEnabled:false,productionEnabled:false,blockers:["independent-factual-review-required","semantic-duplicate-check-required","target-owner-approval-required","target-ci-required"]};
 if(prepareOfflineRequest(args,decision).contract.contractDigest!==p.contract.contractDigest)throw Error("History changed during quality pipeline");
 return {...report,qualityDigest:hash(report)};
}
function evaluateCompleted({decision,approval,modelLedger,snapshot,editorialReview,...args}){
 readSnapshot(snapshot);
 const result=readCompleted(args,decision,approval,modelLedger);
 return qualityFor(args,decision,"completed-v29-ledger-unverified-provider-identity",result,snapshot,editorialReview);
}
async function evaluateReference({snapshot,editorialReview,...args}){
 readSnapshot(snapshot);
 const result=await rehearseOffline({...args,adapter:async()=>require("../data/kunnskapsgenerator/model-reference-draft.v13.json").content});
 return qualityFor(args,undefined,"v13-reference-fixture-not-model-generated",result,snapshot,editorialReview);
}
module.exports={readCompleted,evaluateCompleted,evaluateReference};
if(require.main===module){
 const fs=require("node:fs");
 (async()=>{
 if(process.argv.length!==5)throw Error("Usage: node scripts/knowledge-generator-quality-pipeline.cjs PACKET QUEUE HISTORY_LEDGER");
 const load=f=>{const s=fs.statSync(f);if(!s.isFile()||s.size<1||s.size>8*1024*1024)throw Error("Invalid input size");return JSON.parse(fs.readFileSync(f,"utf8"));};
 const [packet,queue,filename]=process.argv.slice(2),capture=await captureTarget({token:process.env.GH_TOKEN||""});
 const quality=await evaluateReference({packet:load(packet),queue:load(queue),filename,snapshot:capture.snapshot});
 console.log(JSON.stringify({quality,targetCapture:capture.summary,providerCalls:0},null,2));
 })().catch(e=>{console.error("Quality pipeline stopped: "+e.message);process.exitCode=1;});
}
