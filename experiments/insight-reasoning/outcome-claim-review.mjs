// Conservative editorial claim boundary for a catalog proposal.
// A recommendation to perform an intervention is not evidence that the
// intervention works. Explicit reviewer classification is required; this
// is not a natural-language entailment or automatic factual verifier.
import {checkProposal,prepareCatalog} from "./catalog-proposal.mjs";
import {buildPremiseRegister,checkAttribution} from "./premise-register.mjs";
const types=["planning_proposal","hypothesis","observed_outcome","causal_effect"];
const fields=["population","setting","outcome","period","condition"];
const str=(x,n=3000)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const output=(status,reason,extra={})=>({status,reason,...extra,policy:{semantic_claim_verified:false,independent_review:"required",automatic_promotion:false,canonical_write:false,model_calls:0}});
export function reviewOutcomeClaim({input,proposal,review}={}){
 const checked=checkProposal(input,proposal);
 if(checked.status!=="proposal")return output("blocked","proposal_basis_unavailable");
 if(!review||review.claim!==proposal.claim||!types.includes(review.kind)||!str(review.reason)||!str(review.reviewer,200)||!Array.isArray(review.outcome_bindings)||review.outcome_bindings.length>12)return output("blocked","explicit_claim_review_required");
 if(!review.scope||!fields.every(k=>review.scope[k]===null||str(review.scope[k],250)))return output("blocked","invalid_claim_scope");
 const required=review.kind==="causal_effect"?"causal":review.kind==="observed_outcome"?"observation":null;
 const researchNeed={scope:{...review.scope},minimum_strength:required,question:"Which evidence directly addresses the specified intervention or condition and outcome in the specified population, setting and period?",alternative:proposal.alternative,next_check:proposal.next_check};
 if(!required){
  if(review.outcome_bindings.length)return output("blocked","unexpected_outcome_binding");
  return output("needs_semantic_review","proposal_or_hypothesis_not_established_effect",{kind:review.kind,research_need:researchNeed});
 }
 if(fields.some(k=>review.scope[k]===null))return output("insufficient_outcome_basis","unknown_effect_scope",{kind:review.kind,research_need:researchNeed});
 if(!review.outcome_bindings.length)return output("insufficient_outcome_basis","direct_outcome_evidence_missing",{kind:review.kind,research_need:researchNeed});
 const {data,usable}=prepareCatalog(input),reg=buildPremiseRegister(data);
 const seen=new Set(),checks=[];
 for(const b of review.outcome_bindings){
  const step=data.steps.find(s=>s.id===b?.basis_id);
  if(!step||step.kind!=="premise"||!proposal.basis_ids.includes(step.id)||!usable.some(s=>s.id===step.id)||seen.has(step.id)||!str(b.reason)||!Array.isArray(b.source_ids)||!b.source_ids.length||new Set(b.source_ids).size!==b.source_ids.length||b.source_ids.some(id=>!step.source_ids.includes(id)))return output("blocked","invalid_outcome_binding");
  seen.add(step.id);
  const check=checkAttribution({register:reg,premise_id:step.premise_id,source_ids:b.source_ids,scope:review.scope,strength:required});
  checks.push({basis_id:step.id,status:check.status,reason:check.reason??null});
 }
 if(checks.some(c=>c.status!=="supported"))return output("insufficient_outcome_basis","outcome_scope_or_strength_mismatch",{kind:review.kind,checks,research_need:researchNeed});
 // Matching curated premises still cannot establish the meaning of the
 // full prose claim or the scientific validity of the underlying evidence.
 return output("needs_independent_outcome_review","curated_outcome_bindings_supported",{kind:review.kind,checks,research_need:researchNeed});
}
