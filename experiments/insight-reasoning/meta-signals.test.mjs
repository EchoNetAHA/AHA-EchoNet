import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {discoverMetaSignals} from "./meta-signals.mjs";
const deny=()=>{throw Error("read-only meta analysis");};
const context={console:{...console,warn(){}},localStorage:{getItem:deny,setItem:deny},fetch:deny};context.window=context;
vm.runInNewContext(await readFile(new URL("../../js/metaInsightsEngine.js",import.meta.url),"utf8"),context);
const api=context.MetaInsightsEngine;
const record=(id,more={})=>({id,revision:"1",approved_for_local_analysis:true,concepts:["energi","effektivitet"],theme_id:"energi",...more});
const rows=[record("a"),record("b"),record("c",{concepts:["historie"]})];
test("legacy Meta Insights finds recurring concept pairs without claiming causal connections",()=>{
 const r=discoverMetaSignals({records:rows,api});
 const pair=r.signals.find(s=>s.type==="concept_cooccurrence");
 assert.ok(pair);assert.deepEqual(pair.record_refs.map(x=>x.id),["a","b"]);
 assert.equal(pair.score,2);assert.equal(pair.truth_status,"not_evaluated");
 assert.equal(pair.model_handoff_allowed,false);assert.equal(r.policy.model_calls,0);
});
test("opposed editorial valence produces a possible tension, not a contradiction",()=>{
 const records=[record("a",{semantic:{editorially_assessed:true,valence:"positiv",modality:"mulighet"}}),record("b",{semantic:{editorially_assessed:true,valence:"negativ",modality:"hindring"}})];
 const r=discoverMetaSignals({records,api});
 assert.equal(r.assessed_semantic_records,2);
 assert.ok(r.signals.some(s=>s.type==="possible_tension"));
 assert.ok(r.signals.every(s=>s.truth_status==="not_evaluated"));
});
test("unassessed or absent semantics do not become invented polarity",()=>{
 const r=discoverMetaSignals({records:[record("a",{semantic:{valence:"positiv",modality:"mulighet"}}),record("b",{semantic:{valence:"negativ",modality:"hindring"}})],api});
 assert.equal(r.assessed_semantic_records,0);
 assert.ok(r.signals.every(s=>s.type!=="possible_tension"));
});
test("private, deleted and provisional records are excluded before legacy analysis",()=>{
 const r=discoverMetaSignals({records:[...rows,record("private",{meta:{private:true}}),record("draft",{status:"proposal"}),record("deleted",{deleted_at:"2026-12-01"}),record("unapproved",{approved_for_local_analysis:false})],api});
 assert.equal(r.approved_records,3);
 assert.ok(r.signals.every(s=>s.record_refs.every(x=>["a","b","c"].includes(x.id))));
});
test("record revisions alter signal identities and input order does not",()=>{
 const a=discoverMetaSignals({records:rows,api});
 const b=discoverMetaSignals({records:[...rows].reverse(),api});
 const c=discoverMetaSignals({records:rows.map(r=>r.id==="a"?{...r,revision:"2"}:r),api});
 assert.deepEqual(a.signals,b.signals);
 assert.notEqual(a.signals[0].id,c.signals[0].id);
});
test("bounded concepts and duplicate record identity fail safely",()=>{
 assert.throws(()=>discoverMetaSignals({records:[rows[0],rows[0]],api}),/invalid_meta_record/);
 assert.throws(()=>discoverMetaSignals({records:rows,api,limit:25}),/invalid_meta_budget/);
 const r=discoverMetaSignals({records:[record("a",{concepts:["__proto__","constructor","foo||bar"]}),record("b",{concepts:["__proto__","constructor","foo||bar"]})],api});
 assert.equal(r.signals.length,0);
});
