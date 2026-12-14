import test from "node:test";
import assert from "node:assert/strict";
import {reviewStudyDesign,studyDesignCandidate} from "../server/ahaStudyDesignReview.js";
import {pairedSourceConflict} from "../server/ahaPairedSourceConflict.js";
const methods=[
 ["observasjonsstudie","Gruppene ble observert uten tildeling av tiltak."],
 ["ikke-randomisert intervensjonsstudie","Tiltaket ble tildelt uten tilfeldig fordeling."],
 ["randomisert kontrollert studie","Deltakerne ble tilfeldig fordelt mellom gruppene."]
];
const method=(d,allocation,a,b,complete=false)=>"Metode for undersøkelse ST-2025-01. Undersøkelsen er en "+d+". Deltakergruppen er «voksne deltakere». "+allocation+" Gruppe «A» består av "+a+" deltakere. Gruppe «B» består av "+b+" deltakere."+(complete?" Alle fordelte deltakere inngår i analysen i sin opprinnelige gruppe.":"");
const result=(a,n,b,m)=>"Resultater fra undersøkelse ST-2025-01. I gruppe «A» hadde "+a+" av "+n+" deltakere utfallet «bedring». I gruppe «B» hadde "+b+" av "+m+" deltakere utfallet «bedring».";
function exercise(check){
 for(const [d,allocation] of methods)for(const full of [false,true]){
  if(full&&d!=="randomisert kontrollert studie")continue;
  for(const n of [2,5,10])for(const m of [2,4,8])for(let a=0;a<=n;a++)for(let b=0;b<=m;b++){
   const x=method(d,allocation,n,m,full),y=result(a,n,b,m);
   for(const [note,article] of [[x,y],[y,x]]){
    const r=reviewStudyDesign({note,article});
    check(r?.interpretation,full?"randomized_comparison":"descriptive_only","design");
    check(Math.abs((r?.differencePoints??Infinity)-100*(a/n-b/m))<1e-9,true,"difference");
    check(r?.rows[0]?.rate,a/n,"group rate");
    check(r?.limitations.includes("statistical_uncertainty_unreported"),true,"uncertainty");
    const q=studyDesignCandidate({note,article});
    check(q?.causal_status,"not_causal","no causal assertion");
    check(q?.insight.includes(full?"grunnlag for effektvurdering":"fastslår ikke en effekt"),true,"bounded wording");
   }
  }
 }
 const x=method(methods[2][0],methods[2][1],20,20,true),y=result(8,20,4,20);
 const r=reviewStudyDesign({note:x,article:y});
 for(const e of [...Object.values(r.evidence),...r.rows.flatMap(z=>[z.evidence,z.groupEvidence])].filter(Boolean))
  check((e.source==="note"?x:y).slice(e.start,e.end),e.quote,"exact evidence");
 const partial=method(methods[2][0],methods[2][1],20,20,false);
 check(reviewStudyDesign({note:partial,article:result(8,19,4,18)})?.limitations.includes("incomplete_followup"),true,"attrition");
 check(reviewStudyDesign({note:partial,article:result(8,19,4,18)})?.interpretation,"descriptive_only","attrition not causal");
 for(const bad of [y.replace("ST-2025-01","ST-2025-02"),result(21,20,4,20),result(8,21,4,20),result(0,0,4,20),
   result(8,19,4,20),y.replace("«B»","«A»"),y.replace("«B»","«C»"),y.replace(/«bedring»\.$/,"«forverring»."),y+" Rettelse: Resultatet er ugyldig."])
   check(reviewStudyDesign({note:x,article:bad}),null,"invalid result");
 for(const bad of [x.replace("tilfeldig fordelt","ikke tilfeldig fordelt"),x.replace("randomisert kontrollert studie","observasjonsstudie"),x+" Rettelse: Metoden er feil.",x.replace("«B»","«A»")])
   check(reviewStudyDesign({note:bad,article:y}),null,"invalid method");
}

test("study designs bound descriptive comparison and retain exact evidence",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
test("study review is integrated into paired synthesis",()=>{const a=method(methods[0][0],methods[0][1],20,20);const b=result(8,20,4,20);assert.deepEqual(pairedSourceConflict({note:a,article:b}),studyDesignCandidate({note:a,article:b}));});
