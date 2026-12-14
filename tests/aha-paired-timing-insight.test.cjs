const {test}=require("node:test");
const assert=require("node:assert/strict");

const format="aha_insight_synthesis_output_v2";
const [delivery,gate]=[
  "Leveringen til Elv skole er planlagt klokken 07:30 den 2026-12-15.",
  "Porten til Elv skole åpner klokken 08:00 den 2026-12-15."
];
const early="Leveringen til Elv skole er 30 minutter før porten åpner den 2026-12-15. Avtal et nytt tidspunkt med mottakeren.";
const later="Leveringen til Elv skole er 30 minutter etter at porten åpner den 2026-12-15. Sjekk om mottakeren er på plass ved levering.";
async function evaluate(note,article,insight,quotes=[note,article]){
  const {createSemanticModelHandler}=await import("../server/ahaSemanticModelEndpoint.js");
  let requests=0, payload, code=200;
  const candidate={type:"pattern",insight,abstraction:"Det planlagte tidspunktet sammenholdes med åpningen.",why_it_matters:"Avklar tidspunktet for mottak.",uncertainty:"Kildene sier ikke om noen faktisk er til stede.",confidence:"medium",causal_status:"not_causal",evidence:quotes.map(quote=>({quote,role:"supports"}))};
  const handler=createSemanticModelHandler({model:"offline-test",hasOpenAIKey:true,openai:{responses:{async create(){requests++;return {output_parsed:{schema:format,candidates:[candidate]}}}}}});
  await handler({body:{format,source_pair:{note,article},semantic_context:{entities:[],concepts:[],relations:[],source_claims:quotes.map(text=>({text}))},context:{cost_control:{schema:"aha_insight_synthesis_cost_control_v1",mode:"live_smoke",budget_id:"aha-paired-pilot",synthesis_validation_attempt_limit:1}}}},{status(v){code=v;return this;}, json(x){payload=x;}});
  assert.equal(code,200,JSON.stringify(payload));
  assert.equal(requests,1);
  assert.equal(payload.policy.persistent_write,false);
  return {shown:payload.synthesis.candidates.length===1,codes:payload.validation_errors??[]};
}

test("en holdbar tidskonklusjon bruker én opplysning fra hver av de to kildene",async()=>{
  assert.equal((await evaluate(delivery,gate,early)).shown,true);
  for(const [note,article,code] of [
    [delivery,gate.replace("08:00","07:00"),"paired_timing_difference_incorrect"],
    [delivery.replace("07:30","07:45"),gate,"paired_timing_difference_incorrect"],
    [delivery,gate.replace("08:00","07:30"),"paired_timing_difference_incorrect"],
    [delivery,gate.replace("Elv","Holt"),"paired_timing_premises_not_cited"],
    [delivery,gate.replace("12-15","12-16"),"paired_timing_premises_not_cited"],
  ]){
    const result=await evaluate(note,article,early);
    assert.equal(result.shown,false,article);
    assert.ok(result.codes.includes("candidate:0:"+code),JSON.stringify(result));
  }
  assert.equal((await evaluate(delivery,gate.replace("08:00","07:00"),later)).shown,true);
});
test("ambiguous times or a decorative second source cannot anchor the conclusion",async()=>{
  const frame="Rapporten omtaler levering og porten til Elv skole den 2026-12-15.";
  const a=await evaluate(delivery+" "+gate,frame,early,[delivery,gate,frame]);
  assert.equal(a.shown,false);
  assert.ok(a.codes.includes("candidate:0:paired_timing_premises_not_cited"));
  const b=await evaluate(delivery,gate+" "+gate.replace("08:00","09:00"),early);
  assert.equal(b.shown,false);
  assert.ok(b.codes.includes("candidate:0:paired_timing_premises_not_cited"));
});

test("likt tidspunkt er en egen konklusjon, ikke før eller etter",async()=>{
  const same="Leveringen til Elv skole er samtidig som porten åpner den 2026-12-15. Avklar hvem som møter sjåføren.";
  assert.equal((await evaluate(delivery,gate.replace("08:00","07:30"),same)).shown,true);
  assert.ok((await evaluate(delivery,gate,same)).codes.includes("candidate:0:paired_timing_difference_incorrect"));
  const falseZero=early.replace("30 minutter","0 minutter");
  assert.ok((await evaluate(delivery,gate.replace("08:00","07:30"),falseZero)).codes.includes("candidate:0:paired_timing_difference_incorrect"));
});

