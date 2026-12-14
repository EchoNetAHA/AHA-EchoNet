import test from "node:test";
import assert from "node:assert/strict";
import {segmentAnswer,checkSegmentAudit,auditSegmentedAnswer} from "./segment-audit.mjs";
const input={question:"Hva bør avklares?",sources:[{id:"A",text:"Bussen har planlagt avgang klokken åtte."},{id:"B",text:"Møtet starter klokken halv ni."}]};
const answer="Det er tretti minutter mellom planlagt avgang og møtestart. Reisetiden må avklares.";
const rows=segmentAnswer(answer).map(s=>({answer_id:s.id,kind:"inference",verdict:"supported",excerpt_ids:["A1","B1"],reason:"Støttet av planlagte tider og manglende reisetid."}));
const audit={verdict:"accept",question_fit:"yes",scope_supported:"yes",consistent:"yes",material_claims_covered:"yes",useful:"yes",segments:rows,reason:"Relevant og avgrenset."};
const check=a=>checkSegmentAudit({input,answer,audit:a});
test("stable answer IDs point to literal answer segments and preserve original text",()=>{
 const seg=segmentAnswer(answer);assert.equal(seg.length,2);
 assert.ok(seg.every(s=>answer.slice(s.start,s.end)===s.text));
 const r=check(audit);assert.equal(r.status,"candidate");assert.equal(r.answer,answer);
 assert.deepEqual(r.coverage,{reviewed:2,total:2});
});
test("missing answer unit fails even if reviewer claims complete coverage",()=>{
 assert.equal(check({...audit,segments:rows.slice(0,1)}).reason,"incomplete_segment_coverage");
});
test("duplicated or fabricated answer IDs cannot cover missing units",()=>{
 assert.equal(check({...audit,segments:[rows[0],rows[0]]}).reason,"invalid_segment_mapping");
 assert.equal(check({...audit,segments:[rows[0],{...rows[1],answer_id:"S99"}]}).reason,"invalid_segment_mapping");
});
test("source ID shorthand or invented references fail closed",()=>{
 assert.equal(check({...audit,segments:[{...rows[0],excerpt_ids:["A","B"]},rows[1]]}).reason,"unknown_excerpt");
});
test("unsupported numerical claim prevents approval despite other supported statements",()=>{
 assert.equal(check({...audit,segments:[rows[0],{...rows[1],verdict:"unsupported"}]}).reason,"semantic_segment_rejection");
});
test("nonclaim cannot be supported or carry invented evidence",()=>{
 assert.equal(check({...audit,segments:[rows[0],{...rows[1],kind:"nonclaim"}]}).reason,"invalid_nonclaim");
});
test("missing evidence and one-source answers are blocked",()=>{
 assert.equal(check({...audit,segments:[{...rows[0],excerpt_ids:[]},rows[1]]}).reason,"missing_segment_evidence");
 assert.equal(check({...audit,segments:rows.map(r=>({...r,excerpt_ids:["A1"]}))}).reason,"missing_second_source");
});
test("one model audit uses fixed answer units, no model transcription needed",async()=>{
 const requests=[];
 const r=await auditSegmentedAnswer({input,answer,model:"test",client:{responses:{create:async req=>{requests.push(req);return {status:"completed",output_text:JSON.stringify(audit)};}}}});
 assert.equal(r.status,"candidate");assert.equal(requests.length,1);assert.equal(requests[0].store,false);
 assert.deepEqual(JSON.parse(requests[0].input[1].content).answer_segments,segmentAnswer(answer));
});

test("archived P13 dimensional error remains visible in complete coverage",async()=>{
 const {readFile}=await import("node:fs/promises");
 const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),"utf8"));
 const corpus=await read("./calibration-public.json");
 const archive=await read("./results/hosted-calibration-remaining-ten.json");
 const input=corpus.find(c=>c.id==="P13");
 const answer=archive.rows.find(r=>r.id==="P13").result.baseline;
 const segments=segmentAnswer(answer);
 const wrong=segments.find(s=>s.text.includes("mindre enn en direkte 1:1"));
 assert.ok(wrong,"Original material error must remain in the segmented answer");
 const mapped=segments.map(s=>({answer_id:s.id,kind:"inference",verdict:s.id===wrong.id?"unsupported":"supported",excerpt_ids:["A2","B1"],reason:"Synthetic regression fixture, not a real semantic verdict."}));
 const rejected=checkSegmentAudit({input,answer,audit:{...audit,segments:mapped}});
 assert.equal(rejected.reason,"semantic_segment_rejection");
 assert.equal(rejected.segments.find(r=>r.answer_id===wrong.id).segment.text,wrong.text);
 assert.equal(checkSegmentAudit({input,answer,audit:{...audit,segments:mapped.filter(r=>r.answer_id!==wrong.id)}}).reason,"incomplete_segment_coverage");
});
