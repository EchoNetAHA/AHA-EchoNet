import test from "node:test";
import assert from "node:assert/strict";
import {checkMechanismDiscovery,runMechanismTrial,isolateMechanismDiscovery} from "./mechanism-discovery.mjs";
const sources=[{id:"A",url:"https://example.org/a",text:"Population growth changes resource availability."},{id:"B",url:"https://example.org/b",text:"Resource availability is associated with subsequent survival."}];
const input={id:"synthetic",domain:"ecology",public_sources:true,question:"What mechanism might be relevant?",sources};
const anchor=i=>({source_id:sources[i].id,quote:sources[i].text});
const concept=(id,label,i)=>({id,label,definition:"Synthetic definition",level:"system",quantity_kind:"mechanism",unit:"not_applicable",evidence:[anchor(i)]});
const concepts={concepts:[concept("a","Population",0),concept("b","Resources",0),concept("c","Survival",1)],relations:[]};
const make=()=>({answer:"A possible feedback hypothesis; causality is not established.",unresolved:"Time order and alternative drivers.",candidates:[{mechanism_id:"feedback",claim:"Feedback could operate.",roles:[{role:"driver",concept_id:"a"},{role:"effect",concept_id:"b"},{role:"return_path",concept_id:"c"}],boundary:"Synthetic system only.",alternative:"External resource shock.",next_check:"Compare observations over time.",evidence:[anchor(0),anchor(1)]}]});
const check=p=>checkMechanismDiscovery(input,concepts,p);
test("mechanism discovery connects existing concepts and source anchors, never verifies causality",()=>{const r=check(make());assert.equal(r.status,"exploratory_candidates");assert.equal(r.candidates[0].status,"exploratory_only");assert.equal(r.candidates[0].evidence[1].url,sources[1].url);assert.equal(r.policy.semantic_verification,false);});
test("no mechanism is a legitimate outcome",()=>{assert.equal(check({...make(),candidates:[]}).status,"no_mechanism_candidates");assert.equal(checkMechanismDiscovery(input,{concepts:[],relations:[]},{...make(),candidates:[]}).status,"no_mechanism_candidates");});
test("unvalidated concept proposal is rejected before mechanism mapping",()=>{assert.equal(checkMechanismDiscovery(input,{concepts:[{...concepts.concepts[0],evidence:[]}],relations:[]},make()).reason,"unavailable_concepts");});
test("invented or repeated concept IDs cannot populate roles",()=>{for(const id of ["missing","b"]){const p=make();p.candidates[0].roles[0].concept_id=id;assert.equal(check(p).reason,"invalid_concept_role_mapping");}});
test("invalid roles and duplicate candidate mappings are blocked",()=>{const p=make();p.candidates[0].roles[0].role="invented";assert.equal(check(p).reason,"invalid_concept_role_mapping");const q=make();q.candidates.push(q.candidates[0]);assert.equal(check(q).reason,"duplicate_mechanism_candidate");});
test("invented mechanism evidence or wrong source is rejected",()=>{const p=make();p.candidates[0].evidence[0].quote="Invented quotation not present.";assert.equal(check(p).reason,"unanchored_mechanism");const q=make();q.candidates[0].evidence[0].source_id="B";assert.equal(check(q).reason,"unanchored_mechanism");});
test("competing explanation and distinguishing investigation are required",()=>{for(const k of ["alternative","next_check","boundary"]){const p=make();p.candidates[0][k]="";assert.equal(check(p).reason,"invalid_mechanism_candidate");}});
test("explicit opt-in required before any model call",async()=>{let count=0;const r=await runMechanismTrial({client:{responses:{create:async()=>{count++;}}},model:"mock",input});assert.equal(r.calls,0);assert.equal(count,0);});
test("paired trial uses the same model and sources with at most three requests",async()=>{const requests=[];const replies=["Ordinary answer.",JSON.stringify(concepts),JSON.stringify(make())];const client={responses:{create:async r=>{requests.push(r);return {status:"completed",output_text:replies.shift()};}}};const result=await runMechanismTrial({client,model:"mock",input,optIn:true});assert.equal(result.status,"paired_trial_ready");assert.equal(result.calls,3);assert.equal(result.baseline,"Ordinary answer.");assert.equal(result.comparison_status,"independent_review_required");assert.equal(result.policy.winner_verified,false);for(const r of requests){assert.equal(r.model,"mock");assert.equal(r.store,false);assert.deepEqual(JSON.parse(r.input[1].content).sources,sources);}assert.equal(requests[1].text.format.name,"aha_concept_discovery");assert.equal(requests[2].text.format.name,"aha_mechanism_discovery");});
test("failed concept phase stops before third model call",async()=>{let count=0;const client={responses:{create:async()=>({status:"completed",output_text:++count===1?"Baseline":JSON.stringify({concepts:[{}],relations:[]})})}};const r=await runMechanismTrial({client,model:"mock",input,optIn:true});assert.equal(r.reason,"concept_stage_rejected");assert.equal(r.calls,2);});
test("provider error is not treated as abstention or retried",async()=>{let count=0;const r=await runMechanismTrial({client:{responses:{create:async()=>{count++;throw Error("offline");}}},model:"mock",input,optIn:true});assert.equal(r.reason,"trial_incomplete");assert.equal(count,1);});
test("non-public input fails before model call",async()=>{await assert.rejects(runMechanismTrial({input:{...input,public_sources:false},optIn:true}),/invalid_public_trial/);});