test("norske datoer og språklig snudd rekkefølge sjekkes mot samme to klokkeslett",async()=>{
  const note=delivery.replace("den 2026-12-15","15. desember 2026").replace("07:30","7.30");
  const article=gate.replace("2026-12-15","15. desember 2026");
  const isoPairClaim=early.replace("den 2026-12-15","15. desember 2026");
  const inverted="Porten til Elv skole åpner en halvtime etter leveringen 15. desember 2026. Avtal et nytt tidspunkt.";
  assert.equal((await evaluate(note,article,inverted)).shown,true);
  assert.equal((await evaluate(note,article,isoPairClaim)).shown,true);
  assert.equal((await evaluate(note,gate,inverted)).shown,true);
  const changed=await evaluate(note,article.replace("08:00","07:50"),inverted);
  assert.equal(changed.shown,false);
  assert.ok(changed.codes.includes("candidate:0:paired_timing_difference_incorrect"));
  const invalid=await evaluate(note,article,inverted.replace("15. desember","31. november"));
  assert.equal(invalid.shown,false);
  assert.ok(invalid.codes.includes("candidate:0:paired_timing_premises_not_cited"));
});

test("varighet tolkes uavhengig av rekkefølgen, og ukjent varighet går ikke utenom kontrollen",async()=>{
  const short=early.replace("30 minutter","et kvarter");
  const earlier=gate.replace("08:00","07:45");
  assert.equal((await evaluate(delivery,earlier,short)).shown,true);
  const wrong=await evaluate(delivery,gate,short);
  assert.equal(wrong.shown,false);
  assert.ok(wrong.codes.includes("candidate:0:paired_timing_difference_incorrect"));
  const reverse="Porten til Elv skole åpner ett kvarter før leveringen den 2026-12-15. Avklar mottak.";
  assert.equal((await evaluate(delivery,gate.replace("08:00","07:15"),reverse)).shown,true);
  assert.equal((await evaluate(delivery,earlier,reverse)).shown,false);
  const compound=early.replace("30 minutter","én time og 15 minutter");
  assert.equal((await evaluate(delivery,gate.replace("08:00","08:45"),compound)).shown,true);
  assert.equal((await evaluate(delivery,gate,compound)).shown,false);
  for (const vague of ["litt", "omtrent en halvtime", "ikke en halvtime"]) {
    const result=await evaluate(delivery,gate,early.replace("30 minutter",vague));
    assert.equal(result.shown,false,vague);
    assert.ok(result.codes.includes("candidate:0:paired_timing_premises_not_cited"));
  }
});

test("eksakt norsk dato kan være kildebelagt av uendrede ISO-datoer",async()=>{
  const result=await evaluate(delivery,gate,early.replace("den 2026-12-15","15. desember 2026"));
  assert.equal(result.shown,true,JSON.stringify(result));
});

test("en tidskonklusjon om et gjenkjent kildepar får ikke omgå kontrollen med ny ordstilling",async()=>{
  const switched="Før porten åpner til Elv skole den 2026-12-15, kommer leveringen et kvarter i forveien. Avklar mottak.";
  const result=await evaluate(delivery,gate,switched);
  assert.equal(result.shown,false,JSON.stringify(result));
  assert.ok(result.codes.includes("candidate:0:paired_timing_premises_not_cited"));
  const noteFirst="Porten til Elv skole åpner en halvtime etter leveringen den 2026-12-15. Avklar mottak.";
  assert.equal((await evaluate(delivery,gate,noteFirst)).shown,true);
  assert.equal((await evaluate(gate,delivery,noteFirst)).shown,true);
  const operational="For Elv skole må planen for levering via porten samkjøres den 2026-12-15. Avklar hvem som møter sjåføren.";
  assert.equal((await evaluate(delivery,gate,operational)).shown,true);
});

test("åpne spørsmål beholdes; tidsgrunner, faktisk venting og senere rettelser kontrolleres",async()=>{
  const {assertionCases}=await import("../scripts/aha-paired-timing-assertion-fixtures.mjs");
  for(const [id,want,[note,article],insight,override] of assertionCases){
    const quotes=override?.evidence?.map(item=>item.quote) ?? [note,article];
    const result=await evaluate(note,article,insight,quotes);
    assert.equal(result.shown,want==="show",id+": "+JSON.stringify(result));
  }
  const wrong="Sjekk om mottakeren er på plass siden leveringen til Elv skole kommer 30 minutter før porten åpner den 2026-12-15.";
  assert.equal((await evaluate(delivery,gate.replace("08:00","07:00"),wrong)).shown,false);
});
