import test from "node:test";
import assert from "node:assert/strict";
import {checkConceptDiscovery,discoverConcepts,isolateConceptDiscovery} from "./concept-discovery.mjs";
const input={public_sources:true,question:"How do output and income differ?",sources:[{id:"A",url:"https://example.org/a",text:"Total production is an economy-wide measure."},{id:"B",url:"https://example.org/b",text:"Household income is a separate measure of household resources."}]};
const scope={population:"unknown",setting:"unknown",outcome:"unknown",period:"unknown",condition:"unknown"};
const evidence=i=>[{source_id:input.sources[i].id,quote:input.sources[i].text}];
const make=()=>({concepts:[{id:"g",label:"Output",definition:"Aggregate production",level:"economy",quantity_kind:"money",unit:"NOK",evidence:evidence(0)},{id:"h",label:"Income",definition:"Household resources",level:"household",quantity_kind:"money",unit:"NOK",evidence:evidence(1)}],relations:[{from:"g",to:"h",kind:"distinct_from",claim:"Separate measures",scope:{...scope},evidence:[...evidence(0),...evidence(1)]}]});
const run=p=>checkConceptDiscovery(input,p);
test("anchored discovery stays quarantined with original source URLs",()=>{
 const r=run(make());assert.equal(r.status,"candidate_only");assert.equal(r.concepts[0].status,"needs_definition_review");assert.equal(r.relations[0].status,"needs_relation_review");assert.equal(r.relations[0].evidence[1].url,input.sources[1].url);assert.equal(r.policy.automatic_promotion,false);assert.equal(r.policy.semantic_verification,false);
});
test("invented concept quotation blocks discovery",()=>{const p=make();p.concepts[0].evidence[0].quote="Invented economic statement.";assert.equal(run(p).reason,"unanchored_concept");});
test("real quote attributed to wrong source is rejected",()=>{const p=make();p.relations[0].evidence[0].source_id="B";assert.equal(run(p).reason,"unanchored_relation");});
test("missing concept evidence and empty relation evidence block discovery",()=>{const p=make();p.concepts[0].evidence=[];assert.equal(run(p).reason,"unanchored_concept");const q=make();q.relations[0].evidence=[];assert.equal(run(q).reason,"unanchored_relation");});
test("conflicting levels flag false equivalence",()=>{const p=make();p.relations[0].kind="equivalent";assert.equal(run(p).relations[0].status,"blocked_dimension_conflict");});
test("unknown metadata never means verified equivalence",()=>{const p=make();p.concepts[0].level="unknown";p.relations[0].kind="equivalent";assert.equal(run(p).relations[0].status,"needs_relation_review");assert.equal(run(p).policy.semantic_verification,false);});
test("anchored causal claim remains unverified even with exact quotes",()=>{const p=make();p.relations[0].kind="causes";assert.equal(run(p).relations[0].status,"needs_relation_review");});
test("unknown endpoints and unsupported relation kind rejected",()=>{const p=make();p.relations[0].to="missing";assert.equal(run(p).reason,"invalid_discovered_relation");const q=make();q.relations[0].kind="proves";assert.equal(run(q).reason,"invalid_discovered_relation");});
test("duplicate normalized labels and reversed symmetric edges rejected",()=>{const p=make();p.concepts[1].label=" OUTPUT ";assert.equal(run(p).reason,"duplicate_concept_label");const q=make();q.relations.push({...q.relations[0],from:"h",to:"g"});assert.equal(run(q).reason,"duplicate_discovered_relation");});
test("empty proposals are allowed, never promoted",()=>{assert.equal(run({concepts:[],relations:[]}).status,"no_candidates");});
test("private or malformed input is rejected before model use",async()=>{let calls=0;const client={responses:{create:async()=>{calls++;}}};await assert.rejects(discoverConcepts({client,model:"mock",input:{...input,public_sources:false},optIn:true}),/invalid_public_discovery_input/);assert.equal(calls,0);assert.throws(()=>checkConceptDiscovery({...input,sources:[input.sources[0],{...input.sources[1],url:"file:///secret"}]},make()),/invalid_discovery_url/);});
test("no model request without explicit opt in",async()=>{let calls=0;const client={responses:{create:async()=>{calls++;}}};const r=await discoverConcepts({client,model:"mock",input});assert.equal(r.calls,0);assert.equal(calls,0);});
test("mock model integration uses strict schema and does not persist",async()=>{let request;const client={responses:{create:async x=>{request=x;return {status:"completed",output_text:JSON.stringify(make())};}}};const r=await discoverConcepts({client,model:"mock",input,optIn:true});assert.equal(r.calls,1);assert.equal(r.status,"candidate_only");assert.equal(request.store,false);assert.equal(request.text.format.strict,true);assert.equal(r.policy.canonical_write,false);});
test("incomplete or malformed model response fails closed",async()=>{for(const response of [{status:"incomplete",output_text:""},{status:"completed",output_text:"not json"}]){const r=await discoverConcepts({client:{responses:{create:async()=>response}},model:"mock",input,optIn:true});assert.equal(r.status,"blocked");assert.equal(r.calls,1);}});

