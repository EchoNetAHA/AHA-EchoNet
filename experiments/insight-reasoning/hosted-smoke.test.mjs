import test from "node:test";
import assert from "node:assert/strict";
import {parseHosted,runHostedCase} from "./hosted-smoke.mjs";
const input={id:"test",question:"Hva viser kildene?",sources:[{id:"A",text:"Bussen går klokken 08:00."},{id:"B",text:"Møtet begynner klokken 08:30."}]};
const answer=["STATUS: insight","EPISTEMIC: inference","CLAIM: Det er tretti minutter mellom planlagt avgang og møtestart.","QUOTE_A: "+input.sources[0].text,"PREMISE_A: Avgang klokken åtte.","QUOTE_B: "+input.sources[1].text,"PREMISE_B: Møtestart halv ni.","RATIONALE: Forskjellen er 30 minutter.","LIMITATION: Reisetiden er ukjent.","NEXT_CHECK: Undersøk reisetid."].join("\n");
const v2={ok:true,policy:{canonical_write:false,persistent_write:false},validation_status:"passed",synthesis:{candidates:[]},cost_control:{model_call_count:1}};
function fake(replies){
 const requests=[];
 const fetcher=async(url,options)=>{requests.push({url,body:JSON.parse(options.body)});const data=replies.shift();return {ok:data.ok===true,status:data.ok===true?200:503,json:async()=>data};};
 return {fetcher,requests};
}
const chat=reply=>({ok:true,model:"gpt-4.1-mini-2025-04-14",reply});
test("hosted textual format retains verbatim quotes",()=>{
 const r=parseHosted("aha_reasoning",answer);
 assert.equal(r.evidence[0].quote,input.sources[0].text);
 assert.throws(()=>parseHosted("aha_reasoning","free text"),/format/);
});
test("bounded hosted smoke uses no memory and keeps deployed V2 distinct",async()=>{
 const {fetcher,requests}=fake([chat("Baseline"),chat(answer),chat("VERDICT: accept\nREASON: Kildene støtter slutningen."),v2]);
 const r=await runHostedCase(input,{fetcher});
 assert.equal(r.status,"completed");assert.equal(r.result.status,"candidate");
 assert.equal(requests.length,4);assert.equal(r.deployed_v2.reported_calls,1);
 for(const req of requests.slice(0,3)){assert.equal(req.body.memory_context,null);assert.deepEqual(req.body.profile,{});}
 assert.equal(requests[3].body.context.cost_control.synthesis_validation_attempt_limit,1);
});
test("provider or format failure stops without retries",async()=>{
 const {fetcher,requests}=fake([chat("Baseline"),chat("free text")]);
 const r=await runHostedCase(input,{fetcher});
 assert.equal(r.status,"experiment_error");assert.equal(requests.length,2);
});
test("unconfirmed deployed budget does not become a completed comparison",async()=>{
 const {fetcher,requests}=fake([chat("Baseline"),chat(answer),chat("VERDICT: accept\nREASON: Kildene støtter slutningen."),{...v2,cost_control:{}}]);
 const r=await runHostedCase(input,{fetcher});
 assert.equal(r.status,"partial");assert.equal(requests.length,4);
});

test("unexpected provider version still fails closed",async()=>{
 const {fetcher,requests}=fake([{ok:true,model:"gpt-4.1-mini",reply:"Baseline"}]);
 const r=await runHostedCase(input,{fetcher});
 assert.equal(r.status,"experiment_error");assert.equal(r.error,"hosted_model_mismatch");assert.equal(requests.length,1);
});
