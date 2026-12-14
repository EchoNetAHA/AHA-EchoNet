import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {heatCase} from "../experiments/insight-reasoning/public-heat-case.mjs";
import {runScheduledCognitiveRound,safeScheduleError} from "../experiments/insight-reasoning/run-scheduled-cognitive-round.mjs";
const start=1_800_000_000_000;
async function fixture(t){
 const directory=await mkdtemp(join(tmpdir(),"aha-scheduled-"));
 t.after(()=>rm(directory,{recursive:true,force:true}));
 const envelope={schema:"aha_cognitive_schedule_input_v1",generated_at:start,snapshot:{documents:structuredClone(heatCase.documents),graph:{nodes:[],edges:[]},completeSnapshot:true,completeGraph:true}};
 const run=(options={})=>runScheduledCognitiveRound({directory,readEnvelope:async()=>structuredClone(envelope),clock:()=>start,...options});
 const state=async()=>JSON.parse(await readFile(join(directory,"cognitive.json"),"utf8"));
 return {directory,envelope,run,state};
}
test("scheduled rounds reuse the real worker and do not duplicate discoveries",async t=>{
 const f=await fixture(t),a=await f.run(),b=await f.run({clock:()=>start+30*60_000});
 assert.equal(a.roundStatus,"completed");assert.equal(a.added.associations,1);
 assert.equal(b.added.associations,0);assert.equal(b.revision,2);assert.equal(b.modelCalls,0);
 assert.equal((await f.state()).state.associations.rows.length,1);
 assert.ok(!JSON.stringify(a).includes(heatCase.documents[0].text));
});
test("stale, future and malformed inputs cannot replace the prior checkpoint",async t=>{
 const f=await fixture(t);await f.run();
 await assert.rejects(()=>f.run({clock:()=>start+46*60_000}),/schedule_snapshot_not_fresh/);
 f.envelope.generated_at=start+1;
 await assert.rejects(()=>f.run(),/schedule_snapshot_not_fresh/);
 f.envelope.generated_at=start;f.envelope.snapshot.completeSnapshot=false;
 await assert.rejects(()=>f.run(),/complete_public_snapshot_required/);
 assert.equal((await f.state()).revision,1);
});
test("schedule envelope changes during a round fail closed",async t=>{
 const f=await fixture(t);await f.run();let reads=0;
 await assert.rejects(()=>f.run({readEnvelope:async()=>{
  const e=structuredClone(f.envelope);
  if(++reads===2)e.generated_at--;
  return e;
 }}),/schedule_envelope_changed/);
 assert.equal((await f.state()).revision,1);
});
test("overlap and missing input fail without exposing internal error details",async t=>{
 const f=await fixture(t);await f.run();
 await writeFile(join(f.directory,"cognitive.lock"),"operator",{flag:"wx"});
 await assert.rejects(()=>f.run(),e=>safeScheduleError(e)==="worker_locked");
 await rm(join(f.directory,"cognitive.lock"));
 await assert.rejects(()=>f.run({readEnvelope:async()=>{const e=Error("private path");e.code="ENOENT";throw e;}}),e=>safeScheduleError(e)==="required_input_unavailable");
 assert.equal(safeScheduleError(Error("private source text")),"cognitive_round_failed");
 assert.equal((await f.state()).revision,1);
});
