// Research-only append-and-reassess. Reopen the trusted local archive and
// revalidate its original request, rather than trusting serialized review output.
// The caller supplies an editorial mapping; no automatic semantic inference.
import {reviewCollectedSource} from "./collected-source-review.mjs";
import {assessMechanismCandidate,assessExplanatoryBasis,planExplanatoryInvestigation} from "./mechanism-register.mjs";
import {mechanismResearchQuestion} from "./research-agenda.mjs";
import {createHash} from "node:crypto";
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const str=x=>typeof x==="string"&&x.trim().length>0&&x.length<=2000;
const fields=["population","setting","outcome","period","condition"];
const sameScope=(a,b)=>a&&b&&fields.every(k=>a[k]===b[k]);
const blocked=reason=>({status:"blocked",reason,model_calls:0,source_requests:0,canonical_write:false});
export async function reassessCollectedMechanism({proposal,catalog,alternative_binding,check_id,collection,mappingApproval=false,discrimination}={}){
 if(mappingApproval!==true)return blocked("explicit_mechanism_mapping_required");
 try{
  const initial=assessMechanismCandidate({proposal,catalog});
  if(initial.status==="blocked"&&initial.reason!=="mechanism_evidence_rejected")return blocked(initial.reason);
  const originPlan=planExplanatoryInvestigation({proposal});
  const task=originPlan.tasks?.find(t=>t.check_id===check_id);
  if(!task)return blocked("unknown_mechanism_check");
  const expectedQuestion=mechanismResearchQuestion(originPlan,task);
  if(collection?.review?.question!==expectedQuestion)return blocked("mechanism_question_mismatch");
  const reviewed=await reviewCollectedSource(collection);
  if(reviewed.status!=="editorial_assessment_ready_for_review")return blocked(reviewed.reason);
  if(reviewed.question!==expectedQuestion||reviewed.hypothesis!==proposal.claim)return blocked("mechanism_question_mismatch");
  const originalRefs=collection.context.agenda.rows.find(r=>r.id===reviewed.research_id)?.source_refs;
  if(!Array.isArray(originalRefs)||!Array.isArray(catalog?.sources)||new Set(catalog.sources.map(s=>s.url)).size!==catalog.sources.length||!originalRefs.every(ref=>{
   const doc=collection.context.documents.find(d=>d.id===ref.record_id);
   return doc&&catalog.sources.some(s=>s.url===ref.url&&s.text===doc.text);
  }))return blocked("original_catalog_snapshot_mismatch");
  const before={assessment:assessExplanatoryBasis({proposal,catalog,alternative_binding}),plan:planExplanatoryInvestigation({proposal,catalog,alternative_binding})};
  const next=structuredClone(catalog);
  let rival=alternative_binding?structuredClone(alternative_binding):undefined;
  const existing=check_id==="rival_explanation"?rival:next.bindings.find(x=>x.check_id===check_id);
  const reviewedPremise=reviewed.premise;
  if(existing){
   const p=next.premises.find(p=>p.id===existing.premise_id);
   if(!p||p.statement!==reviewedPremise.statement||p.strength!==reviewedPremise.strength||!sameScope(p.scope,reviewedPremise.scope)||!sameScope(existing.scope,reviewedPremise.scope))return blocked("premise_mapping_mismatch");
  }else if(check_id==="rival_explanation"&&!str(discrimination))return blocked("rival_discrimination_required");
  const existingSource=next.sources.find(s=>s.id===reviewed.source.id||s.url===reviewed.source.url);
  if(existingSource&&(existingSource.id!==reviewed.source.id||existingSource.url!==reviewed.source.url||existingSource.text!==reviewed.source.text))return blocked("source_revision_conflict");
  if(!existingSource)next.sources.push(reviewed.source);
  const substantive=["supports","contradicts"].includes(reviewed.assessment.relation);
  const premiseId=existing?.premise_id??reviewedPremise.id;
  if(next.assessments.some(a=>a.premise_id===premiseId&&a.source_id===reviewed.source.id))return blocked("duplicate_source_assessment");
  if(!existing){
   if(next.premises.some(p=>p.id===premiseId))return blocked("premise_identity_conflict");
   next.premises.push(reviewedPremise);
  }
  next.assessments.push({...reviewed.assessment,premise_id:premiseId});
  // Inconclusive material is preserved, not used to fulfill a check.
  if(substantive){
   if(existing)existing.source_ids=[...new Set([...existing.source_ids,reviewed.source.id])];
   else{
    const binding={premise_id:premiseId,source_ids:[reviewed.source.id],scope:reviewedPremise.scope,strength:reviewedPremise.strength};
    if(check_id==="rival_explanation")rival={...binding,discrimination};
    else next.bindings.push({check_id,...binding});
   }
  }
  const after={assessment:assessExplanatoryBasis({proposal,catalog:next,alternative_binding:rival}),plan:planExplanatoryInvestigation({proposal,catalog:next,alternative_binding:rival})};
  if(after.plan.status==="blocked")return blocked(after.plan.reason);
  const previous=before.plan.checks?.find(x=>x.check_id===check_id)?.state??"unavailable";
  const current=after.plan.checks?.find(x=>x.check_id===check_id)?.state??"unavailable";
  return {status:"reassessment_ready_for_review",check_id,previous_state:previous,current_state:current,
   change:previous===current?"unchanged":current==="contradicted"?"counterevidence_added":current==="curated_support"?"curated_support_added":"assessment_changed",
   before,after,catalog:next,alternative_binding:rival??null,
   revision:{previous_digest:digest([proposal,catalog,alternative_binding??null]),next_digest:digest([proposal,next,rival??null]),review_id:reviewed.review.review_id,reviewer_id:reviewed.review.reviewer_id,source_revision:reviewed.source_revision,research_id:reviewed.research_id,relation:reviewed.assessment.relation},
   hypothesis:proposal.claim,requires_independent_review:true,canonical_write:false,publication_allowed:false,model_calls:0,source_requests:0};
 }catch{return blocked("mechanism_reassessment_validation_failed");}
}
