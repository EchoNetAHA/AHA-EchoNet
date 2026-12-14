import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {INTAKE_KEY,readApprovedArticles,createLocalChangeRunner} from "./tankekraft-local-events.mjs";
const article=(id,extra={})=>({id,source:"aha_articles",status:"approved",consent:{useForRetrieval:true},meta:{url:"https://example.org/"+id},text:"Godkjent artikkel om kunnskapsorganisering.",...extra});
const read=records=>readApprovedArticles({storage:{getItem:key=>{assert.equal(key,INTAKE_KEY);return JSON.stringify(records);}},subtle:webcrypto.subtle});
test("actual intake record shape requires explicit approval, consent and source URL",async()=>{
 const r=await read([article("a"),article("b",{status:"review"}),article("c",{consent:{}}),article("d",{meta:{}}),article("e",{source:"aha_notes"}),article("f",{meta:{url:"https://example.org/f",private:true}}),article("g",{deleted_at:"2026-01-01"}),article("h",{meta:{url:"javascript:alert(1)"}})]);
 assert.equal(r.documents.length,1);assert.equal(r.documents[0].id,"intake:a");assert.equal(r.excluded,7);assert.equal(r.completeSnapshot,true);assert.equal(r.graph.nodes.length,0);
});
test("content and metadata changes generate a new SHA-256 revision without relying on timestamps",async()=>{
 const a=(await read([article("a")])).documents[0];
 const b=(await read([article("a")])).documents[0];
 const c=(await read([article("a",{text:"Endret tekst"})])).documents[0];
 assert.equal(a.revision,b.revision);assert.match(a.revision,/^[a-f0-9]{64}$/);assert.notEqual(a.revision,c.revision);
});
test("invalid storage and too large approved snapshot fail rather than silently remove records",async()=>{
 await assert.rejects(()=>readApprovedArticles({storage:{getItem:()=>"{invalid"},subtle:webcrypto.subtle}));
 await assert.rejects(()=>read(Array.from({length:65},(_,i)=>article(String(i)))),/approved_article_snapshot_exceeds_64/);
});
function harness({read=async()=>({ok:true})}={}){
 const target=new EventTarget(),document=new EventTarget();document.visibilityState="visible";
 const jobs=new Map();let next=0;const seen=[],errors=[];
 const runner=createLocalChangeRunner({target,document,read,onSnapshot:s=>seen.push(s),onError:e=>errors.push(e.message),schedule:fn=>{jobs.set(++next,fn);return next;},cancel:id=>jobs.delete(id)});
 const tick=async()=>{const task=[...jobs.entries()][0];if(task){jobs.delete(task[0]);task[1]();}await Promise.resolve();await Promise.resolve();await Promise.resolve();};
 const storage=key=>{const e=new Event("storage");Object.defineProperty(e,"key",{value:key});target.dispatchEvent(e);};
 return {target,document,jobs,seen,errors,runner,tick,storage};
}
test("runner is explicitly started, coalesces events, ignores unrelated storage and stops",async()=>{
 const h=harness();h.storage(INTAKE_KEY);assert.equal(h.jobs.size,0);
 h.runner.start();h.storage(INTAKE_KEY);h.storage(INTAKE_KEY);h.storage("aha_lists_v1");assert.equal(h.jobs.size,1);
 await h.tick();assert.equal(h.seen.length,1);
 h.storage("aha_lists_v1");assert.equal(h.jobs.size,0);
 h.runner.stop();h.storage(INTAKE_KEY);assert.equal(h.jobs.size,0);
});
test("hidden page does not run; visibility resumes the pending round",async()=>{
 const h=harness();h.document.visibilityState="hidden";h.runner.start();assert.equal(h.jobs.size,0);
 h.document.visibilityState="visible";h.document.dispatchEvent(new Event("visibilitychange"));await h.tick();assert.equal(h.seen.length,1);
});
test("in-flight snapshot is discarded when superseded or explicitly stopped",async()=>{
 let resolve;const h=harness({read:()=>new Promise(r=>{resolve=r;})});h.runner.start();await h.tick();h.storage(INTAKE_KEY);resolve({stale:true});await h.tick();assert.equal(h.seen.length,0);
 await h.tick();h.runner.stop();resolve({stale:true});await h.tick();assert.equal(h.seen.length,0);
});
