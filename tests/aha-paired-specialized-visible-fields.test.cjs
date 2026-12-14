const {test} = require("node:test");
const assert = require("node:assert/strict");

const format = "aha_insight_synthesis_output_v2";
const fields = ["abstraction","why_it_matters","uncertainty"];
const busHeadline = "Forskjell i fylkeskommunale bussruter mellom Oslo og Finnmark må avgrenses per innbygger. Avklar hva som inngår.";
const energyHeadline = "Sammenlign bare strøm i boliger og fritidsboliger per husholdning. Avklar hva tallene omfatter.";

function busQuote(source) {
  return source.slice(source.indexOf("kalenderåret"),source.indexOf(".",source.indexOf("Finnmark"))+1);
}
async function deliver(index, field, change = value => value, shorten = false) {
  const {longSourceScopeCases} = await import("../scripts/aha-long-source-scope-fixtures.mjs");
  const {createSemanticModelHandler} = await import("../server/ahaSemanticModelEndpoint.js");
  const [, , [note,article], claim, metadata] = longSourceScopeCases[index];
  const [noteQuote,articleQuote] = index<8
    ? (shorten ? metadata.evidence.map(x=>x.quote) : [note,article].map(busQuote))
    : [metadata.evidence[0].quote,article.split("\n\n")[1]];
  assert.ok(note.includes(noteQuote) && article.includes(articleQuote));
  const evidence = [noteQuote,articleQuote].map(quote=>({quote,role:"supports"}));
  const candidate = {type:"pattern",confidence:"medium",causal_status:"not_causal",...metadata,evidence,
    insight:index<8?busHeadline:energyHeadline,[field]:change(claim)};
  const handler = createSemanticModelHandler({model:"offline-fixture",hasOpenAIKey:true,
    openai:{responses:{create:async()=>({output_parsed:{schema:format,candidates:[candidate]}})}}});
  const r={statusCode:200,status(code){this.statusCode=code;return this;},json(x){this.body=x;return this;}};
  await handler({body:{format,source_pair:{note,article},semantic_context:{entities:[],concepts:[],relations:[],
    source_claims:evidence.map(({quote:text})=>({text}))}}},r);
  assert.equal(r.statusCode,200,JSON.stringify(r.body));
  return r.body;
}
function expectShown(result, amount) {
  assert.equal(result.synthesis.candidates.length,amount,JSON.stringify(result.validation_errors));
}

for (const field of fields) {
  test(`${field}: same electricity series remains valid, mixed coverage is blocked`, async () => {
    expectShown(await deliver(8,field),1);
    expectShown(await deliver(10,field),0);
  });
  for (const [name,adjust] of [
    ["directional",x=>x],
    ["descriptive",x=>x.replace("økte fra","var").replace(" til "," og ")]
  ]) test(`${field}: ${name} bus gap follows both sources`, async () => {
    expectShown(await deliver(0,field,adjust),1);
    const invalid = await deliver(2,field,adjust);
    expectShown(invalid,0);
    assert.ok(invalid.validation_errors.includes("candidate:0:paired_bus_gap_not_supported"));
  });
}

test("short regional phrases do not prove both figures and years", async () => {
  const result = await deliver(0,"why_it_matters",x=>x,true);
  expectShown(result,0);
  assert.ok(result.validation_errors.includes("candidate:0:paired_bus_gap_not_supported"));
});

test("an open uncertainty is not a numeric conclusion, but a separate assertion is", async () => {
  const open = await deliver(10,"uncertainty",x=>"Kildene sier ikke om "+x.replace(/^S/u,"s"));
  const separate = await deliver(10,"uncertainty",x=>"Kildene sier ikke om boliger er sammenlignbare, men "+x.replace(/^S/u,"s"));
  expectShown(open,1);
  expectShown(separate,0);
});

test("a contrast can contain a false but recognizable bus comparison", async () => {
  expectShown(await deliver(2,"uncertainty",x=>"Kildene sier ikke om flere tok bussen, men "+x.replace(/^F/u,"f")),0);
});

test("an unrelated non-numeric recommendation remains eligible", async () => {
  expectShown(await deliver(0,"why_it_matters",()=>"Avklar om reisetallene gjelder de samme rutetypene."),1);
});
