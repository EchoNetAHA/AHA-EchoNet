const assert = require("node:assert/strict");

async function run() {
  const { SYNTHESIS_OUTPUT_SCHEMA: schema, validateSynthesisPayload } =
    await import("../server/ahaInsightSynthesisContractV2.js");
  const { validateStabilitySynthesis, retryInstruction } =
    await import("../server/ahaInsightSynthesisStabilityV2.js");

  const bakery = "Bakeriet åpner klokken seks og selger rugbrød.";
  const library = "Biblioteket låner ut sykler i helgene.";
  const exam = "Digitale eksamener ble foretrukket av deltakerne i forsøket.";
  const oral = "Muntlige prøver ble valgt til oppfølging i mindre grupper.";
  const unrelated = {
    insight: "Undervisere foretrekker digitale eksamener fremfor muntlige prøver.",
    type: "pattern",
    abstraction: "Eksamensform og undervisernes preferanser.",
    evidence: [{ quote: bakery, role: "supports" }, { quote: library, role: "supports" }],
    why_it_matters: "Det er relevant for eksamensplanlegging.",
    confidence: "medium",
    uncertainty: "Mønsteret gjelder bare biblioteket.",
    causal_status: "not_causal"
  };
  const wrap = candidate => ({ schema, candidates: [candidate] });
  const raw = wrap(unrelated);
  const unrelatedSource = [bakery, library].join(" ");
  assert.equal(validateSynthesisPayload(raw, unrelatedSource).ok, true, "Both quotes really exist");
  const rejection = "candidate:0:source_support_semantically_disconnected";
  assert.deepEqual(validateStabilitySynthesis(raw, unrelatedSource), { ok: false, errors: [rejection] });

  const grounded = wrap({
    ...unrelated,
    insight: "Digitale eksamener og muntlige prøver hadde ulike roller i forsøket.",
    abstraction: "Skille mellom eksamensformat og oppfølging.",
    evidence: [{ quote: exam, role: "supports" }, { quote: oral, role: "supports" }],
    uncertainty: "Dette beskriver bare forsøket."
  });
  const source = [exam, oral].join(" ");
  assert.equal(validateSynthesisPayload(grounded, source).ok, true);
  assert.equal(validateStabilitySynthesis(grounded, source).ok, true);

  const limitsOnly = wrap({
    ...grounded.candidates[0],
    evidence: [{ quote: bakery, role: "supports" }, { quote: oral, role: "limits" }]
  });
  assert.deepEqual(validateStabilitySynthesis(limitsOnly, bakery + " " + oral).errors, [rejection]);
  assert.match(retryInstruction([rejection]), /DIRECTLY SUPPORT/i);
  const { createInsightSynthesisHandlerV2 } = await import("../server/ahaInsightSynthesisEndpointV2.js");
  const requests = [];
  const handler = createInsightSynthesisHandlerV2({
    model: "gpt-test", hasOpenAIKey: true,
    openai: { responses: { create: async request => {
      requests.push(request);
      return { output_parsed: requests.length === 1 ? raw : grounded };
    } } }
  });
  const reply = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
  await handler({ body: {
    text: [bakery, library, exam, oral].join(" "),
    semantic_context: { entities: [], concepts: [], source_claims: [exam, oral].map(text => ({ text })), relations: [] }
  } }, reply);
  assert.equal(reply.statusCode, 200, JSON.stringify(reply.body));
  assert.equal(requests.length, 2, "Rejected result went through existing retry");
  assert.match(requests[1].input[0].content, /DIRECTLY SUPPORT/i);
  assert.deepEqual(reply.body.synthesis, grounded);
  assert.equal(reply.body.policy.canonical_write, false);
  assert.equal(reply.body.policy.persistent_write, false);
  console.log("AHA synthesis evidence relevance passed");
}

run().catch(error => { console.error(error); process.exitCode = 1; });
