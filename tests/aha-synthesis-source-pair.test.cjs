const { test } = require("node:test");
const assert = require("node:assert/strict");

const note = "Feltnotatet beskriver køen ved vestinngangen. De fleste i køen manglet billett.";
const article = "Artikkelen dokumenterer at forhåndssalget økte. Arrangøren malte inngangen blå.";
const source_pair = { note, article };
const noteQuote = "Feltnotatet beskriver køen ved vestinngangen.";
const articleQuote = "Artikkelen dokumenterer at forhåndssalget økte.";
const semantic_context = { entities: [], concepts: [], source_claims: [noteQuote, articleQuote].map(text => ({ text })), relations: [] };
const valid = {
  insight: "Oppgangen i forhåndssalget var forenlig med at køen fortsatt samlet seg ved vestinngangen.",
  type: "pattern",
  abstraction: "Godt digitalt salg og lokal kø er ulike mål på tilgjengelighet.",
  evidence: [noteQuote, articleQuote].map(quote => ({ quote, role: "supports" })),
  why_it_matters: "Vurder inngangen og billettsalget hver for seg.",
  confidence: "medium",
  uncertainty: "Ingen av kildene viser om forhåndssalget påvirket køen.",
  causal_status: "not_causal"
};

async function exercise(candidates, body = { source_pair, semantic_context }) {
  const { createSemanticModelHandler } = await import("../server/ahaSemanticModelEndpoint.js");
  const requests = [];
  const handler = createSemanticModelHandler({ model: "test-model", hasOpenAIKey: true,
    openai: { responses: { create: async request => {
      requests.push(request);
      const candidate = candidates[Math.min(requests.length - 1, candidates.length - 1)];
      return { output_parsed: { schema: "aha_insight_synthesis_output_v2", candidates: candidate ? [candidate] : [] } };
    } } }
  });
  const reply = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(data) { this.body = data; } };
  await handler({ body: { format: "aha_insight_synthesis_output_v2", ...body } }, reply);
  return { ...reply, requests };
}

test("accepted pair keeps model inputs separate and returns server-attributed evidence", async () => {
  const r = await exercise([valid]);
  assert.equal(r.statusCode, 200, JSON.stringify(r.body));
  assert.equal(r.body.validation_status, "passed", JSON.stringify(r.body));
  assert.deepEqual(JSON.parse(r.requests[0].input[1].content).source_pair, source_pair);
  assert.equal(JSON.parse(r.requests[0].input[1].content).source_text, undefined);
  assert.deepEqual(r.body.evidence_sources, [["note", "article"]]);
  assert.equal(r.body.policy.persistent_write, false);
  assert.equal(r.body.policy.canonical_write, false);
  assert.doesNotMatch(JSON.stringify(r.body), /De fleste i køen manglet billett/);
});

test("rejects two passages from the note despite both being exact and relevant", async () => {
  const r = await exercise([{ ...valid, evidence: [valid.evidence[0], { quote: "De fleste i køen manglet billett.", role: "supports" }] }]);
  assert.equal(r.body.validation_status, "blocked");
  assert.deepEqual(r.body.synthesis.candidates, []);
  assert.ok(r.body.validation_errors.includes("candidate:0:paired_support_missing:article"));
});

test("a real but irrelevant article quote triggers a retry; a corrected pair passes", async () => {
  const r = await exercise([{ ...valid, evidence: [valid.evidence[0], { quote: "Arrangøren malte inngangen blå.", role: "supports" }] }, valid]);
  assert.equal(r.body.validation_status, "passed");
  assert.equal(r.requests.length, 2);
  assert.match(r.requests[1].input[0].content, /NOTAT.*ARTIKKEL/i);
  assert.deepEqual(r.body.evidence_sources, [["note", "article"]]);
});

test("an article quote marked as a limitation is not positive support", async () => {
  const r = await exercise([{ ...valid, evidence: [valid.evidence[0], { ...valid.evidence[1], role: "limits" }] }]);
  assert.equal(r.body.validation_status, "blocked");
  assert.ok(r.body.validation_errors.includes("candidate:0:paired_support_missing:article"));
});

test("the same quote appearing in both sources is not distinguishable evidence", async () => {
  const r = await exercise([valid], { source_pair: { note, article: noteQuote + " " + article }, semantic_context });
  assert.equal(r.body.validation_status, "blocked");
  assert.ok(r.body.validation_errors.includes("candidate:0:evidence:0:paired_quote_ambiguous"));
});

test("a pair cannot be supplied together with legacy text", async () => {
  const r = await exercise([valid], { source_pair, semantic_context, text: note });
  assert.equal(r.statusCode, 400);
  assert.equal(r.requests.length, 0);
});

test("repeated or missing material is rejected before a model call", async () => {
  for (const invalid of [{ note, article: "" }, { note, article: note }, { note }]) {
    const r = await exercise([valid], { source_pair: invalid, semantic_context });
    assert.equal(r.statusCode, 400);
    assert.equal(r.requests.length, 0);
  }
});

test("honest empty output does not cause another model call", async () => {
  const r = await exercise([null]);
  assert.equal(r.body.validation_status, "passed");
  assert.deepEqual(r.body.synthesis.candidates, []);
  assert.deepEqual(r.body.evidence_sources, []);
  assert.equal(r.requests.length, 1);
});

test("a quote spanning the join of note and article is not in either source", async () => {
  const stitched = note + "\n\n" + articleQuote;
  const r = await exercise([{ ...valid, evidence: [valid.evidence[0], { quote: stitched, role: "supports" }] }]);
  assert.equal(r.body.validation_status, "blocked");
  assert.ok(r.body.validation_errors.includes("candidate:0:evidence:1:paired_quote_not_in_single_source"));
});

test("legacy single-source callers keep the same response shape", async () => {
  const r = await exercise([valid], { text: note + " " + article, semantic_context });
  assert.equal(r.body.validation_status, "passed");
  assert.equal(r.body.evidence_sources, undefined);
  assert.deepEqual(r.body.synthesis.candidates[0], valid);
});

test("paired input preserves the existing total source length ceiling", async () => {
  const { SYNTHESIS_MAX_SOURCE_CHARS } = await import("../server/ahaInsightSynthesisContractV2.js");
  const r = await exercise([valid], { source_pair: { note: "x".repeat(SYNTHESIS_MAX_SOURCE_CHARS), article }, semantic_context });
  assert.equal(r.statusCode, 400);
  assert.equal(r.body.error, "text_too_long");
  assert.equal(r.requests.length, 0);
});
