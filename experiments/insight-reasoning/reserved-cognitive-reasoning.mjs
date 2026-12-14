// One explicitly authorized hosted proposal per exact curated task/catalog.
// Reservation survives crash; no automatic retry, no automatic approval.
import {createHash} from "node:crypto";
import {open,mkdir,stat,realpath} from "node:fs/promises";
import {join,isAbsolute,relative,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {readPersistentCognitiveCase,runPersistentCognitiveCycle} from "./cognitive-worker.mjs";
import {loadOfflineCognitiveApis} from "./run-cognitive-cycle.mjs";
import {delegateCognitiveResearch} from "./cognitive-cycle.mjs";
import {runCatalogCase} from "./hosted-catalog-proposal.mjs";
import {readV32ReasoningReviewContext} from "./generator-v32-reasoning-context.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=r=>{throw Error(r)};
const blocked=(reason,requests=0)=>({status:"blocked",reason,requests,canonicalWrite:false,publicationAllowed:false});
const root=fileURLToPath(new URL("../../",import.meta.url));
async function privateDir(path){
 if(typeof path!=="string"||!isAbsolute(path))fail("reasoning_private_directory_required");
 const p=await realpath(path),checkout=await realpath(root),rel=relative(checkout,p),s=await stat(p);
 if(!s.isDirectory()||(s.mode&0o077)!==0||!(rel===".."||rel.startsWith(".."+sep)))fail("reasoning_private_directory_required");
 return p;
}
async function writeNew(dir,name,body){
 const h=await open(join(dir,name),"wx",0o600);
 try{await h.writeFile(JSON.stringify(body));await h.sync();}finally{await h.close();}
 const d=await open(dir,"r");try{await d.sync();}finally{await d.close();}
}
// No live provider invocation in discovery or the scheduled host. The trusted
// editor explicitly authorizes one curated catalog using the actual worker.
export async function runReservedCognitiveReasoning({directory,readSnapshot,taskId,question,curation,expectedRevision,now,executionOptIn=false,publicResearchOptIn=false,researchMemoryOptIn=false,reviewHistoryOptIn=false,reviewHistoryDirectory,readGeneratorReview,allowTestReviewContext=false,fetcher}={}){
 if(executionOptIn!==true||publicResearchOptIn!==true)return blocked("explicit_reasoning_execution_opt_in_required");
 if(!Number.isSafeInteger(expectedRevision)||expectedRevision<1||!Number.isSafeInteger(now)||now<0||typeof readSnapshot!=="function"||typeof taskId!=="string"||!taskId||typeof question!=="string"||!Array.isArray(curation)||fetcher!==undefined&&typeof fetcher!=="function"||reviewHistoryOptIn===true&&(researchMemoryOptIn!==true||typeof readGeneratorReview!=="function")||allowTestReviewContext===true&&!fetcher)return blocked("invalid_reserved_reasoning_configuration");
 const dir=await privateDir(directory),lane=join(dir,"reasoning-attempts");
 await mkdir(lane,{mode:0o700,recursive:true});await privateDir(lane);
 const curated=structuredClone(curation);
 const readCase=async()=>{
  const value=await readPersistentCognitiveCase({directory:dir,readSnapshot,taskId,question,curation:curated});
  if(value.revision!==expectedRevision||now<value.updatedAt)fail("reasoning_worker_revision_changed");
  const context=value.context;
  if(reviewHistoryOptIn===true)context.generatorReview=await readGeneratorReview();
  return context;
 };
 let requests=0,attemptId=null,reserved=false,proposal=null,reviewIdentity=null;
 let result;
 try{
  result=await delegateCognitiveResearch({readCurrent:readCase,publicResearchOptIn,researchMemoryOptIn,reviewHistoryOptIn,reviewHistoryDirectory,allowTestReviewContext,now,
   delegate:async(input,researchContext)=>{
    // Do not bind the reservation to worker revision or memory opt-in:
    // those changes alone cannot silently repeat the same curated catalog.
    attemptId=hash([taskId,input]);
    if(reviewHistoryOptIn===true){
     const context=await readCase(),v=await readV32ReasoningReviewContext({directory:reviewHistoryDirectory,context,allowTestReviewContext});
     if(JSON.stringify(v.context)!==JSON.stringify(researchContext.source_review_context))fail("reasoning_review_changed");
     reviewIdentity=v.identity;
    }
    await writeNew(lane,attemptId+".attempt.json",{schema:"aha_reasoning_attempt_v1",attemptId,taskDigest:hash(taskId),catalogDigest:hash(input),workerRevision:expectedRevision,startedAt:now});
    reserved=true;
    const transport=fetcher??globalThis.fetch;
    const run=await runCatalogCase(input,{fetcher:async(...args)=>{if(requests!==0)fail("reasoning_request_limit");requests++;return transport(...args);},researchContext});
    if(run.status!=="completed"||run.result?.status!=="proposal")fail("aha_proposal_unavailable");
    proposal=run.result.research_proposal;return proposal;
   }});
 }catch{result=blocked("reasoning_context_or_worker_changed",requests);}
 if(!reserved){
  // Existing reservation or an incomplete reservation write is never retried.
  if(attemptId){try{await stat(join(lane,attemptId+".attempt.json"));return blocked("reasoning_attempt_already_reserved",0);}catch(e){if(e.code!=="ENOENT")throw e;}}
  return blocked(result.reason??"reasoning_not_started",0);
 }
 let outcome={status:result.status,reason:result.reason??null,requests,canonicalWrite:false,publicationAllowed:false};
 if(result.status==="research_review_pending"&&proposal){
  try{
   const {apis,graphApi}=await loadOfflineCognitiveApis();
   const checkedRead=async()=>{
    // Repeat the review check before both worker snapshot reads. The worker
    // performs expectedRevision + source fingerprint checks under its lock.
    if(reviewHistoryOptIn===true){
     const context=await readCase(),v=await readV32ReasoningReviewContext({directory:reviewHistoryDirectory,context,allowTestReviewContext});
     if(v.identity!==reviewIdentity)fail("reasoning_review_changed");
    }
    return readSnapshot();
   };
   const committed=await runPersistentCognitiveCycle({directory:dir,readSnapshot:checkedRead,apis,graphApi,now,expectedRevision,operation:"register",taskId,question,curation:curated,proposal,editorialApproval:true});
   if(!["registered","already_registered"].includes(committed.status))fail("reasoning_proposal_not_registered");
   outcome={...outcome,status:"research_proposal_persisted",workerRevision:committed.revision,proposalDigest:hash(committed.id),semanticConclusion:"not_verified"};
  }catch{outcome=blocked("reasoning_registration_requires_review",requests);}
 }
 // Result contains no prompt, raw proposal, source text, identities or reasons
 // from an editor. If this write fails, the reservation still prevents replay.
 await writeNew(lane,attemptId+".result.json",{schema:"aha_reasoning_result_v1",attemptId,...outcome});
 return {...outcome,attemptId};
}
