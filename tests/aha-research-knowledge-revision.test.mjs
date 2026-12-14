import test from "node:test";
import assert from "node:assert/strict";
import {replayResearchKnowledge} from "../server/ahaResearchKnowledgeRevision.js";
function exercise(replay,check){
 const event=(id,claim,dependsOn=[],extra={})=>({id,claim,scope:"scope:"+claim,action:"register",expected:null,statement:"claim "+claim,evidenceRef:"e:"+id,reviewRef:"review:"+id,reason:"documented",dependsOn,...extra});
 const edit=(id,claim,expected,action="revise",dependsOn=[])=>{const e=event(id,claim,dependsOn,{expected,action});if(action==="withdraw"||action==="contest"){delete e.statement;delete e.dependsOn;}return e;};
 const base=[event("a1","a"),event("b1","b",["a1"]),event("c1","c",["b1"]),event("d1","d")];
 const subscriptions=[{claim:"c",product:"History Go",item:"place-1"},{claim:"a",product:"AHA",item:"atlas-1"}];
 let out=replay([...base,edit("a2","a","a1")],subscriptions);
 const status=(r,c)=>r.heads.find(x=>x.claim===c).status;
 check(status(out,"a"),"active","new revision");
 check(status(out,"b"),"stale","direct invalidation");
 check(status(out,"c"),"stale","transitive invalidation");
 check(status(out,"d"),"active","unrelated intact");
 check(out.versions.find(x=>x.id==="a1").status,"superseded","history");
 check(out.outbox.filter(x=>x.event==="a2").length,2,"product impacts");
 check(out.outbox.find(x=>x.event==="a2"&&x.claim==="c").action,"review-withdrawal","stale notice");
 check(out.reopened.map(x=>x.claim).join(","),"b,c","reopen");
 check(out.publication,"review-required","no auto publish");
 out=replay([...base,edit("a2","a","a1"),edit("b2","b","b1","revise",["a2"])]);
 check(status(out,"b"),"active","explicit rederivation");
 check(status(out,"c"),"stale","no auto restoration");
 out=replay([...base,edit("a2","a","a1"),edit("b2","b","b1","revise",["a2"]),edit("c2","c","c1","revise",["b2"])]);
 check(status(out,"c"),"active","explicit restoration");
 for(const action of ["withdraw","contest"]){
  const r=replay([...base,edit("a2","a","a1",action)]);
  check(status(r,"a"),action==="withdraw"?"withdrawn":"contested","action");
  check(status(r,"c"),"stale","action cascades");
 }
 for(const bad of [edit("a2","a","wrong"),edit("a2","a","a1","revise",["c1"]),event("a1","x"),event("e1","e",["unknown"]),event("e1","e",["a1","a1"]),{...edit("a2","a","a1"),scope:"other"},{...edit("a2","a","a1"),reviewRef:""}])check(replay([...base,bad]),null,"invalid event");
 check(replay([...base,edit("a2","a","a1"),event("e1","e",["a1"])]),null,"obsolete dependency");
 check(replay([...base,edit("a2","a","a1"),event("e1","e",["b1"])]),null,"stale dependency");
 check(JSON.stringify(replay(base,subscriptions)),JSON.stringify(replay(base,subscriptions)),"deterministic");
 const nodes=["A","B","C","D","E"],edges=[];
 for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)edges.push([i,j]);
 for(let mask=0;mask<1024;mask++){
  const graph=nodes.map((_,j)=>edges.filter(([i,k],n)=>k===j&&(mask&(1<<n))).map(([i])=>i));
  const events=nodes.map((n,j)=>event(n+"1",n,graph[j].map(i=>nodes[i]+"1")));
  for(let root=0;root<5;root++){
   const r=replay([...events,edit(nodes[root]+"2",nodes[root],nodes[root]+"1")]);
   // Independent reachability oracle: repeated forward closure.
   const affected=new Set([root]);let changed=true;
   while(changed){changed=false;for(let j=0;j<5;j++)if(!affected.has(j)&&graph[j].some(i=>affected.has(i))){affected.add(j);changed=true;}}
   for(let j=0;j<5;j++)check(status(r,nodes[j]),j!==root&&affected.has(j)?"stale":"active","closure oracle");
   check(r.reopened.length,affected.size-1,"reopen count");
   check(r.versions.length,6,"history conservation");
  }
 }
}
test("knowledge revision preserves history and invalidates exact dependency closure",()=>exercise(replayResearchKnowledge,(a,b,l)=>assert.equal(a,b,l)));
