import test from "node:test";
import assert from "node:assert/strict";
import {reasonFromScopedText,scopedPremiseCandidate} from "../server/ahaScopedPremises.js";
const model=body=>"Modell for vurdering SAK-2025-01. "+body;
const log=body=>"Observasjoner for vurdering SAK-2025-01. "+body;
const original=(id,node,v)=>"Observasjon "+id+": «"+node+"» er "+v+".";
const correct=(id,prior,node,v)=>"Rettelse "+id+" erstatter "+prior+": «"+node+"» er "+v+".";
const withdraw=(id,prior,node)=>"Tilbaketrekking "+id+" erstatter "+prior+": «"+node+"» er trukket tilbake.";
function exercise(check){
 const values=["oppfylt","ikke oppfylt","uavklart"],value=v=>v==="oppfylt"?true:v==="ikke oppfylt"?false:null;
 for(const kind of ["necessary","equivalent"])for(const mode of ["all","any"]){
  const rule="«resultat» "+(kind==="necessary"?"forutsetter at":"er oppfylt hvis og bare hvis")+" «A» "+(mode==="all"?"og":"eller")+" «B» er oppfylt.";
  const m=model(rule);
  for(const before of values)for(const after of values)for(const other of values){
   const a=value(before),b=value(after),x=value(other);
   const expected=v=>{const g=mode==="all"?(v===false||x===false?false:v===true&&x===true?true:null):(v===true||x===true?true:v===false&&x===false?false:null);return kind==="necessary"&&g===true?null:g;};
   const l=log(original("O-01","A",before)+" «B» er "+other+". "+correct("O-02","O-01","A",after));
   for(const [note,article] of [[m,l],[l,m]]){
    const r=reasonFromScopedText({note,article});
    check(r?.available,expected(b),"new conclusion");
    check(r?.revision?.previous,expected(a),"prior conclusion");
    check(r?.revision?.changed,expected(a)!==expected(b),"changed");
    check(r?.revisionHistory.length,2,"history");
    check(r?.revision?.superseded[0],"O-01","superseded");
    check(r?.observations.find(o=>o.node==="A")?.id,"O-02","active");
    for(const h of r?.revisionHistory??[]){const e=h.evidence;check((e.source==="note"?note:article).slice(e.start,e.end),e.quote,"exact revision quote");}
    check(scopedPremiseCandidate({note,article})?.type,expected(b)===false?"tension":"pattern","candidate");
   }
  }
 }
 const m=model("«resultat» er oppfylt hvis og bare hvis «A» er oppfylt.");
 const base=original("O-01","A","oppfylt");
 const l=log(base+" "+correct("O-02","O-01","A","ikke oppfylt")+" "+withdraw("O-03","O-02","A"));
 const r=reasonFromScopedText({note:m,article:l});
 check(r?.available,null,"withdrawal not false");
 check(r?.revision?.previous,true,"history preserved");
 check(r?.revision?.superseded.join(","),"O-01,O-02","chain history");
 check(reasonFromScopedText({note:m,article:l+" "+correct("O-04","O-03","A","oppfylt")})?.available,true,"restore");
 for(const bad of [
  log(correct("O-02","O-01","A","oppfylt")),
  log(base+" "+correct("O-01","O-01","A","ikke oppfylt")),
  log(base+" "+correct("O-02","O-01","B","ikke oppfylt")),
  log(base+" "+correct("O-02","O-01","A","ikke oppfylt")+" "+correct("O-03","O-01","A","oppfylt")),
  log(base+" "+original("O-02","A","ikke oppfylt")),
  log(base+" «A» er ikke oppfylt."),
  log(base+" "+correct("O-02","O-01","A","ikke oppfylt").replace("erstatter","omtaler")),
  log(base+" "+correct("O-02","O-01","A","ikke oppfylt")+" Rettelse: Dokumentet er ugyldig."),
  l.replace("SAK-2025-01","SAK-2025-02")
 ])check(reasonFromScopedText({note:m,article:bad}),null,"reject invalid revision");
 check(reasonFromScopedText({note:m,article:log("«A» er oppfylt.")})?.available,true,"legacy");
}

test("explicit revisions replace only their active scoped observation and preserve previous reasoning",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
