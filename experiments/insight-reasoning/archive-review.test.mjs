import test from "node:test";
import assert from "node:assert/strict";
import {prepareArchivedReview} from "./archive-review.mjs";
import {readFile} from "node:fs/promises";
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),"utf8"));
const secret="test-coordinator-key-not-for-real-reviews";
test("all actual archived batches produce separately blinded reviewer sheets",async()=>{
 for(const [file,corpusFile,count] of [["hosted-calibration-six.json","calibration-public.json",6],["hosted-calibration-remaining-ten.json","calibration-public.json",10],["hosted-scope-audit-five.json","calibration-public.json",5],["hosted-transfer-six.json","development-transfer-public.json",6]]){
  const report=await read("./results/"+file),corpus=await read("./"+corpusFile);
  const p=prepareArchivedReview(report,corpus,secret);
  assert.equal(p.sheet.length,count);assert.equal(p.coordinator.errors.length,0);
  assert.ok(p.sheet.every(row=>row.answers.length===2&&row.answers.every(a=>typeof a.text==="string")));
  assert.ok(p.sheet.every(row=>!Object.hasOwn(row,"machine_status")&&!Object.hasOwn(row,"review")));
  assert.equal(p.coordinator.run_id,report.run_id);
 }
});
test("negative answer disposition is independent of candidate status",async()=>{
 const report=await read("./results/hosted-transfer-six.json"),corpus=await read("./development-transfer-public.json");
 const p=prepareArchivedReview(report,corpus,secret);
 const d04=p.sheet.find(r=>r.id==="D04");
 assert.match(d04.instructions,/uavhengig/);
 assert.equal(p.coordinator.machine_status.find(r=>r.id==="D04").status,"candidate");
 assert.ok(d04.answers.every(a=>!Object.hasOwn(a,"status")));
});
test("invalid model identity cannot enter a comparison",async()=>{
 const report=await read("./results/hosted-transfer-six.json"),corpus=await read("./development-transfer-public.json");
 report.rows[0].trace[0].model="unknown";
 assert.throws(()=>prepareArchivedReview(report,corpus,secret),/unconfirmed_model_identity/);
});
test("incomplete results stay visible as missing rather than useful abstentions",async()=>{
 const report=await read("./results/hosted-transfer-six.json"),corpus=await read("./development-transfer-public.json");
 report.rows[0].status="experiment_error";
 const p=prepareArchivedReview(report,corpus,secret);
 assert.equal(p.sheet.length,5);assert.deepEqual(p.coordinator.errors,["D01"]);
});
