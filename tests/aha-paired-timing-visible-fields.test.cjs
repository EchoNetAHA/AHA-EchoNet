const {test} = require("node:test");
const assert = require("node:assert/strict");

const format = "aha_insight_synthesis_output_v2";
const note = "Leveringen til Lund senter kommer klokken 11:15 den 2028-05-10.";
const later = "Porten til Lund senter åpner klokken 11:45 den 2028-05-10.";
const earlier = later.replace("11:45", "10:45");
const expectedBefore = "Leveringen til Lund senter kommer en halvtime før porten åpner den 2028-05-10.";
const fields = ["why_it_matters", "abstraction", "uncertainty"];
const insight = "For Lund senter må planen for levering via porten samkjøres den 2028-05-10. Avklar hvem som møter sjåføren.";

async function replay(field, text, article, fixture = {note, insight}) {
  const {createSemanticModelHandler} = await import("../server/ahaSemanticModelEndpoint.js");
  const evidence = [fixture.note, article].map(quote => ({quote, role:"supports"}));
  const candidate = {type:"pattern", insight:fixture.insight,
    abstraction:"Tidsplanen for levering og åpning må ses sammen.",
    why_it_matters:"Avtal på forhånd hvem som møter sjåføren.",
    uncertainty:"Kildene sier ikke hvem som tar imot.", confidence:"medium", causal_status:"not_causal",
    evidence, [field]:text};
  const handler = createSemanticModelHandler({model:"offline-fixture", hasOpenAIKey:true,
    openai:{responses:{create:async()=>({output_parsed:{schema:format,candidates:[candidate]}})}}});
  const res = {statusCode:200,status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;}};
  await handler({body:{format,source_pair:{note:fixture.note,article},semantic_context:{
    entities:[],concepts:[],relations:[],source_claims:evidence.map(({quote:text})=>({text}))
  }}},res);
  assert.equal(res.statusCode,200,JSON.stringify(res.body));
  return res.body;
}

for (const field of fields) {
  test(`${field}: same assertion follows a one-source clock change`, async () => {
    const valid = await replay(field, expectedBefore, later);
    assert.equal(valid.synthesis.candidates.length,1,JSON.stringify(valid.validation_errors));
    const stale = await replay(field, expectedBefore, earlier);
    assert.equal(stale.synthesis.candidates.length,0,JSON.stringify(stale.validation_errors));
    assert.ok(stale.validation_errors.includes("candidate:0:paired_timing_difference_incorrect"));
  });

  test(`${field}: genuine open question is not an assertion`, async () => {
    const query = "Avklar om leveringen til Lund senter kommer en halvtime før porten åpner den 2028-05-10.";
    const actual = await replay(field, query, earlier);
    assert.equal(actual.synthesis.candidates.length,1,JSON.stringify(actual.validation_errors));
  });
}

test("secondary text cannot report waiting from planned times", async () => {
  const result = await replay("why_it_matters", "Sjåføren ved Lund senter måtte vente i 30 minutter ved porten den 2028-05-10.", later);
  assert.equal(result.synthesis.candidates.length,0,JSON.stringify(result.validation_errors));
});

test("explicitly open timing uncertainty remains visible", async () => {
  const result = await replay("uncertainty", "Kildene sier ikke om leveringen til Lund senter kommer en halvtime før porten åpner den 2028-05-10.", earlier);
  assert.equal(result.synthesis.candidates.length,1,JSON.stringify(result.validation_errors));
});

test("open uncertainty does not exempt a separate asserted conclusion", async () => {
  const result = await replay("uncertainty", "Kildene sier ikke om mottaket er bemannet; " + expectedBefore, earlier);
  assert.equal(result.synthesis.candidates.length,0,JSON.stringify(result.validation_errors));
});

const dock = {
  note:"Leveringen til Bøk lager kommer klokken 15.10 den 19. mars 2029.",
  insight:"Bøk lager må samkjøre planene for porten og levering den 19. mars 2029. Avtal mottak på forhånd."
};
const dockOpensEarlier = "Porten til Bøk lager åpner klokken 14:55 den 2029-03-19.";
const dockOpensLater = dockOpensEarlier.replace("14:55","15:25");
const reversed = "Porten til Bøk lager åpner et kvarter før leveringen den 19. mars 2029.";

test("new place, date notation and reverse role: keep the right comparison, block it after the source swap", async () => {
  for (const [article, length] of [[dockOpensEarlier,1],[dockOpensLater,0]]) {
    const result = await replay("abstraction", reversed, article, dock);
    assert.equal(result.synthesis.candidates.length,length,JSON.stringify(result.validation_errors));
  }
});

