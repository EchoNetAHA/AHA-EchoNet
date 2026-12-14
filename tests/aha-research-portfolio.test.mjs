import test from "node:test";
import assert from "node:assert/strict";
import {planResearchPortfolio} from "../server/ahaResearchPortfolio.js";
import {buildResearchQueue} from "../server/ahaResearchQueue.js";
function exercise(plan,check){
 const target=(id,consequence,value,products=["P"])=>({id,assessment:{consequence,knowledgeValue:value},products});
 const queue={assessed:[target("a",4,2),target("b",2,4,["P","Q"]),target("c",2,3)],unassessed:[target("u",4,4)]};
 const inv=(id,covers,cost,time=cost,effort=cost)=>({id,covers,resources:{cost,time,effort},evidenceRef:"e:"+id,reviewerRef:"review"});
 const units={cost:"declared-cost-unit",time:"declared-time-unit",effort:"declared-effort-unit"},budget=(cost,time=cost,effort=cost)=>({cost,time,effort});
 const choices=[inv("a",["a"],2),inv("bc",["b","c"],2),inv("ab",["a","b"],3),inv("b",["b"],1)];
 let p=plan(queue,choices,budget(3),units);check(p.selected.map(x=>x.id).join(","),"ab");check(p.coveredGapIds.join(","),"a,b");check(p.coverage.knowledgeValue,6);check(p.coverage.distinctProductLabels,2);
 p=plan(queue,choices,budget(4),units);check(p.selected.map(x=>x.id).join(","),"a,bc");check(p.coveredGapIds.length,3);check(p.coverage.knowledgeValue,9);
 p=plan(queue,[inv("ab",["a","b"],1),inv("ac",["a","c"],1)],budget(2),units);check(p.coverage.byConsequence[4],1);check(p.coverage.knowledgeValue,9);
 check(plan(queue,[inv("u",["u"],0)],budget(1),units),null);check(plan(queue,[inv("dup",["a","a"],0)],budget(1),units),null);check(plan(queue,choices,budget(3),{}),null);
 check(plan(queue,[inv("slow",["a"],0,5,0)],budget(4),units).selected.length,0);check(plan(queue,[],budget(0),units).unofferedAssessedGapIds.join(","),"a,b,c");
 for(let seed=0;seed<160;seed++){
  const qs={assessed:Array.from({length:5},(_,i)=>target("g"+i,(seed+i*3)%5,(seed*3+i)%5,["p"+(i%3)]))};
  const is=Array.from({length:6},(_,i)=>inv("i"+i,qs.assessed.filter((_,j)=>((seed+1)*(i+3)+j*7+i*j)%5<2).map(t=>t.id),(seed+i*2)%4,(seed+i)%3,(seed+i*3)%4)).filter(i=>i.covers.length);
  const cap=budget(seed%7,seed%5,seed%6);let best=null,feasible=0;
  for(let mask=0;mask<2**is.length;mask++){
   const selected=is.filter((_,i)=>mask&(1<<i)),cost=["cost","time","effort"].map(k=>selected.reduce((n,i)=>n+i.resources[k],0));
   if(cost.some((v,i)=>v>Object.values(cap)[i]))continue;feasible++;
   const ids=new Set(selected.flatMap(i=>i.covers)),ts=qs.assessed.filter(t=>ids.has(t.id));
   const score=[...Array.from({length:5},(_,i)=>ts.filter(t=>t.assessment.consequence===4-i).length),ts.reduce((n,t)=>n+t.assessment.knowledgeValue,0),new Set(ts.flatMap(t=>t.products)).size,...cost.map(x=>-x),-selected.length],s=selected.map(i=>i.id).join(",");
   if(!best||score.some((v,i)=>score.slice(0,i).every((x,j)=>x===best.score[j])&&v>best.score[i])||score.every((x,i)=>x===best.score[i])&&s<best.s)best={score,s};
  }
  const actual=plan(qs,is,cap,units);check(actual.selected.map(i=>i.id).join(","),best.s);check(actual.feasiblePortfolios,feasible);check(JSON.stringify(plan(qs,[...is].reverse(),cap,units)),JSON.stringify(actual));
 }
 const full=Array.from({length:16},(_,i)=>inv("i"+String(i).padStart(2,"0"),["a"],0));
 p=plan(queue,full,budget(0),units);check(p.feasiblePortfolios,65536);check(p.selected.length,1);check(p.selected[0].id,"i00");
}
test("finite portfolio agrees with independent exhaustive oracle",()=>exercise(planResearchPortfolio,(a,b)=>assert.equal(a,b)));
test("only explicitly assessed research queue targets are eligible",()=>{
 const item=(claim)=>({claim,scope:"public",question:"Review "+claim,products:["AHA"],rules:[{id:"q",kind:"question",policyRef:"p",observed:{snapshotRef:"s",state:"unanswered"}}]});
 const batches=[{batchId:"b",adapter:"fixture",sourceRef:"s",items:[item("a"),item("b")]}];
 const raw=buildResearchQueue(batches,"2026-12-14"),id=raw.unassessed.find(c=>c.claim==="a").id;
 const q=buildResearchQueue(batches,"2026-12-14",[{gapId:id,consequence:4,knowledgeValue:3,sourceReadiness:2,resources:{cost:1,time:1,effort:1},reviewerRef:"r",evidenceRef:"e"}]);
 const i={id:"shared",covers:[id],resources:{cost:1,time:1,effort:1},reviewerRef:"r",evidenceRef:"e"};
 const p=planResearchPortfolio(q,[i],{cost:1,time:1,effort:1},{cost:"credits",time:"minutes",effort:"points"});
 assert.deepEqual(p.coveredGapIds,[id]);assert.equal(p.meaning,"planned-coverage-not-resolved-knowledge");
 assert.equal(planResearchPortfolio(q,[{...i,covers:[id,q.unassessed[0].id]}],{cost:1,time:1,effort:1},{cost:"credits",time:"minutes",effort:"points"}),null);
});
