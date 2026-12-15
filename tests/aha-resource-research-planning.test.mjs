import test from "node:test";
import assert from "node:assert/strict";
import {planResourceConstrainedObservations} from "../server/ahaResourceResearchPlanning.js";
function exercise(plan,check){
  const nodes=["A","B","C"], keys=["cost","time","effort"];
  const worlds=Array.from({length:8},(_,i)=>({model:i%3===0?"M1":"M2",counterfactual:!!(i&1?i&2:i&4),delta:i%3-1,
    measurements:nodes.map((node,j)=>({node,value:!!(i&(1<<j))}))}));
  const costs=nodes.map((node,i)=>({node,cost:[1,4,2][i],time:[2,1,3][i],effort:[1,2,1][i]}));
  const b={cost:5,time:5,effort:3};
  const result=plan(worlds,costs,b);
  check(result.objectives.outcomes.tree.node,"A","adaptive selector");
  check(result.objectives.outcomes.worstRemaining,1,"resolved");
  check(result.objectives.outcomes.worstResources.cost,5,"branch not sum");
  check(plan(worlds,costs,{...b,cost:2}).objectives.outcomes.worstRemaining,2,"budget prevents resolution");
  check(plan(worlds,costs,{cost:0,time:0,effort:0}).objectives.outcomes.maxMeasurements,0,"no budget");
  const free=costs.map(x=>({...x,cost:0,time:0,effort:0}));
  check(plan(worlds,free,{cost:0,time:0,effort:0}).objectives.outcomes.worstRemaining,1,"free measurements");
  for(const bad of [undefined,{cost:5,time:5},{...b,cost:-1},{...b,time:NaN},{...b,effort:0.5}])check(plan(worlds,costs,bad),null,"invalid budget");
  check(plan(worlds,[...costs,costs[0]],b),null,"duplicate");
  check(plan(worlds,costs.map(c=>({...c,time:undefined})),b),null,"unknown resource");
  check(plan(worlds,costs,b,5),null,"depth bound");
  const fields=[["models","model"],["outcomes","counterfactual"],["deltas","delta"]];
  const compare=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i];return 0;};
  const count=(rows,f)=>new Set(rows.map(w=>w[f])).size;
  // Enumerate every feasible policy, including nonoptimal child policies.
  function all(rows,left,cap,depth,field){
    const list=[[count(rows,field),0,0,0,0]];
    if(!depth)return list;
    for(const c of left){
      if(keys.some((k,j)=>c[k]>cap[j]))continue;
      const parts=[false,true].map(v=>rows.filter(w=>w.measurements.find(m=>m.node===c.node).value===v));
      if(parts.some(p=>!p.length))continue;
      const children=parts.map(p=>all(p,left.filter(x=>x!==c),cap.map((v,j)=>v-c[keys[j]]),depth-1,field));
      for(const a of children[0])for(const b of children[1])list.push([Math.max(a[0],b[0]),...keys.map((k,j)=>c[k]+Math.max(a[j+1],b[j+1])),1+Math.max(a[4],b[4])]);
    }
    return list;
  }
  function verify(t,rows,used,cap,field){
    check(t.worldCount,rows.length,"world conservation");
    check(t.remaining.length,count(rows,field),"possibilities");
    if(t.kind==="stop"){check(t.worstRemaining,count(rows,field),"leaf");return [count(rows,field),0,0,0,0];}
    const c=costs.find(x=>x.node===t.node);
    check(used.includes(c.node),false,"no repeat");
    check(keys.every((k,j)=>c[k]<=cap[j]),true,"path affordable");
    check(t.branches.length,2,"two branches");
    check(t.branches.map(b=>b.value).join(","),"false,true","branch order");
    const child=t.branches.map(b=>verify(b.next,rows.filter(w=>w.measurements.find(m=>m.node===c.node).value===b.value),[...used,c.node],cap.map((v,j)=>v-c[keys[j]]),field));
    const a=child[0],b=child[1];
    const score=[Math.max(a[0],b[0]),...keys.map((k,j)=>c[k]+Math.max(a[j+1],b[j+1])),1+Math.max(a[4],b[4])];
    check(t.worstRemaining,score[0],"tree bound");return score;
  }
  for(let table=0;table<256;table++){
    const rows=worlds.map((w,i)=>({...w,counterfactual:Boolean(table&(1<<i))}));
    for(const cap of [{cost:3,time:5,effort:3},{cost:7,time:6,effort:4},{cost:5,time:3,effort:2}]){
      const p=plan(rows,costs,cap,3);
      for(const [name,field] of fields){
        const q=p.objectives[name], limits=keys.map(k=>cap[k]);
        const expected=all(rows,costs,limits,3,field).sort(compare)[0];
        const actual=[q.worstRemaining,...keys.map(k=>q.worstResources[k]),q.maxMeasurements];
        check(actual.join(","),expected.join(","),"exact policy oracle");
        check(verify(q.tree,rows,[],limits,field).join(","),actual.join(","),"reported usage");
        check(q.guaranteedReduction,count(rows,field)-expected[0],"guaranteed reduction");
      }
    }
  }
}
test("resource-constrained policies match exhaustive policy oracle",()=>exercise(planResourceConstrainedObservations,(a,b,l)=>assert.equal(a,b,l)));

import {compareInterventionModels} from "../server/ahaStructuralIntervention.js";
test("resource policy is opt-in and uses only compatible worlds",()=>{
  const eq=(node,op,...inputs)=>({node,op,inputs});
  const models=[{id:"M1",equations:[eq("X","all","U"),eq("Y","all","X")]},{id:"M2",equations:[eq("X","all","U"),eq("Y","not","X")]}];
  const args=[models,[{node:"U",value:null}],{node:"X",value:true},"Y",[],["X","Y"]];
  const baseline=compareInterventionModels(...args);
  assert.equal(baseline.informationValue.resourceConstrained,undefined);
  const config={candidates:["X","Y"].map(node=>({node,cost:1,time:1,effort:1})),budgets:{cost:2,time:2,effort:2}};
  const result=compareInterventionModels(...args,config);
  assert.equal(result.informationValue.resourceConstrained.objectives.models.guaranteedReduction,1);
  assert.equal(result.informationValue.resourceConstrained.objectives.models.maxMeasurements,2);
  assert.deepEqual(result.informationValue.adaptive,baseline.informationValue.adaptive);
  assert.equal(compareInterventionModels(...args,{...config,candidates:[config.candidates[0]]}),null);
});
