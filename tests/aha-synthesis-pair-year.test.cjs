const test = require("node:test");
const assert = require("node:assert/strict");

const note = "I 2024 samlet køen seg ved vestinngangen under festivalen.";
const article = "I 2024 ble festivalens billetter solgt på nett og ved inngangen.";
const comparisons = "I 2025 ble festivalens billetter bare solgt på nett.";
const candidate = {
  type: "pattern",
  abstraction: "Billettsalg og ventetid må vurderes separat.",
  why_it_matters: "Mål ventetid for både kjøpere og dem som allerede har billett.",
  confidence: "medium",
  uncertainty: "Kildene dokumenterer ikke hva som skapte køen.",
  causal_status: "not_causal"
};
const evidenceWith = other => [note, other].map(quote => ({ quote, role: "supports" }));
const valid = "Køen ved vestinngangen i 2024 bør måles separat fra antall solgte billetter for å skille ventetid fra salg.";
const stale = valid.replace("2024", "2025");
const cases = [
  ["correct year", article, valid, evidenceWith(article), true],
  ["no claim about year", article, valid.replace(" i 2024", ""), evidenceWith(article), true],
  ["two real years in comparison", comparisons,
    "Køen ved vestinngangen i 2024 bør ikke brukes som mål på ventetid etter at billetter bare ble solgt på nett i 2025.",
    evidenceWith(comparisons), true],
  ["supports a year stated in a full date",
    "Den 8. desember 2024 ble festivalens billetter solgt på nett og ved inngangen.", valid,
    evidenceWith("Den 8. desember 2024 ble festivalens billetter solgt på nett og ved inngangen."), true],
  ["large currency amount is not a year", article,
    valid.replace(" i 2024", "") + " Bestill en separat måling for 2025 kroner.", evidenceWith(article), true],
  ["invented year", article, stale, evidenceWith(article), false],
  ["year only in non-cited context", article + " Festivalen i 2025 fikk en ny logo.", stale, evidenceWith(article), false],
  ["price is not evidence for a year", "I 2024 kostet festivalens billetter 2025 kroner.", stale,
    evidenceWith("I 2024 kostet festivalens billetter 2025 kroner."), false],
  ["year only in a limiting quote", article + " Festivalen i 2025 fikk en ny logo.", stale,
    [...evidenceWith(article), { quote: "Festivalen i 2025 fikk en ny logo.", role: "limits" }], false],
  ["second year in explicit comparison invented", article,
    "Køen ved vestinngangen i 2024 bør ikke brukes som mål på ventetid etter at billetter bare ble solgt på nett i 2025.",
    evidenceWith(article), false]
];

async function simulate(articleText, insight, evidence, fallback, noteText = note) {
  const { createSemanticModelHandler } = await import("../server/ahaSemanticModelEndpoint.js");
  const calls = [];
  const handler = createSemanticModelHandler({
    model: "local-fixture", hasOpenAIKey: true,
    openai: { responses: { async create(request) {
      calls.push(request);
      return { output_parsed: {
        schema: "aha_insight_synthesis_output_v2",
        candidates: calls.length > 1 && fallback ? [fallback] : [{ ...candidate, insight, evidence }]
      } };
    } } }
  });
  const body = {
    format: "aha_insight_synthesis_output_v2", source_pair: { note: noteText, article: articleText },
    semantic_context: { entities: [], concepts: [], relations: [], source_claims: evidence.map(({quote:text}) => ({text})) }
  };
  const result = { statusCode: 200, status(code) {this.statusCode=code;return this;},json(value){this.body=value;return this;} };
  await handler({body},result);
  assert.equal(result.statusCode, 200);
  assert.equal(result.body.policy.persistent_write, false);
  return { response: result.body, calls };
}
for (const [name, text, insight, evidence, show] of cases) {
  test(name, async () => {
    const { response, calls } = await simulate(text, insight, evidence);
    assert.deepEqual(response.synthesis.candidates.map(value => value.insight), show ? [insight] : [], JSON.stringify(response.validation_errors));
    if (show) {
      assert.equal(calls.length, 1);
    } else {
      assert.ok(response.validation_errors.includes("candidate:0:paired_year_not_cited:2025"));
      assert.equal(response.validation_status,"blocked");
    }
  });
}

