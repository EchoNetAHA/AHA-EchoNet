import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {runAssociationPass,prepareAssociationHandoff} from "./association-bridge.mjs";
const unavailable=()=>{throw Error("no storage, network or product writes allowed");};
const sandbox={console,localStorage:{getItem:unavailable,setItem:unavailable,removeItem:unavailable},fetch:unavailable,AHALists:new Proxy({},{get:unavailable}),AHAPaths:new Proxy({},{get:unavailable}),AHARepository:new Proxy({},{get:unavailable}),MindmapStore:new Proxy({},{get:unavailable})};
sandbox.window=sandbox;
vm.createContext(sandbox);
for(const name of ["ahaSemanticRetrieval.js","ahaInsightRelationClassifierV2.js","ahaInsightSaturationV2.js","ahaSemanticProjectionsV2.js"]){
 vm.runInContext(await readFile(new URL("../../js/"+name,import.meta.url),"utf8"),sandbox,{filename:name});
}
const apis={retrieval:sandbox.AHASemanticRetrieval,projection:sandbox.AHASemanticProjectionsV2};
const document=(id,text,concepts,extra={})=>({id,revision:"1",url:"https://example.org/"+id,text,concepts,approved_for_local_analysis:true,...extra});
const docs=[
 document("a","Standardisering gir sammenlignbarhet. Valgfrie felt gir fleksibilitet.",["standardisering","fleksibilitet"]),
 document("b","Standardisering og fleksibilitet kan kreve lokal kvalitetssikring.",["standardisering","fleksibilitet","kvalitetssikring"]),
 document("c","Hvaler lever i havet.",["hav","hval"])
];
const insight=(id,text,concepts,extra={})=>({id,approved_for_local_analysis:true,source_event_id:"source_"+id,source_text_hash:"a".repeat(64),semantic_concepts:concepts,candidate:{insight:text,type:"principle",causal_status:"not_causal",evidence:[{quote:"Første dokumenterte belegg for "+id+".",role:"supports"},{quote:"Andre dokumenterte belegg for "+id+".",role:"supports"}]},gate_decision:{eligible_for_insight_review:true,blocking_reasons:[],metrics:{quality_score:0.86}},...extra});
const a=insight("ins_a","Delvis standardisering bevarer sammenlignbarhet samtidig som valgfrie felt gir nødvendig fleksibilitet.",["standardisering","sammenlignbarhet","fleksibilitet"]);
const b=insight("ins_b","Fleksibilitet gjennom valgfrie felt kan gjøre lokal kvalitetssikring mer krevende.",["standardisering","fleksibilitet","kvalitetssikring"]);
test("real legacy semantic retrieval produces a local association without asserting truth",()=>{
 const r=runAssociationPass({documents:docs,apis,threshold:0.15});
 assert.ok(r.tasks.length>0);assert.deepEqual(r.tasks[0].refs.map(d=>d.id),["a","b"]);
 assert.equal(r.tasks[0].truth_status,"not_evaluated");assert.equal(r.policy.model_calls,0);assert.equal(r.policy.automatic_write,false);
 assert.equal(r.projection_status,"blocked");
});
test("real existing projection engine builds list, path and mindmap previews without product writes",()=>{
 const r=runAssociationPass({documents:docs,insights:[a,b],apis,threshold:0.15});
 assert.equal(r.projection_status,"ready");assert.ok(r.previews.lists.length>0);assert.ok(r.previews.paths.length>0);
 assert.ok(r.previews.mindmap.nodes.length>0);assert.equal(r.policy.lists_write,false);assert.equal(r.policy.paths_write,false);
});
test("old readiness gate and local approval exclude blocked and unreviewed proposals",()=>{
 const blocked=insight("blocked","Skjult blokkert innhold.",["skjult"],{gate_decision:{eligible_for_insight_review:false,blocking_reasons:["quality_score_below_threshold"],metrics:{quality_score:0.99}}});
 const r=runAssociationPass({documents:docs,insights:[a,b,blocked,{...a,id:"provisional",status:"proposal"},{...a,id:"private",private:true}],apis,threshold:0.15});
 assert.equal(r.projection_input_count,3);assert.equal(r.projection_status,"ready_with_exclusions");
 assert.equal(r.projection_exclusions[0].id,"blocked");
 assert.doesNotMatch(JSON.stringify(r.previews),/provisional|Skjult blokkert/);
});
test("deleted, archived, private and unapproved source records cannot enter the queue",()=>{
 const r=runAssociationPass({documents:[...docs,document("private",docs[0].text,[],{private:true}),document("deleted",docs[0].text,[],{deleted_at:"2026-01-01"}),document("archive",docs[0].text,[],{archived:true}),document("no",docs[0].text,[],{approved_for_local_analysis:false})],apis,threshold:0});
 assert.equal(r.document_count,3);assert.equal(r.tasks.length,3);
 assert.ok(r.tasks.every(t=>t.refs.every(d=>["a","b","c"].includes(d.id))));
});
test("task identity is stable for reordered snapshots and budgets are explicit",()=>{
 const first=runAssociationPass({documents:docs,apis,threshold:0,limit:1});
 const second=runAssociationPass({documents:[...docs].reverse(),apis,threshold:0,limit:1});
 assert.equal(first.tasks[0].id,second.tasks[0].id);assert.equal(first.tasks.length,1);assert.equal(first.deferred_task_count,2);
 assert.throws(()=>runAssociationPass({documents:docs,apis,limit:25}),/invalid_discovery_budget/);
});
test("handoff provides exact original sources and fails closed on revisions or deletion",()=>{
 const task=runAssociationPass({documents:docs,apis,threshold:0.15}).tasks[0];
 const r=prepareAssociationHandoff({task,documents:docs});
 assert.equal(r.status,"needs_premise_curation");assert.deepEqual(r.sources.map(s=>s.text),docs.slice(0,2).map(d=>d.text));
 assert.equal(r.semantic_conclusion,"not_evaluated");
 assert.equal(prepareAssociationHandoff({task,documents:docs.map(d=>d.id==="a"?{...d,revision:"2"}:d)}).reason,"stale_or_unavailable_source");
 assert.equal(prepareAssociationHandoff({task,documents:docs.map(d=>d.id==="a"?{...d,deleted:true}:d)}).reason,"stale_or_unavailable_source");
});
test("same source URL does not count as a cross-source association",()=>{
 const r=runAssociationPass({documents:[docs[0],{...docs[1],url:docs[0].url}],apis,threshold:0});
 assert.equal(r.tasks.length,0);
});
test("legacy projection cannot authorize persistence, even with a valid projection result",()=>{
 const real=apis.projection.project({insights:[a,b]});
 const projection={project:()=>({...real,policy:{...real.policy,lists_write:true}}),validate:()=>({valid:true})};
 const r=runAssociationPass({documents:docs,insights:[a,b],apis:{...apis,projection}});
 assert.equal(r.projection_status,"blocked");assert.equal(r.previews,null);
});
