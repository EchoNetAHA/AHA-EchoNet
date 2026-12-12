"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const load=()=>import("../experiments/dialectical-qwen3-reference/critical-instruction.mjs");
const request=()=>({model:"mock",store:false,max_output_tokens:1600,input:[
 {role:"system",content:"Original instruction."},
 {role:"user",content:JSON.stringify({previous_statement:"A provisional claim.",new_source:"A fixed synthetic source."})}],
 text:{format:{type:"json_schema",strict:true}}});
test("critical variant changes only the system instruction, not source or prior or schema",async()=>{
 const {VARIANT,withCriticalInstruction:apply}=await load(),req=request(),before=JSON.stringify(req);
 const next=apply(req,VARIANT);
 assert.equal(JSON.stringify(req),before);
 assert.equal(next.input[1].content,req.input[1].content);
 assert.equal(next.text,req.text);assert.equal(next.store,false);assert.equal(next.max_output_tokens,1600);
 assert.ok(next.input[0].content.startsWith(req.input[0].content));
 assert.match(next.input[0].content,/norsk bokmål/);
 assert.match(next.input[0].content,/universell påstand/);
 assert.match(next.input[0].content,/Fravær av en måling/);
 assert.equal(apply(req,"baseline"),req);
});
test("reject unknown variant and requests that do not have the synthetic adapter structure",async()=>{
 const {VARIANT,withCriticalInstruction:apply}=await load(),req=request();
 assert.throws(()=>apply(req,"arbitrary"),/Unexpected/);
 assert.throws(()=>apply({...req,store:true},VARIANT),/Unexpected/);
 assert.throws(()=>apply({...req,input:[{role:"user",content:"Not the required structure"}]},VARIANT),/Unexpected/);
});
