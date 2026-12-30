const test=require("node:test"),assert=require("node:assert/strict");
const api=()=>import("../server/ahaDialecticalModelPilotV1.js");
test("local synthetic model is explicit and independently bounded",async()=>{
 const {runLocalSyntheticDialecticalBenchmark:run}=await api();
 let calls=0;
 const client={responses:{create:async req=>{calls++;assert.equal(req.store,false);
  return {status:"completed",output_parsed:{relation:"insufficient_evidence",reason:"Test only.",uncertainty:"Test only.",
   incoming_quote:null,contribution:null,preserved:null,changed:null,alternative:null,open_question:null}};}}};
 await assert.rejects(run({client,model:"local",maxCalls:4}),/Explicit local/);
 assert.equal(calls,0);
 const r=await run({client,model:"local",maxCalls:4,allowLocalSynthetic:true});
 assert.equal(calls,4);assert.equal(r.structurally_valid,4);assert.equal(r.deferred,8);
 assert.equal(r.execution_mode,"supplied_local_model");assert.equal(r.provider_execution_authenticated,false);
 assert.equal(r.semantic_value_verified,false);assert.equal(r.canonical_write,false);
});
