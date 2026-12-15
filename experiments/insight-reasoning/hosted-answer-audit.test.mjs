import test from "node:test";
import assert from "node:assert/strict";
import {parseAuditReply,runFrozenAnswer} from "./hosted-answer-audit.mjs";
const input={id:"test",question:"Hva viser tidspunktene?",sources:[{id:"A",text:"Bussen går klokken åtte."},{id:"B",text:"Møtet starter klokken halv ni."}]};
const answer="Det er tretti minutter mellom avgang og møtestart.";
const audit={verdict:"accept",question_fit:"yes",scope_supported:"yes",consistent:"yes",material_claims_covered:"yes",useful:"yes",reason:"Begge tidspunktene støtter slutningen.",claims:[{answer_span:answer,kind:"inference",verdict:"supported",excerpt_ids:["A1","B1"],reason:"Tidsforskjell."}]};
const response=reply=>({ok:true,status:200,json:async()=>({ok:true,model:"gpt-4.1-mini-2025-04-14",reply})});
test("frozen answer remains unchanged and only one hosted call is made",async()=>{
 const requests=[];
 const r=await runFrozenAnswer({input,answer,fetcher:async(url,opts)=>{requests.push(JSON.parse(opts.body));return response(JSON.stringify(audit));}});
 assert.equal(r.status,"completed");assert.equal(r.result.status,"candidate");assert.equal(r.result.answer,answer);
 assert.equal(requests.length,1);assert.equal(requests[0].memory_context,null);
 assert.ok(requests[0].message.includes(answer));
});
test("only full JSON or a single JSON fence is allowed",()=>{
 assert.deepEqual(parseAuditReply(JSON.stringify(audit)),audit);
 assert.deepEqual(parseAuditReply("\x60\x60\x60json\n"+JSON.stringify(audit)+"\n\x60\x60\x60"),audit);
 assert.throws(()=>parseAuditReply("Here is my audit: "+JSON.stringify(audit)));
});
test("bad model or malformed audit is not a valid candidate",async()=>{
 const r=await runFrozenAnswer({input,answer,fetcher:async()=>response("not JSON")});
 assert.equal(r.status,"experiment_error");assert.equal(r.trace.length,1);
 const b=await runFrozenAnswer({input,answer,fetcher:async()=>({ok:true,status:200,json:async()=>({ok:true,model:"different",reply:JSON.stringify(audit)})})});
 assert.equal(b.error,"audit_model_mismatch");assert.equal(b.trace.length,1);
});

test("hosted segment audit checks every fixed answer unit with one request",async()=>{
 const requests=[];
 const segmentedAudit={verdict:"accept",question_fit:"yes",scope_supported:"yes",consistent:"yes",material_claims_covered:"yes",useful:"yes",reason:"Begge kilder er nødvendige.",segments:[{answer_id:"S1",kind:"inference",verdict:"supported",excerpt_ids:["A1","B1"],reason:"Tidsforskjell."}]};
 const r=await runFrozenAnswer({input,answer,segmented:true,fetcher:async(url,opts)=>{requests.push(JSON.parse(opts.body));return response(JSON.stringify(segmentedAudit));}});
 assert.equal(r.status,"completed");assert.equal(r.variant,"segment-audit-v1");assert.equal(r.result.status,"candidate");assert.equal(r.result.answer,answer);
 assert.deepEqual(r.result.coverage,{reviewed:1,total:1});
 assert.equal(requests.length,1);assert.match(requests[0].message,/answer_segments/);assert.match(requests[0].message,/S1/);
 assert.equal(r.trace[0].stage,"segment_audit");
});
test("hosted segment audit cannot approve omitted answer units",async()=>{
 const segmentedAudit={verdict:"accept",question_fit:"yes",scope_supported:"yes",consistent:"yes",material_claims_covered:"yes",useful:"yes",reason:"Alt kontrollert.",segments:[]};
 const r=await runFrozenAnswer({input,answer,segmented:true,fetcher:async()=>response(JSON.stringify(segmentedAudit))});
 assert.equal(r.status,"completed");assert.equal(r.result.reason,"incomplete_segment_coverage");assert.equal(r.trace.length,1);
});