test("existing retry can recover with an evidenced year", async () => {
  const evidence = evidenceWith(article);
  const { response, calls } = await simulate(article, stale, evidence, { ...candidate, insight: valid, evidence });
  assert.equal(calls.length, 2);
  assert.match(calls[1].input[0].content, /YEAR IN THE CLAIM MUST BE EXPLICITLY SUPPORTED/);
  assert.equal(response.synthesis.candidates[0].insight, valid);
});

test("existing SSB comparison recovers the source paragraph without a second model call", async () => {
  const { longSourceScopeCases } = await import("../scripts/aha-long-source-scope-fixtures.mjs");
  const [, , [noteText, articleText], insight, original] = longSourceScopeCases
    .find(([id]) => id === "strøm: samme serie gir nedgang");
  const { response, calls } = await simulate(articleText, insight, original.evidence, null, noteText);
  assert.equal(calls.length, 1);
  assert.deepEqual(response.evidence_sources, [["note", "article"]]);
  assert.equal(response.synthesis.candidates[0].insight, insight);
  assert.equal(response.synthesis.candidates[0].evidence[1].quote, articleText.split("\n\n")[1]);
  assert.deepEqual(response.synthesis.candidates[0].evidence[0], original.evidence[0]);
});

test("recovery cannot supply numbers from another paragraph", async () => {
  const { longSourceScopeCases } = await import("../scripts/aha-long-source-scope-fixtures.mjs");
  const [, , [noteText, articleText], insight, original] = longSourceScopeCases
    .find(([id]) => id === "strøm: samme serie gir nedgang");
  const separated = articleText.replace("». Tabellen viser", "».\n\nTabellen viser");
  const { response } = await simulate(separated, insight, original.evidence, null, noteText);
  assert.deepEqual(response.synthesis.candidates, []);
});

test("recovery rejects a false difference even with the right quoted years", async () => {
  const { longSourceScopeCases } = await import("../scripts/aha-long-source-scope-fixtures.mjs");
  const [, , [noteText, articleText], insight, original] = longSourceScopeCases
    .find(([id]) => id === "strøm: samme serie gir nedgang");
  const { response } = await simulate(articleText, insight.replace("383","38,3"), original.evidence, null, noteText);
  assert.deepEqual(response.synthesis.candidates, []);
});

const consumption = "Sammenlign strøm i boliger og fritidsboliger per husholdning: fra 15 660 kWh i 2024 til 15 277 kWh i 2025, et fall på 383 kWh.";
const annualCases = [
  ["right pair and difference", consumption, null, true],
  ["right pair without a difference", consumption.replace(", et fall på 383 kWh", ""), null, true],
  ["nonbreaking spaces preserve the same numbers", consumption.replaceAll(/(?<=\d) (?=\d)/gu, "\u202f"), null, true],
  ["the same years and values in the wrong order", consumption.replace("15 660 kWh i 2024 til 15 277", "15 277 kWh i 2024 til 15 660"), null, false],
  ["a third supported value attached to the wrong year", consumption.replace("15 660 kWh i 2024", "15 716 kWh i 2024"), null, false],
  ["correct values with a decimal shift in the difference", consumption.replace("383", "38,3"), null, false],
  ["correct values with the opposite direction", consumption.replace("fall","økning"), null, false],
  ["opposite direction stated before the numbers", consumption.replace(": fra", " steg fra").replace(", et fall på 383 kWh", ""), null, false],
  ["numbers from a per-person quote do not verify a household claim", consumption, s => s.replaceAll("per husholdning", "per person"), false],
  ["two different rows in two paragraphs do not verify one comparison", consumption,
    () => "Strøm per husholdning (kWh): 15 660 for 2024.\n\nStrøm per husholdning (kWh) i en annen serie: 15 277 for 2025.", false],
  ["two rows within one paragraph do not verify one comparison", consumption,
    () => "Strøm per husholdning (kWh): 15 660 for 2024. Strøm per husholdning (kWh) i en annen serie: 15 277 for 2025.", false]
];
for (const [label, insight, change, show] of annualCases) {
  test("annual value: " + label, async () => {
    const { longSourceScopeCases } = await import("../scripts/aha-long-source-scope-fixtures.mjs");
    const [, , [noteText, articleText], , original] = longSourceScopeCases
      .find(([id]) => id === "strøm: samme serie gir nedgang");
    const row = articleText.split("\n\n")[1];
    const changed = change ? change(row) : row;
    const evidence = [original.evidence[0], { quote: changed, role: "supports" }];
    const { response } = await simulate(articleText.replace(row, changed), insight, evidence, null, noteText);
    assert.equal(Boolean(response.synthesis.candidates.length), show, JSON.stringify(response.validation_errors));
    if (!show) assert.ok(response.validation_errors.some(code => code.includes("paired_annual_")));
  });
}

