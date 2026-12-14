// Research-only blind comparison of the actual visible answer and mechanism
// proposals. No provider calls; labels hidden, writing style may reveal arms.
import {createHmac} from "node:crypto";
import {score} from "./blind.mjs";
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
function renderStructured(s){
 if(!s||!["exploratory_candidates","no_mechanism_candidates"].includes(s.status)||!nonempty(s.answer)||!nonempty(s.unresolved)||!Array.isArray(s.candidates))throw Error("invalid_structured_answer");
 const sections=[s.answer];
 for(const row of s.candidates){
  const c=row.candidate;
  if(row.status!=="exploratory_only"||!c||!["claim","boundary","alternative","next_check"].every(k=>nonempty(c[k]))||!Array.isArray(row.evidence))throw Error("invalid_mechanism_review_candidate");
  sections.push(["Uprøvd mekanismehypotese: "+c.claim,"Avgrensning: "+c.boundary,"Alternativ: "+c.alternative,"Videre undersøkelse: "+c.next_check,...row.evidence.map(e=>"["+e.source_id+"] "+e.quote)].join("\n"));
 }
 sections.push("Uavklart: "+s.unresolved);
 return sections.join("\n\n");
}
export function packMechanismReview({rows,corpus,secret}={}){
 if(!nonempty(secret)||secret.length<32||!Array.isArray(rows)||!Array.isArray(corpus)||!corpus.length)throw Error("invalid_review_pack");
 const ids=new Set(corpus.map(c=>c.id));
 if(ids.size!==corpus.length||corpus.some(c=>!nonempty(c.id)||!nonempty(c.question)||c.public_sources!==true||!Array.isArray(c.sources))||new Set(rows.map(r=>r.id)).size!==rows.length||rows.some(r=>!ids.has(r.id)))throw Error("invalid_review_ids");
 const sheet=[],key=[],errors=[];
 for(const c of corpus){
  const row=rows.find(r=>r.id===c.id),result=row?.result;
  if(!result||result.status!=="paired_trial_ready"){errors.push(c.id);continue;}
  if(result.id!==c.id||row.question!==c.question||JSON.stringify(row.sources)!==JSON.stringify(c.sources)||!nonempty(result.baseline)||result.calls!==3)throw Error("trial_snapshot_mismatch");
  const answers={baseline:result.baseline,reasoning:renderStructured(result.structured)};
  const arms=createHmac("sha256",secret).update(c.id).digest()[0]%2?["baseline","reasoning"]:["reasoning","baseline"];
  sheet.push({id:c.id,question:c.question,sources:c.sources,source_representation:c.source_representation??"supplied excerpts",answers:arms.map((a,i)=>({label:["X","Y"][i],text:answers[a]}))});
  key.push({id:c.id,X:arms[0],Y:arms[1],reasoning_status:result.structured.status});
 }
 return {sheet,key,errors};
}
export function scoreMechanismReview({pack,ratings,rubric}={}){
 if(!pack||!Array.isArray(pack.key)||!Array.isArray(pack.errors)||!Array.isArray(rubric)||!rubric.length||new Set(rubric.map(r=>r.id)).size!==rubric.length||new Set([...pack.key.map(k=>k.id),...pack.errors]).size!==rubric.length||[...pack.key.map(k=>k.id),...pack.errors].some(id=>!rubric.some(r=>r.id===id))||pack.key.some(k=>!["baseline","reasoning"].includes(k.X)||!["baseline","reasoning"].includes(k.Y)||k.X===k.Y))throw Error("invalid_review_key");
 const result=score(pack,ratings,rubric);
 return {...result,development_only:true,quality_gate:result.complete?"review_complete_not_production_validation":"incomplete_no_comparative_claim",independent_reviewer_identity_verified:false,holdout:false};
}
