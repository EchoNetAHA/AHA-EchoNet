// Explicit source-by-source challenge to a reviewed outcome claim.
// No natural-language entailment, evidence discovery, or truth certification.
import {reviewOutcomeClaim} from "./outcome-claim-review.mjs";
import {buildPremiseRegister,checkAttribution} from "./premise-register.mjs";
import {validateOutcomeRequirement} from "./outcome-research-plan.mjs";
const fields=["population","setting","outcome","period","condition"];
const rank={observation:0,association:1,causal:2};
const str=(x,n=2000)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const policy={automatic_collection:false,canonical_write:false,model_calls:0,source_requests:0,independent_review:"required",claim_verified:false};
const blocked=reason=>({status:"blocked",reason,tasks:[],policy});
export function assessOutcomeChallenge({input,proposal,review,challengeReview}={}){
 const outcome=reviewOutcomeClaim({input,proposal,review});
 if(!["insufficient_outcome_basis","needs_independent_outcome_review"].includes(outcome.status))return blocked("outcome_claim_not_reviewable");
 const scope=outcome.research_need.scope,minimum=outcome.research_need.minimum_strength;
 if(!fields.every(k=>str(scope[k],250))||!["observation","causal"].includes(minimum))return blocked("outcome_scope_incomplete");
 if(!challengeReview||challengeReview.claim!==proposal.claim||!str(challengeReview.reviewer,200)||!Array.isArray(challengeReview.assessments)||challengeReview.assessments.length>input.sources.length)return blocked("explicit_challenge_review_required");
 const ids=new Set(input.sources.map(s=>s.id)),seen=new Set(),assessments=[];
 for(const a of challengeReview.assessments){
  if(!a||!ids.has(a.source_id)||seen.has(a.source_id)||!["supports","contradicts","not_addressed","uncertain"].includes(a.relation)||!str(a.reason)||!Array.isArray(a.quotes)||a.quotes.length>8||!a.scope||!fields.every(k=>a.scope[k]===null||str(a.scope[k],250))||a.strength!==null&&!["observation","association","causal","definition","hypothesis","recommendation"].includes(a.strength))return blocked("invalid_challenge_assessment");
  seen.add(a.source_id);
  assessments.push({premise_id:"challenged_claim",source_id:a.source_id,relation:a.relation,reason:a.reason,quotes:a.quotes,scope:a.scope,strength:a.strength});
 }
 let register;
 try{register=buildPremiseRegister({sources:input.sources,premises:[{id:"challenged_claim",statement:proposal.claim,scope,strength:minimum}],assessments});}
 catch{return blocked("unanchored_challenge_assessment");}
 const matrix=input.sources.map(s=>{
  const a=register.assessments.challenged_claim[s.id];
  if(!a)return {source_id:s.id,url:s.url,status:"not_assessed",reason:"no_editorial_assessment"};
  if(a.relation==="not_addressed"||a.relation==="uncertain")return {source_id:s.id,url:s.url,status:a.relation,reason:a.reason};
  // In the legacy attribution checker contradiction precedes strength check.
  // Explicitly require equivalent evidence strength in BOTH directions.
  const check=checkAttribution({register,premise_id:"challenged_claim",source_ids:[s.id],scope,strength:minimum});
  const sufficient=Object.hasOwn(rank,a.strength)&&rank[a.strength]>=rank[minimum];
  if(!sufficient)return {source_id:s.id,url:s.url,status:"insufficient_strength",direction:a.relation,reason:"minimum_evidence_strength_not_met"};
  if(check.status==="supported"||check.status==="contradicted")return {source_id:s.id,url:s.url,status:check.status==="supported"?"curated_support":"curated_counterevidence",reason:a.reason,quotes:a.quotes};
  return {source_id:s.id,url:s.url,status:"scope_unresolved",direction:a.relation,reason:check.reason??check.checks?.[0]?.reason??"scope_unresolved"};
 });
 const support=matrix.filter(x=>x.status==="curated_support").length,counter=matrix.filter(x=>x.status==="curated_counterevidence").length;
 const disposition=counter?(support?"contested":"counterevidence_requires_review"):support?"support_requires_review":"direct_outcome_evidence_not_established";
 return {status:"challenge_reviewed",disposition,matrix,counts:{documents:matrix.length,curated_support:support,curated_counterevidence:counter,not_assessed:matrix.filter(x=>x.status==="not_assessed").length},scope,minimum_strength:minimum,policy};
}
export function planOutcomeChallenge(args){
 const assessed=assessOutcomeChallenge(args);
 if(assessed.status!=="challenge_reviewed")return assessed;
 const {scope,minimum_strength:minimum}=assessed;
 const context=fields.map(k=>k+": "+scope[k]).join("; ");
 const task=(kind,question)=>({requirement:validateOutcomeRequirement({kind,minimum_strength:minimum,scope}),question:question+" Context: "+context+". Required evidence strength: "+minimum+"."});
 // Seek disconfirming findings even when there is curated supporting evidence.
 // Null results must not be interpreted as proof of no effect without design,
 // precision and applicability review.
 const tasks=[task("counterevidence","What directly relevant findings report no effect, adverse or contrary outcomes, or failures of the specified claim? Include study design, uncertainty, precision and limitations; absence of evidence is not evidence of absence."),task("rival_explanation","What evidence distinguishes the stated claim from the competing explanation or measurement alternative: "+args.proposal.alternative+"? Seek observations or comparisons that could favor either account.")];
 return {status:"research_gaps_identified",reason:"active_counterevidence_and_rival_review",challenge:assessed,tasks,policy};
}
