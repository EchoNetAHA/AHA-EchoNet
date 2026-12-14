import test from "node:test";
import assert from "node:assert/strict";
import {reasonFromScopedText,scopedPremiseCandidate} from "../server/ahaScopedPremises.js";
const model=body=>"Modell for vurdering SAK-2025-01. "+body;
const log=body=>"Observasjoner for vurdering SAK-2025-01. "+body;
const prefixes=[
 ["Målingen dokumenterer at ","reported_measurement"],
 ["Fagvurderingen antar at ","professional_assessment"],
 ["Hypotesen er at ","hypothesis"],
 ["Den udokumenterte påstanden er at ","unsupported_assertion"]
];
function exercise(check){
 const values=["oppfylt","ikke oppfylt","uavklart"];
 const val=x=>x==="oppfylt"?true:x==="ikke oppfylt"?false:null;
 for(const kind of ["necessary","equivalent"])for(const mode of ["all","any"])for(const [prefix,status] of prefixes){
  const a=model("«resultat» "+(kind==="necessary"?"forutsetter at":"er oppfylt hvis og bare hvis")+" «A» "+(mode==="all"?"og":"eller")+" «B» er oppfylt.");
  for(const x of values)for(const y of values){
   const b=log(prefix+"«A» er "+x+". «B» er "+y+".");
   const expected=v=>{const z=val(y),g=mode==="all"?(v===false||z===false?false:v===true&&z===true?true:null):(v===true||z===true?true:v===false&&z===false?false:null);return kind==="necessary"&&g===true?null:g;};
   const reported=expected(status==="reported_measurement"?val(x):null),conditional=expected(val(x));
   for(const [note,article] of [[a,b],[b,a]]){
    const r=reasonFromScopedText({note,article}),f=r?.observations.find(o=>o.node==="A");
    check(r?.available,reported,"main conclusion");
    check(r?.epistemicReview?.conditional,conditional,"conditional scenario");
    check(r?.epistemicReview?.changesConclusion,reported!==conditional,"difference");
    check(f?.epistemic,status,"status");
    check(f?.asserted,val(x),"declared claim");
    check(f?.available,status==="reported_measurement"?val(x):null,"admitted premise");
    const e=f?.evidence;check(e?(e.source==="note"?note:article).slice(e.start,e.end):undefined,e?.quote,"exact evidence");
    const candidate=scopedPremiseCandidate({note,article});
    check(candidate?.type,reported===false?"tension":"pattern","candidate");
    check(candidate?.causal_status,"not_causal","causal discipline");
    if(reported!==conditional)check(candidate?.insight.includes("betinget slutning"),true,"hypothetical label");
   }
  }
 }
 const a=model("«resultat» er oppfylt hvis og bare hvis «A» er oppfylt.");
 const weak=log("Hypotesen er at «A» er oppfylt.");
 for(const bad of [weak+" «A» er ikke oppfylt.",weak.replace("Hypotesen er at","Hypotesen er kanskje at"),weak+" Rettelse: Hypotesen er avvist.",weak.replace("SAK-2025-01","SAK-2025-02"),weak.replace("«A»","«B»")])
   check(reasonFromScopedText({note:a,article:bad}),null,"invalid claim");
 const alias=log("«A» og «alternativ» betegner samme begrep i denne vurderingen. Hypotesen er at «alternativ» er oppfylt.");
 const r=reasonFromScopedText({note:a,article:alias});
 check(r?.available,null,"alias still uncertain");
 check(r?.epistemicReview?.conditional,true,"alias scenario");
 check(r?.observations[0]?.originalNode,"alternativ","original alias");
 const b=log("Observasjon O-01: «A» er oppfylt. Rettelse O-02 erstatter O-01: «A» er ikke oppfylt.");
 check(reasonFromScopedText({note:a,article:b})?.revision?.previous,true,"revision remains");
 check(reasonFromScopedText({note:a,article:b})?.available,false,"revision active");
}

test("epistemic labels separate source-reported facts from conditional reasoning",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
