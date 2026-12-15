import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {emptyQueue,discoverIntoQueue,QUEUE_KEY} from "./tankekraft-queue.mjs";
import {WORK_KEY,emptyWorkRegister,validateWorkRegister,discoverWork,selectWork,beginWork,changeWorkStatus,saveWorkRegister,loadWorkRegister} from "./tankekraft-work-register.mjs";
const sandbox={console};sandbox.window=sandbox;vm.createContext(sandbox);
for(const name of ["ahaSemanticRetrieval.js","ahaInsightRelationClassifierV2.js","ahaInsightSaturationV2.js","ahaSemanticProjectionsV2.js","ahaKnowledgeGraphIntelligence.js"]){
 vm.runInContext(await readFile(new URL("../../js/"+name,import.meta.url),"utf8"),sandbox,{filename:name});
}
const apis={retrieval:sandbox.AHASemanticRetrieval,projection:sandbox.AHASemanticProjectionsV2},graphApi=sandbox.AHAKnowledgeGraphIntelligence;
const documents=["a","b","c"].map(id=>({id,revision:"1",url:"https://example.org/"+id,text:"Energi, bolig og transport i et prosjekt.",concepts:["energi"],approved_for_local_analysis:true}));
const nodes=[{id:"p",label:"Energi",nodeType:"project"},{id:"a",label:"Energi og bolig",nodeType:"concept",project:"Energi",concepts:["energi"]},{id:"b",label:"Energi og transport",nodeType:"concept",project:"Energi",concepts:["energi"]}].map(n=>({...n,revision:"1",approved_for_local_analysis:true}));
const graph={nodes,edges:[{from:"p",to:"a"},{from:"p",to:"b"}]};
const base={documents,graph,apis,graphApi,threshold:0,now:1,associationLimit:3,graphLimit:12};
const discover=(overrides={})=>discoverWork({...base,...overrides});
const select=(state,overrides={})=>selectWork({state,documents,graph,graphApi,...overrides});
test("one round discovers both real legacy graph signals and semantic source pairs",()=>{
 const r=discover();assert.equal(r.added.associations,3);assert.ok(r.added.graph>=2);
 const work=select(r.state,{limit:24});
 assert.ok(work.some(t=>t.work_kind==="source_pair"));
 assert.ok(work.some(t=>t.type==="knowledge_gap"));
 assert.ok(work.some(t=>t.type==="possible_link"));
 assert.equal(work[0].type,"knowledge_gap");
});
test("bounded repeated passes make progress rather than rediscovering top signals",()=>{
 const a=discover({associationLimit:1,graphLimit:1});
 const b=discover({state:a.state,now:2,associationLimit:1,graphLimit:1});
 assert.equal(b.added.associations,1);assert.equal(b.added.graph,1);
 assert.notEqual(a.state.graph_tasks[0].id,b.state.graph_tasks[1].id);
 assert.equal(b.graph.known_signal_count,1);
});
test("completed work survives rediscovery without asserting truth",()=>{
 const a=discover(),task=a.state.graph_tasks[0];
 const b=beginWork({...base,state:a.state,id:task.id,now:2});
 assert.equal(b.status,"needs_graph_investigation");
 assert.equal(b.investigation.model_handoff_allowed,false);
 assert.equal(b.investigation.truth_status,"not_evaluated");
 const c=changeWorkStatus({state:b.state,id:task.id,to:"review",now:3});
 const d=changeWorkStatus({state:c,id:task.id,to:"done",now:4});
 const e=discover({state:d,now:5});
 assert.equal(e.added.graph,0);assert.equal(e.state.graph_tasks.find(t=>t.id===task.id).state,"done");
 assert.ok(!select(e.state).some(t=>t.id===task.id));
});
test("source pair handoff remains subject to exact revision and source checks",()=>{
 const a=discover(),task=a.state.associations.rows[0];
 const b=beginWork({...base,state:a.state,id:task.id,now:2});
 assert.equal(b.status,"needs_premise_curation");assert.equal(b.handoff.sources.length,2);
 assert.equal(b.handoff.policy.model_calls,0);
 const c=beginWork({...base,state:a.state,id:task.id,now:2,documents:documents.map(d=>d.id===task.refs[0].id?{...d,revision:"2"}:d)});
 assert.equal(c.status,"blocked");
});
test("revised graph nodes invalidate affected old tasks and yield new IDs",()=>{
 const a=discover(),task=a.state.graph_tasks.find(t=>t.node_refs.some(n=>n.id==="p"));
 const updated={...graph,nodes:nodes.map(n=>n.id==="p"?{...n,revision:"2"}:n)};
 const b=discover({state:a.state,graph:updated,now:2});
 assert.equal(b.state.graph_tasks.find(t=>t.id===task.id).state,"stale");
 assert.ok(b.state.graph_tasks.some(t=>t.state==="pending"&&t.node_refs.some(n=>n.id==="p"&&n.revision==="2")));
});
test("a link signal no longer present cannot start even without a node revision change",()=>{
 const a=discover(),task=a.state.graph_tasks.find(t=>t.type==="possible_link");
 const linked={...graph,edges:[...graph.edges,{from:"a",to:"b"}]};
 assert.ok(!select(a.state,{graph:linked,limit:24}).some(t=>t.id===task.id));
 const b=beginWork({...base,state:a.state,id:task.id,graph:linked,now:2});
 assert.equal(b.reason,"graph_signal_not_current");
});
test("privacy revocation purges graph receipts but does not erase unrelated source pairs",()=>{
 const a=discover(),revoked={...graph,nodes:nodes.map(n=>n.id==="p"?{...n,private:true}:n)};
 const b=discover({state:a.state,graph:revoked,now:2});
 assert.ok(b.state.graph_tasks.every(t=>t.node_refs.every(n=>n.id!=="p")));
 assert.equal(b.state.associations.rows.length,3);
});
test("missing partial graph preserves receipts; complete graph removes absent nodes",()=>{
 const a=discover(),partial={nodes:nodes.filter(n=>n.id!=="p"),edges:[]};
 const b=discover({state:a.state,graph:partial,now:2});
 assert.ok(b.state.graph_tasks.some(t=>t.node_refs.some(n=>n.id==="p")));
 assert.ok(!select(b.state,{graph:partial,limit:24}).some(t=>t.node_refs?.some(n=>n.id==="p")));
 const c=discover({state:a.state,graph:partial,now:2,completeGraph:true});
 assert.ok(c.state.graph_tasks.every(t=>t.node_refs.every(n=>n.id!=="p")));
});
test("legacy receipt migration is explicit and does not alter old storage",()=>{
 const legacy=discoverIntoQueue({state:emptyQueue(),documents,apis,now:1,threshold:0,limit:1}).state;
 const initial=emptyWorkRegister(legacy),calls=[],data=new Map([[QUEUE_KEY,JSON.stringify(legacy)]]);
 const storage={getItem:k=>{calls.push(k);return data.get(k)??null;},setItem:(k,v)=>{calls.push(k);data.set(k,v);}};
 assert.deepEqual(loadWorkRegister(storage),emptyWorkRegister());
 saveWorkRegister(storage,initial);
 assert.deepEqual(loadWorkRegister(storage),initial);
 assert.equal(data.get(QUEUE_KEY),JSON.stringify(legacy));
 assert.ok(calls.every(k=>k===WORK_KEY));
 assert.doesNotMatch(data.get(WORK_KEY),/Energi, bolig og transport/);
});
test("invalid IDs, duplicate tasks and bypassed review fail closed",()=>{
 const a=discover(),row=a.state.graph_tasks[0];
 assert.throws(()=>validateWorkRegister({...a.state,graph_tasks:[row,row]}),/duplicate_graph_task/);
 assert.throws(()=>validateWorkRegister({...a.state,graph_tasks:[{...row,id:"fake"}]}),/invalid_graph_task_id/);
 assert.throws(()=>changeWorkStatus({state:a.state,id:row.id,to:"done",now:2}),/invalid_work_transition/);
});
