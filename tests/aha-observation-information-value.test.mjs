import test from "node:test";
import assert from "node:assert/strict";
import {compareInterventionModels,reviewCompetingIntervention,structuralInterventionCandidate} from "../server/ahaStructuralIntervention.js";
const rule=(node,op,...inputs)=>({node,op,inputs});
const fact=(node,value)=>({node,value});
function exercise(check){
 const models=[{id:"A",equations:[rule("X","all","U"),rule("Y","all","X","V")]},{id:"B",equations:[rule("X","all","U"),rule("Y","any","X","V")]}];
 const bg=[fact("U",null),fact("V",null)],action=fact("X",true);
 const r=compareInterventionModels(models,bg,action,"Y",[],["U","V","Y"]);
 const info=r?.informationValue;
 check(info?.plans.length,6,"singles and pairs");
 check(info?.initial.models.join(","),"A,B","initial models");
 check(info?.initial.outcomes.join(","),"false,true","initial outcomes");
 // Independent oracle computes all feasible rows directly from Boolean laws,
 // then partitions by each measurement. No frequency weighting.
 for(const u of [true,false,null])for(const v of [true,false,null])for(const x of [true,false])for(const observation of [undefined,true,false]){
  const background=[fact("U",u),fact("V",v)],obs=observation===undefined?[]:[fact("Y",observation)];
  const candidates=["U","V","X","Y"].filter(n=>!(n==="Y"&&obs.length)&&!(n==="U"&&u!==null)&&!(n==="V"&&v!==null));
  if(!candidates.length)continue;
  const worlds=[];
  for(const U of u===null?[false,true]:[u])for(const V of v===null?[false,true]:[v])for(const model of ["A","B"]){
    const Y=model==="A"?U&&V:U||V,after=model==="A"?x&&V:x||V;
    if(observation===undefined||Y===observation)worlds.push({U,V,X:U,Y,models:model,outcomes:after,deltas:Number(after)-Number(Y)});
  }
  const r=compareInterventionModels(models,background,fact("X",x),"Y",obs,candidates);
  if(!worlds.length){check(r,null,"incompatible");continue;}
  const info=r.informationValue;
  const distinct=(ws,k)=>new Set(ws.map(w=>w[k])).size;
  check(info.plans.length,candidates.length*(candidates.length+1)/2,"plan count");
  for(const p of info.plans){
   const keys=[...new Set(worlds.map(w=>p.nodes.map(n=>Number(w[n])).join("")))];
   check(p.branches.length,keys.length,"possible branches");
   for(const key of keys){
    const ws=worlds.filter(w=>p.nodes.map(n=>Number(w[n])).join("")===key);
    const b=p.branches.find(b=>b.values.map(Number).join("")===key);
    check(b?.worldCount,ws.length,"compatible worlds");
    for(const k of ["models","outcomes","deltas"])check(b?.[k].length,distinct(ws,k),"remaining possibilities");
   }
   for(const k of ["models","outcomes","deltas"]){
    const counts=keys.map(key=>distinct(worlds.filter(w=>p.nodes.map(n=>Number(w[n])).join("")===key),k));
    check(p.guaranteedReduction[k],distinct(worlds,k)-Math.max(...counts),"guaranteed reduction");
    check(p.possibleReduction[k],distinct(worlds,k)-Math.min(...counts),"possible reduction");
   }
  }
  for(const k of ["models","outcomes","deltas"]){
    const best=Math.max(...info.plans.map(p=>p.guaranteedReduction[k]));
    check(info.recommendations[k].guaranteedReduction,best,"best guarantee");
    check(info.recommendations[k].plans.length>0,best>0,"no spurious recommendation");
  }
 }
 // Joint observations distinguish two models even when neither alone does.
 const joint=[{id:"A",equations:[rule("X","all","U"),rule("Y","all","X")]},{id:"B",equations:[rule("X","all","U"),rule("Y","not","X")]}];
 const j=compareInterventionModels(joint,[fact("U",null)],action,"Y",[],["X","Y"]).informationValue;
 check(j.plans.find(p=>p.nodes.length===2).guaranteedReduction.models,1,"joint identification");
 check(j.plans.filter(p=>p.nodes.length===1).every(p=>p.guaranteedReduction.models===0),true,"single insufficient");
 check(j.recommendations.models.plans[0].join(","),"X,Y","minimal guaranteed plan");
 for(const candidates of [["Z"],["U","U"],["Y",null],["U","V","X","Y","A","B","C","D","E"]])
  check(compareInterventionModels(models,bg,action,"Y",[],candidates),null,"invalid candidate");
 check(compareInterventionModels(models,bg,action,"Y",[fact("Y",true)],["Y"]),null,"already observed");
 const m="Konkurrerende intervensjonsmodeller for sak SAK-2025-01. Modell A: «X» er aktiv hvis og bare hvis «U» er aktiv. Modell A: «Y» er aktiv hvis og bare hvis «X» er aktiv. Modell B: «X» er aktiv hvis og bare hvis «U» er aktiv. Modell B: «Y» er aktiv hvis og bare hvis «X» er inaktiv.";
 const b="Intervensjonsscenario for sak SAK-2025-01. Bakgrunnsvariabel «U» er uavklart. Sett «X» til aktiv uavhengig av modellregelen. Vurder «Y» med samme bakgrunnsverdier. Mulig ny observasjon er «X». Mulig ny observasjon er «Y».";
 for(const [note,article] of [[m,b],[b,m]]){
  const r=reviewCompetingIntervention({note,article});
  check(r?.informationValue.recommendations.models.plans[0].join(","),"X,Y","source plan");
  check(structuralInterventionCandidate({note,article})?.why_it_matters.includes("«X» og «Y»"),true,"visible plan");
  for(const item of r?.candidateEvidence??[]){const e=item.evidence;check((e.source==="note"?note:article).slice(e.start,e.end),e.quote,"source span");}
 }
 check(reviewCompetingIntervention({note:m,article:b.replace("Mulig ny observasjon","Antatt ny observasjon")}),null,"reject assumption");
 check(compareInterventionModels(models,bg,action,"Y")?.informationValue,undefined,"legacy result");
}

test("information value partitions compatible worlds without probability assumptions",()=>exercise((got,expected,label)=>assert.equal(got,expected,label)));