test("isolation retains valid concepts while quarantining unsupported relations",()=>{
 const p=make();p.relations.push({...p.relations[0],to:"missing"});
 const r=isolateConceptDiscovery(input,p);
 assert.equal(r.status,"partial_candidates");assert.equal(r.complete,false);assert.equal(r.concepts.length,2);assert.equal(r.relations.length,1);
 assert.deepEqual(r.quarantine,[{kind:"relation",index:1,reason:"invalid_discovered_relation"}]);
 assert.equal(r.policy.automatic_promotion,false);
 assert.equal(run(p).status,"blocked");
});
test("quarantined concepts remove dependent relations without guessing replacements",()=>{
 const p=make();p.concepts[0].evidence[0].quote="Invented statement.";
 const r=isolateConceptDiscovery(input,p);
 assert.equal(r.status,"partial_candidates");assert.deepEqual(r.concepts.map(c=>c.id),["h"]);assert.equal(r.relations.length,0);
 assert.deepEqual(r.quarantine.map(q=>q.kind),["concept","relation"]);
});
test("ambiguous concept identifiers and labels exclude every conflicting row",()=>{
 const p=make();p.concepts.push({...p.concepts[0],label:"Other output"});
 const r=isolateConceptDiscovery(input,p);assert.deepEqual(r.concepts.map(c=>c.id),["h"]);assert.equal(r.quarantine.filter(q=>q.reason==="ambiguous_concept_id").length,2);
 const q=make();q.concepts.push({...q.concepts[0],id:"other",label:" OUTPUT "});
 const s=isolateConceptDiscovery(input,q);assert.deepEqual(s.concepts.map(c=>c.id),["h"]);assert.equal(s.quarantine.filter(q=>q.reason==="ambiguous_concept_label").length,2);
});
test("symmetric duplicate relations are quarantined rather than chosen arbitrarily",()=>{
 const p=make();p.relations.push({...p.relations[0],from:"h",to:"g"});
 const r=isolateConceptDiscovery(input,p);assert.equal(r.status,"partial_candidates");assert.equal(r.relations.length,0);assert.equal(r.quarantine.length,2);
});
test("dimensional conflict is excluded from recovered relation graph",()=>{
 const p=make();p.relations[0].kind="equivalent";const r=isolateConceptDiscovery(input,p);
 assert.equal(r.status,"partial_candidates");assert.equal(r.relations.length,0);assert.equal(r.quarantine[0].reason,"blocked_dimension_conflict");
});
test("all-invalid concepts do not become a legitimate empty discovery",()=>{
 const p=make();for(const c of p.concepts)c.evidence=[];
 const r=isolateConceptDiscovery(input,p);assert.equal(r.status,"blocked");assert.equal(r.reason,"no_valid_concepts");
 assert.equal(isolateConceptDiscovery(input,{concepts:[],relations:[]}).status,"no_candidates");
});
test("source span quarantine retains only exact anchors and rejects unknown IDs",()=>{
 const p=make();p.concepts[0].evidence=["S1_1"];p.concepts[1].evidence=["S9_1"];p.relations[0].evidence=["S1_1"];
 const r=isolateConceptDiscovery(input,p,{anchorMode:"span_ids"});
 assert.equal(r.status,"partial_candidates");assert.equal(r.concepts[0].evidence[0].quote,input.sources[0].text);assert.equal(r.quarantine[0].reason,"unknown_source_span");
});
test("recovery cannot bypass input or envelope validation",()=>{
 assert.equal(isolateConceptDiscovery(input,{concepts:[],relations:[],extra:true}).status,"blocked");
 assert.throws(()=>isolateConceptDiscovery({...input,public_sources:false},make()),/invalid_public_discovery_input/);
 assert.equal(isolateConceptDiscovery(input,make(),{anchorMode:"invented"}).status,"blocked");
});
