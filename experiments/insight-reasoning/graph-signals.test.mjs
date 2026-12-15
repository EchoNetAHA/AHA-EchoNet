import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {discoverGraphSignals} from "./graph-signals.mjs";
const deny=()=>{throw Error("No storage or remote calls");};
const context={console,localStorage:{getItem:deny,setItem:deny},fetch:deny};context.window=context;
vm.runInNewContext(await readFile(new URL("../../js/ahaKnowledgeGraphIntelligence.js",import.meta.url),"utf8"),context);
const api=context.AHAKnowledgeGraphIntelligence;
const node=(id,label,nodeType="concept",more={})=>({id,label,nodeType,revision:"1",approved_for_local_analysis:true,...more});
const nodes=[node("p","Energi","project"),node("a","Energi og bolig","concept",{project:"Energi",concepts:["energi"]}),node("b","Energi og transport","concept",{project:"Energi",concepts:["energi"]})];
const graph={nodes,edges:[{from:"p",to:"a"},{from:"p",to:"b"}]};
test("actual legacy graph diagnostics produce gaps and link investigation signals",()=>{
 const r=discoverGraphSignals({graph,api});
 assert.ok(r.signals.some(s=>s.type==="knowledge_gap"&&s.kind==="project_without_corpus"));
 assert.ok(r.signals.some(s=>s.type==="possible_link"&&s.node_refs.map(x=>x.id).join(",")==="a,b"));
 assert.ok(r.signals.every(s=>s.truth_status==="not_evaluated"));assert.equal(r.policy.graph_write,false);
});
test("private and deleted graph nodes and incident edges are excluded",()=>{
 const r=discoverGraphSignals({graph:{nodes:[...nodes,node("private","Sensitive record","concept",{private:true}),node("deleted","Deleted record","concept",{deleted:true})],edges:[...graph.edges,{from:"p",to:"private"},{from:"p",to:"deleted"}]},api});
 assert.equal(r.approved_nodes,3);assert.equal(r.approved_edges,2);
 assert.ok(r.signals.every(s=>s.node_refs.every(n=>!["private","deleted"].includes(n.id))));
});
test("graph signal identities remain stable and higher priority gaps precede links",()=>{
 const a=discoverGraphSignals({graph,api}),b=discoverGraphSignals({graph:{...graph,nodes:[...nodes].reverse()},api});
 assert.deepEqual(a.signals,b.signals);
 assert.ok(a.signals.every((s,i)=>i===0||s.priority<=a.signals[i-1].priority));
 const c=discoverGraphSignals({graph,api,limit:1});assert.equal(c.signals.length,1);assert.ok(c.deferred>0);
});
test("graph node revisions affect investigation IDs and budgets are enforced",()=>{
 const a=discoverGraphSignals({graph,api});
 const b=discoverGraphSignals({graph:{...graph,nodes:nodes.map(n=>n.id==="p"?{...n,revision:"2"}:n)},api});
 assert.notEqual(a.signals.find(s=>s.kind==="project_without_corpus").id,b.signals.find(s=>s.kind==="project_without_corpus").id);
 assert.throws(()=>discoverGraphSignals({graph,api,limit:25}),/invalid_graph_budget/);
});
