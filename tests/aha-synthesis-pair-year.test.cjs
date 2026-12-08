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

test("existing SSB comparison recovers once the article quote includes both calendar years and values", async () => {
  const { longSourceScopeCases } = await import("../scripts/aha-long-source-scope-fixtures.mjs");
  const [, , [noteText, articleText], insight, original] = longSourceScopeCases
    .find(([id]) => id === "strøm: samme serie gir nedgang");
  const bad = await simulate(articleText, insight, original.evidence, null, noteText);
  assert.deepEqual(bad.response.synthesis.candidates, []);
  assert.ok(bad.response.validation_errors.includes("candidate:0:paired_year_not_cited:2025"));

  const evidence = [
    original.evidence[0],
    { quote: articleText.split("\n\n")[1], role: "supports" }
  ];
  const { response, calls } = await simulate(articleText, insight, original.evidence,
    { ...candidate, insight, evidence }, noteText);
  assert.equal(calls.length, 2);
  assert.deepEqual(response.evidence_sources, [["note", "article"]]);
  assert.equal(response.synthesis.candidates[0].insight, insight);
});
