// Turn an explicit editorial outcome review into bounded research questions.
// Recompute the review; never accept a serialized verdict as evidence.
import {reviewOutcomeClaim} from "./outcome-claim-review.mjs";
const fields=["population","setting","outcome","period","condition"];
const str=(s,n=250)=>typeof s==="string"&&s.trim().length>0&&s.length<=n;
export function validateOutcomeRequirement(r){
 if(!r||Object.keys(r).length!==3||!["direct_outcome","comparative_effect","context_measurement","counterevidence","rival_explanation"].includes(r.kind)||!["observation","causal"].includes(r.minimum_strength)||!r.scope||Object.keys(r.scope).length!==fields.length||!fields.every(k=>str(r.scope[k])))throw Error("invalid_outcome_requirement");
 if(r.kind==="comparative_effect"&&r.minimum_strength!=="causal"||r.kind==="context_measurement"&&r.minimum_strength!=="observation")throw Error("invalid_outcome_strength");
 return {kind:r.kind,minimum_strength:r.minimum_strength,scope:Object.fromEntries(fields.map(k=>[k,r.scope[k]]))};
}
export function planOutcomeResearch({input,proposal,review}={}){
 const result=reviewOutcomeClaim({input,proposal,review});
 const policy={automatic_collection:false,canonical_write:false,model_calls:0,source_requests:0};
 if(result.status!=="insufficient_outcome_basis")return {status:"no_outcome_gap_admission",reason:result.reason,tasks:[],policy};
 if(result.reason==="unknown_effect_scope")return {status:"clarification_required",reason:result.reason,missing_scope:fields.filter(k=>result.research_need.scope[k]===null),tasks:[],policy};
 const scope=Object.fromEntries(fields.map(k=>[k,result.research_need.scope[k]])),minimum=result.research_need.minimum_strength;
 const context=fields.map(k=>k+": "+scope[k]).join("; ");
 const task=(kind,minimum_strength,question)=>({requirement:validateOutcomeRequirement({kind,minimum_strength,scope}),question:question+" Context: "+context+". Required evidence strength: "+minimum_strength+"."});
 const tasks=[task("direct_outcome",minimum,"What studies directly measure the specified outcome for the specified intervention or condition, rather than merely recommend it?")];
 if(minimum==="causal")tasks.push(task("comparative_effect","causal","What comparative evidence distinguishes the combined or specified intervention from its components, usual practice or other plausible explanations?"));
 tasks.push(task("context_measurement","observation","What observations document exposure, access, implementation and outcome measurement in the specified population and setting?"));
 return {status:"research_gaps_identified",reason:result.reason,tasks,policy};
}