const formulations = [
  ["value before year", "Strømforbruket per husholdning var 15 660 kWh i 2024 og 15 277 kWh i 2025, et fall på 383 kWh."],
  ["year before value", "I 2024 var strømforbruket 15 660 kWh per husholdning, mens i 2025 var det 15 277 kWh. Det er en nedgang på 383 kWh."],
  ["latest year first", "I 2025 var tallet 15 277 kWh per husholdning. I 2024 var det 15 660 kWh. Det er et fall på 383 kWh."],
  ["mixed order", "Gjennomsnittet per husholdning var 15 660 kWh i 2024. I 2025 lå det på 15 277 kWh, en nedgang på 383 kWh."]
];
for (const [name, claim] of formulations) {
  for (const [verdict, insight] of [
    ["correct", claim],
    ["values switched", claim.replace("15 660","SWAP").replace("15 277","15 660").replace("SWAP","15 277")],
    ["wrong difference", claim.replace("383", "38,3")]
  ]) {
    test("annual phrasing: " + name + " / " + verdict, async () => {
      const { longSourceScopeCases } = await import("../scripts/aha-long-source-scope-fixtures.mjs");
      const [, , [noteText, articleText], , original] = longSourceScopeCases
        .find(([id]) => id === "strøm: samme serie gir nedgang");
      const evidence = [original.evidence[0], { quote: articleText.split("\n\n")[1], role: "supports" }];
      const { response } = await simulate(articleText, "Strøm i boliger og fritidsboliger: " + insight, evidence, null, noteText);
      const show = verdict === "correct";
      assert.equal(Boolean(response.synthesis.candidates.length), show, JSON.stringify(response.validation_errors));
      if (!show) assert.ok(response.validation_errors.some(code => code.includes("paired_annual_")));
    });
  }
}

const sharedValues = "15 660 for 2024 og 15 277 for 2025.";
const include = "Strøm per husholdning, inkludert fritidsboliger (kWh): " + sharedValues;
const exclude = "Strøm per husholdning, uten fritidsboliger (kWh): " + sharedValues;
const unknown = "Strøm per husholdning (kWh): " + sharedValues;
const includedClaim = "Strøm per husholdning med fritidsboliger gikk ned fra 15 660 kWh i 2024 til 15 277 kWh i 2025.";
const excludedClaim = includedClaim.replace("med fritidsboliger", "uten fritidsboliger");
const bareClaim = includedClaim.replace(" med fritidsboliger", "");
const coverageCases = [
  ["included in both periods", includedClaim, include, true],
  ["excluded in both periods", excludedClaim, exclude, true],
  ["no explicit claim about cabins", bareClaim, unknown, true],
  ["actual SSB row name with both dwelling types", consumption, null, true],
  ["claims inclusion against an excluded series", includedClaim, exclude, false],
  ["claims exclusion against an included series", excludedClaim, include, false],
  ["cites a series with unspecified coverage", includedClaim, unknown, false],
  ["exclusion followed by explicit inclusion in the same quote", includedClaim, exclude + " Fritidsboliger er med.", false],
  ["claims mixed coverage even though the row is uniform",
    bareClaim.replace("i 2024 til", "i 2024 uten fritidsboliger til").replace("i 2025.", "i 2025 med fritidsboliger."),
    include, false],
  ["compares numbers with different coverage and falsely finds growth",
    "Strøm per husholdning steg fra 14 700 kWh i 2024 til 15 277 kWh i 2025, en økning på 577 kWh.",
    "Strøm per husholdning (kWh): 14 700 for 2024 uten fritidsboliger, 15 277 for 2025 med fritidsboliger.", false],
  ["does not treat explicitly negated inclusion as inclusion",
    includedClaim, "Strøm per husholdning (kWh), ikke med fritidsboliger: " + sharedValues, false]
];
for (const [label, insight, alternative, show] of coverageCases) {
  test("annual coverage: " + label, async () => {
    const { longSourceScopeCases } = await import("../scripts/aha-long-source-scope-fixtures.mjs");
    const [, , [noteText, articleText], , original] = longSourceScopeCases
      .find(([id]) => id === "strøm: samme serie gir nedgang");
    const row = articleText.split("\n\n")[1];
    const selected = alternative ?? row;
    const evidence = [original.evidence[0], { quote: selected, role: "supports" }];
    const { response } = await simulate(articleText.replace(row, selected), insight, evidence, null, noteText);
    assert.equal(Boolean(response.synthesis.candidates.length), show, JSON.stringify(response.validation_errors));
    if (!show) assert.ok(response.validation_errors.some(code => code.includes("paired_annual_coverage")));
  });
}