test("new place: do not mistake a later correction for serving times", async () => {
  const claim = "Leveringen til Bøk lager kommer et kvarter etter at porten åpner den 2029-03-19.";
  for (const [extra, length] of [["Det blir ikke servering før 15:20.",1],["Den dagen blir det likevel ikke åpnet før 15:20.",0]]) {
    const result = await replay("why_it_matters",claim,dockOpensEarlier + " " + extra,dock);
    assert.equal(result.synthesis.candidates.length,length,JSON.stringify(result.validation_errors));
  }
});

test("new place: an unanswered timing question is not a finding of actual waiting", async () => {
  for (const [text, length] of [
    ["Artikkelen oppgir ikke om sjåføren ved Bøk lager måtte vente ved porten den 19. mars 2029.",1],
    ["Sjåføren ved Bøk lager måtte vente ved porten den 19. mars 2029.",0]
  ]) {
    const result = await replay("uncertainty",text,dockOpensLater,dock);
    assert.equal(result.synthesis.candidates.length,length,JSON.stringify(result.validation_errors));
  }
});

test("contrast after a genuine open clause is checked independently", async () => {
  const text = "Kildene sier ikke om mottaket er bemannet, men " + expectedBefore.replace(/^L/u,"l");
  const kept = await replay("uncertainty", text, later);
  assert.equal(kept.synthesis.candidates.length,1,JSON.stringify(kept.validation_errors));
  const blocked = await replay("uncertainty", text, earlier);
  assert.equal(blocked.synthesis.candidates.length,0,JSON.stringify(blocked.validation_errors));
});

test("uncertainty about two opening possibilities is not resolved into a claim", async () => {
  const text = "Kildene sier ikke om leveringen til Lund senter kommer en halvtime før eller en halvtime etter porten åpner den 2028-05-10.";
  const result = await replay("uncertainty", text, earlier);
  assert.equal(result.synthesis.candidates.length,1,JSON.stringify(result.validation_errors));
});

const onlyDate = "Leveringen kommer en halvtime før porten åpner den 2028-05-10.";
const onlyPlace = "Leveringen til Lund senter kommer en halvtime før porten åpner.";
const neither = "Leveringen kommer en halvtime før porten åpner.";
for (const [label,claim] of [["only date",onlyDate],["only place",onlyPlace],["neither",neither]]) {
  test(`secondary timing with ${label} uses the uniquely stated scope and checks the clocks`, async () => {
    const right = await replay("why_it_matters",claim,later);
    assert.equal(right.synthesis.candidates.length,1,JSON.stringify(right.validation_errors));
    const stale = await replay("why_it_matters",claim,earlier);
    assert.equal(stale.synthesis.candidates.length,0,JSON.stringify(stale.validation_errors));
    assert.ok(stale.validation_errors.includes("candidate:0:paired_timing_difference_incorrect"));
  });
}

test("missing scope must not be borrowed from a source if the main answer lists two dates", async () => {
  const multi = {note:note+" Leveringen til Lund senter kommer klokken 10:15 den 2028-05-11.",
    insight:"For Lund senter må planen for levering via porten samkjøres den 2028-05-10 og den 2028-05-11. Avklar mottak."};
  const result = await replay("abstraction",onlyPlace,later+" Porten til Lund senter åpner klokken 10:45 den 2028-05-11.",multi);
  assert.equal(result.synthesis.candidates.length,0,JSON.stringify(result.validation_errors));
  assert.ok(result.validation_errors.includes("candidate:0:paired_timing_premises_not_cited"));
});

test("an unspecific question and an unrelated timing plan are not blocked", async () => {
  const open = await replay("uncertainty","Avklar om leveringen kommer en halvtime før porten åpner.",earlier);
  const separate = await replay("why_it_matters","Pauserommet bør ryddes en halvtime før serveringen.",earlier);
  for (const r of [open,separate]) assert.equal(r.synthesis.candidates.length,1,JSON.stringify(r.validation_errors));
});

test("held-out wording: explicit place with a Norwegian date in the headline and reverse role", async () => {
  const shortened = "Porten til Bøk lager åpner et kvarter før leveringen.";
  const first = await replay("abstraction",shortened,dockOpensEarlier,dock);
  const changed = await replay("abstraction",shortened,dockOpensLater,dock);
  assert.equal(first.synthesis.candidates.length,1,JSON.stringify(first.validation_errors));
  assert.equal(changed.synthesis.candidates.length,0,JSON.stringify(changed.validation_errors));
});

