import test from "node:test";
import assert from "node:assert/strict";
import {auditResearchSources,auditResearchMethodSources} from "../server/ahaResearchSourceLineage.js";
function exercise(audit,methodAudit,check){
  const claim="claim-1", row=(id,kind="primary",parents=[],risks=[],extra={})=>({claim,id,kind,parents,risks,lineageComplete:true,risksComplete:true,evidence:"ref:"+id,...extra});
  const records=[row("press"),row("news1","derived",["press"]),row("news2","derived",["news1"]),row("field","primary",[],["sensor"]),row("field2","primary",[],["sensor"]),row("field3"),row("unknown","unknown",[],[],{lineageComplete:false}),row("missing","derived",["lost"]),row("cycle1","derived",["cycle2"]),row("cycle2","derived",["cycle1"]),row("mixed","derived",["press","field3"])];
  const result=audit(claim,records,["news1","news2","field","field2","field3","unknown","missing","cycle1","mixed"]);
  const pair=(x,y)=>result.pairs.find(p=>p.sources.includes(x)&&p.sources.includes(y));
  check(pair("news1","news2").status,"shared-lineage","same press release");
  check(pair("news1","news2").sharedRoots.join(","),"press","transitive root");
  check(pair("field","field2").status,"shared-risk","shared sensor");
  check(pair("field","field3").status,"documented-disjoint","distinct known");
  check(pair("unknown","field3").status,"unresolved","unknown origin");
  check(pair("missing","field3").status,"unresolved","missing parent");
  check(pair("cycle1","field3").status,"unresolved","cycle");
  check(pair("mixed","field3").status,"shared-lineage","mixed source");
  check(result.documentedDisjointCount,3,"max disjoint");
  check(result.sources.find(x=>x.id==="cycle1").cycles.length,1,"cycle identified");
  check(result.sources.find(x=>x.id==="missing").missing.join(","),"lost","missing identified");
  check(result.statisticalIndependence,"not-established","no invented independence");
  check(JSON.stringify(result),JSON.stringify(audit(claim,[...records].reverse(),result.sources.map(s=>s.id).reverse())),"order invariant");
  const methods=methodAudit(claim,records,[{id:"m1",sourceIds:["news1","field"]},{id:"m2",sourceIds:["news2"]},{id:"m3",sourceIds:["field2"]},{id:"m4",sourceIds:["unknown"]}]);
  const mp=(x,y)=>methods.methodPairs.find(p=>p.methods.includes(x)&&p.methods.includes(y)).status;
  check(mp("m1","m2"),"shared-lineage","dependent methods");
  check(mp("m1","m3"),"shared-risk","common failure");
  check(mp("m1","m4"),"unresolved","unknown methods");
  for(const bad of [[...records,row("press")],[...records,row("other","primary",[],[],{claim:"other"})],[...records,row("bad","derived",[])],[...records,row("bad","primary",["press"])],[...records,row("bad","unknown")]])check(audit(claim,bad,["press"]),null,"invalid records");
  check(audit(claim,records,["nonexistent"]),null,"unknown selection");
  check(methodAudit(claim,records,[{id:"m",sourceIds:["press","press"]}]),null,"duplicate source");
  // Exhaust all undirected risk graphs on five primary records, then compare
  // maximum disjoint set with an independent exhaustive subset oracle.
  const ids=["a","b","c","d","e"],edges=[];
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)edges.push([i,j]);
  for(let mask=0;mask<2**edges.length;mask++){
    const risks=ids.map(()=>[]);
    edges.forEach(([i,j],k)=>{if(mask&(1<<k)){risks[i].push("risk-"+k);risks[j].push("risk-"+k);}});
    const rows=ids.map((x,i)=>row(x,"primary",[],risks[i]));
    const out=audit(claim,rows,ids);
    let max=0;
    for(let sub=1;sub<32;sub++){
      if(edges.some(([i,j],k)=>(mask&(1<<k))&&(sub&(1<<i))&&(sub&(1<<j))))continue;
      max=Math.max(max,ids.filter((_,i)=>sub&(1<<i)).length);
    }
    check(out.documentedDisjointCount,max,"subset oracle");
    check(out.documentedDisjointSet.length,max,"witness size");
    for(const p of out.pairs){
      const [i,j]=p.sources.map(x=>ids.indexOf(x)),k=edges.findIndex(e=>e[0]===i&&e[1]===j);
      check(p.status,mask&(1<<k)?"shared-risk":"documented-disjoint","pair oracle");
      if(out.documentedDisjointSet.includes(p.sources[0])&&out.documentedDisjointSet.includes(p.sources[1]))check(p.status,"documented-disjoint","witness validity");
    }
  }
}
test("claim-scoped lineage and shared risks match graph oracle",()=>exercise(auditResearchSources,auditResearchMethodSources,(a,b,l)=>assert.equal(a,b,l)));

import {compareInterventionModels} from "../server/ahaStructuralIntervention.js";
test("imperfect planning retains provenance audit without assuming independent errors",()=>{
  const eq=(node,op,...inputs)=>({node,op,inputs});
  const models=[{id:"M1",equations:[eq("X","all","U"),eq("Y","all","X")]},{id:"M2",equations:[eq("X","all","U"),eq("Y","not","X")]}];
  const args=[models,[{node:"U",value:null}],{node:"X",value:true},"Y",[],["X","Y"],null];
  const methods=["X","Y"].map(node=>({id:node,node,sourceIds:["same"],cost:1,time:1,effort:1,reports:{false:["false","unavailable"],true:["true","unavailable"]}}));
  const config={methods,budgets:{cost:2,time:2,effort:2}};
  const before=compareInterventionModels(...args,config).informationValue.imperfect;
  const withAudit=compareInterventionModels(...args,{...config,sourceAudit:{claim:"c",records:[{claim:"c",id:"same",kind:"primary",parents:[],risks:[],lineageComplete:true,risksComplete:true,evidence:"ref"}]}}).informationValue.imperfect;
  assert.deepEqual(withAudit.objectives,before.objectives);
  assert.equal(withAudit.sourceAudit.methodPairs[0].status,"shared-lineage");
  assert.equal(withAudit.sourceAudit.statisticalIndependence,"not-established");
  assert.equal(compareInterventionModels(...args,{...config,sourceAudit:{claim:"c",records:[]}}),null);
});