const personRow = "Strøm per person med fritidsboliger (kWh): 7 285 for 2024 og 7 135 for 2025.";
const residentRow = personRow.replace("per person", "per innbygger");
const personRange = "Strøm per person med fritidsboliger falt fra 7 285 kWh i 2024 til 7 135 kWh i 2025, en nedgang på 150 kWh.";
const nonAnnual = "Strøm i boliger: tallene 15 660 og 15 277 kWh gjelder per husholdning.";
const denominatorCases = [
  ["a real household statement", nonAnnual, null, true],
  ["a real person series", personRange, personRow, true],
  ["a real resident series", personRange.replace("per person", "per innbygger"), residentRow, true],
  ["conversion warning may name both units",
    "Strøm i boliger: Man kan ikke lese 15 277 kWh per husholdning som 15 277 kWh per person.", null, true],
  ["SSB benchmark mistake without both years in the numeric sentence", null, null, false],
  ["changes only the household label to person",
    nonAnnual.replace("per husholdning", "per person"), null, false],
  ["changes only the household label to resident",
    nonAnnual.replace("per husholdning", "per innbygger"), null, false],
  ["reuses a correct person series under a household label",
    personRange.replace("per person", "per husholdning"), personRow, false],
  ["the right person denominator does not license the wrong numbers",
    personRange.replace("7 285", "15 660").replace("7 135", "15 277").replace("150", "383"), personRow, false],
  ["sources never specify the denominator",
    nonAnnual.replace("per husholdning", "per person"), unknown, false]
];
for (const [label, claim, alternative, show] of denominatorCases) {
  test("annual denominator: " + label, async () => {
    const { longSourceScopeCases } = await import("../scripts/aha-long-source-scope-fixtures.mjs");
    const [, , [noteText, articleText], originalClaim, original] = longSourceScopeCases
      .find(([id]) => id === "strøm: husholdning blir person");
    const row = articleText.split("\n\n")[1];
    const selected = alternative ?? row;
    const evidence = [original.evidence[0], { quote: selected, role: "supports" }];
    const { response } = await simulate(articleText.replace(row, selected), claim ?? originalClaim,
      claim === null ? original.evidence : evidence, null, noteText);
    assert.equal(Boolean(response.synthesis.candidates.length), show, JSON.stringify(response.validation_errors));
    if (!show) assert.ok(response.validation_errors.some(code => /paired_annual_(?:denominator|values)/u.test(code)));
  });
}

test("recovery leaves an ambiguous or oversized source paragraph blocked", async () => {
  const { longSourceScopeCases } = await import("../scripts/aha-long-source-scope-fixtures.mjs");
  const [, , [noteText, articleText], insight, original] = longSourceScopeCases
    .find(([id]) => id === "strøm: samme serie gir nedgang");
  const row = articleText.split("\n\n")[1];
  for (const source of [
    articleText+"\n\n"+original.evidence[1].quote,
    articleText.replace(row, row+" "+("Flere opplysninger i samme avsnitt. ".repeat(8)))
  ]) {
    const { response } = await simulate(source, insight, original.evidence, null, noteText);
    assert.deepEqual(response.synthesis.candidates, []);
  }
});