test("concept rejection preserves bounded diagnostic code",async()=>{
 const replies=["Baseline",JSON.stringify({concepts:[{}],relations:[]})];
 const r=await runMechanismTrial({client:{responses:{create:async()=>({status:"completed",output_text:replies.shift()})}},model:"mock",input,optIn:true});
 assert.deepEqual(r.diagnostic,{stage:"concept_discovery",code:"invalid_discovered_concept"});assert.equal(r.calls,2);
});
test("third-stage rejection retains exact structural failure",async()=>{
 const p=make();p.candidates[0].roles[0].concept_id="missing";
 const replies=["Baseline",JSON.stringify(concepts),JSON.stringify(p)];
 const r=await runMechanismTrial({client:{responses:{create:async()=>({status:"completed",output_text:replies.shift()})}},model:"mock",input,optIn:true});
 assert.deepEqual(r.diagnostic,{stage:"mechanism_validation",code:"invalid_concept_role_mapping"});assert.equal(r.calls,3);
});
test("third-stage malformed response has a safe diagnostic",async()=>{
 const replies=["Baseline",JSON.stringify(concepts),"invalid JSON"];
 const r=await runMechanismTrial({client:{responses:{create:async()=>({status:"completed",output_text:replies.shift()})}},model:"mock",input,optIn:true});
 assert.deepEqual(r.diagnostic,{stage:"mechanism_validation",code:"invalid_model_json"});assert.equal(r.calls,3);
});
test("provider exception details are not exposed in diagnostic results",async()=>{
 const r=await runMechanismTrial({client:{responses:{create:async()=>{throw Error("synthetic private detail");}}},model:"mock",input,optIn:true});
 assert.deepEqual(r.diagnostic,{stage:"baseline_request",code:"provider_or_runtime_error"});assert.equal(JSON.stringify(r).includes("synthetic private detail"),false);
});

const spanConcepts=()=>({concepts:concepts.concepts.map((c,i)=>({...c,evidence:[i===2?"S2_1":"S1_1"]})),relations:[]});
const spanMechanisms=()=>{const p=make();p.candidates[0].evidence=["S1_1","S2_1"];return p;};
test("span-based trial resolves evidence in both stages without model-authored quotation",async()=>{
 const requests=[],replies=["Baseline",JSON.stringify(spanConcepts()),JSON.stringify(spanMechanisms())];
 const r=await runMechanismTrial({client:{responses:{create:async req=>{requests.push(req);return {status:"completed",output_text:replies.shift()};}}},model:"mock",input,optIn:true,anchorMode:"span_ids"});
 assert.equal(r.status,"paired_trial_ready");assert.equal(r.calls,3);
 assert.equal(r.structured.concepts.concepts[0].evidence[0].quote,sources[0].text);
 assert.equal(r.structured.candidates[0].evidence[1].quote,sources[1].text);
 assert.deepEqual(JSON.parse(requests[1].input[1].content).source_spans.map(s=>s.span_id),["S1_1","S2_1"]);
 assert.deepEqual(requests[2].text.format.schema.properties.candidates.items.properties.evidence.items.enum,["S1_1","S2_1"]);
});
test("unknown source span is rejected before mechanism call",async()=>{
 const p=spanConcepts();p.concepts[0].evidence=["S9_1"];const replies=["Baseline",JSON.stringify(p)];
 const r=await runMechanismTrial({client:{responses:{create:async()=>({status:"completed",output_text:replies.shift()})}},model:"mock",input,optIn:true,anchorMode:"span_ids"});
 assert.equal(r.calls,2);assert.equal(r.diagnostic.code,"unknown_source_span");
});
test("duplicate or unknown mechanism spans cannot become evidence",async()=>{
 for(const evidence of [["S1_1","S1_1"],["S9_1"]]){
  const p=spanMechanisms();p.candidates[0].evidence=evidence;const replies=["Baseline",JSON.stringify(spanConcepts()),JSON.stringify(p)];
  const r=await runMechanismTrial({client:{responses:{create:async()=>({status:"completed",output_text:replies.shift()})}},model:"mock",input,optIn:true,anchorMode:"span_ids"});
  assert.equal(r.status,"blocked");assert.equal(r.diagnostic.code,evidence.length===2?"invalid_span_selection":"unknown_source_span");
 }
});
test("span selection cannot bypass concept structure checks",async()=>{
 const p=spanConcepts();p.concepts[0].definition="";const replies=["Baseline",JSON.stringify(p)];
 const r=await runMechanismTrial({client:{responses:{create:async()=>({status:"completed",output_text:replies.shift()})}},model:"mock",input,optIn:true,anchorMode:"span_ids"});
 assert.equal(r.diagnostic.code,"invalid_discovered_concept");assert.equal(r.calls,2);
});

