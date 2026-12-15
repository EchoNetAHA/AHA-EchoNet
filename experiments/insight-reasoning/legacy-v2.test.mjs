import test from "node:test";
import assert from "node:assert/strict";
import {v2Input,runV2,V2_REVISION} from "./legacy-v2.mjs";
const input={question:"Hva viser forskjellen?",sources:[{id:"A",text:"Leveransen er planlagt klokken 08:00."},{id:"B",text:"Porten åpner klokken 09:00."}]};
const envelope={policy:{persistent_write:false,canonical_write:false},validation_status:"passed",synthesis:{candidates:[]},evidence_sources:[]};
function factoryFor(body,status=200){return ({openai,model})=>async (req,res)=>{
 assert.equal(model,"test-model");
 assert.deepEqual(req.body.source_pair,{note:input.sources[0].text,article:input.sources[1].text});
 await openai.responses.create({model});
 return res.status(status).json(body);
};}
const client={responses:{create:async request=>{assert.equal(request.store,false);return {};}}};
test("V2 receives exact excerpts from both sources and explicit question and budget",()=>{
 const body=v2Input(input);
 assert.equal(body.context.question,input.question);
 assert.equal(body.context.cost_control.synthesis_validation_attempt_limit,2);
 assert.deepEqual(body.semantic_context.source_claims,input.sources.map(s=>({text:s.text})));
});
test("V2 abstention and model-call count remain distinguishable",async()=>{
 const result=await runV2({factory:factoryFor(envelope),client,model:"test-model",input});
 assert.equal(result.status,"abstained");assert.equal(result.calls,1);assert.equal(result.revision,V2_REVISION);
});
test("V2 candidate includes attributed evidence",async()=>{
 const body={...envelope,synthesis:{candidates:[{insight:"Planlagt forskjell én time.",abstraction:"Tidsgap",evidence:[{quote:input.sources[0].text},{quote:input.sources[1].text}]}]},evidence_sources:[["note","article"]]};
 const result=await runV2({factory:factoryFor(body),client,model:"test-model",input});
 assert.equal(result.status,"candidate");assert.match(result.text,/A: Leveransen/);assert.match(result.text,/B: Porten/);
});
test("V2 block is not a provider or HTTP failure",async()=>{
 const args={client,model:"test-model",input};
 assert.equal((await runV2({...args,factory:factoryFor({...envelope,validation_status:"blocked"})})).status,"blocked");
 assert.equal((await runV2({...args,factory:factoryFor({},503)})).status,"error");
});
test("V2 enforces the two-call ceiling independently of handler",async()=>{
 const factory=({openai})=>async()=>{for(let i=0;i<3;i++)await openai.responses.create({});};
 await assert.rejects(runV2({factory,client,model:"test-model",input}),/V2_budget_exceeded/);
});