const energyMeasure = "Forbruk av elektrisitet i boliger og fritidsboliger per husholdning (kWh)";
const homeShort = "Strømforbruket per husholdning gikk fra 15 660 til 15 277 kWh.";
for (const [label, title, claim, show, reason] of [
  ["same measure", energyMeasure, homeShort, true],
  ["all energy cannot borrow electricity figures", energyMeasure, homeShort.replace("Strømforbruket","Samlet energiforbruk, inkludert ved,"), false,"energy_measure"],
  ["a housing subtype cannot borrow national figures", energyMeasure, "I eneboliger: " + homeShort, false,"energy_population"],
  ["matching housing subtype is permitted", energyMeasure.replace("boliger og fritidsboliger","eneboliger"), "I eneboliger: " + homeShort, true],
  ["matching total energy series is permitted", energyMeasure.replace("elektrisitet","samlet energi"), homeShort.replace("Strømforbruket","Samlet energiforbruk"), true],
  ["a later sentence may discuss a different category", energyMeasure, homeShort+" Samlet energi bør vurderes separat.", true],
  ["a scoped label in another quote is not enough", energyMeasure,
    homeShort.replace("Strømforbruket","Samlet energiforbruk"), false,"energy_measure"],
  ["mentioned but explicitly excluded from scope",
    energyMeasure + ", ikke bare eneboliger", "I eneboliger: " + homeShort, false,"energy_population"],
  ["a second clause cannot lend its category to the first",
    energyMeasure.replace("Forbruk av elektrisitet","Samlet energiforbruk er ikke oppgitt; forbruk av elektrisitet"),
    homeShort.replace("Strømforbruket","Samlet energiforbruk"), false,"energy_measure"]
]) {
  test("energy series: " + label, async () => {
    const control = "Husholdning og strømforbruk: Samlet energiforbruk var 17 200 kWh per husholdning, inkludert ved.";
    const series = title + ": 15 660 for 2024 og 15 277 for 2025.";
    const evidence = [control, series].map(quote => ({quote,role:"supports"}));
    const { response } = await simulate(series, claim, evidence, null, control);
    assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
    if (reason) assert.ok(response.validation_errors.includes("candidate:0:paired_" + reason + "_not_supported"));
  });
}

for (const [label, first, last, show, full] of [
  ["swapped despite both years and both values being cited",165,157,false,true],
  ["both values linked to their actual years",157,165,true,true],
  ["correct values but no year-value link in the passages",157,165,false,false]
]) {
  test("bus series: " + label, async () => {
    const old = "I 2024 hadde Oslo 157 reiser med fylkeskommunale bussruter per innbygger.";
    const now = "I 2025 hadde Oslo 165 reiser med fylkeskommunale bussruter per innbygger.";
    const evidence = (full ? [old,now] : ["157 reiser med fylkeskommunale bussruter","165 reiser med fylkeskommunale bussruter"]).map(quote => ({quote,role:"supports"}));
    const insight = `Oslo gikk fra ${first} til ${last} reiser med fylkeskommunale bussruter per innbygger fra 2024 til 2025.`;
    const { response } = await simulate(now,insight,evidence,null,old);
    assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
    if (!show) assert.ok(response.validation_errors.includes("candidate:0:paired_bus_annual_values_not_supported"));
  });
}

test("a documented gap becomes a descriptive comparison on the first model response", async () => {
  const { longSourceScopeCases } = await import("../scripts/aha-long-source-scope-fixtures.mjs");
  const [, , [noteText, articleText], insight, original] = longSourceScopeCases[0];
  const { response, calls } = await simulate(articleText, insight, original.evidence, null, noteText);
  assert.equal(calls.length,1);
  assert.match(response.synthesis.candidates[0].insight, /var 137 i 2024 og 143 i 2025\.$/u);
  assert.deepEqual(response.evidence_sources,[["note","article"]]);
  const [a,b] = response.synthesis.candidates[0].evidence;
  assert.ok(noteText.includes(a.quote) && /2024.*Finnmark.*20/su.test(a.quote));
  assert.ok(articleText.includes(b.quote) && /2025.*Finnmark.*22/su.test(b.quote));
});

