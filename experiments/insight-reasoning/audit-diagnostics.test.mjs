import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {segmentAnswer} from "./segment-audit.mjs";
import {evaluateKnownDefects,knownDefects} from "./audit-diagnostics.mjs";
const archive=JSON.parse(await readFile(new URL("./results/hosted-calibration-remaining-ten.json",import.meta.url),"utf8"));
const make=(verdict,status)=>({rows:knownDefects.map(d=>{
 const answer=archive.rows.find(r=>r.id===d.id).result.baseline;
 const segment=segmentAnswer(answer).find(s=>s.text.includes(d.anchor));
 return {id:d.id,status:"completed",result:{status,segments:[{answer_id:segment.id,segment,verdict}]}};
})});
test("localizes known archived defects and distinguishes flagged from falsely accepted",()=>{
 const a=evaluateKnownDefects({report:make("unsupported","blocked"),archives:[archive]});
 assert.equal(a.totals.flagged,2);
 const b=evaluateKnownDefects({report:make("supported","candidate"),archives:[archive]});
 assert.equal(b.totals.false_acceptance,2);
});
test("blocking elsewhere does not count as detecting the error",()=>{
 const a=evaluateKnownDefects({report:make("supported","blocked"),archives:[archive]});
 assert.equal(a.totals.missed_in_blocked_answer,2);
 const report=make("supported","blocked");report.rows[0].result.segments=[];
 assert.equal(evaluateKnownDefects({report,archives:[archive]}).totals.unresolved,1);
});
