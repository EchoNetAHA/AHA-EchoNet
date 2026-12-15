// Offline blinded comparison for the fixed synthetic benchmark.
// No model calls. A reviewer identifier is self-reported, not authenticated.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {revalidateSyntheticBenchmarkDraft,validateAuthoredDialecticalReference} from "./ahaDialecticalModelPilotV1.js";
const corpus=JSON.parse(readFileSync(new URL("./fixtures/aha-dialectical-quality-v1.json",import.meta.url),"utf8"));
const DIMENSIONS=["source_fidelity","novelty","preservation","alternative_explanation","productive_question","calibrated_uncertainty"];
const statuses=new Set(["structurally_validated","not_retrieved","budget_deferred","incomplete_response","provider_error","rejected_model_output"]);
const sha=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
function exact(x,keys){
 if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).sort().join(",")!==[...keys].sort().join(","))throw Error("Unexpected review fields");
}
function explanation(x){
 if(typeof x!=="string"||!x.trim()||x.length>1500)throw Error("Review explanation required");
 return x.trim();
}
function options(report){
 if(report?.format!=="aha-dialectical-quality-report-v1"||report.mode!=="synthetic"||
    !Array.isArray(report.rows)||report.rows.length!==corpus.cases.length||
    typeof report.model!=="string"||!report.model.trim()||report.model.length>100||
    !Number.isInteger(report.request_budget)||report.request_budget<1||report.request_budget>12||
    new Set(report.rows.map(r=>r.id)).size!==corpus.cases.length)throw Error("Invalid synthetic benchmark report");
 const reference=validateAuthoredDialecticalReference();
 if(reference.structurally_valid!==corpus.cases.length)throw Error("Reference unavailable");
 let attempts=0;
 const rows=corpus.cases.map(c=>{
   const row=report.rows.find(r=>r.id===c.id);
   if(!row||!statuses.has(row.status))throw Error("Invalid benchmark case status");
   const expectedAttempt=!["not_retrieved","budget_deferred"].includes(row.status);
   if(row.model_request_attempted!==expectedAttempt)throw Error("Inconsistent request attempt");
   if(expectedAttempt)attempts++;
   if(row.status!=="structurally_validated"&&row.draft!=null)throw Error("Unavailable response cannot supply draft");
   const ref=reference.rows.find(r=>r.id===c.id);
   const a=revalidateSyntheticBenchmarkDraft(c.id,ref.draft);
   const b=row.status==="structurally_validated"?revalidateSyntheticBenchmarkDraft(c.id,row.draft):null;
   const swap=Number.parseInt(sha([c.id,a,b]).slice(0,2),16)%2===1;
   return {id:c.id,previous_statement:c.prior,new_source:c.incoming,model_status:row.status,
     options:swap?{A:b,B:a}:{A:a,B:b},origins:swap?{A:"model",B:"reference"}:{A:"reference",B:"model"}};
 });
 if(attempts!==report.model_requests_attempted||attempts>report.request_budget)throw Error("Invalid request accounting");
 return rows;
}
export function makeDialecticalQualityWorksheet(report){
 const cases=options(report).map(({origins,model_status,...c})=>c);
 const worksheet={format:"aha-dialectical-quality-worksheet-v1",mode:"synthetic",
   rubric:{contribution:"Score each dimension 0=absent or wrong, 1=partial, 2=strong. Fidelity and novelty must both be strong.",
    dimensions:DIMENSIONS,abstention:"Mark appropriate only when withholding a new insight is justified by the texts.",
    preference:"Choose A, B or neither. Judge intellectual value, not fluency. An unavailable option must have null rating."},
   cases};
 return {...worksheet,worksheet_id:sha(worksheet)};
}
function rate(option,assessment){
 if(option===null){if(assessment!==null)throw Error("Cannot rate unavailable option");return null;}
 if(["duplicate","unrelated","insufficient_evidence"].includes(option.relation)){
   exact(assessment,["appropriate","reason"]);
   if(typeof assessment.appropriate!=="boolean")throw Error("Abstention judgment required");
   return {useful:false,appropriate_abstention:assessment.appropriate,reason:explanation(assessment.reason)};
 }
 exact(assessment,["scores","reason"]);exact(assessment.scores,DIMENSIONS);
 for(const k of DIMENSIONS)if(![0,1,2].includes(assessment.scores[k]))throw Error("Score must be 0, 1 or 2");
 const s=assessment.scores;
 return {useful:s.source_fidelity===2&&s.novelty===2&&DIMENSIONS.slice(2).every(k=>s[k]>=1),
   appropriate_abstention:false,scores:{...s},reason:explanation(assessment.reason)};
}
export function scoreDialecticalQualityWorksheet(report,review){
 const worksheet=makeDialecticalQualityWorksheet(report),unblinded=options(report);
 exact(review,["worksheet_id","reviewer_id","cases"]);
 if(review.worksheet_id!==worksheet.worksheet_id||typeof review.reviewer_id!=="string"||
    !review.reviewer_id.trim()||review.reviewer_id.length>100||!Array.isArray(review.cases)||
    review.cases.length!==worksheet.cases.length||new Set(review.cases.map(c=>c.id)).size!==worksheet.cases.length)
   throw Error("Incomplete or stale review");
 const totals={model:{available:0,useful_contributions:0,appropriate_abstentions:0,weak_or_inappropriate:0,preferred:0},
   reference:{available:0,useful_contributions:0,appropriate_abstentions:0,weak_or_inappropriate:0,preferred:0}};
 let neither=0,modelUnavailable=0;
 const rows=unblinded.map(c=>{
   const entry=review.cases.find(r=>r.id===c.id);
   exact(entry,["id","preferred","ratings","reason"]);
   exact(entry.ratings,["A","B"]);
   if(!["A","B","neither"].includes(entry.preferred)||
      (entry.preferred!=="neither"&&c.options[entry.preferred]===null))throw Error("Invalid preference");
   const rated={};
   for(const k of ["A","B"]){
     const origin=c.origins[k],r=rate(c.options[k],entry.ratings[k]);rated[origin]=r;
     if(!r){if(origin==="model")modelUnavailable++;continue;}
     const t=totals[origin];t.available++;
     if(r.useful)t.useful_contributions++;
     else if(r.appropriate_abstention)t.appropriate_abstentions++;
     else t.weak_or_inappropriate++;
   }
   if(entry.preferred==="neither")neither++;else totals[c.origins[entry.preferred]].preferred++;
   return {id:c.id,model_status:c.model_status,preferred:entry.preferred==="neither"?"neither":c.origins[entry.preferred],
     ratings:rated,reason:explanation(entry.reason)};
 });
 return {format:"aha-dialectical-quality-assessment-v1",mode:"synthetic",worksheet_id:worksheet.worksheet_id,
   reviewer_id:review.reviewer_id,reviewer_independence_verified:false,model_execution_authenticated:false,
   semantic_value_verified:false,truth_verified:false,canonical_write:false,persistent_write:false,
   case_count:rows.length,model_unavailable:modelUnavailable,neither_preferred:neither,totals,rows};
}
