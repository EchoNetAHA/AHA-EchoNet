import test from "node:test";
import assert from "node:assert/strict";
import {compareInterventionModels,reviewCompetingIntervention,structuralInterventionCandidate} from "../server/ahaStructuralIntervention.js";
const rule=(node,op,...inputs)=>({node,op,inputs});
const fact=(node,value)=>({node,value});
function exercise(check){
 const comb=(op,a,b)=>op==="all"?a&&b:a||b,possible=v=>v===null?[false,true]:[v];
 for(const u of [true,false,null])for(const v of [true,false,null])for(const action of [true,false])
  for(const a of ["all","any"])for(const b of ["all","any"])for(const obs of [undefined,true,false]){
   const models=[{id:"A",equations:[rule("X","all","U"),rule("Y",a,"X","V")]},
    {id:"B",equations:[rule("X","all","U"),rule("Y",b,"X","V")]}];
   const background=[fact("U",u),fact("V",v)],observed=obs===undefined?[]:[fact("Y",obs)];
   const expected=[[],[]];
   for(const x of possible(u))for(const y of possible(v))for(const [i,op] of [a,b].entries()){
    const before=comb(op,x,y),after=comb(op,action,y);
    if(obs===undefined||obs===before)expected[i].push({u:x,v:y,before,after,delta:Number(after)-Number(before)});
   }
   const all=expected.flat();
   const r=compareInterventionModels(models,background,fact("X",action),"Y",observed);
   if(!all.length){check(r,null,"no compatible model");continue;}
   check(r?.compatibleModels.join(","),["A","B"].filter((_,i)=>expected[i].length).join(","),"compatible");
   check(r?.excludedModels.join(","),["A","B"].filter((_,i)=>!expected[i].length).join(","),"excluded");
   check(r?.outcomeRobust,new Set(all.map(x=>x.after)).size===1,"outcome");
   check(r?.effectRobust,new Set(all.map(x=>x.delta)).size===1,"effect");
   for(let i=0;i<2;i++){
    check(r?.models[i]?.worlds.length,expected[i].length,"world count");
    check(r?.models[i]?.worlds.every(w=>expected[i].some(e=>e.u===w.background[0].value&&e.v===w.background[1].value&&e.before===w.baseline&&e.after===w.counterfactual)),true,"world result");
   }
   const pairs=expected[0].flatMap(x=>expected[1].filter(y=>x.u===y.u&&x.v===y.v).map(y=>[x,y]));
   if(expected.every(x=>x.length)){
    check(r?.comparisons[0]?.matched,pairs.length,"matched");
    check(Boolean(r?.comparisons[0]?.outcomeWitness),pairs.some(([x,y])=>x.after!==y.after),"outcome witness");
    check(Boolean(r?.comparisons[0]?.effectWitness),pairs.some(([x,y])=>x.delta!==y.delta),"effect witness");
   }
  }
 const m=[{id:"A",equations:[rule("X","all","U"),rule("Y","all","X")]},{id:"B",equations:[rule("X","all","U"),rule("Y","not","X")]}],bg=[fact("U",null)];
 for(const bad of [[m[0],m[0]],[m[0],{id:"B",equations:[rule("X","all","Y"),rule("Y","all","X","U")]}]])
  check(compareInterventionModels(bad,bg,fact("X",true),"Y"),null,"invalid model not excluded");
 check(compareInterventionModels(m,bg,fact("X",true),"Y",[fact("Z",true)]),null,"unknown observation");
 check(compareInterventionModels(m,bg,fact("X",true),"Y",[fact("Y",true),fact("Y",false)]),null,"duplicate observation");
 const text="Konkurrerende intervensjonsmodeller for sak SAK-2025-01. Modell A: «X» er aktiv hvis og bare hvis «U» er aktiv. Modell A: «Y» er aktiv hvis og bare hvis «X» er aktiv. Modell B: «X» er aktiv hvis og bare hvis «U» er aktiv. Modell B: «Y» er aktiv hvis og bare hvis «X» er inaktiv.";
 const scenario="Intervensjonsscenario for sak SAK-2025-01. Bakgrunnsvariabel «U» er uavklart. Sett «X» til aktiv uavhengig av modellregelen. Vurder «Y» med samme bakgrunnsverdier.";
 for(const [note,article] of [[text,scenario],[scenario,text]]){
   const r=reviewCompetingIntervention({note,article});
   check(r?.outcomeRobust,false,"source disagreement");check(r?.comparisons[0]?.matched,2,"same premises");
   check(structuralInterventionCandidate({note,article})?.type,"tension","integrated candidate");
   for(const e of r?.modelEvidence.flatMap(m=>m.equations).map(x=>x.evidence)??[])
    check((e.source==="note"?note:article).slice(e.start,e.end),e.quote,"evidence");
 }
 for(const bad of [text.replace("SAK-2025-01","SAK-2025-02"),text.replace("Modell B: «Y»","Modell A: «Y»"),text+" Rettelse: Modellen er feil."])
  check(reviewCompetingIntervention({note:bad,article:scenario}),null,"invalid source");
}

test("competing structural models preserve common assumptions and observational exclusions",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
