// Explicit local operator continuation. The existing register owns persistence,
// revision checks, reopening and work identities. No scheduler or product write.
import {createHash} from "node:crypto";
import {previewCognitiveKnowledgeRevision} from "./ahaResearchCognitiveRevision.js";
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const text=(x,n)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const blocked=reason=>({status:"blocked",reason,publicationAllowed:false,automaticExecution:false});
async function prepare({register,receiptContext,binding,decision,followups,editorialApproval=false}={}){
 if(editorialApproval!==true||typeof register?.snapshot!=="function")return blocked("explicit_local_review_required");
 const s=await register.snapshot();
 const result=await previewCognitiveKnowledgeRevision({receiptContext,binding,decision,editorialApproval,events:s.events,subscriptions:s.subscriptions});
 if(result.status!=="revision_preview")return blocked(result.reason??"revision_preview_required");
 const affected=result.reopened.map(h=>{
  const version=s.projection.versions.find(v=>v.id===h.version);
  return {claim:h.claim,scope:version?.scope??result.event.scope,version:h.version,reason:h.reason};
 });
 // The contested version is new, not present in the original snapshot.
 const missing=affected.filter(h=>!s.gaps.some(g=>g.claim===h.claim&&g.scope===h.scope));
 if(!Array.isArray(followups)||followups.length!==missing.length||new Set(followups.map(f=>JSON.stringify([f?.claim,f?.scope]))).size!==followups.length||followups.some(f=>!missing.some(h=>h.claim===f?.claim&&h.scope===f.scope&&h.version===f.version)||!text(f.question,4000)||!Array.isArray(f.products)||!f.products.length||f.products.length>32||f.products.some(p=>!text(p,160)||p.trim()!==p)||new Set(f.products).size!==f.products.length))return {...blocked("explicit_followups_required"),missing};
 const rows=followups.map(f=>({claim:f.claim,scope:f.scope,question:f.question,products:[...f.products].sort()})).sort((a,b)=>a.claim.localeCompare(b.claim)||a.scope.localeCompare(b.scope));
 const terms={revision:s.revision,event:result.event,reviewDigest:binding.reviewDigest,affected,followups:rows};
 return {status:"awaiting_local_commit_review",...terms,approvalDigest:digest(terms),publicationAllowed:false,automaticExecution:false};
}
export async function previewResearchContinuation(args){
 try{return await prepare(args);}catch{return blocked("continuation_preview_failed");}
}
export async function commitResearchContinuation({register,readCurrent,approval,localCommitApproved=false}={}){
 if(localCommitApproved!==true||typeof readCurrent!=="function"||typeof register?.appendReviewedContestWithFollowups!=="function"||!text(approval?.approvalDigest,64))return blocked("explicit_local_commit_required");
 try{
  const expected=approval.approvalDigest;
  const current=await readCurrent(),p=await prepare({...current,register});
  if(p.status!=="awaiting_local_commit_review"||p.approvalDigest!==expected)return blocked("continuation_approval_mismatch");
  const latest=await prepare({...await readCurrent(),register});
  if(latest.status!==p.status||latest.approvalDigest!==expected)return blocked("continuation_context_changed");
  const result=await register.appendReviewedContestWithFollowups(p.event,p.followups,p.revision);
  return {...result,publicationAllowed:false,automaticExecution:false};
 }catch{return blocked("local_commit_failed_or_state_uncertain");}
}