test("held-out scope shift: a date in a different headline sentence does not fill in the timing scope", async () => {
  const split = {...dock,insight:"Bøk lager må samkjøre planene for porten og levering. Kjøkkenet har lageropptelling den 19. mars 2029."};
  const result = await replay("uncertainty","Porten til Bøk lager åpner et kvarter før leveringen.",dockOpensEarlier,split);
  assert.equal(result.synthesis.candidates.length,0,JSON.stringify(result.validation_errors));
});

test("held-out scope shift: a second venue makes an unqualified delivery ambiguous", async () => {
  const other = " Leveringen til Gran lager kommer klokken 16:10 den 2029-03-19.";
  const added = {...dock,note:dock.note+other,insight:"Bøk lager og Gran lager må samkjøre planene for porten og levering den 19. mars 2029."};
  const result = await replay("why_it_matters","Leveringen kommer et kvarter etter at porten åpner.",dockOpensEarlier+" Porten til Gran lager åpner klokken 16:25 den 2029-03-19.",added);
  assert.equal(result.synthesis.candidates.length,0,JSON.stringify(result.validation_errors));
});

test("a direction-only conclusion uses the measured order without inventing a duration", async () => {
  const dateOnly = "Leveringen kommer før porten åpner den 2028-05-10.";
  const fullyScoped = "Leveringen til Lund senter kommer før porten åpner den 2028-05-10.";
  for (const [field,claim] of [["insight",fullyScoped],["abstraction",dateOnly]]) {
    const positive = await replay(field,claim,later);
    assert.equal(positive.synthesis.candidates.length,1,JSON.stringify(positive.validation_errors));
    assert.equal(positive.synthesis.candidates[0][field],claim);
    const stale = await replay(field,claim,earlier);
    assert.equal(stale.synthesis.candidates.length,0,JSON.stringify(stale.validation_errors));
  }
});

test("reverse order with no minute count still rejects simultaneity and a swapped source", async () => {
  const claim = "Porten til Bøk lager åpner før leveringen.";
  for (const [source,want] of [
    [dockOpensEarlier,1],[dockOpensLater,0],[dockOpensLater.replace("15:25","15:10"),0]
  ]) {
    const actual = await replay("abstraction",claim,source,dock);
    assert.equal(actual.synthesis.candidates.length,want,JSON.stringify(actual.validation_errors));
  }
});

test("a separate timing qualifier may not be silently reduced to order", async () => {
  const vague = "Leveringen til Lund senter kommer rett før porten åpner den 2028-05-10.";
  const result = await replay("why_it_matters",vague,later);
  assert.equal(result.synthesis.candidates.length,0,JSON.stringify(result.validation_errors));
  assert.ok(result.validation_errors.includes("candidate:0:paired_timing_premises_not_cited"));
});

test("a delivery instruction followed by a valid reason keeps the action and the two-source timing", async () => {
  const proposed = "Sjekk mottaket fordi " + expectedBefore.replace(/^L/u,"l");
  const good = await replay("insight",proposed,later);
  assert.equal(good.synthesis.candidates.length,1,JSON.stringify(good.validation_errors));
  assert.equal(good.synthesis.candidates[0].insight,"Sjekk mottaket. "+expectedBefore);
  assert.deepEqual(good.evidence_sources,[["note","article"]]);
  assert.equal(good.synthesis_attempts,1);
  assert.equal(good.policy.persistent_write,false);
  for (const article of [earlier, later+" Den dagen blir det likevel ikke åpnet før 12:15."]) {
    const wrong = await replay("insight",proposed,article);
    assert.equal(wrong.synthesis.candidates.length,0,JSON.stringify(wrong.validation_errors));
    assert.ok(wrong.validation_errors.some(code=>/paired_timing_(difference_incorrect|premises_not_cited)/u.test(code)));
  }
});

test("causal recovery does not strip another assertion or guess an unscoped premise", async () => {
  const variants = [
    "Sjekk mottaket fordi arrangøren stengte porten.",
    "Sjekk mottaket fordi "+expectedBefore.replace(/^L/u,"l")+" Det førte til kø.",
    "Sjekk mottaket fordi leveringen kommer en halvtime før porten åpner.",
    "Sjekk mottaket fordi "+expectedBefore.replace(/^L/u,"l").replace(/\.$/u,"?"),
    "Sjekk mottaket fordi "+expectedBefore.replace(/^L/u,"l").replace("Lund senter","Sol senter")
  ];
  for (const proposed of variants) {
    const result = await replay("insight",proposed,later);
    assert.equal(result.synthesis.candidates.length,0,proposed);
  }
});
