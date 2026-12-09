const test = require("node:test");
const assert = require("node:assert/strict");
const note = "Den stengte porten førte til kø ved vestinngangen.";
const article = "Appen håndterte digitale billetter ved vestinngangen.";
const unsupported = { insight:"Appen forårsaket kø ved vestinngangen.", type:"pattern", abstraction:"Inngangskø", evidence:[note,article].map(quote=>({quote,role:"supports"})), why_it_matters:"Unngå kø ved arrangementer.", confidence:"high", uncertainty:"", causal_status:"source_explicit" };
const grounded = {...unsupported, insight:"Kø ved vestinngangen og billetter i appen er to ulike mål på adgang.", abstraction:"Fysisk adgang og gyldig billett er ikke det samme.", confidence:"medium", uncertainty:"Materialet sier ikke om appen påvirket køen.", causal_status:"not_causal"};
async function run(outputs, context, pair = {note,article}) {
  const {createSemanticModelHandler} = await import("../server/ahaSemanticModelEndpoint.js");
  const calls=[];
  const handler=createSemanticModelHandler({model:"fixture",hasOpenAIKey:true,openai:{responses:{async create(request){const candidates=outputs[Math.min(calls.length,outputs.length-1)];calls.push(request);return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates}};}}}});
  const body={format:"aha_insight_synthesis_output_v2",source_pair:pair,semantic_context:{entities:[],concepts:[],source_claims:[pair.note,pair.article].map(text=>({text})),relations:[]},context};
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

const example = {
 note:"Tre av fem henvendelser gjaldt passord; alle kom før klokken åtte.",
 article:"Gjennomsnittlig svartid var lavest før klokken åtte, da få henvendelser kom inn."
};
const recap = {
 ...grounded,type:"pattern",
 insight:"Et morgenmønster: henvendelser om passord kom før klokken åtte, og svartid var lavest da.",
 abstraction:"To utsagn om morgenen.",
 why_it_matters:"Morgenmønsteret er relevant.",
 evidence:Object.values(example).map(quote=>({quote,role:"supports"}))
};
const meaningful = {...recap,
 insight:"Lav svartid før klokken åtte skjuler en konsentrasjon av henvendelser om passord: vurder innholdet separat fra responstiden.",
 why_it_matters:"Skill passordhenvendelsene fra andre saker når svartid brukes som kvalitetsmål."
};

test("joined recaps cannot pass by calling a juxtaposition a pattern",async()=>{
 const {response,calls}=await run([[recap]],undefined,example);
 assert.deepEqual(response.synthesis.candidates,[]);
 assert.ok(response.validation_errors.includes("candidate:0:paired_summary_only"));
 assert.match(calls[1].input[0].content,/paired_summary_only/);
});
test("a grounded consequence can recover on retry",async()=>{
 const {response,calls}=await run([[recap],[meaningful]],undefined,example);
 assert.equal(calls.length,2);
 assert.deepEqual(response.synthesis.candidates,[meaningful]);
});
test("a next step in the rationale is not a summary-only result",async()=>{
 const candidate={...recap,why_it_matters:"Mål svartid separat for passord og andre henvendelser."};
 const {response,calls}=await run([[candidate]],undefined,example);
 assert.equal(calls.length,1);
 assert.deepEqual(response.synthesis.candidates,[candidate]);
});
test("a second domain can reproduce the same failure without topic keywords",async()=>{
 const pair={note:"Bassenget stengte på tirsdag.",article:"Isbanen åpnet på fredag."};
 const candidate={...recap,
   insight:"Bassenget stengte på tirsdag, og isbanen åpnet på fredag.",
   abstraction:"To notater om åpningstider.",why_it_matters:"Dette gir nyttig bakgrunn.",
   evidence:Object.values(pair).map(quote=>({quote,role:"supports"}))
 };
 const {response}=await run([[candidate]],undefined,pair);
 assert.deepEqual(response.synthesis.candidates,[]);
 assert.ok(response.validation_errors.includes("candidate:0:paired_summary_only"));
});

test("a concrete rationale is not swallowed by a generic opening",async()=>{
 const candidate={...recap,why_it_matters:"Dette gir nyttig grunnlag for å måle svartid separat for passordhenvendelser."};
 const {response,calls}=await run([[candidate]],undefined,example);
 assert.equal(calls.length,1);
 assert.deepEqual(response.synthesis.candidates,[candidate]);
});
