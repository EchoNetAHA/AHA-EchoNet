import test from "node:test";
import assert from "node:assert/strict";
import {createConceptMemory,reviewDiscoveredConcept,lookupConceptMemory,prepareConceptReuse,withdrawConcept} from "./concept-memory.mjs";
const input={public_sources:true,question:"What does output mean?",sources:[{id:"A",url:"https://example.org/a",text:"Total production is an economy-wide measure."},{id:"B",url:"https://example.org/b",text:"A synthetic alternative source for the example."}]};
const concept={id:"g",label:"Output",definition:"Aggregate production",level:"economy",quantity_kind:"money",unit:"NOK",evidence:[{source_id:"A",quote:input.sources[0].text}]};
const proposal={concepts:[concept],relations:[]};
const decision=(review_id="d1",verdict="accepted")=>({review_id,reviewer_id:"editor1",reviewer_kind:"human_editor",verdict,reason:"Synthetic editorial decision for testing."});
const add=(memory=createConceptMemory(),overrides={})=>reviewDiscoveredConcept({memory,input,proposal,concept_id:"g",decision:decision(),record_id:"r1",domain:"economics",...overrides});
const find=(memory,overrides={})=>lookupConceptMemory({memory,label:"output",...overrides});
test("explicit editorial acceptance creates immutable local memory, not certified truth",()=>{
 const m=createConceptMemory(),n=add(m);assert.equal(m.records.length,0);assert.equal(n.records.length,1);assert.equal(n.records[0].state,"active");assert.equal(n.policy.semantic_verification,false);assert.ok(Object.isFrozen(n.records[0].concept.evidence));assert.equal(find(n).status,"candidate_for_reuse");
});
test("review decision must explicitly identify a human editor",()=>{
 assert.throws(()=>add(undefined,{decision:{...decision(),reviewer_kind:"model"}}),/invalid_editorial_decision/);
 assert.throws(()=>add(undefined,{decision:null}),/invalid_editorial_decision/);
});
test("rejected and uncertain candidates are retained but never retrieved for reuse",()=>{
 let m=add(undefined,{decision:decision("d1","rejected")});m=add(m,{record_id:"r2",decision:decision("d2","uncertain")});assert.equal(m.records.length,2);assert.equal(find(m).status,"unknown");
});
test("unanchored and unresolved candidates cannot become active records",()=>{
 assert.throws(()=>add(undefined,{proposal:{concepts:[{...concept,evidence:[{source_id:"A",quote:"Invented quotation not in source."}]}],relations:[]}}),/invalid_discovery_candidate/);
 assert.throws(()=>add(undefined,{proposal:{concepts:[{...concept,level:"unknown"}],relations:[]}}),/unresolved_concept_dimensions/);
});
test("same label in different domains remains ambiguous rather than merged",()=>{
 let m=add();m=add(m,{record_id:"r2",domain:"engineering",decision:decision("d2")});assert.equal(find(m).status,"ambiguous");assert.equal(find(m,{domain:"economics"}).matches[0].id,"r1");
});
test("same domain and label with different meaning dimensions remains ambiguous",()=>{
 let m=add();m=add(m,{record_id:"r2",decision:decision("d2"),proposal:{concepts:[{...concept,level:"household"}],relations:[]}});assert.equal(find(m).status,"ambiguous");assert.equal(find(m,{level:"household"}).matches[0].id,"r2");
});
test("duplicate active meaning requires explicit revision",()=>{
 const m=add();assert.throws(()=>add(m,{record_id:"r2",decision:decision("d2")}),/explicit_revision_required/);
});
test("revision preserves old record and returns only replacement",()=>{
 const m=add();const n=add(m,{record_id:"r2",decision:decision("d2"),replace_id:"r1",proposal:{concepts:[{...concept,definition:"Revised aggregate definition"}],relations:[]}});
 assert.equal(m.records[0].state,"active");assert.equal(n.records[0].state,"superseded");assert.equal(n.records[0].superseded_by,"r2");assert.equal(find(n).matches[0].id,"r2");assert.equal(prepareConceptReuse({memory:n,record_id:"r1",current_sources:input.sources}).status,"blocked");
});
test("review IDs and record IDs cannot be reused",()=>{
 const m=add();assert.throws(()=>add(m,{record_id:"r2"}),/invalid_memory_record/);assert.throws(()=>add(m,{decision:decision("d2")}),/invalid_memory_record/);
});
test("reuse checks current source quotations and still requires context review",()=>{
 const m=add(),r=prepareConceptReuse({memory:m,record_id:"r1",current_sources:input.sources});assert.equal(r.status,"needs_context_review");assert.equal(r.semantic_conclusion,"not_verified");
 assert.equal(prepareConceptReuse({memory:m,record_id:"r1",current_sources:[{...input.sources[0],text:"Changed text."}]}).reason,"stale_or_unavailable_evidence");
 assert.equal(prepareConceptReuse({memory:m,record_id:"r1",current_sources:[input.sources[1]]}).reason,"stale_or_unavailable_evidence");
});
test("withdrawn knowledge is excluded from all future reuse and decision IDs stay unique",()=>{
 const m=withdrawConcept({memory:add(),record_id:"r1",decision:decision("d2","rejected")});assert.equal(m.records[0].state,"withdrawn");assert.equal(find(m).status,"unknown");assert.equal(prepareConceptReuse({memory:m,record_id:"r1",current_sources:input.sources}).status,"blocked");assert.throws(()=>add(m,{record_id:"r2",decision:decision("d2")}),/invalid_memory_record/);
});
test("forged memory snapshot is not accepted",()=>{
 assert.throws(()=>find({...add()}),/unvalidated_concept_memory/);
 assert.throws(()=>add({...createConceptMemory()}),/unvalidated_concept_memory/);
});
test("lookup result mutation cannot corrupt stored knowledge",()=>{
 const m=add();const r=find(m);r.matches[0].concept.definition="Corrupt";assert.equal(find(m).matches[0].concept.definition,concept.definition);
});
test("supersession cannot target another domain or rejected record",()=>{
 const m=add();assert.throws(()=>add(m,{record_id:"r2",domain:"other",replace_id:"r1",decision:decision("d2")}),/invalid_supersession/);
 const n=add(undefined,{decision:decision("d1","rejected")});assert.throws(()=>add(n,{record_id:"r2",replace_id:"r1",decision:decision("d2")}),/invalid_supersession/);
});
