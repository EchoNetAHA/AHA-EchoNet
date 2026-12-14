import test from "node:test";
import assert from "node:assert/strict";
import {replayResearchBudget,replanResearchPortfolio} from "../server/ahaResearchDynamicPortfolio.js";
function exercise(api,check){
 const v=(cost,time=cost,effort=cost)=>({cost,time,effort}),units={cost:"credits",time:"minutes",effort:"points"};
 const target=(id,c)=>({id,assessment:{consequence:c,knowledgeValue:2},products:["AHA"]}),option=(id,covers,cost)=>({id,covers,resources:v(cost),evidenceRef:"e",reviewerRef:"r"});
 const q={assessed:[target("a",4),target("b",2),target("c",3)]},a=option("a",["a"],4),b=option("b",["b"],3),c=option("c",["c"],5),ab=option("ab",["a","b"],6);
 const start={id:"s1",runId:"run1",action:"start",reviewRef:"approved",option:a},end={id:"e1",runId:"run1",action:"complete",reviewRef:"review",consumed:v(2),outcomeRef:"result"};
 const input={queue:q,investigations:[a,b,c,ab],budgets:v(8),units,events:[start],previousSelectedIds:["a","b"]};
 let p=api.replan(input);check(p.ledger.reserved.cost,4);check(p.ledger.available.cost,4);check(p.plan.selected.map(x=>x.id).join(","),"b");check(p.deferredGapIds.join(","),"a");check(p.changes.startedSincePrevious.join(","),"a");
 p=api.replan({...input,queue:{assessed:q.assessed.filter(x=>x.id!=="a")},investigations:[b,c]});check(p.ledger.reserved.cost,4);check(p.plan.selected.map(x=>x.id).join(","),"b");
 p=api.replan({...input,events:[start,end]});check(p.ledger.spent.cost,2);check(p.ledger.reserved.cost,0);check(p.ledger.available.cost,6);check(p.plan.selected.map(x=>x.id).join(","),"ab");check(p.plan.selected[0].originalCoverage.join(","),"a,b");
 check(api.replay(v(8),[start,{...end,consumed:v(5)}]),null);check(api.replay(v(8),[start,end,end]),null);check(api.replay(v(8),[end]),null);
 check(api.replay(v(8),[start,{...end,action:"cancel-requested"}]),null);
 check(api.replay(v(8),[start,{...end,action:"cancel-confirmed",consumed:v(1)}]).available.cost,7);
 check(api.replay(v(3),[start]),null);check(api.replay(v(8),[start,end,{...start,id:"s2",runId:"run2"}]),null);
 check(api.replan({...input,investigations:[option("new",["unknown"],1)]}),null);
 // Many exact integer reservations and terminal outcomes; reject every overspend.
 for(let budget=0;budget<=12;budget++)for(let reserved=0;reserved<=budget;reserved++)for(let consumed=0;consumed<=reserved;consumed++){
  const s={...start,option:option("a",["a"],reserved)},e={...end,consumed:v(consumed)};
  const before=api.replay(v(budget),[s]),after=api.replay(v(budget),[s,e]);
  check(before.available.cost,budget-reserved);check(after.available.cost,budget-consumed);check(after.reserved.cost,0);
  check(api.replay(v(budget),[s,{...e,consumed:v(reserved+1)}]),null);
 }
}
test("dynamic resource ledger and actual portfolio integration",()=>exercise({replay:replayResearchBudget,replan:replanResearchPortfolio},(a,b)=>assert.equal(a,b)));
