const {test} = require("node:test");
const assert = require("node:assert/strict");
const format = "aha_insight_synthesis_output_v2";
const pendingFields = ["abstraction", "why_it_matters", "uncertainty"];
const water = [
  "Vannforbruket ved Solmo anlegg var 64 liter per husholdning i 2024.",
  "Vannforbruket ved Solmo anlegg var 54 liter per husholdning i 2025."
];
const actualWater = "Vannforbruket ved Solmo anlegg falt fra 64 liter per husholdning i 2024 til 54 liter per husholdning i 2025, 10 liter mindre.";
const neutralWater = "Vannforbruket ved Solmo anlegg må sammenlignes per husholdning. Kontroller at tallene dekker samme gruppe.";

async function deliver(field, claim, sources, note=neutralWater, quotes=sources) {
  const {createSemanticModelHandler} = await import("../server/ahaSemanticModelEndpoint.js");
  const evidence=quotes.map(quote=>({quote,role:"supports"}));
  const item = {type:"pattern", insight:note, abstraction:"Sammenlign samme måleenhet.",
    why_it_matters:"Avklar hva som er målt før tiltak.", uncertainty:"Ikke et forsøk.",
    confidence:"medium", causal_status:"not_causal", evidence, [field]:claim};
  const endpoint = createSemanticModelHandler({model:"offline-fixture", hasOpenAIKey:true,
    openai:{responses:{create:async()=>({output_parsed:{schema:format,candidates:[item]}})}}});
  const res = {statusCode:200,status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;}};
  await endpoint({body:{format,source_pair:{note:sources[0],article:sources[1]},
    semantic_context:{entities:[],concepts:[],relations:[],source_claims:evidence.map(({quote:text})=>({text}))}}},res);
  assert.equal(res.statusCode,200,JSON.stringify(res.body));
  return res.body;
}

for (const field of pendingFields) {
  test(`${field}: keep the measured comparison and block it when source scope changes`, async () => {
    const good = await deliver(field, actualWater, water);
    assert.equal(good.synthesis.candidates.length,1,JSON.stringify(good.validation_errors));
    const changed = [water[0], water[1]+" I tallet for 2025 er fritidsboligene utelatt, i motsetning til 2024."];
    const bad = await deliver(field, actualWater, changed, neutralWater, water);
    assert.equal(bad.synthesis.candidates.length,0,JSON.stringify(bad.validation_errors));
    assert.ok(bad.validation_errors.includes("candidate:0:paired_typed_annual_visible_qualification"));
  });
}

const paper = [
  "Papirforbruket ved Ås skole var 13 kg per elev i 2023.",
  "Papirforbruket ved Ås skole var 10 kg per elev i 2024."
];
const paperHeadline = "Papirforbruket ved Ås skole må sammenlignes per elev. Kontroller at tallene omfatter de samme trinnene.";
const paperClaim = "Papirforbruket ved Ås skole falt fra 13 kg per elev i 2023 til 10 kg per elev i 2024, en nedgang på 3 kg per elev.";

test("fresh figures: a neighbouring qualification from another metric does not change the result", async () => {
  const article = paper[1]+" Utlånet omfatter kun elever i første klasse.";
  const result = await deliver("why_it_matters",paperClaim,[paper[0],article],paperHeadline,paper);
  assert.equal(result.synthesis.candidates.length,1,JSON.stringify(result.validation_errors));
});

test("fresh figures: different denominator or unseen scope must block the same statement", async () => {
  for (const [article, quotes, code] of [
    [paper[1].replace("per elev","per ansatt"),[paper[0],paper[1].replace("per elev","per ansatt")],"paired_typed_annual_values_not_cited"],
    [paper[1]+" Tallene er avrundet. Verdien gjelder kun elever i første klasse.",paper,"paired_typed_annual_visible_qualification"]
  ]) {
    const result = await deliver("abstraction",paperClaim,[paper[0],article],paperHeadline,quotes);
    assert.equal(result.synthesis.candidates.length,0,JSON.stringify(result.validation_errors));
    assert.ok(result.validation_errors.includes("candidate:0:"+code),JSON.stringify(result.validation_errors));
  }
});

test("an open question about changed measurement scope is not a comparative conclusion", async () => {
  const article = paper[1]+" Verdien gjelder kun elever i første klasse.";
  const result = await deliver("uncertainty","Kildene sier ikke om papirforbruket falt for alle elevene fra 2023 til 2024.",[paper[0],article],paperHeadline,paper);
  assert.equal(result.synthesis.candidates.length,1,JSON.stringify(result.validation_errors));
});

test("an echoed numeric comparison under an open question is not an assertion", async () => {
  const article = paper[1]+" Verdien gjelder kun elever i første klasse.";
  const question = "Kildene sier ikke om " + paperClaim.replace(/^P/u,"p");
  const result = await deliver("uncertainty",question,[paper[0],article],paperHeadline,paper);
  assert.equal(result.synthesis.candidates.length,1,JSON.stringify(result.validation_errors));
});

test("an open lead cannot shield a new conclusion after a contrast", async () => {
  const article = paper[1]+" Verdien gjelder kun elever i første klasse.";
  const claim = "Kildene sier ikke om tallene er avrundet, men " + paperClaim.replace(/^P/u,"p");
  const result = await deliver("uncertainty",claim,[paper[0],article],paperHeadline,paper);
  assert.equal(result.synthesis.candidates.length,0,JSON.stringify(result.validation_errors));
});

