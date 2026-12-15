import test from "node:test";
import assert from "node:assert/strict";
import {parseScopedPremises,reasonFromScopedText} from "../server/ahaScopedPremises.js";
import {pairedSourceConflict} from "../server/ahaPairedSourceConflict.js";
const model=body=>"Modell for vurdering SAK-2025-01. "+body;
const log=body=>"Observasjoner for vurdering SAK-2025-01. "+body;
const forms=[
  xs=>"«resultat» forutsetter at "+xs+" er oppfylt.",
  xs=>"For at «resultat» skal være oppfylt, må "+xs+" være oppfylt.",
  xs=>"«resultat» er bare oppfylt dersom "+xs+" er oppfylt.",
  xs=>"«resultat» er oppfylt hvis og bare hvis "+xs+" er oppfylt."
];
function exercise(check){
 const values=["oppfylt","ikke oppfylt","uavklart"];
 for(const form of forms)for(const [join,mode] of [[" og ","all"],[" eller ","any"]]){
  const a=model(form("«a», «b»"+join+"«c»")),p=parseScopedPremises(a,"note");
  check(p?.rules[0]?.mode,mode,"mode");
  if(!p)continue;
  for(const x of values)for(const y of values)for(const z of values){
   const b=log("«a» er "+x+". «b» er "+y+". «c» er "+z+".");
   const vals=[x,y,z],yes=vals.filter(v=>v==="oppfylt").length,no=vals.filter(v=>v==="ikke oppfylt").length;
   const group=mode==="all"?no?false:yes===3?true:null:yes?true:no===3?false:null;
   const expected=p.rules[0].kind==="necessary"&&group===true?null:group;
   for(const [note,article] of [[a,b],[b,a]]){
    const r=reasonFromScopedText({note,article});
    check(r?.available,expected,"reason");
    for(const premise of [...(r?.rules??[]),...(r?.observations??[])]){
     const e=premise.evidence;
     check((e.source==="note"?note:article).slice(e.start,e.end),e.quote,"span");
    }
    check(pairedSourceConflict({note,article})?.type,expected===false?"tension":"pattern","candidate");
   }
  }
 }
 const a=model("«leveranse» forutsetter at «lager» og «transport» er oppfylt. «transport» er oppfylt hvis og bare hvis «tog» eller «buss» er oppfylt.");
 const b=log("«lager» er oppfylt. «tog» er ikke oppfylt. «buss» er oppfylt.");
 check(reasonFromScopedText({note:a,article:b})?.available,null,"nested necessary");
 check(reasonFromScopedText({note:a,article:b.replace("«lager» er oppfylt","«lager» er ikke oppfylt")})?.available,false,"nested failure");
 check(reasonFromScopedText({note:a.replace("forutsetter at","er oppfylt hvis og bare hvis"),article:b})?.available,true,"nested equivalent");
 for(const bad of [b.replace("SAK-2025-01","SAK-2025-02"),b+" Rettelse: Transporten er ukjent.",b.replace("er oppfylt","kan være oppfylt"),b+" «lager» er ikke oppfylt.",b.replace("«lager»","«annet lager»")])
  check(reasonFromScopedText({note:a,article:bad}),null,"bad observation");
 for(const bad of [a.replace("forutsetter at","kan påvirkes av"),a.replace(" og "," og «kontroll» eller "),a.replace("«transport» er oppfylt.","«lager» er oppfylt."),a+" Modellen ble trukket tilbake."])
  check(reasonFromScopedText({note:bad,article:b}),null,"bad model");
}

test("scoped language forms preserve logic, exact source spans and rejection controls",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
