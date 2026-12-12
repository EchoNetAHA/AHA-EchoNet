"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const load=()=>import("../experiments/dialectical-qwen3-reference/staged-sequence.mjs");
const request=()=>({store:false,model:"mock",input:[{role:"system",content:"original"},{role:"user",content:JSON.stringify({previous_statement:"Felles regler kan hjelpe.",new_source:"Ingen undersøkte om de hjalp."})}],text:{format:{}}});
const response=x=>({status:"completed",output_text:JSON.stringify(x)});
const head={relation:"insufficient_evidence",reason:"Ingen relevant måling.",uncertainty:"Virkningen er ukjent."};
const body={incoming_quote:"Ingen undersøkte om de hjalp.",contribution:"Hypotese.",preserved:"Mulig hjelp.",changed:"Nytt forhold.",alternative:"Erfaring.",open_question:"Hva ble målt?"};
test("explicit abstention uses one call and serializes only nonapplicable fields as null",async()=>{
 const {stagedResponse:run}=await load(),req=request(),calls=[];
 const out=await run(req,async(stage,r)=>{calls.push(stage);assert.equal(r.input[1].content,req.input[1].content);assert.equal(r.store,false);assert.deepEqual(r.text.format.schema.required,["relation","reason","uncertainty"]);return response(head);});
 assert.deepEqual(calls,["decision"]);
 assert.deepEqual(JSON.parse(out.output_text),{...head,...Object.fromEntries(Object.keys(body).map(k=>[k,null]))});
});
test("positive contribution uses exactly two stages and preserves all authored fields",async()=>{
 const {stagedResponse:run}=await load(),req=request(),calls=[],decision={...head,relation:"new_condition"};
 const out=await run(req,async(stage,r)=>{
  calls.push(stage);assert.equal(r.input[1].content,req.input[1].content);
  if(stage==="decision")return response(decision);
  assert.deepEqual(r.text.format.schema.required,Object.keys(body));
  assert.ok(r.input[0].content.includes(JSON.stringify(decision)));
  return response(body);
 });
 assert.deepEqual(calls,["decision","contribution"]);
 assert.deepEqual(JSON.parse(out.output_text),{...decision,...body});
});
test("invalid or incomplete stage is not repaired or retried",async()=>{
 const {stagedResponse:run}=await load();
 for(const bad of [response({...head,contribution:"extra"}),response({...head,relation:"unknown"}),response({...head,reason:" "}),{status:"incomplete"}]){
  let n=0;const out=await run(request(),async()=>{n++;return bad;});
  assert.equal(n,1);assert.ok(out.status==="incomplete"||out.output_text==="invalid staged decision");
 }
 let n=0;const out=await run(request(),async()=>++n===1?response({...head,relation:"new_condition"}):response({...body,relation:"duplicate"}));
 assert.equal(n,2);assert.equal(out.output_text,"invalid staged contribution");
});
test("canonical validator still rejects an invented quote and defers later sources",async()=>{
 const {stagedResponse:run}=await load();
 const {runLocalSyntheticDialecticalSequence:sequence}=await import("../server/ahaDialecticalModelPilotV1.js");
 let n=0;
 const client={responses:{create:req=>run(req,async stage=>{n++;return stage==="decision"?response({...head,relation:"new_condition"}):response({...body,incoming_quote:"Dette sitatet finnes ikke i kilden."});})}};
 const r=await sequence({client,model:"mock",allowLocalSynthetic:true,maxCalls:3,retrievalMode:"lineage_anchor"});
 assert.equal(n,2);assert.equal(r.rows[0].status,"rejected_model_output");assert.equal(r.rows[1].status,"chain_deferred");assert.equal(r.structurally_valid,0);
});
