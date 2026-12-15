const test=require("node:test"),assert=require("node:assert/strict");
const corpus=require("../server/fixtures/aha-dialectical-quality-v1.json");
const load=()=>import("../server/ahaDialecticalModelPilotV1.js");
const abstain={relation:"insufficient_evidence",reason:"Ingen sikker ny innsikt.",uncertainty:"Syntetisk test.",incoming_quote:null,
 contribution:null,preserved:null,changed:null,alternative:null,open_question:null};
function client(){const requests=[];return {requests,client:{responses:{create:async req=>{requests.push(req);return {status:"completed",output_parsed:abstain};}}}};}
test("balanced matched topics with unseen synthetic wording",()=>{
 assert.equal(corpus.cases.length,12);
 assert.equal(corpus.cases.filter(c=>c.expected==="contribution").length,6);
 const groups=new Map();for(const c of corpus.cases){const a=groups.get(c.prior)||[];a.push(c.expected);groups.set(c.prior,a);}
 assert.equal(groups.size,6);for(const a of groups.values())assert.deepEqual(a.sort(),["contribution","suppress"]);
});
test("bounded opt-in and deferred cases, no hidden labels passed to model",async()=>{
 const {runSyntheticDialecticalBenchmark:run}=await load(),f=client();
 await assert.rejects(run({client:f.client,model:"demo",maxCalls:2}),/opt-in/);
 await assert.rejects(run({client:f.client,model:"demo",maxCalls:13,allowPaidSynthetic:true}),/budget/);
 assert.equal(f.requests.length,0);
 const r=await run({client:f.client,model:"demo",maxCalls:2,allowPaidSynthetic:true});
 assert.equal(r.model_requests_attempted,2);assert.equal(r.deferred,10);
 assert.equal(r.structurally_valid,2);assert.equal(r.rows.length,12);
 for(const req of f.requests){
  assert.deepEqual(Object.keys(JSON.parse(req.input[1].content)).sort(),["new_source","previous_statement"]);
  assert.equal(req.store,false);assert.equal(req.max_output_tokens,1600);
 }
});
test("always abstaining cannot pass contribution classification",async()=>{
 const {runSyntheticDialecticalBenchmark:run}=await load(),f=client();
 const r=await run({client:f.client,model:"demo",maxCalls:12,allowPaidSynthetic:true});
 assert.equal(r.model_requests_attempted,12);assert.equal(r.structurally_valid,12);
 assert.deepEqual(r.author_label_agreement,{true_positive:0,false_positive:0,false_negative:6,true_negative:6});
 assert.equal(r.independent_quality_verified,false);assert.equal(r.semantic_value_verified,false);
 assert.equal(r.canonical_write,false);assert.equal(r.persistent_write,false);
});
