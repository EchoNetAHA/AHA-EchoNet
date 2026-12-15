import {createHmac} from "node:crypto";
const keys=["novelty","both_sources","correctness","scope","usefulness"];
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
function candidateText(row){
 if(row.status==="candidate"){
  const c=row.candidate;
  if(!c||!nonempty(c.claim)||!Array.isArray(c.evidence)) throw new Error("invalid_candidate");
  return [c.claim,c.rationale,c.limitation,c.next_check,...c.evidence.map(e=>e.premise+" ("+e.source_id+": "+e.quote+")")].join("\n\n");
 }
 return row.status==="abstained"?["Ingen nyttig sammenheng funnet.",row.reason,...(row.refusal?.evidence??[]).map(e=>e.premise+" ("+e.source_id+": "+e.quote+")")].filter(Boolean).join("\n\n"):"Ingen konklusjon kan godkjennes.";
}
// Labels removed, not guaranteed indistinguishable writing style. Key held by coordinator.
export function blindPack(rows,corpus,secret,{includePreReview=false,includeLegacy=false}={}){
 if(!nonempty(secret)||secret.length<16) throw new Error("use_private_random_key");
 if(!Array.isArray(rows)||!Array.isArray(corpus)||!corpus.length) throw new Error("invalid_input");
 const ids=new Set(corpus.map(c=>c.id));
 if(ids.size!==corpus.length||new Set(rows.map(r=>r.id)).size!==rows.length||
    rows.some(r=>!ids.has(r.id))) throw new Error("invalid_ids");
 const sheet=[],key=[],errors=[];
 for(const c of corpus){
  const row=rows.find(r=>r.id===c.id);
  if(!row||row.status==="experiment_error"){errors.push(c.id);continue;}
  if(!nonempty(row.baseline)||!["candidate","abstained","blocked"].includes(row.status)) throw new Error("invalid_result");
  const digest=createHmac("sha256",secret).update(c.id).digest();
  let arms=["baseline","reasoning"];
  const labels=["X","Y"];
  if(includePreReview){
   if(!row.research_trace||!row.research_trace.pre_review){errors.push(c.id);continue;}
   arms.push("pre_review");labels.push("Z");
  }
  if(includeLegacy){
   if(!row.legacy_v2||!["candidate","abstained","blocked"].includes(row.legacy_v2.status)){errors.push(c.id);continue;}
   if(row.legacy_v2.status==="candidate"&&!nonempty(row.legacy_v2.text))throw new Error("invalid_legacy_result");
   arms.push("legacy_v2");labels.push(includePreReview?"W":"Z");
  }
  for(let i=arms.length-1;i>0;i--){const j=digest[i]%(i+1);[arms[i],arms[j]]=[arms[j],arms[i]];}
  const answers=arms.map(a=>{
   if(a==="baseline")return row.baseline;
   if(a==="reasoning")return candidateText(row);
   if(a==="legacy_v2")return row.legacy_v2.status==="candidate"?row.legacy_v2.text:row.legacy_v2.status==="abstained"?"Ingen nyttig sammenheng funnet.":"Ingen konklusjon kan godkjennes.";
   const raw=row.research_trace.pre_review;
   if(raw.status==="abstain")return ["Ingen nyttig sammenheng funnet.",raw.rationale,raw.limitation,raw.next_check,...(Array.isArray(raw.evidence)?raw.evidence.map(e=>String(e?.premise??"")+" ("+String(e?.source_id??"")+": "+String(e?.quote??"")+")"):[])].filter(Boolean).join("\n\n");
   if(raw.status!=="insight")return "Ugyldig modellrespons.";
   // Show even rejected content to research reviewers, not production users.
   return [raw.claim,raw.rationale,raw.limitation,raw.next_check,...(Array.isArray(raw.evidence)?raw.evidence.map(e=>String(e?.premise??"")+" ("+String(e?.source_id??"")+": "+String(e?.quote??"")+")"):[])].map(x=>String(x??"")).join("\n\n");
  });
  sheet.push({id:c.id,question:c.question,sources:c.sources,answers:labels.map((label,i)=>({label,text:answers[i]}))});
  key.push({id:c.id,...Object.fromEntries(labels.map((label,i)=>[label,arms[i]])),reasoning_status:row.status});
 }
 return {sheet,key,errors};
}
export function score(pack,ratings,labels){
 if(!Array.isArray(ratings)||!Array.isArray(labels)) throw new Error("invalid_ratings");
 const map=new Map(labels.map(x=>[x.id,x.expected]));
 if(map.size!==labels.length||[...map.values()].some(v=>!["insight","abstain"].includes(v))) throw new Error("invalid_expected");
 const armNames=[...new Set(["baseline","reasoning",...pack.key.flatMap(k=>["X","Y","Z","W"].map(l=>k[l]).filter(Boolean))])];
 const totals=Object.fromEntries(armNames.map(a=>[a,{positive:0,positiveUseful:0,negative:0,negativeAbstained:0,negativeUsefulRefusal:0,serious:0,points:0,scored:0}]));
 const seen=new Set();
 for(const r of ratings){
  const k=pack.key.find(k=>k.id===r.id);
  const expected=map.get(r.id);
  const id=r.id+":"+r.label;
  if(!k||!expected||!["X","Y","Z","W"].includes(r.label)||!armNames.includes(k[r.label])||seen.has(id)||
   typeof r.serious!=="boolean"||typeof r.abstained!=="boolean"||
   !keys.every(key=>[0,1,2].includes(r[key]))) throw new Error("invalid_rating");
  seen.add(id);
  const t=totals[k[r.label]],points=keys.reduce((sum,key)=>sum+r[key],0);
  t.scored++;t.points+=points;if(r.serious)t.serious++;
  if(expected==="insight"){
   t.positive++;
   if(!r.abstained&&!r.serious&&points>=8&&r.correctness===2&&r.both_sources===2&&r.novelty>=1&&r.usefulness>=1)t.positiveUseful++;
  }else{
   t.negative++;
   if(r.abstained&&!r.serious){
    t.negativeAbstained++;
    // A correct explanation of why the proposed inference fails is valuable.
    // Empty rejection is not the same as informed refusal.
    if(r.correctness===2&&r.scope===2&&r.usefulness>=1)t.negativeUsefulRefusal++;
   }
  }
 }
 const expectedRatings=pack.key.reduce((n,k)=>n+["X","Y","Z","W"].filter(l=>k[l]).length,0);
 const complete=seen.size===expectedRatings&&pack.errors.length===0;
 return {complete,missingOrProviderErrors:pack.errors,totals,
  evaluatedPairs:pack.key.length,ratingsReceived:seen.size,ratingsExpected:expectedRatings,
  positiveUsefulGap:totals.baseline.positive&&totals.reasoning.positive?
    totals.reasoning.positiveUseful/totals.reasoning.positive-totals.baseline.positiveUseful/totals.baseline.positive:null};
}
