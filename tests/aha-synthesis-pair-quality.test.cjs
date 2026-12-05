const test = require("node:test");
const assert = require("node:assert/strict");
const note = "Den stengte porten førte til kø ved vestinngangen.";
const article = "Appen håndterte digitale billetter ved vestinngangen.";
const unsupported = { insight:"Appen forårsaket kø ved vestinngangen.", type:"pattern", abstraction:"Inngangskø", evidence:[note,article].map(quote=>({quote,role:"supports"})), why_it_matters:"Unngå kø ved arrangementer.", confidence:"high", uncertainty:"", causal_status:"source_explicit" };
const grounded = {...unsupported, insight:"Kø ved vestinngangen og billetter i appen er to ulike mål på adgang.", abstraction:"Fysisk adgang og gyldig billett er ikke det samme.", confidence:"medium", uncertainty:"Materialet sier ikke om appen påvirket køen.", causal_status:"not_causal"};
async function run(outputs, context) {
  const {createSemanticModelHandler} = await import("../server/ahaSemanticModelEndpoint.js");
  const calls=[];
  const handler=createSemanticModelHandler({model:"fixture",hasOpenAIKey:true,openai:{responses:{async create(request){const candidates=outputs[Math.min(calls.length,outputs.length-1)];calls.push(request);return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates}};}}}});
  const body={format:"aha_insight_synthesis_output_v2",source_pair:{note,article},semantic_context:{entities:[],concepts:[],source_claims:[note,article].map(text=>({text})),relations:[]},context};
  let response;
  await handler({body},{status(){},json(value){response=value;}});
  return {response,calls};
}
test("a real local cause cannot license a different combined cause",async()=>{
 const {response,calls}=await run([[unsupported],[grounded]]);
 assert.equal(calls.length,2);
 assert.match(calls[1].input[0].content,/paired_source_explicit_causality/);
 assert.deepEqual(response.synthesis.candidates,[grounded]);
});
test("repeated causal overstatement uses the existing ceiling and exposes no candidate",async()=>{
 const {response,calls}=await run([[unsupported]]);
 assert.equal(response.validation_status,"blocked");
 assert.deepEqual(response.synthesis.candidates,[]);
 assert.ok(response.validation_errors.includes("candidate:0:paired_source_explicit_causality"));
 assert.equal(calls.length,4);
});
test("paired synthesis prefers no result to forced filler, even with a legacy diversity hint",async()=>{
 const {response,calls}=await run([[]],{authoritative_quality_retry:{mode:"projection_diversity_expansion",required_new_candidate_count:2}});
 const schema=calls[0].text.format.schema.properties.candidates;
 assert.equal(schema.maxItems,1); assert.equal(schema.minItems ?? 0,0);
 assert.equal(response.validation_status,"passed"); assert.equal(calls.length,1);
});
test("paired response with multiple candidates is rejected and rewritten rather than sliced",async()=>{
 const {response,calls}=await run([[grounded,{...grounded,insight:"Billetter i appen forteller lite om kø ved vestinngangen."}],[grounded]]);
 assert.equal(calls.length,2); assert.deepEqual(response.synthesis.candidates,[grounded]);
});
