import test from "node:test";
import assert from "node:assert/strict";
import {reasonFromScopedText,scopedPremiseCandidate} from "../server/ahaScopedPremises.js";
const model=body=>"Modell for vurdering SAK-2025-01. "+body;
const log=body=>"Observasjoner for vurdering SAK-2025-01. "+body;
const eq=(a,b)=>"«"+a+"» og «"+b+"» betegner samme begrep i denne vurderingen.";
const diff=(a,b)=>"«"+a+"» og «"+b+"» betegner forskjellige begreper i denne vurderingen.";
const obs=(a,v)=>"«"+a+"» er "+v+".";
function exercise(check){
 const a=model("«leveranse» er oppfylt hvis og bare hvis «lager» er oppfylt.");
 const names=["varebeholdning","lagerstatus","beholdning"];
 for(const name of names)for(const value of ["oppfylt","ikke oppfylt","uavklart"])for(const definition of [eq("lager",name),eq(name,"lager"),"Med «"+name+"» menes «lager» i denne vurderingen."]){
   const expected=value==="oppfylt"?true:value==="ikke oppfylt"?false:null;
   for(const [m,l] of [[a+" "+definition,log(obs(name,value))],[a,log(definition+" "+obs(name,value))]]){
     for(const [note,article] of [[m,l],[l,m]]){
       const r=reasonFromScopedText({note,article});
       check(r?.available,expected,"conclusion");
       check(r?.observations[0]?.node,"lager","canonical");
       check(r?.observations[0]?.originalNode,name,"original");
       for(const e of [...(r?.equivalences??[]),...(r?.rules??[]),...(r?.observations??[])].map(x=>x.evidence)){
         check((e.source==="note"?note:article).slice(e.start,e.end),e.quote,"exact span");
       }
       check(scopedPremiseCandidate({note,article})?.type,expected===false?"tension":"pattern","candidate");
     }
   }
 }
 const b=log(obs("beholdning","oppfylt"));
 check(reasonFromScopedText({note:a,article:b}),null,"no guessed synonym");
 const chain=eq("lager","varebeholdning")+" "+eq("varebeholdning","beholdning");
 for(const defs of [chain,eq("varebeholdning","beholdning")+" "+eq("lager","varebeholdning")]){
  const r=reasonFromScopedText({note:a+" "+defs,article:b});
  check(r?.available,true,"transitive");
  check(r?.equivalences.length,2,"both definitions");
 }
 for(const wrong of [
  a+" "+chain+" "+diff("lager","beholdning"),
  a+" "+eq("lager","beholdning").replace("samme","lignende"),
  a+" "+eq("lager","beholdning").replace("i denne vurderingen","i en annen vurdering"),
  a+" "+eq("lager","beholdning")+" "+eq("buss","tog"),
  a+" "+eq("lager","beholdning")+" Rettelse: Betegnelsene er ulike."
 ])check(reasonFromScopedText({note:wrong,article:b}),null,"unsafe definition");
 check(reasonFromScopedText({note:a+" "+eq("lager","beholdning"),article:b+" "+obs("lager","ikke oppfylt")}),null,"contradictory aliases");
 check(reasonFromScopedText({note:a+" "+eq("lager","beholdning"),article:b.replace("SAK-2025-01","SAK-2025-02")}),null,"scope mismatch");
 const two=model("«leveranse» er oppfylt hvis og bare hvis «lager» og «transport» er oppfylt.");
 check(reasonFromScopedText({note:two+" "+eq("lager","transport"),article:log(obs("lager","oppfylt"))}),null,"no collapse of distinct model inputs");
 const plain=reasonFromScopedText({note:a,article:log(obs("lager","oppfylt"))});
 check(plain?.available,true,"legacy");
}

test("scoped concept equivalence preserves evidence, scope and logical distinctions",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
