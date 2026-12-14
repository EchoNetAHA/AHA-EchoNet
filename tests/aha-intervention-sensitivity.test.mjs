import test from "node:test";
import assert from "node:assert/strict";
import {evaluateInterventionSensitivity,reviewScopedIntervention,structuralInterventionCandidate} from "../server/ahaStructuralIntervention.js";
import {pairedSourceConflict} from "../server/ahaPairedSourceConflict.js";
const rule=(node,op,...inputs)=>({node,op,inputs});
const fact=(node,value)=>({node,value});
function exercise(check){
 for(const x of [true,false,null])for(const y of [true,false,null])for(const z of [true,false,null]){
  if(![x,y,z].includes(null))continue;
  for(const a of [true,false])for(const op1 of ["all","any"])for(const op2 of ["all","any"])for(const obs of [undefined,true,false]){
   const eq=[rule("A",op1,"U","V"),rule("Y",op2,"A","W")],bg=[fact("U",x),fact("V",y),fact("W",z)];
   const comb=(op,a,b)=>op==="all"?a&&b:a||b, possibilities=v=>v===null?[false,true]:[v];
   const expected=[];
   for(const u of possibilities(x))for(const v of possibilities(y))for(const w of possibilities(z)){
     const before=comb(op2,comb(op1,u,v),w),after=comb(op2,a,w);
     if(obs===undefined||before===obs)expected.push([before,after]);
   }
   const r=evaluateInterventionSensitivity(eq,bg,fact("A",a),"Y",obs===undefined?[]:[fact("Y",obs)]);
   if(!expected.length){check(r,null,"incompatible observations");continue;}
   check(r?.compatibleAssignments,expected.length,"compatible count");
   check(r?.totalAssignments,2**[x,y,z].filter(v=>v===null).length,"total count");
   check(r?.outcomeRobust,new Set(expected.map(v=>v[1])).size===1,"outcome robust");
   check(r?.effectRobust,new Set(expected.map(v=>Number(v[1])-Number(v[0]))).size===1,"effect robust");
   for(const key of ["0->0","0->1","1->0","1->1"])check(r?.transitions[key],expected.filter(v=>Number(v[0])+"->"+Number(v[1])===key).length,"transition");
   for(const item of r.sensitivity){
     for(const witness of [item.outcomeWitness,item.effectWitness].filter(Boolean)){
       check(witness[0].background.filter((f,i)=>f.value!==witness[1].background[i].value).map(f=>f.node).join(","),item.node,"one variable witness");
     }
   }
  }
 }
 const eq=[rule("A","all","U"),rule("Y","all","A","V")],bg=[fact("U",null),fact("V",null)];
 const r=evaluateInterventionSensitivity(eq,bg,fact("A",true),"Y");
 check(r?.sensitivity.find(x=>x.node==="V")?.outcomeWitness!==null,true,"critical outcome variable");
 check(r?.sensitivity.find(x=>x.node==="U")?.outcomeWitness,null,"irrelevant outcome variable");
 check(r?.sensitivity.find(x=>x.node==="U")?.effectWitness!==null,true,"critical effect variable");
 for(const bad of [
  [eq,[fact("U",null)],fact("A",true),"Y",[]],
  [eq,[...bg,fact("U",false)],fact("A",true),"Y",[]],
  [eq,bg,fact("A",true),"Y",[fact("Q",true)]],
  [eq,bg,fact("A",true),"Y",[fact("Y",true),fact("Y",true)]],
  [eq,bg,fact("Q",true),"Y",[]],
  [[rule("A","all","Y"),rule("Y","all","A","U")],[fact("U",null)],fact("A",true),"Y",[]],
  [eq,[fact("U",true),fact("V",true)],fact("A",true),"Y",[]]
 ])check(evaluateInterventionSensitivity(...bad),null,"invalid sensitivity input");
 const a="Intervensjonsmodell for sak SAK-2025-01. «A» er aktiv hvis og bare hvis «U» er aktiv. «Y» er aktiv hvis og bare hvis «A» og «V» er aktiv.";
 const b="Intervensjonsscenario for sak SAK-2025-01. Bakgrunnsvariabel «U» er uavklart. Bakgrunnsvariabel «V» er uavklart. Sett «A» til aktiv uavhengig av modellregelen. Vurder «Y» med samme bakgrunnsverdier.";
 for(const [note,article] of [[a,b],[b,a]]){
   const r=reviewScopedIntervention({note,article}),q=structuralInterventionCandidate({note,article});
   check(r?.compatibleAssignments,4,"source worlds");check(q?.causal_status,"not_causal","model restraint");
   check(q?.insight.includes("Utfallet varierer"),true,"visible uncertainty");
   for(const f of r?.backgroundEvidence??[]){const e=f.evidence;check((e.source==="note"?note:article).slice(e.start,e.end),e.quote,"exact quote");}
 }
 check(reviewScopedIntervention({note:a,article:b.replaceAll("uavklart","aktiv")})?.baseline,true,"legacy scenario");
}

test("sensitivity over compatible background worlds matches independent enumeration",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
test("uncertain interventions are integrated into paired synthesis",()=>{const a="Intervensjonsmodell for sak SAK-2025-01. «A» er aktiv hvis og bare hvis «U» er aktiv. «Y» er aktiv hvis og bare hvis «A» er aktiv.";const b="Intervensjonsscenario for sak SAK-2025-01. Bakgrunnsvariabel «U» er uavklart. Sett «A» til aktiv uavhengig av modellregelen. Vurder «Y» med samme bakgrunnsverdier.";assert.deepEqual(pairedSourceConflict({note:a,article:b}),structuralInterventionCandidate({note:a,article:b}));});
