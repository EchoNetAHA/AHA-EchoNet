import test from "node:test";
import assert from "node:assert/strict";
import {executeResearchPolicy,runResearchSession} from "../server/ahaResearchExecution.js";
async function exercise(run,check){
 const leaf=(...remaining)=>({kind:"stop",remaining});
 const obs=(method,node,remaining,branches)=>({kind:"observe",method,node,remaining,branches:Object.entries(branches).map(([report,next])=>({report,next}))});
 const method=(id,node,cost=1)=>({id,node,cost,time:1,effort:1});
 const methods=[method("a","A"),method("b","B",2),method("c","C",3)];
 const tree=obs("a","A",[false,true],{"false":obs("c","C",[false,true],{"false":leaf(false),"true":leaf(true)}),"true":obs("b","B",[false,true],{"false":leaf(false),"true":leaf(true)}),"unavailable":leaf(false,true)});
 const budget={cost:4,time:2,effort:2};
 const calls=[];
 const acquire=async x=>{calls.push(x.method);return {report:"true",evidenceRef:"ref:"+x.method,excerpt:"documented test report"};};
 const verify=async x=>({accepted:true,report:x.report,evidenceRef:x.evidenceRef});
 const config={claim:"c",objective:"outcomes",tree,methods,budgets:budget,acquire,verify};
 let result=await run(config);
 check(result.status,"resolved-within-model","resolve");
 check(calls.join(","),"a,b","adaptive order");
 check(result.spent.cost,3,"resource charge");
 check(result.remainingBudget.cost,1,"remaining");
 check(result.journal.length,2,"journal");
 check(result.publication,"review-required","no publish");
 check(result.remaining[0],true,"resolved value");
 for(const a of ["false","true","unavailable"])for(const b of ["false","true","unavailable"]){
   let i=0;
   const got=await run({...config,acquire:async x=>({report:[a,b][i++],evidenceRef:x.method,excerpt:"evidence"})});
   check(got.journal.length,a==="unavailable"?1:2,"branch count");
   check(got.status,a==="unavailable"?"unresolved":b==="unavailable"?"replan-required":"resolved-within-model","branch status");
   check(got.spent.cost,a==="unavailable"?1:a==="false"?4:3,"path cost");
 }
 result=await run({...config,acquire:async()=>{throw Error("network");}});
 check(result.status,"blocked","failure");
 check(result.spent.cost,1,"failure charged");
 check(result.remaining.length,2,"no evidence elimination");
 result=await run({...config,verify:async()=>({accepted:true,report:"false",evidenceRef:"ref:a"})});
 check(result.reason,"evidence-not-verified","mismatched report");
 result=await run({...config,verify:async()=>{throw Error("verifier");}});
 check(result.reason,"verification-error","verifier failure");
 result=await run({...config,acquire:async()=>({report:"true",evidenceRef:"x"})});
 check(result.reason,"missing-or-invalid-evidence","missing excerpt");
 let attempted=0;
 const noCall=async()=>{attempted++;};
 for(const bad of [{...config,budgets:{...budget,cost:3}},{...config,tree:obs("q","A",[false,true],{"true":leaf(true)})},{...config,tree:obs("a","A",[false,true],{"true":leaf("M")})},{...config,tree:obs("a","A",[false,true],{"true":obs("a","A",[false,true],{"true":leaf(true)})})}]){
   check(await run({...bad,acquire:noCall}),null,"invalid policy");
 }
 check(attempted,0,"no external call for invalid plans");
 const mutable=JSON.parse(JSON.stringify(tree));
 result=await run({...config,tree:mutable,acquire:async x=>{mutable.branches=[];return {report:"true",evidenceRef:x.method,excerpt:"evidence"};}});
 check(result.status,"resolved-within-model","snapshot");
 result=await run({...config,tree:leaf(false,true),acquire:noCall});
 check(result.status,"unresolved","stop without query");
 check(attempted,0,"no unnecessary observation");
}
test("bounded research execution fails closed and accounts for each attempt",async()=>exercise(executeResearchPolicy,(a,b,l)=>assert.equal(a,b,l)));
test("generated imperfect policy executes against verified reports",async()=>{
 const worlds=Array.from({length:8},(_,i)=>({model:"M",delta:0,counterfactual:!!(i&1?i&2:i&4),measurements:["A","B","C"].map((node,j)=>({node,value:!!(i&(1<<j))}))}));
 const methods=["A","B","C"].map(node=>({id:node,node,cost:1,time:1,effort:1,reports:{false:["false"],true:["true"]}}));
 for(const w of worlds){
  const out=await runResearchSession({claim:"c",objective:"outcomes",worlds,methods,budgets:{cost:2,time:2,effort:2},
   acquire:async ({node})=>({report:String(w.measurements.find(m=>m.node===node).value),evidenceRef:"fixture:"+node,excerpt:"fixture report"}),
   verify:async e=>({accepted:true,report:e.report,evidenceRef:e.evidenceRef})});
  assert.equal(out.status,"resolved-within-model");assert.deepEqual(out.remaining,[w.counterfactual]);assert.equal(out.journal.length,2);
 }
});
