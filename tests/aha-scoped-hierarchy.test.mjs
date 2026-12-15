import test from "node:test";
import assert from "node:assert/strict";
import {reasonFromHierarchy,scopedHierarchyCandidate} from "../server/ahaScopedHierarchy.js";
import {pairedSourceConflict} from "../server/ahaPairedSourceConflict.js";
const model=body=>"Begrepsmodell for vurdering SAK-2025-01. "+body;
const cases=body=>"Tilfeller for vurdering SAK-2025-01. "+body;
const edge=(a,b)=>"«"+a+"» er en underkategori av «"+b+"».";
const prop=(a,p,v=true)=>"Alle tilfeller av «"+a+"» har "+(v?"":"ikke ")+"egenskapen «"+p+"».";
const mem=(a,b)=>"«"+a+"» er et tilfelle av «"+b+"».";
const ask=(a,p)=>"Vurder om «"+a+"» har egenskapen «"+p+"».";
function exercise(check){
 for(const names of [["elbil","bil","kjøretøy","bil 1","egenskap P"],["gran","bartre","tre","tre 7","egenskap Q"],["roman","bok","publikasjon","verk 2","egenskap R"]]){
  const [a,b,c,x,p]=names;
  const es=[edge(a,b),edge(b,c)];
  for(const e of [es,es.slice().reverse()])for(const target of [a,b,c])for(const v of [true,false]){
   const m=model([...e,prop(target,p,v)].join(" ")),l=cases(mem(x,a)+" "+ask(x,p));
   for(const [note,article] of [[m,l],[l,m]]){
    const r=reasonFromHierarchy({note,article});
    check(r?.value,v,"directional inheritance");
    check(r?.supports[0]?.path.length,target===a?2:target===b?3:4,"proof length");
    for(const item of r?.supports[0]?.path??[]){const z=item.evidence;check((z.source==="note"?note:article).slice(z.start,z.end),z.quote,"exact proof span");}
    check(scopedHierarchyCandidate({note,article})?.type,"pattern","candidate");
   }
  }
  const m=model([...es,prop(a,p)].join(" "));
  check(reasonFromHierarchy({note:m,article:cases(mem(x,c)+" "+ask(x,p))})?.value,null,"no reverse inheritance");
  check(reasonFromHierarchy({note:m,article:cases(mem(x,a)+" "+ask(x,"ukjent"))})?.value,null,"no unknown property inference");
  const l=cases(mem(x,a)+" "+ask(x,p));
  for(const bad of [m+" "+edge(c,a),m+" "+prop(c,p,false),m+" "+prop(a,p,false),m+" "+edge(a,b),
    m.replace("Alle tilfeller","Trolig alle tilfeller"),m+" Rettelse: Regelen er trukket tilbake.",m.replace("underkategori","del"),
    m.replace(prop(a,p),prop(a,x)),m.replace(edge(a,b),edge(a,x))])check(reasonFromHierarchy({note:bad,article:l}),null,"unsafe model");
  for(const bad of [l.replace("SAK-2025-01","SAK-2025-02"),l+" Rettelse: Tilfellet er feilklassifisert.",l+" "+mem(x,a),
    l.replace(mem(x,a),mem(x,a)+" "+mem("annet tilfelle",c)),l.replace(mem(x,a),mem(a,a)).replace(ask(x,p),ask(a,p))])
    check(reasonFromHierarchy({note:m,article:bad}),null,"unsafe case");
 }
 // Diamond graph: multiple paths to the same parent are not multiple facts.
 const m=model([edge("A","B"),edge("A","C"),edge("B","D"),edge("C","D"),prop("D","P")].join(" "));
 const l=cases(mem("X","A")+" "+ask("X","P"));
 const r=reasonFromHierarchy({note:m,article:l});
 check(r?.value,true,"diamond");check(r?.supports.length,1,"deduplicated property");
}

test("scoped category inheritance preserves direction, type, evidence and uncertainty",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
test("hierarchy is wired into paired source synthesis",()=>{const a=model(edge("elbil","kjøretøy")+" "+prop("kjøretøy","P"));const b=cases(mem("bil 1","elbil")+" "+ask("bil 1","P"));assert.equal(pairedSourceConflict({note:a,article:b}).insight,scopedHierarchyCandidate({note:a,article:b}).insight);});

function exerciseQuantifiers(check){
 const m=body=>model(edge("A","B")+" "+body);
 const l=body=>cases(mem("X","A")+" "+ask("X","P")+(body?" "+body:""));
 const claim=(q)=>q+" tilfeller av «B» har egenskapen «P».";
 const condition=(form,neg=false)=>"Alle tilfeller av «B» har "+(neg?"ikke ":"")+"egenskapen «P» "+form+" «Q».";
 const observed=v=>"«X» har "+(v?"":"ikke ")+"egenskapen «Q».";
 for(const [quantifier,value] of [["Alle",true],["Ingen",false],["De fleste",null],["Noen",null]]){
  for(const [note,article] of [[m(claim(quantifier)),l("")],[l(""),m(claim(quantifier))]]){
   const r=reasonFromHierarchy({note,article});
   check(r?.value,value,"quantifier");
   check(r?.limited.length,value===null?1:0,"limited");
   check(scopedHierarchyCandidate({note,article})?.type,"pattern","candidate");
  }
 }
 for(const form of ["dersom de har egenskapen","med unntak av tilfeller med egenskapen"])for(const neg of [false,true])for(const state of [true,false,null]){
  const a=m(condition(form,neg)),b=l(state===null?"":observed(state));
  const applies=state!==null&&state===(form==="dersom de har egenskapen");
  for(const [note,article] of [[a,b],[b,a]]){
   const r=reasonFromHierarchy({note,article});
   check(r?.value,applies?!neg:null,"conditional");
   check(r?.blocked[0]?.reason,applies?undefined:state===null?"condition_unknown":"condition_not_met","blocked");
   for(const item of r?.supports[0]?.path??[]){const e=item.evidence;check((e.source==="note"?note:article).slice(e.start,e.end),e.quote,"conditional evidence");}
  }
 }
 const a=m(condition("dersom de har egenskapen")),b=l(observed(true));
 for(const bad of [b+" "+observed(false),b.replace("«Q»","«R»"),b.replace("«X» har","«Y» har"),b+" Rettelse: Observasjonen er feil."])
  check(reasonFromHierarchy({note:a,article:bad}),null,"bad fact");
 for(const bad of [a.replace("«Q»","«P»"),a.replace("dersom de har egenskapen","kanskje med egenskapen"),a+" "+prop("B","Q",false)])
  check(reasonFromHierarchy({note:bad,article:b}),null,"bad condition");
 check(reasonFromHierarchy({note:m(condition("dersom de har egenskapen")+" "+prop("B","P",false)),article:b}),null,"conflicting applicable rules");
 check(reasonFromHierarchy({note:m(claim("Noen")+" "+prop("B","P")),article:l("")})?.value,true,"universal distinct from some");
}

test("quantifiers, explicit exceptions and conditional generalizations preserve uncertainty",()=>exerciseQuantifiers((got,expected,label)=>assert.equal(got,expected,label)));
