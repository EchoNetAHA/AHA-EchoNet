const test=require("node:test"),assert=require("node:assert/strict");
test("authored decisions are validated by canonical pipeline, not represented as live model results",async()=>{
  const {validateAuthoredDialecticalReference:run}=await import("../server/ahaDialecticalModelPilotV1.js");
  const r=run();
  assert.equal(r.rows.length,12);assert.equal(r.structurally_valid,12);
  assert.equal(r.contributions,6);assert.equal(r.suppressed,6);
  assert.equal(r.expected_labels_visible,true);assert.equal(r.independent_quality_verified,false);
  assert.equal(r.semantic_value_verified,false);assert.equal(r.external_model_calls,0);
  assert.equal(r.canonical_write,false);assert.equal(r.persistent_write,false);
  assert.ok(r.rows.every(x=>x.draft.author==="chatgpt_development_reference"&&x.draft.model_called===false));
  assert.ok(r.rows.filter(x=>x.draft.status==="draft_for_human_review").every(x=>
    x.draft.source_anchor.quote&&x.draft.alternative&&x.draft.preserved&&x.draft.changed&&x.draft.open_question&&x.draft.uncertainty));
});