test("mechanism candidate diagnostics identify the rejected field and row",()=>{
 for(const [field,value] of [["roles",[]],["mechanism_id","invalid"],["alternative",""]]){
  const p=make();p.candidates[0][field]=value;
  const r=check(p);assert.equal(r.reason,"invalid_mechanism_candidate");
  assert.deepEqual(r.failure_detail,{candidate_index:0,field});
 }
});
test("mechanism candidate diagnostics never expose malformed field content",()=>{
 const p=make();p.candidates[0].extra="synthetic diagnostic detail";
 const r=check(p);assert.deepEqual(r.failure_detail,{candidate_index:0,field:"object_shape"});
 assert.equal(JSON.stringify(r).includes("synthetic diagnostic detail"),false);
});

test("isolated mechanism validation retains a valid row and records invalid role mapping",()=>{
 const p=make();const bad=structuredClone(p.candidates[0]);bad.roles[0].concept_id="missing";p.candidates.push(bad);
 const r=isolateMechanismDiscovery(input,concepts,p);
 assert.equal(r.status,"partial_mechanism_candidates");assert.equal(r.complete,false);assert.equal(r.candidates.length,1);
 assert.deepEqual(r.quarantine,[{kind:"mechanism",index:1,reason:"invalid_concept_role_mapping"}]);
});
test("duplicate mechanism mappings are all quarantined, not counted as absence",()=>{
 const p=make();p.candidates.push(structuredClone(p.candidates[0]));
 const r=isolateMechanismDiscovery(input,concepts,p);assert.equal(r.status,"partial_mechanism_candidates");assert.equal(r.candidates.length,0);assert.equal(r.quarantine.length,2);
});
test("all-invalid mechanism proposals remain partial, while legitimate absence stays complete",()=>{
 const p=make();p.candidates[0].roles[0].concept_id="missing";
 const r=isolateMechanismDiscovery(input,concepts,p);assert.equal(r.status,"partial_mechanism_candidates");assert.equal(r.candidates.length,0);
 assert.equal(isolateMechanismDiscovery(input,concepts,{...make(),candidates:[]}).status,"no_mechanism_candidates");
});
test("quarantine trial keeps valid concepts and excludes invalid relation without counting a complete pair",async()=>{
 const p=spanConcepts();p.relations=[{from:"a",to:"missing",kind:"causes",claim:"Synthetic claim",scope:{population:"unknown",setting:"unknown",outcome:"unknown",period:"unknown",condition:"unknown"},evidence:["S1_1"]}];
 const replies=["Baseline",JSON.stringify(p),JSON.stringify(spanMechanisms())];
 const r=await runMechanismTrial({client:{responses:{create:async()=>({status:"completed",output_text:replies.shift()})}},model:"mock",input,optIn:true,anchorMode:"span_ids",recoveryMode:"quarantine"});
 assert.equal(r.status,"partial_trial");assert.equal(r.calls,3);assert.equal(r.comparison_status,"incomplete_not_scoreable");assert.equal(r.structured.candidates.length,1);assert.equal(r.structured.answer,undefined);assert.equal(typeof r.research_draft,"string");assert.equal(r.structured.quarantine[0].kind,"relation");
});
test("unknown mechanism span is quarantined without turning partial trial into a valid refusal",async()=>{
 const p=spanMechanisms();p.candidates[0].evidence=["S9_1"];
 const replies=["Baseline",JSON.stringify(spanConcepts()),JSON.stringify(p)];
 const r=await runMechanismTrial({client:{responses:{create:async()=>({status:"completed",output_text:replies.shift()})}},model:"mock",input,optIn:true,anchorMode:"span_ids",recoveryMode:"quarantine"});
 assert.equal(r.status,"partial_trial");assert.equal(r.structured.candidates.length,0);assert.equal(r.structured.quarantine[0].reason,"unknown_source_span");
});
test("recovery mode does not alter fully valid trial semantics",async()=>{
 const replies=["Baseline",JSON.stringify(spanConcepts()),JSON.stringify(spanMechanisms())];
 const r=await runMechanismTrial({client:{responses:{create:async()=>({status:"completed",output_text:replies.shift()})}},model:"mock",input,optIn:true,anchorMode:"span_ids",recoveryMode:"quarantine"});
 assert.equal(r.status,"paired_trial_ready");assert.equal(r.structured.complete,true);assert.equal(r.calls,3);
});

test("each discovered mechanism carries unresolved evidence tasks without automatic execution",()=>{
 const r=check(make());
 assert.equal(r.status,"exploratory_candidates");
 const plan=r.candidates[0].investigation_plan;
 assert.equal(plan.status,"research_gaps_identified");
 assert.equal(plan.tasks.length,4);
 assert.ok(plan.tasks.some(t=>t.check_id==="return_link"));
 assert.ok(plan.tasks.some(t=>t.check_id==="rival_explanation"));
 assert.equal(plan.automatic_enqueue,false);assert.equal(plan.source_retrieval,false);
});