const unchanged = "Papirforbruket ved Ås skole var uendret per elev fra 2023 til 2024.";
const equalPaper = [paper[0],paper[1].replace("10 kg","13 kg")];

test("an unchanged measure requires the same two cited values and the same group", async () => {
  for(const [article,count] of [
    [equalPaper[1],1],[paper[1],0],[equalPaper[1].replace("per elev","per person"),0],
    [equalPaper[1].replace("kg","liter"),0],[equalPaper[1].replace("Ås skole","Eik skole"),0]
  ]){
    const r=await deliver("insight",unchanged,[paper[0],article],paperHeadline);
    assert.equal(r.synthesis.candidates.length,count,JSON.stringify(r.validation_errors));
  }
});

test("unchanged is still an assertion in the explanation but not in an open question",async()=>{
  const r=await deliver("why_it_matters",unchanged,paper,paperHeadline);
  assert.equal(r.synthesis.candidates.length,0,JSON.stringify(r.validation_errors));
  assert.ok(r.validation_errors.includes("candidate:0:paired_typed_annual_change_incorrect"));
  const question="Avklar om papirforbruket ved Ås skole var uendret per elev fra 2023 til 2024.";
  const open=await deliver("uncertainty",question,paper,paperHeadline);
  assert.equal(open.synthesis.candidates.length,1,JSON.stringify(open.validation_errors));
});

test("matching rounded display values do not prove the underlying result was unchanged",async()=>{
  const sources=[equalPaper[0],equalPaper[1]+" Tallene er avrundet."];
  const r=await deliver("insight",unchanged,sources,paperHeadline,equalPaper);
  assert.equal(r.synthesis.candidates.length,0,JSON.stringify(r.validation_errors));
  const report=await deliver("insight","De oppgitte tallene for papirforbruket ved Ås skole er like per elev i 2023 og 2024.",sources,paperHeadline,equalPaper);
  assert.equal(report.synthesis.candidates.length,1,JSON.stringify(report.validation_errors));
});

test("saying there was no difference does not bypass an independently cited annual comparison",async()=>{
  const noDifference="Det var ingen forskjell i papirforbruket ved Ås skole per elev mellom 2023 og 2024.";
  for(const [sources,want] of [[equalPaper,1],[paper,0]]){
    const r=await deliver("abstraction",noDifference,sources,paperHeadline);
    assert.equal(r.synthesis.candidates.length,want,JSON.stringify(r.validation_errors));
  }
});

test("an equally plausible different same-scope reading outside a short quote makes equality unproven",async()=>{
  const article=equalPaper[1]+"\n\nI 2024 var papirforbruket ved Ås skole 12 kg per elev.";
  const r=await deliver("insight",unchanged,[paper[0],article],paperHeadline,equalPaper);
  assert.equal(r.synthesis.candidates.length,0,JSON.stringify(r.validation_errors));
});

test("rounded values cannot prove equality even when the note comes between the exact quote and next paragraph",async()=>{
  const source=equalPaper[1]+" Verdiene er rundet av til nærmeste heltall.\n\nUtlånet økte.";
  const r=await deliver("insight",unchanged,[paper[0],source],paperHeadline,equalPaper);
  assert.equal(r.synthesis.candidates.length,0,JSON.stringify(r.validation_errors));
});

const noTestClaim = "Det var ingen statistisk signifikant forskjell i papirforbruket ved Ås skole per elev mellom 2023 og 2024.";
const matchedTest = "Testen viste ingen statistisk signifikant forskjell i papirforbruket ved Ås skole per elev mellom 2023 og 2024.";
test("annual amounts alone do not establish the result of a statistical test",async()=>{
  for(const sources of [paper,equalPaper]){
    const r=await deliver("abstraction",noTestClaim,sources,paperHeadline);
    assert.equal(r.synthesis.candidates.length,0,JSON.stringify(r.validation_errors));
    assert.ok(r.validation_errors.includes("candidate:0:paired_typed_annual_test_result_not_cited"));
  }
});
test("a cited scoped test outcome may be reported, but not for another population or from hidden context",async()=>{
  for(const [extra,count] of [[matchedTest,1],[matchedTest.replace("per elev","per person"),0]]){
    const sources=[paper[0],paper[1]+" "+extra];
    const r=await deliver("insight",noTestClaim,sources,paperHeadline,sources);
    assert.equal(r.synthesis.candidates.length,count,JSON.stringify(r.validation_errors));
  }
  const hidden=[paper[0],paper[1]+" "+matchedTest];
  const notCited=await deliver("insight",noTestClaim,hidden,paperHeadline,paper);
  assert.equal(notCited.synthesis.candidates.length,0,JSON.stringify(notCited.validation_errors));
});
test("an exact no-change statement must not borrow kind from a non-significant test",async()=>{
  const sources=[paper[0],paper[1]+" "+matchedTest];
  const r=await deliver("insight",unchanged,sources,paperHeadline,sources);
  assert.equal(r.synthesis.candidates.length,0,JSON.stringify(r.validation_errors));
});

test("a revision in source context cannot be hidden by quoting the earlier test",async()=>{
  const original=paper[1]+" "+matchedTest;
  const revised=original+" Rettelse: "+matchedTest.replace("ingen statistisk","en statistisk");
  const r=await deliver("insight",noTestClaim,[paper[0],revised],paperHeadline,[paper[0],original]);
  assert.equal(r.synthesis.candidates.length,0,JSON.stringify(r.validation_errors));
});