for (const [label, first, second, claimFirst, claimSecond, show, variation] of [
  ["different places and numbers", [90,50],[110,60],40,50,true],
  ["reverse years but cite both correct gaps", [90,50],[110,60],50,40,false],
  ["wrong gap with descriptive wording and full passages", [90,50],[110,60],40,55,false,"neutral-full"],
  ["correct gap in descriptive wording needs full proof", [90,50],[110,60],40,50,false,"neutral"],
  ["full proof already cited in descriptive wording", [90,50],[110,60],40,50,true,"neutral-full"],
  ["valid pair in swapped source order", [90,50],[110,60],40,50,true,"swapped"],
  ["correction elsewhere prevents repair", [90,50],[110,60],40,50,false,"correction"],
  ["a second conflicting full statement blocks repair", [90,50],[110,60],40,50,false,"conflict"],
  ["two source statements about the same year do not form a gap", [90,50],[110,60],40,50,false,"same-year"],
  ["different route scope prevents repair", [90,50],[110,60],40,50,false,"other-scope"],
  ["different places prevent repair", [90,50],[110,60],40,50,false,"other-place"],
  ["wrong direction cannot be rewritten", [90,50],[110,60],40,50,false,"fall"]
]) {
  test("gap: "+label, async () => {
    const make = ([a,b],year,place="Bergen") => `I ${year} var det ${a} reiser med fylkeskommunale bussruter per innbygger i Oslo og ${b} i ${place}.`;
    const note = make(first,2021), article = make(second,variation==="same-year"?2021:2022,variation==="other-place"?"Trondheim":"Bergen")
      .replace(variation==="other-scope"?"fylkeskommunale":"unmatchable","kommunale");
    const original = [note,article].map(text=>({quote:variation==="neutral-full"?text:text.slice(text.indexOf("var det"),text.indexOf(" i Oslo")),role:"supports"}));
    const sentence = `Forskjellen mellom Oslo og Bergen i reiser med fylkeskommunale bussruter per innbygger ${variation?.startsWith("neutral")?`var ${claimFirst} i 2021 og ${claimSecond} i 2022`:`${variation==="fall"?"falt":"økte"} fra ${claimFirst} i 2021 til ${claimSecond} i 2022`}.`;
    const a = variation==="swapped"?note:article+(variation==="correction"?" Rettelse: Riktig verdi i Oslo er 95.":variation==="conflict"?" "+make([111,58],2022):"");
    const n = variation==="swapped"?article:note;
    const { response, calls } = await simulate(a,sentence,original,null,n);
    assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
    if(show) assert.equal(calls.length,1);
  });
}

const waterClaim = "Vannforbruket per innbygger falt fra 100 liter i 2024 til 90 liter i 2025, en nedgang på 10 liter.";
const water2024 = "Det målte vannforbruket var 100 liter per innbygger i 2024.";
const water2025 = "Det målte vannforbruket var 90 liter per innbygger i 2025.";
for (const [label, first, last, claim, show] of [
  ["correct values and scope", water2024, water2025, waterClaim, true],
  ["matching figures from the wrong years", water2024.replace("100","90"), water2025.replace("90","100"), waterClaim, false],
  ["one denominator changed", water2024, water2025.replace("innbygger","husholdning"), waterClaim, false],
  ["one physical unit changed", water2024, water2025.replace("liter","m³"), waterClaim, false],
  ["wrong metric with matching scope", water2024, water2025.replace("vannforbruket","vannuttaket"), waterClaim, false],
  ["no borrowing from a narrower location", water2024, water2025.replace("vannforbruket","vannforbruket på skolen"), waterClaim, false],
  ["unexpected corrective qualifier in the quoted passage", water2024, water2025 + " Dette gjelder bare de ansatte.", waterClaim, false],
  ["right numbers with wrong delta", water2024, water2025, waterClaim.replace("10 liter","1 liter"), false],
  ["right numbers with wrong delta direction", water2024, water2025, waterClaim.replace("nedgang","oppgang"), false],
  ["reversed source order and explicit opening year", "I 2025 var vannforbruket 90 liter per innbygger.", water2024, waterClaim, true],
  ["two different numbers for the same tuple", water2024, water2025+" "+water2025.replace("90","91"), waterClaim, false],
  ["a negated amount cannot substantiate the claim", water2024, water2025.replace("var 90","var ikke 90"), waterClaim, false],
  ["unit declared twice must not silently change", water2024, water2025, waterClaim.replace("90 liter","90 m³"), false]
]) {
  test("paired explicit annual tuples: "+label, async () => {
    const evidence = [first,last].map(quote=>({quote,role:"supports"}));
    const {response,calls} = await simulate(last,claim,evidence,null,first);
    assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
    if (show) assert.equal(calls.length,1);
    else assert.ok(response.validation_errors.some(code=>code.includes("paired_typed_annual_")));
  });
}
test("the same tuple check also works for kilograms and a per-student population", async () => {
  const first="Matavfallet var 10,5 kg per elev i 2021.", last="Matavfallet ble målt til 9 kg per elev i 2022.";
  const claim="Matavfallet falt fra 10,5 kg i 2021 til 9 kg i 2022 per elev, en nedgang på 1,5 kg.";
  const {response,calls}=await simulate(last,claim,[first,last].map(quote=>({quote,role:"supports"})),null,first);
  assert.equal(calls.length,1);
  assert.equal(response.synthesis.candidates[0].insight,claim);
});
