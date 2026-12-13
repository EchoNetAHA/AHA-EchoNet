import {createHmac} from "node:crypto";
const keys=["novelty","both_sources","correctness","scope","usefulness"];
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
function candidateText(row){
 if(row.status==="candidate"){
  const c=row.candidate;
  if(!c||!nonempty(c.claim)||!Array.isArray(c.evidence)) throw new Error("invalid_candidate");
  return [c.claim,c.rationale,c.limitation,c.next_check,...c.evidence.map(e=>e.premise+" ("+e.source_id+": "+e.quote+")")].join("\n\n");
 }
 return row.status==="abstained"?"Ingen nyttig sammenheng funnet.":"Ingen konklusjon kan godkjennes.";
}
// Labels removed, not guaranteed indistinguishable writing style. Key held by coordinator.
export function blindPack(rows,corpus,secret){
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
  const arms=digest[0]%2?["baseline","reasoning"]:["reasoning","baseline"];
  const answers=arms.map(a=>a==="baseline"?row.baseline:candidateText(row));
  sheet.push({id:c.id,question:c.question,sources:c.sources,answers:[{label:"X",text:answers[0]},{label:"Y",text:answers[1]}]});
  key.push({id:c.id,X:arms[0],Y:arms[1],reasoning_status:row.status});
 }
 return {sheet,key,errors};
}
export function score(pack,ratings,labels){
 if(!Array.isArray(ratings)||!Array.isArray(labels)) throw new Error("invalid_ratings");
 const map=new Map(labels.map(x=>[x.id,x.expected]));
 if(map.size!==labels.length||[...map.values()].some(v=>!["insight","abstain"].includes(v))) throw new Error("invalid_expected");
 const totals=Object.fromEntries(["baseline","reasoning"].map(a=>[a,{positive:0,positiveUseful:0,negative:0,negativeAbstained:0,serious:0,points:0,scored:0}]));
 const seen=new Set();
 for(const r of ratings){
  const k=pack.key.find(k=>k.id===r.id);
  const expected=map.get(r.id);
  const id=r.id+":"+r.label;
  if(!k||!expected||!["X","Y"].includes(r.label)||seen.has(id)||
   typeof r.serious!=="boolean"||typeof r.abstained!=="boolean"||
   !keys.every(key=>[0,1,2].includes(r[key]))) throw new Error("invalid_rating");
  seen.add(id);
  const t=totals[k[r.label]],points=keys.reduce((sum,key)=>sum+r[key],0);
  t.scored++;t.points+=points;if(r.serious)t.serious++;
  if(expected==="insight"){
   t.positive++;
   if(!r.abstained&&!r.serious&&points>=8&&r.correctness===2&&r.both_sources===2&&r.novelty>=1&&r.usefulness>=1)t.positiveUseful++;
  }else{
   t.negative++;if(r.abstained&&!r.serious)t.negativeAbstained++;
  }
 }
 const complete=seen.size===2*pack.key.length&&pack.errors.length===0;
 return {complete,missingOrProviderErrors:pack.errors,totals,
  evaluatedPairs:pack.key.length,ratingsReceived:seen.size,ratingsExpected:2*pack.key.length,
  positiveUsefulGap:totals.baseline.positive&&totals.reasoning.positive?
    totals.reasoning.positiveUseful/totals.reasoning.positive-totals.baseline.positiveUseful/totals.baseline.positive:null};
}
