// Review-first bridge to the existing versioned knowledge ledger.
// No canonical writes, automatic withdrawal or inference from missing evidence.
import {reviewCognitiveReceipts} from "./ahaResearchCognitiveReview.js";
import {reviewOpenFullText} from "./ahaResearchFullTextReview.js";
import {replayResearchKnowledge} from "./ahaResearchKnowledgeRevision.js";
const str=(x,n=160)=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=n;
const blocked=reason=>({status:"blocked",reason,notices:[],reopened:[],canonicalWrite:false,publicationAllowed:false});
export async function previewCognitiveKnowledgeRevision({receiptContext,events,subscriptions=[],binding,decision,editorialApproval=false}={}){
 try{
  const review=receiptContext?.kind==="open-fulltext"?reviewOpenFullText(receiptContext):await reviewCognitiveReceipts(receiptContext);
  if(review.status!=="reviewed_pending_independent_decision")return blocked("current_receipt_review_required");
  const ledger=replayResearchKnowledge(events,subscriptions);
  if(!ledger)return blocked("invalid_knowledge_ledger");
  if(!str(binding?.claim)||!str(binding.version)||!str(binding.scope)||binding.reviewDigest!==review.reviewDigest)return blocked("explicit_current_claim_binding_required");
  const head=ledger.heads.find(h=>h.claim===binding.claim),version=ledger.versions.find(v=>v.id===binding.version);
  if(!head||head.version!==binding.version||head.scope!==binding.scope||version?.status!=="active"||version.statement!==review.claim)return blocked("claim_binding_not_current");
  const request={claim:binding.claim,version:binding.version,researchId:review.researchId,reviewDigest:review.reviewDigest,disposition:review.disposition,action:"independent_impact_review"};
  if(decision===undefined)return {status:"review_required",request,notices:[],reopened:[],canonicalWrite:false,publicationAllowed:false};
  if(editorialApproval!==true||decision.action!=="contest"||!str(decision.id)||!str(decision.reviewRef)||!str(decision.reviewerRef)||decision.reviewerRef===review.reviewerRef||!str(decision.reason,4000)||decision.reviewDigest!==review.reviewDigest)return blocked("explicit_separate_contest_decision_required");
  if(!["contested","counterevidence_requires_review"].includes(review.disposition))return blocked("comparable_counterevidence_required");
  const event={id:decision.id,claim:binding.claim,scope:binding.scope,expected:binding.version,action:"contest",evidenceRef:"cognitive-receipt-review:"+review.reviewDigest,reviewRef:decision.reviewRef,reason:decision.reason};
  const after=replayResearchKnowledge([...events,event],subscriptions);
  if(!after)return blocked("knowledge_revision_rejected");
  const changes=after.journal.at(-1).changes,changed=new Set(changes.map(x=>x.claim));
  return {status:"revision_preview",request,event,changes,notices:after.outbox.filter(n=>n.event===event.id),reopened:after.reopened.filter(x=>changed.has(x.claim)),canonicalWrite:false,publicationAllowed:false};
 }catch{return blocked("invalid_revision_context");}
}
