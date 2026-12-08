import assert from "node:assert/strict";
import {test} from "node:test";
import {createSemanticModelHandler} from "../server/ahaSemanticModelEndpoint.js";
import {proseCapacityCases,proseParaphraseCases} from "../scripts/aha-prose-capacity-fixtures.mjs";

const format="aha_capacity_decision_pilot_v1";
const [,note,article]=proseCapacityCases[0];
async function request(body,enabled=true) {
  let modelCalls=0;
  const handler=createSemanticModelHandler({enableCapacityDecisionPilot:enabled,hasOpenAIKey:false,
    openai:{responses:{create(){modelCalls++;throw new Error("unexpected provider call");}}}});
  const res={statusCode:200,status(code){this.statusCode=code;return this;},json(data){this.body=data;return this;}};
  await handler({body},res);
  assert.equal(modelCalls,0);
  return res;
}
const pair=(n,a)=>({format,source_pair:{note:n,article:a}});

test("the ordinary handler does not enable the room pilot or change default model behavior",async()=>{
  const disabled=await request(pair(note,article),false);
  assert.equal(disabled.statusCode,404);
  assert.equal(disabled.body.error,"capacity_decision_pilot_disabled");
  const ordinary=await request({format:"aha_insight_synthesis_output_v2",source_pair:{note,article}});
  assert.equal(ordinary.statusCode,503);
  assert.equal(ordinary.body.error,"missing_openai_api_key");
});

test("with both premises, changing either one reverses the result; no old candidate survives",async()=>{
  for (const [n,a,fits,needed,available] of [
    [note,article,true,18,20],
    [note,article.replace("20 sitteplasser","15 sitteplasser"),false,18,15],
    [note.replace("18","22"),article,false,22,20],
  ]) {
    const {statusCode,body}=await request(pair(n,a));
    assert.equal(statusCode,200);
    assert.equal(body.status,"derived");
    assert.deepEqual([body.decision.fits,body.decision.needed,body.decision.available],[fits,needed,available]);
    assert.deepEqual(body.decision.evidence,[{source:"note",quote:n},{source:"article",quote:a}]);
    assert.equal(body.policy.persistent_write,false);
    assert.equal(body.policy.canonical_write,false);
    assert.equal(body.policy.production_gate_authority,false);
    assert.equal(body.synthesis,undefined);
  }
});

test("with neither, one or a substitute source, emit a review only and no source text",async()=>{
  for (const [n,a,missing] of [
    ["","",["note","article"]],
    [note,"",["article"]],
    ["",article,["note"]],
    [note,"Til Tegneverkstedet 8. desember 2026 ligger sal A ved inngangen.",["article"]],
    ["Til Tegneverkstedet 8. desember 2026 er sal A reservert.",article,["note"]],
    [note,article+" Dette gjelder bare ansatte.",["article"]],
  ]) {
    const {statusCode,body}=await request(pair(n,a));
    assert.equal(statusCode,200);
    assert.equal(body.status,"needs_review");
    assert.deepEqual(body.unresolved,missing);
    assert.equal(body.policy.source_text_returned,false);
    assert.equal(body.decision,undefined);
    assert.equal(body.synthesis,undefined);
  }
});

test("all existing prose cases behave the same through the guarded entry point",async()=>{
  for(const [id,n,a,want] of [...proseCapacityCases,...proseParaphraseCases]){
    const {statusCode,body}=await request(pair(n,a));
    assert.equal(statusCode,200,id);
    const got=body.status==="derived"?(body.decision.fits?"fits":"too_small"):"review";
    assert.equal(got,want,id);
  }
});

test("invalid shape, non-strings, an oversized source or supplied stale output cannot fall through",async()=>{
  for(const body of [
    {format,source_pair:{article}},pair(42,article),pair("x".repeat(2001),article),
    {...pair(note,article),reviews:{note:{verdict:"no_effect"},article:{verdict:"no_effect"}}},
    {...pair(note,article),candidates:[{insight:"Sal A er alltid stor nok."}]},
  ]){
    const r=await request(body);
    assert.equal(r.statusCode,400);
    assert.equal(r.body.error,"invalid_capacity_decision_input");
    assert.equal(r.body.decision,undefined);
  }
});
