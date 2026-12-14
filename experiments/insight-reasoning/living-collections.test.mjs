import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {LIVING_KEY,emptyLiving,validateLiving,followConcept,unfollowConcept,buildLivingViews,loadLiving,saveLiving} from "./living-collections.mjs";
const deny=()=>{throw Error("unexpected write or network");};
const sandbox={console,localStorage:{getItem:deny,setItem:deny},fetch:deny};sandbox.window=sandbox;vm.createContext(sandbox);
for(const name of ["ahaInsightRelationClassifierV2.js","ahaInsightSaturationV2.js","ahaSemanticProjectionsV2.js"])vm.runInContext(await readFile(new URL("../../js/"+name,import.meta.url),"utf8"),sandbox);
const projectionApi=sandbox.AHASemanticProjectionsV2;
const doc=(id,more={})=>({id,revision:"1",url:"https://example.org/"+id,title:"Artikkel "+id,text:"Kildetekst "+id,concepts:["standardisering"],approved_for_local_analysis:true,...more});
const insight=(id,text,more={})=>({id,approved_for_local_analysis:true,source_event_id:"source_"+id,source_text_hash:"a".repeat(64),semantic_concepts:["standardisering","fleksibilitet"],candidate:{insight:text,type:"principle",causal_status:"not_causal",evidence:[{quote:"Første dokumenterte belegg for "+id+".",role:"supports"},{quote:"Andre dokumenterte belegg for "+id+".",role:"supports"}]},gate_decision:{eligible_for_insight_review:true,blocking_reasons:[],metrics:{quality_score:0.86}},...more});
const a=insight("a","Standardisering gir sammenlignbarhet samtidig som valgfrie felt gir fleksibilitet.");
const b=insight("b","Fleksibilitet gjennom valgfrie felt kan gjøre lokal kvalitetssikring mer krevende.");
const follow=(k="standardisering")=>followConcept({state:emptyLiving(),concept_key:k,now:1});
const build=(opts={})=>buildLivingViews({state:follow(),documents:[doc("a"),doc("b")],insights:[a,b],projectionApi,...opts});
test("registered concepts suggest living collections even when no insight projection exists",()=>{
 const r=build({state:emptyLiving(),insights:[]});
 assert.equal(r.projection_status,"unavailable");assert.deepEqual(r.suggestions,[{concept:"standardisering",document_count:2,insight_count:0}]);
});
test("followed concept automatically derives current articles and approved projection members",()=>{
 const r=build(),v=r.views[0];
 assert.equal(v.documents.length,2);assert.equal(v.insights.length,2);assert.equal(v.map.nodes.length,5);
 assert.equal(v.map.edges.length,4);assert.equal(r.policy.lists_write,false);assert.equal(r.policy.model_calls,0);
 assert.ok(v.map.edges.every(e=>e.type.endsWith("membership")));
});
test("same subscription incorporates new members and refreshed revisions without duplicates",()=>{
 const state=follow(),r=build({state,documents:[doc("a",{revision:"2"}),doc("b"),doc("c")]});
 assert.equal(r.views[0].documents.length,3);assert.equal(r.views[0].documents[0].revision,"2");
 assert.equal(state.subscriptions.length,1);
});
test("withdrawn permission removes current members and old text without removing subscription",()=>{
 const r=build({documents:[doc("a",{private:true}),doc("b",{approved_for_local_analysis:false})],insights:[{...a,deleted:true},{...b,approved_for_local_analysis:false}]});
 assert.equal(r.views[0].status,"no_current_members");assert.equal(r.views[0].map,null);
 assert.deepEqual(r.views[0].documents,[]);assert.deepEqual(r.views[0].insights,[]);
});
test("old quality gate rejects provisional and low-quality insights",()=>{
 const r=build({insights:[a,{...b,gate_decision:{eligible_for_insight_review:false,blocking_reasons:["quality_score_below_threshold"],metrics:{quality_score:0.2}}},{...b,id:"proposal",status:"proposal"}]});
 assert.ok(r.views[0].insights.every(i=>i.member_ids.every(id=>id==="a")));
 assert.equal(r.views[0].path,null);
});
test("reuse of actual existing path is limited to its selected named concept",()=>{
 const baseline=build({state:follow("fleksibilitet")});
 const second=build({state:follow("standardisering")});
 assert.ok([baseline,second].some(r=>r.views[0].path?.steps.length===5));
 const unrelated=build({state:follow("historie")});
 assert.equal(unrelated.views[0].path,null);
});
test("repeated following is idempotent and unfollowing does not change knowledge",()=>{
 const s=follow(" Standardisering ");
 assert.deepEqual(followConcept({state:s,concept_key:"STANDARDISERING",now:2}),s);
 const r=unfollowConcept({state:s,concept_key:"standardisering"});assert.equal(r.subscriptions.length,0);
 assert.equal(s.subscriptions.length,1);
});
test("only explicit subscriptions are persisted under the isolated key",()=>{
 let raw=null;const calls=[];
 const storage={getItem:k=>{calls.push(k);return raw;},setItem:(k,v)=>{calls.push(k);raw=v;}};
 assert.deepEqual(loadLiving(storage),emptyLiving());
 const state=follow();saveLiving(storage,state);assert.deepEqual(loadLiving(storage),state);
 assert.ok(calls.every(k=>k===LIVING_KEY));assert.doesNotMatch(raw,/Kildetekst|Artikkel|https:|member_ids/);
 assert.throws(()=>validateLiving({...state,subscriptions:[...state.subscriptions,...state.subscriptions]}),/duplicate_living_subscription/);
});
test("unapproved projection member or write authority is rejected",()=>{
 const real=projectionApi.project({insights:[a,b]});
 const forged={project:()=>({...real,policy:{...real.policy,lists_write:true}}),validate:()=>({valid:true})};
 assert.equal(build({projectionApi:forged}).projection_status,"unavailable");
 assert.equal(build({insights:[a],projectionApi:{project:()=>real,validate:()=>({valid:true})}}).projection_status,"unavailable");
});
