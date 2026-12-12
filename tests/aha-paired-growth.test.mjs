import test from "node:test";
import assert from "node:assert/strict";
import {createSemanticModelHandler} from "../server/ahaSemanticModelEndpoint.js";

const format = "aha_insight_synthesis_output_v2";
async function evaluate(note, article) {
  let calls = 0;
  const handler = createSemanticModelHandler({
    model:"fixture", hasOpenAIKey:true,
    openai:{responses:{async create() {
      calls++;
      return {output_parsed:{schema:format, candidates:[]}};
    }}}
  });
  const body = {
    format, source_pair:{note, article},
    semantic_context:{entities:[], concepts:[], relations:[], source_claims:[{text:note},{text:article}]},
    context:{cost_control:{schema:"aha_insight_synthesis_cost_control_v1", mode:"live_smoke",
      budget_id:"aha-paired-pilot", synthesis_validation_attempt_limit:1}}
  };
  let result;
  await handler({body}, {status(code){assert.equal(code,200); return this;}, json(value){result=value;}});
  assert.equal(result.cost_control.model_call_count, calls);
  assert.equal(result.policy.persistent_write, false);
  return result;
}

const north = "Nord filial registrerte 100 utlån i 2024 og 120 i 2025.";
const south = "Sør filial registrerte 20 utlån i 2024 og 30 i 2025.";
for (const [note,article,absolute,relative] of [
  [north,south,"Nord filial","Sør filial"],
  [south,north,"Nord filial","Sør filial"],
  ["Vest verksted registrerte 40 reparasjoner i 2022 og 60 reparasjoner i 2023.",
   "Øst verksted registrerte 200 reparasjoner i 2022 og 240 i 2023.","Øst verksted","Vest verksted"]
]) test("derive a growth contrast from both quoted records: "+note, async()=>{
  const result = await evaluate(note,article);
  const [candidate] = result.synthesis.candidates;
  assert.ok(candidate);
  assert.ok(candidate.insight.includes(absolute+" hadde størst økning"));
  assert.ok(candidate.insight.includes(relative+" hadde størst prosentvis vekst (50 % mot 20 %)"));
  assert.deepEqual(candidate.evidence.map(item=>item.quote),[note,article]);
  assert.deepEqual(result.evidence_sources,[["note","article"]]);
  assert.equal(result.cost_control.model_call_count,0);
  assert.equal(result.model,null);
  assert.equal(result.synthesis_attempts,0);
});

test("incomparable or ambiguous records stay on the ordinary synthesis path",async()=>{
  for (const article of [
    "Ifølge Nord filial registrerte 20 utlån i 2024 og 30 i 2025.",
    south.replace("Sør","Nord"), south.replace("utlån","besøk"), south.replace("2024","2023"),
    south.replace("20 utlån","0 utlån"), south.replace("30 i","24 i"),
    south.replace("30 i","19 i"), south.replace("30 i","50 i"),
    south.replace("30 i","30 besøk i"), south+" Rettelse: Tallet var 21.",
    south.replace("registrerte","registrerte trolig"), south.replace("utlån","utlån per uke")
  ]) {
    const result = await evaluate(north,article);
    assert.equal(result.cost_control.model_call_count,1,article);
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});
