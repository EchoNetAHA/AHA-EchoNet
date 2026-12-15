// Offline paired evaluation; reuse the existing five-criterion scoring contract.
// The case list is fixed before responses are collected. No filtering of failures.
import {createHash} from "node:crypto";
import {blindMemoryComparison} from "./memory-comparison.mjs";
import {score} from "./blind.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=r=>{throw Error(r);};
const criteria=["novelty","both_sources","correctness","scope","usefulness"];
const str=x=>typeof x==="string"&&x.trim().length>0;
export function packMemoryReview({plan,comparisons,secret}={}){
 if(!Array.isArray(plan)||!plan.length||plan.length>100||plan.some(x=>!str(x?.id)||!["insight","abstain"].includes(x.expected))||new Set(plan.map(x=>x.id)).size!==plan.length||!Array.isArray(comparisons)||comparisons.some(x=>!plan.some(p=>p.id===x?.caseId))||new Set(comparisons.map(x=>x.caseId)).size!==comparisons.length||!str(secret)||secret.length<16)fail("invalid_memory_review_plan");
 const sheet=[],key=[],errors=[];
 for(const p of plan){
  const c=comparisons.find(x=>x.caseId===p.id);
  if(c?.status!=="comparison_ready_for_blind_review"){errors.push(p.id);continue;}
  if(c.requests!==2||c.publicationAllowed!==false)fail("invalid_memory_comparison");
  const b=blindMemoryComparison({comparison:c,secret});
  sheet.push(b.sheet);key.push(b.key);
 }
 return {sheet,privateKey:{schema:"aha_memory_review_key_v1",plan:structuredClone(plan),planSha256:hash(plan),sheetSha256:hash(sheet),key,errors},publicationAllowed:false};
}
// Only the coordinator invokes this after ratings have been locked.
// Two distinct reviewer declarations are required; independence is not authenticated.
export function scoreMemoryReview({sheet,privateKey,reviews}={}){
 if(privateKey?.schema!=="aha_memory_review_key_v1"||!Array.isArray(privateKey.plan)||!Array.isArray(privateKey.key)||!Array.isArray(privateKey.errors)||!Array.isArray(sheet)||hash(sheet)!==privateKey.sheetSha256||hash(privateKey.plan)!==privateKey.planSha256)fail("review_packet_changed");
 const {plan,key,errors}=privateKey;
 if(!plan.length||plan.length>100||new Set(plan.map(x=>x.id)).size!==plan.length||plan.some(x=>!str(x.id)||!["insight","abstain"].includes(x.expected))||new Set([...key.map(k=>k.id),...errors]).size!==plan.length||key.length+errors.length!==plan.length||[...key.map(k=>k.id),...errors].some(id=>!plan.some(p=>p.id===id))||sheet.length!==key.length||key.some((k,i)=>k.id!==sheet[i]?.id||![k.X,k.Y].includes("control")||![k.X,k.Y].includes("memory")))fail("invalid_review_key");
 if(!Array.isArray(reviews)||reviews.length!==2||new Set(reviews.map(x=>x?.reviewerReference)).size!==2||reviews.some(x=>!str(x.reviewerReference)||x.independentReview!==true||x.blindToArm!==true||x.sheetSha256!==privateKey.sheetSha256||!Array.isArray(x.ratings)))fail("two_blind_reviewer_declarations_required");
 // Map to the existing baseline/reasoning score contract, not a second rubric.
 const mapped={key:key.map(k=>({id:k.id,X:k.X==="control"?"baseline":"reasoning",Y:k.Y==="control"?"baseline":"reasoning"})),errors};
 const labels=plan.map(({id,expected})=>({id,expected}));
 const scores=reviews.map(r=>score(mapped,r.ratings,labels));
 const complete=scores.every(s=>s.complete)&&errors.length===0;
 const expectedPositive=labels.filter(x=>x.expected==="insight").length,expectedNegative=labels.length-expectedPositive;
 const index=r=>new Map(r.ratings.map(x=>[x.id+":"+x.label,x]));
 const a=index(reviews[0]),b=index(reviews[1]);let jointlyRated=0,criterionAgreements=0,seriousDisagreements=0;
 for(const [id,r] of a){const other=b.get(id);if(!other)continue;jointlyRated++;criterionAgreements+=criteria.filter(k=>r[k]===other[k]).length;if(r.serious!==other.serious)seriousDisagreements++;}
 const summaries=scores.map(s=>{
  const control=s.totals.baseline,memory=s.totals.reasoning;
  return {control,memory,positiveUsefulGap:complete?s.positiveUsefulGap:null,negativeUsefulRefusalGap:complete&&expectedNegative?(memory.negativeUsefulRefusal-control.negativeUsefulRefusal)/expectedNegative:null,ratingsReceived:s.ratingsReceived};
 });
 return {status:complete?"ratings_complete":"ratings_incomplete",plannedCases:plan.length,pairedCases:key.length,unavailableCases:errors.length,expectedPositive,expectedNegative,ratingsExpectedPerReviewer:2*plan.length,reviewers:summaries,agreement:{jointlyRated,criterionAgreements,criterionComparisons:jointlyRated*criteria.length,seriousDisagreements},independence:"declared_not_verified",factualMerit:"requires_independent_interpretation",publicationAllowed:false,modelCalls:0};
}
