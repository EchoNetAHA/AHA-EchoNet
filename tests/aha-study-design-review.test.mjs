import test from "node:test";
import assert from "node:assert/strict";
import {reviewStudyDesign,studyDesignCandidate,wilson95,differenceInterval95,assessDifferenceInterval} from "../server/ahaStudyDesignReview.js";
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

function exerciseStatistics(check){
 const approx=(a,b,eps=1e-8)=>Math.abs(a-b)<eps;
 for(const n of [1,2,5,10,100,10000]){
  const z2=1.959963984540054**2;
  check(approx(wilson95(0,n)[1],z2/(n+z2)),true,"zero Wilson");
  check(approx(wilson95(n,n)[0],n/(n+z2)),true,"all Wilson");
  check(wilson95(0,n)[0],0,"zero lower");
  check(wilson95(n,n)[1],1,"all upper");
 }
 for(const n of [1,2,5,10,20])for(const m of [1,3,8,15])for(let x=0;x<=n;x++)for(let y=0;y<=m;y++){
  const a=differenceInterval95(x,n,y,m),b=differenceInterval95(y,m,x,n),d=100*(x/n-y/m);
  check(approx(a.estimate,d),true,"estimate");
  check(a.lower<=d+1e-10&&a.upper>=d-1e-10,true,"contains estimate");
  check(a.lower>=-100&&a.upper<=100,true,"bounded");
  check(approx(a.lower,-b.upper)&&approx(a.upper,-b.lower),true,"swap symmetry");
  check(assessDifferenceInterval(a).excludesZero,a.lower>0||a.upper<0,"zero test");
 }
 const small=differenceInterval95(4,10,2,10),large=differenceInterval95(400,1000,200,1000);
 check(small.estimate,large.estimate,"same difference");
 check(small.upper-small.lower>large.upper-large.lower,true,"sample size");
 check(assessDifferenceInterval(small).excludesZero,false,"small uncertain");
 check(assessDifferenceInterval(large).excludesZero,true,"large excludes zero");
 check(assessDifferenceInterval(large,5).practical,"beyond_threshold","practical beyond");
 check(assessDifferenceInterval(differenceInterval95(5000,10000,5000,10000),5).practical,"within_threshold","practical within");
 check(assessDifferenceInterval(small,10).practical,"threshold_unresolved","practical unknown");
 for(const invalid of [[-1,2,1,2],[3,2,1,2],[1,0,1,2],[0.5,2,1,2],[1,2,1,Infinity]])
  check(differenceInterval95(...invalid),null,"invalid counts");
 check(assessDifferenceInterval(large,0),null,"zero threshold");
 const base=method(methods[2][0],methods[2][1],1000,1000,true);
 const a=base+" Analysen antar uavhengige binomiske grupper. Forhåndsdefinert praktisk terskel er 5 prosentpoeng.";
 const b=result(400,1000,200,1000);
 for(const [note,article] of [[a,b],[b,a]]){
  const r=reviewStudyDesign({note,article}),q=studyDesignCandidate({note,article});
  check(r?.statistical?.practical,"beyond_threshold","source threshold");
  check(r?.statistical?.excludesZero,true,"source zero");
  check(q?.insight.includes("95 % intervall"),true,"visible interval");
  check(q?.causal_status,"not_causal","no causal upgrade");
  for(const e of [r?.evidence.independent,r?.evidence.threshold]){
    check(Boolean(e),true,"evidence exists");
    check(e?(e.source==="note"?note:article).slice(e.start,e.end):undefined,e?.quote,"evidence span");
  }
 }
 check(reviewStudyDesign({note:base,article:b})?.statistical,null,"no implicit assumptions");
 const partial=method(methods[2][0],methods[2][1],1000,1000,false)+" Analysen forutsetter uavhengige binomiske grupper.";
 check(reviewStudyDesign({note:partial,article:result(400,999,200,1000)})?.statistical,null,"no incomplete interval");
 for(const bad of [a.replace("uavhengige","avhengige"),a.replace("5 prosentpoeng","0 prosentpoeng"),a.replace("5 prosentpoeng","101 prosentpoeng"),a+" Rettelse: Gruppene er paret."])
  check(reviewStudyDesign({note:bad,article:b}),null,"invalid scope");
}

test("independent binomial score intervals and prespecified practical thresholds preserve uncertainty",()=>exerciseStatistics((got,expected,label)=>assert.equal(got,expected,label)));
