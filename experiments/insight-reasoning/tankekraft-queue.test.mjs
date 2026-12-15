import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {QUEUE_KEY,emptyQueue,validateQueue,reconcileQueue,discoverIntoQueue,selectPending,transitionTask,beginCuration,loadQueue,saveQueue} from "./tankekraft-queue.mjs";
const sandbox={console};sandbox.window=sandbox;
vm.createContext(sandbox);
for(const name of ["ahaSemanticRetrieval.js","ahaInsightRelationClassifierV2.js","ahaInsightSaturationV2.js","ahaSemanticProjectionsV2.js"]){
 vm.runInContext(await readFile(new URL("../../js/"+name,import.meta.url),"utf8"),sandbox,{filename:name});
}
const apis={retrieval:sandbox.AHASemanticRetrieval,projection:sandbox.AHASemanticProjectionsV2};
const docs=["a","b","c"].map(id=>({id,revision:"1",url:"https://example.org/"+id,text:"Standardisering og fleksibilitet i faglig kvalitetssikring.",concepts:["standardisering","fleksibilitet"],approved_for_local_analysis:true}));
const discover=(state=emptyQueue(),now=1,extra={})=>discoverIntoQueue({state,documents:docs,apis,now,threshold:0,limit:1,...extra});
test("repeated bounded discovery progresses through all three pairs without duplicates",()=>{
 const a=discover();assert.equal(a.added,1);assert.equal(a.pass.deferred_task_count,2);
 const b=discover(a.state,2);assert.equal(b.added,1);assert.equal(b.pass.known_task_count,1);
 const c=discover(b.state,3);assert.equal(c.added,1);assert.equal(c.state.rows.length,3);
 const d=discover(c.state,4);assert.equal(d.added,0);assert.equal(d.pass.known_task_count,3);
});
test("curation, review and completion preserve receipt and never approve a canonical insight",()=>{
 const a=discover(),id=a.state.rows[0].id;
 const b=beginCuration({state:a.state,id,documents:docs,now:2});
 assert.equal(b.status,"needs_premise_curation");assert.equal(b.state.rows[0].state,"curating");
 assert.equal(b.handoff.policy.canonical_write,false);
 const c=transitionTask({state:b.state,id,to:"review",now:3});
 const d=transitionTask({state:c,id,to:"done",now:4});
 assert.equal(d.rows[0].state,"done");
 assert.equal(discover(d,5).pass.known_task_count,1);
 assert.equal(selectPending({state:d,documents:docs}).length,0);
});
test("cannot bypass review or reopen a completed or dismissed receipt",()=>{
 const a=discover(),id=a.state.rows[0].id;
 assert.throws(()=>transitionTask({state:a.state,id,to:"done",now:2}),/invalid_transition/);
 const b=transitionTask({state:a.state,id,to:"dismissed",now:2});
 assert.throws(()=>transitionTask({state:b,id,to:"pending",now:3}),/invalid_transition/);
 assert.equal(discover(b,4).pass.known_task_count,1);
});
test("source revision creates new work and invalidates earlier task",()=>{
 const a=discover(),id=a.state.rows[0].id;
 const changed=docs.map(d=>d.id===a.state.rows[0].refs[0].id?{...d,revision:"2"}:d);
 const r=discover(a.state,2,{documents:changed,limit:3});
 assert.equal(r.state.rows.find(x=>x.id===id).state,"stale");
 assert.equal(r.state.rows.filter(x=>x.state==="pending").length,3);
 assert.equal(beginCuration({state:r.state,id,documents:changed,now:3}).status,"blocked");
});
test("deletion and approval revocation purge all affected local queue metadata",()=>{
 const a=discover(emptyQueue(),1,{limit:3});
 const removed=docs.map(d=>d.id==="a"?{...d,deleted:true}:d);
 const q=reconcileQueue({state:a.state,documents:removed,now:2});
 assert.equal(q.rows.length,1);assert.ok(q.rows.every(r=>r.refs.every(ref=>ref.id!=="a")));
 const privateDocs=docs.map(d=>d.id==="b"?{...d,approved_for_local_analysis:false}:d);
 assert.equal(reconcileQueue({state:q,documents:privateDocs,now:3}).rows.length,0);
});
test("missing partial snapshots do not erase receipts, complete snapshots do",()=>{
 const a=discover(emptyQueue(),1,{limit:3});
 assert.equal(reconcileQueue({state:a.state,documents:docs.slice(0,2),now:2}).rows.length,3);
 assert.equal(reconcileQueue({state:a.state,documents:docs.slice(0,2),now:2,completeSnapshot:true}).rows.length,1);
 assert.equal(selectPending({state:a.state,documents:docs.slice(0,2)}).length,1);
});
test("oldest eligible task is selected before later high-scoring tasks",()=>{
 const a=discover(),b=discover(a.state,2);
 const q=validateQueue(b.state);q.rows[0].score=0.01;q.rows[1].score=1;
 assert.equal(selectPending({state:q,documents:docs,limit:1})[0].id,a.state.rows[0].id);
});
test("explicit persistence writes only research queue metadata and roundtrips",()=>{
 const a=discover();const calls=[];let raw=null;
 const storage={getItem:k=>{calls.push(["get",k]);return raw;},setItem:(k,v)=>{calls.push(["set",k]);raw=v;}};
 assert.deepEqual(loadQueue(storage),emptyQueue());
 saveQueue(storage,a.state);assert.deepEqual(loadQueue(storage),a.state);
 assert.ok(calls.every(c=>c[1]===QUEUE_KEY));
 assert.doesNotMatch(raw,/Standardisering og fleksibilitet|candidate|source_text/);
});
test("corrupt storage, duplicate receipts and invalid timestamps fail closed",()=>{
 assert.throws(()=>loadQueue({getItem:()=>"{broken"}));
 const a=discover();
 assert.throws(()=>validateQueue({...a.state,rows:[...a.state.rows,...a.state.rows]}),/duplicate_queue_id/);
 assert.throws(()=>reconcileQueue({state:a.state,documents:docs,now:0}),/clock_regression/);
 assert.throws(()=>validateQueue({...a.state,rows:[{...a.state.rows[0],id:"forged"}]}),/invalid_queue_row/);
});
test("queue refuses to supply source packets when the current snapshot is incomplete",()=>{
 const a=discover(),row=a.state.rows[0];
 const r=beginCuration({state:a.state,id:row.id,documents:docs.filter(d=>d.id!==row.refs[0].id),now:2});
 assert.equal(r.status,"blocked");assert.equal(r.reason,"stale_or_unavailable_source");
 assert.equal(r.state.rows[0].state,"pending");
});
