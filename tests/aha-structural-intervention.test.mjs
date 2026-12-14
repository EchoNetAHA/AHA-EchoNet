import test from "node:test";
import assert from "node:assert/strict";
import {evaluateStructuralIntervention,reviewScopedIntervention,structuralInterventionCandidate} from "../server/ahaStructuralIntervention.js";
import {pairedSourceConflict} from "../server/ahaPairedSourceConflict.js";
const rule=(node,op,...inputs)=>({node,op,inputs});
const fact=(node,value)=>({node,value});
function exercise(check){
 for(const x of [true,false])for(const y of [true,false])for(const z of [true,false])for(const action of [true,false])
  for(const op1 of ["all","any"])for(const op2 of ["all","any"])for(const op3 of ["all","any"]){
    const combine=(op,a,b)=>op==="all"?a&&b:a||b;
    const eq=[rule("A",op1,"U","V"),rule("M",op2,"A","W"),rule("Y",op3,"M","U")];
    const bg=[fact("U",x),fact("V",y),fact("W",z)];
    const a=combine(op1,x,y),m=combine(op2,a,z),base=combine(op3,m,x);
    const nextM=combine(op2,action,z),nextY=combine(op3,nextM,x);
    for(const rules of [eq,eq.slice().reverse()]){
      const r=evaluateStructuralIntervention(rules,bg,fact("A",action),"Y",[fact("A",a),fact("Y",base)]);
      check(r?.baseline,base,"baseline");check(r?.counterfactual,nextY,"intervention");
      check(r?.targetChanged,base!==nextY,"target changed");
      check(r?.counterfactualTrace.find(t=>t.node==="M")?.value,nextM,"recompute mediator");
      check(r?.changed.join(","),[...(a!==action?["A"]:[]),...(m!==nextM?["M"]:[]),...(base!==nextY?["Y"]:[])].join(","),"changed set");
      check(r?.background.map(f=>f.value).join(","),[x,y,z].join(","),"same background");
      check(evaluateStructuralIntervention(rules,bg,fact("A",action),"Y",[fact("Y",!base)]),null,"reject inconsistent observation");
    }
  }
 const eq=[rule("A","all","U"),rule("Y","not","A")],bg=[fact("U",true)];
 check(evaluateStructuralIntervention(eq,bg,fact("A",false),"Y")?.counterfactual,true,"negation");
 for(const [rules,roots,act,target,obs] of [
  [[rule("A","all","Y"),rule("Y","all","A","U")],bg,fact("A",false),"Y",[]],
  [eq,[],fact("A",false),"Y",[]],[eq,[...bg,fact("U",false)],fact("A",false),"Y",[]],
  [eq,[...bg,fact("Z",true)],fact("A",false),"Y",[]],[eq,bg,fact("U",false),"Y",[]],
  [eq,bg,fact("A",false),"A",[]],[eq,bg,fact("A",false),"Y",[fact("Y",false),fact("Y",false)]],
  [[...eq,rule("A","all","U")],bg,fact("A",false),"Y",[]]
 ])check(evaluateStructuralIntervention(rules,roots,act,target,obs),null,"invalid structure");
 const a="Intervensjonsmodell for sak SAK-2025-01. «A» er aktiv hvis og bare hvis «U» er aktiv. «M» er aktiv hvis og bare hvis «A» er aktiv. «Y» er aktiv hvis og bare hvis «M» er inaktiv.";
 const b="Intervensjonsscenario for sak SAK-2025-01. Bakgrunnsvariabel «U» er aktiv. Observert «Y» er inaktiv. Sett «A» til inaktiv uavhengig av modellregelen. Vurder «Y» med samme bakgrunnsverdier.";
 for(const [note,article] of [[a,b],[b,a]]){
  const r=reviewScopedIntervention({note,article}),q=structuralInterventionCandidate({note,article});
  check(r?.baseline,false,"source baseline");check(r?.counterfactual,true,"source intervention");
  check(q?.causal_status,"not_causal","model only");
  for(const e of [...r.equations,...r.backgroundEvidence,...r.observed,r.intervention].map(x=>x.evidence).concat(r.targetEvidence))
   check((e.source==="note"?note:article).slice(e.start,e.end),e.quote,"exact evidence");
 }
 for(const bad of [b.replace("SAK-2025-01","SAK-2025-02"),b.replace("Observert «Y» er inaktiv","Observert «Y» er aktiv"),b.replace("uavhengig av modellregelen","observert i modellen"),b+" Rettelse: Modellen er feil."])
  check(reviewScopedIntervention({note:a,article:bad}),null,"invalid scenario");
}

test("deterministic interventions preserve background and recompute descendants",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
test("intervention review is integrated into paired synthesis",()=>{const a="Intervensjonsmodell for sak SAK-2025-01. «A» er aktiv hvis og bare hvis «U» er aktiv. «Y» er aktiv hvis og bare hvis «A» er aktiv.";const b="Intervensjonsscenario for sak SAK-2025-01. Bakgrunnsvariabel «U» er aktiv. Sett «A» til inaktiv uavhengig av modellregelen. Vurder «Y» med samme bakgrunnsverdier.";assert.deepEqual(pairedSourceConflict({note:a,article:b}),structuralInterventionCandidate({note:a,article:b}));});
