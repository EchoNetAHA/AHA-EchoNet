import test from "node:test";
import assert from "node:assert/strict";
import {planAdaptiveObservations,compareInterventionModels} from "../server/ahaStructuralIntervention.js";
const fact=(node,value)=>({node,value});
const world=(model,bits,outcome,delta=0)=>({model,counterfactual:outcome,delta,measurements:Object.entries(bits).map(([node,value])=>fact(node,value))});
function exerciseAdaptive(check){
 // A selects which of B or C matters. No fixed pair resolves every
 // world, but a depth-two adaptive policy resolves every outcome.
 const worlds=[];
 for(const A of [false,true])for(const B of [false,true])for(const C of [false,true])
  worlds.push(world(A?"M1":"M2",{A,B,C},A?B:C));
 const p=planAdaptiveObservations(worlds,["C","B","A"]);
 const o=p?.objectives.outcomes;
 check(o?.tree.node,"A","selector first");
 check(o?.guaranteedReduction,1,"guaranteed resolution");
 check(o?.maxMeasurements,2,"adaptive depth");
 check(o?.tree.branches.find(b=>b.value===true)?.next.node,"B","true branch");
 check(o?.tree.branches.find(b=>b.value===false)?.next.node,"C","false branch");
 for(const pair of [["A","B"],["A","C"],["B","C"]]){
  const groups=new Map();
  for(const w of worlds){
   const k=pair.map(n=>Number(w.measurements.find(m=>m.node===n).value)).join("");
   if(!groups.has(k))groups.set(k,new Set());groups.get(k).add(w.counterfactual);
  }
  check([...groups.values()].some(x=>x.size>1),true,"fixed pair insufficient");
 }
 const early=worlds.map(w=>({...w,counterfactual:w.measurements[0].value&&w.measurements[1].value}));
 const e=planAdaptiveObservations(early,["A","B","C"]).objectives.outcomes;
 check(e.minMeasurements,1,"early stop");
 check(e.maxMeasurements,2,"worst case");
 check(e.tree.branches.some(b=>b.next.kind==="stop"),true,"stop branch");
 // Independent brute-force oracle without memoization: enumerate all
 // truth tables of three binary inputs and all budgets 1..3.
 const candidates=["A","B","C"];
 const num=(items,field)=>new Set(items.map(w=>w[field])).size;
 function oracle(items,left,budget,field){
  let best=num(items,field);
  if(!budget||best===1)return best;
  for(const n of left){
   const branches=[false,true].map(v=>items.filter(w=>w.measurements.find(m=>m.node===n).value===v)).filter(x=>x.length);
   if(branches.length<2)continue;
   best=Math.min(best,Math.max(...branches.map(ws=>oracle(ws,left.filter(x=>x!==n),budget-1,field))));
  }
  return best;
 }
 function validateTree(tree,items,used,field,check){
  check(tree.worldCount,items.length,"world conservation");
  check(tree.remaining.length,num(items,field),"remaining");
  if(tree.kind==="stop"){
   check(tree.worstRemaining,num(items,field),"leaf bound");
   check(tree.maxMeasurements,0,"stop depth");return;
  }
  check(!used.includes(tree.node),true,"no repeated observation");
  for(const b of tree.branches){
   const next=items.filter(w=>w.measurements.find(m=>m.node===tree.node).value===b.value);
   check(next.length>0,true,"possible branch");
   validateTree(b.next,next,[...used,tree.node],field,check);
  }
  check(tree.worstRemaining,Math.max(...tree.branches.map(b=>b.next.worstRemaining)),"worst branch");
  check(tree.maxMeasurements,1+Math.max(...tree.branches.map(b=>b.next.maxMeasurements)),"depth bound");
 }
 for(let table=0;table<256;table++){
  const ws=worlds.map((w,i)=>({...w,counterfactual:Boolean(table&(1<<i)),delta:i%3-1,model:i%3===0?"M1":i%3===1?"M2":"M3"}));
  for(const depth of [1,2,3]){
   const r=planAdaptiveObservations(ws,candidates,depth);
   for(const [key,field] of [["models","model"],["outcomes","counterfactual"],["deltas","delta"]]){
    const opt=oracle(ws,candidates,depth,field);
    let min=0;while(oracle(ws,candidates,min,field)!==opt)min++;
    const q=r.objectives[key];
    check(q.worstRemaining,opt,"minimax oracle");
    check(q.maxMeasurements,min,"minimum budget oracle");
    check(q.guaranteedReduction,num(ws,field)-opt,"guaranteed reduction");
    validateTree(q.tree,ws,[],field,check);
   }
  }
 }
 for(const args of [[[],candidates],[worlds,[]],[worlds,["A","A"]],[worlds,["Q"]],[worlds,candidates,0],[worlds,candidates,5],
 [worlds.map(w=>({...w,delta:2})),candidates],[worlds.map(w=>({...w,measurements:[...w.measurements,w.measurements[0]]})),candidates]])
  check(planAdaptiveObservations(...args),null,"invalid input");
 const eq=(node,op,...inputs)=>({node,op,inputs});
 const models=[{id:"M1",equations:[eq("X","all","U"),eq("Y","all","X")]},{id:"M2",equations:[eq("X","all","U"),eq("Y","not","X")]}];
 const r=compareInterventionModels(models,[fact("U",null)],fact("X",true),"Y",[],["X","Y"]);
 check(r?.informationValue.adaptive.objectives.models.guaranteedReduction,1,"integrated plan");
 check(r?.informationValue.adaptive.objectives.models.maxMeasurements,2,"integrated depth");
}

test("adaptive observation trees match brute-force minimax and stop when resolved",()=>exerciseAdaptive((got,expected,label)=>assert.equal(got,expected,label)));
