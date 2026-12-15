import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {runAssociationPass} from "./association-bridge.mjs";
import {compareOrganization} from "./organization-delta.mjs";
const deny=()=>{throw Error("No legacy writes or network");};
const sandbox={console,localStorage:{getItem:deny,setItem:deny},fetch:deny};sandbox.window=sandbox;vm.createContext(sandbox);
for(const name of ["ahaSemanticRetrieval.js","ahaInsightRelationClassifierV2.js","ahaInsightSaturationV2.js","ahaSemanticProjectionsV2.js"])vm.runInContext(await readFile(new URL("../../js/"+name,import.meta.url),"utf8"),sandbox);
const apis={retrieval:sandbox.AHASemanticRetrieval,projection:sandbox.AHASemanticProjectionsV2};
const insight=(id,text,concepts,extra={})=>({id,approved_for_local_analysis:true,source_event_id:"source_"+id,source_text_hash:"a".repeat(64),semantic_concepts:concepts,candidate:{insight:text,type:"principle",causal_status:"not_causal",evidence:[{quote:"Første dokumenterte belegg for "+id+".",role:"supports"},{quote:"Andre dokumenterte belegg for "+id+".",role:"supports"}]},gate_decision:{eligible_for_insight_review:true,blocking_reasons:[],metrics:{quality_score:0.86}},...extra});
const a=insight("a","Standardisering gir sammenlignbarhet samtidig som valgfrie felt gir fleksibilitet.",["standardisering","fleksibilitet"]);
const b=insight("b","Fleksibilitet gjennom valgfrie felt kan gjøre lokal kvalitetssikring mer krevende.",["standardisering","fleksibilitet","kvalitetssikring"]);
const c=insight("c","Kontroll av avvik krever dokumentasjon av lokale arbeidsprosesser.",["standardisering","dokumentasjon"]);
const project=insights=>runAssociationPass({insights,apis}).previews;
const copy=x=>JSON.parse(JSON.stringify(x));
test("actual legacy projection has comparable candidate lists paths and mindmap",()=>{
 const p=project([a,b]);assert.ok(p.lists.length);assert.ok(p.paths.length);
 const delta=compareOrganization(null,p);
 assert.equal(delta.status,"initial");assert.equal(delta.changes.lists.added.length,p.lists.length);
 assert.equal(delta.changes.paths.added.length,p.paths.length);
 assert.equal(delta.policy.automatic_write,false);
});
test("identical round produces no changes or duplicate proposals",()=>{
 const p=project([a,b]);const delta=compareOrganization(p,project([a,b]));
 for(const d of Object.values(delta.changes)){assert.equal(d.added.length,0);assert.equal(d.changed.length,0);assert.equal(d.withdrawn.length,0);}
});
test("new approved knowledge updates named concept membership",()=>{
 const p=project([a,b]),next=project([a,b,c]);const delta=compareOrganization(p,next);
 assert.ok(delta.changes.lists.changed.some(d=>d.added_members===1));
 assert.ok(delta.changes.mindmap.added.length+delta.changes.mindmap.changed.length+delta.changes.mindmap.withdrawn.length>0);
});
test("unrelated projection IDs do not alone change semantic membership",()=>{
 const p=project([a,b]),next=copy(p);next.lists.forEach(l=>{const id=l.id;l.id="new_"+id;next.paths.forEach(x=>{if(x.meta.source_list_candidate_id===id)x.meta.source_list_candidate_id=l.id;});});
 next.paths.forEach(p=>p.id="new_"+p.id);
 const delta=compareOrganization(p,next);
 assert.equal(delta.changes.lists.changed.length,0);assert.equal(delta.changes.paths.changed.length,0);
});
test("loss of quality readiness withdraws previews without retaining old titles",()=>{
 const p=project([a,b,c]),next=project([a,b]);const delta=compareOrganization(p,next);
 assert.ok(delta.changes.lists.changed.some(d=>d.withdrawn_members===1)||delta.changes.lists.withdrawn.length>0);
 assert.ok(Object.values(delta.changes).every(d=>d.withdrawn.every(x=>Object.keys(x).length===1&&x.candidate_withdrawn)));
});
test("blocked projection is unknown, not deletion",()=>{
 const p=project([a,b]);const delta=compareOrganization(p,null);assert.equal(delta.status,"unavailable");assert.equal(delta.changes,null);
});
test("comparison rejects unresolved references and does not mutate inputs",()=>{
 const p=project([a,b]);const before=JSON.stringify(p);compareOrganization(p,p);assert.equal(JSON.stringify(p),before);
 const q=copy(p);q.paths[0].meta.source_list_candidate_id="missing";
 assert.throws(()=>compareOrganization(p,q),/unresolved_path_list/);
});
