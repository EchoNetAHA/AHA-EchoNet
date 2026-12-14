import test from "node:test";
import assert from "node:assert/strict";
import {planImperfectObservations,followImperfectObservationPlan} from "../server/ahaImperfectResearchPlanning.js";
function exercise(plan,follow,check){
  const keys=["cost","time","effort"],labels=["false","true","unavailable"];
  const nodes=["A","B"], worlds=Array.from({length:4},(_,i)=>({model:i%3===0?"M1":"M2",delta:i%3-1,counterfactual:!!(i&1),
    measurements:nodes.map((node,j)=>({node,value:!!(i&(1<<j))}))}));
  const exact={false:["false"],true:["true"]}, both={false:["false","true"],true:["false","true"]};
  const method=(id,node,reports,cost=1)=>({id,node,reports,cost,time:1,effort:1});
  const budget={cost:4,time:4,effort:4};
  const noisy=method("cheap","A",{false:["false","unavailable"],true:["true","unavailable"]});
  const good=method("verify","A",exact,3);
  check(plan(worlds,[noisy],budget).objectives.outcomes.guaranteedReduction,0,"failure prevents guarantee");
  check(plan(worlds,[method("bad","A",both)],budget).objectives.outcomes.tree.kind,"stop","ambiguous measure");
  const p=plan(worlds,[noisy,good],budget).objectives.outcomes;
  check(p.tree.method,"verify","direct reliable test dominates");
  check(follow(p.tree,[{method:"verify",report:"true"}]).status,"resolved-within-model","valid report");
  check(follow(p.tree,[{method:"verify",report:"unavailable"}]).status,"replan-required","unexpected report");
  check(follow(p.tree,[{method:"cheap",report:"true"}]).status,"replan-required","wrong method");
  check(follow(p.tree,[]).status,"observe","next method");
  check(follow(plan(worlds,[noisy],budget).objectives.outcomes.tree,[]).status,"unresolved","no false resolution");
  const asymmetric=[method("a","A",{false:["false"],true:["false","true"]}),method("b","A",{false:["false","true"],true:["true"]})];
  check(plan(worlds,asymmetric,budget).objectives.outcomes.guaranteedReduction,0,"opposite possible errors are not independent evidence");
  for(const invalid of [[],[method("x","A",{false:[],true:["true"]})],[method("x","A",{false:["false"],true:["unknown"]})],[method("x","A",exact),method("x","B",exact)]])check(plan(worlds,invalid,budget),null,"invalid methods");
  check(plan(worlds,[good],{cost:4,time:4}),null,"missing cap");
  // Independent exhaustive policy oracle: enumerate feasible trees and all
  // report branches without memoization or root-cap tightening.
  const count=(rows,f)=>new Set(rows.map(w=>w[f])).size;
  function all(rows,remaining,cap,depth,field){
    const policies=[[count(rows,field),0,0,0,0]];
    if(!depth)return policies;
    for(const m of remaining){
      if(keys.some((k,j)=>m[k]>cap[j]))continue;
      const parts=labels.map(report=>rows.filter(w=>m.reports[String(w.measurements.find(x=>x.node===m.node).value)].includes(report))).filter(x=>x.length);
      const next=remaining.filter(x=>x.id!==m.id), left=cap.map((x,j)=>x-m[keys[j]]);
      let products=[[0,0,0,0,0]];
      for(const part of parts){
        const choices=all(part,next,left,depth-1,field);
        products=products.flatMap(a=>choices.map(b=>a.map((v,j)=>Math.max(v,b[j]))));
      }
      for(const a of products)policies.push([a[0],...keys.map((k,j)=>m[k]+a[j+1]),1+a[4]]);
    }
    return policies;
  }
  const cmp=(a,b)=>{for(let j=0;j<a.length;j++)if(a[j]!==b[j])return a[j]-b[j];return 0;};
  const sets=Array.from({length:7},(_,i)=>labels.filter((_,j)=>(i+1)&(1<<j)));
  const profiles=sets.flatMap(a=>sets.map(b=>({false:a,true:b})));
  function verify(t,rows,methods,used,cap,field){
    check(t.worldCount,rows.length,"compatible worlds");
    check(t.remaining.length,count(rows,field),"distinct possibilities");
    if(t.kind==="stop"){check(t.worstRemaining,count(rows,field),"stop bound");return [count(rows,field),0,0,0,0];}
    const m=methods.find(x=>x.id===t.method);
    check(used.includes(m.id),false,"method used once");
    check(keys.every((k,j)=>m[k]<=cap[j]),true,"affordable");
    const groups=labels.map(report=>({report,rows:rows.filter(w=>m.reports[String(w.measurements.find(x=>x.node===m.node).value)].includes(report))})).filter(g=>g.rows.length);
    check(t.branches.map(b=>b.report).join(","),groups.map(g=>g.report).join(","),"all feasible reports");
    const children=groups.map((g,i)=>verify(t.branches[i].next,g.rows,methods,[...used,m.id],cap.map((x,j)=>x-m[keys[j]]),field));
    const worst=[Math.max(...children.map(x=>x[0])),...keys.map((k,j)=>m[k]+Math.max(...children.map(x=>x[j+1]))),1+Math.max(...children.map(x=>x[4]))];
    check(t.worstRemaining,worst[0],"tree bound");return worst;
  }
  for(let table=0;table<16;table++){
    const rows=worlds.map((w,i)=>({...w,counterfactual:!!(table&(1<<i))}));
    for(let i=0;i<profiles.length;i++){
      const methods=[method("a","A",profiles[i]),method("b","B",profiles[(i*13+7)%49],2)];
      for(const cap of [{cost:2,time:2,effort:2},{cost:3,time:2,effort:2}]){
        const p=plan(rows,methods,cap,2), limits=keys.map(k=>cap[k]);
        for(const [name,field] of [["models","model"],["outcomes","counterfactual"],["deltas","delta"]]){
          const q=p.objectives[name], actual=[q.worstRemaining,...keys.map(k=>q.worstResources[k]),q.maxMeasurements];
          const expected=all(rows,methods,limits,2,field).sort(cmp)[0];
          check(actual.join(","),expected.join(","),"exhaustive oracle");
          check(verify(q.tree,rows,methods,[],limits,field).join(","),actual.join(","),"resource accounting");
          check(q.guaranteedReduction,count(rows,field)-expected[0],"guaranteed reduction");
        }
      }
    }
  }
  // Failure of a conditionally relevant method can be followed by a fallback.
  const ws=Array.from({length:8},(_,i)=>({model:"M",delta:0,counterfactual:!!(i&1?i&2:i&4),
    measurements:["A","B","C"].map((node,j)=>({node,value:!!(i&(1<<j))}))}));
  const m=[method("a","A",exact),method("b","B",exact,2),method("c","C",exact,2)];
  const q=plan(ws,m,budget).objectives.outcomes;
  check(q.tree.method,"a","adaptive selector");
  check(q.worstRemaining,1,"adaptive resolution");
  check(q.maxMeasurements,2,"adaptive count");
}
test("imperfect observation policies match exhaustive oracle",()=>exercise(planImperfectObservations,followImperfectObservationPlan,(a,b,l)=>assert.equal(a,b,l)));

import {compareInterventionModels} from "../server/ahaStructuralIntervention.js";
test("imperfect planning is opt-in and does not silently replace exact strategy",()=>{
  const eq=(node,op,...inputs)=>({node,op,inputs});
  const models=[{id:"M1",equations:[eq("X","all","U"),eq("Y","all","X")]},{id:"M2",equations:[eq("X","all","U"),eq("Y","not","X")]}];
  const args=[models,[{node:"U",value:null}],{node:"X",value:true},"Y",[],["X","Y"],null];
  const baseline=compareInterventionModels(...args);
  const config={methods:["X","Y"].map(node=>({id:node,node,cost:1,time:1,effort:1,reports:{false:["false","unavailable"],true:["true","unavailable"]}})),budgets:{cost:2,time:2,effort:2}};
  const actual=compareInterventionModels(...args,config);
  assert.equal(baseline.informationValue.imperfect,undefined);
  assert.equal(actual.informationValue.imperfect.objectives.models.guaranteedReduction,0);
  assert.deepEqual(actual.informationValue.adaptive,baseline.informationValue.adaptive);
  assert.equal(compareInterventionModels(...args,{...config,methods:[{...config.methods[0],node:"Q"}]}),null);
});
