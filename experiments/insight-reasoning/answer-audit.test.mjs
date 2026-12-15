import test from "node:test";
import assert from "node:assert/strict";
import {auditExistingAnswer,checkAnswerAudit,excerptsForAudit} from "./answer-audit.mjs";
const input={question:"Hva bør planleggeren avklare?",sources:[{id:"A",text:"Bussen har planlagt avgang klokken åtte."},{id:"B",text:"Møtet starter klokken halv ni."}]};
const answer="Det er tretti minutter mellom avgang og møtestart. Reisetiden må undersøkes før vi konkluderer om ankomst.";
const audit={verdict:"accept",question_fit:"yes",scope_supported:"yes",consistent:"yes",material_claims_covered:"yes",useful:"yes",reason:"Planlagt tid er skilt fra faktisk ankomst.",claims:[{answer_span:"Det er tretti minutter mellom avgang og møtestart.",kind:"inference",verdict:"supported",excerpt_ids:["A1","B1"],reason:"Forskjell i planlagte tidspunkt."},{answer_span:"Reisetiden må undersøkes før vi konkluderer om ankomst.",kind:"limitation",verdict:"supported",excerpt_ids:["A1","B1"],reason:"Ingen av utdragene oppgir reisetid."}]};
const evaluate=a=>checkAnswerAudit({input,answer,audit:a});
test("answer-first keeps the full original response with exact evidence references",()=>{
 const r=evaluate(audit);assert.equal(r.status,"candidate");assert.equal(r.answer,answer);
 assert.equal(r.claims[0].evidence[0].text,input.sources[0].text);
 assert.equal(r.claims[1].evidence[1].text,input.sources[1].text);
});
test("explicit unsupported material claim overrides accepting summary",()=>{
 const a=structuredClone(audit);a.claims[0].verdict="unsupported";assert.equal(evaluate(a).reason,"semantic_audit_rejected");
 assert.equal(evaluate({...audit,material_claims_covered:"no"}).status,"blocked");
});
test("reject fabricated answer spans and source IDs",()=>{
 const a=structuredClone(audit);a.claims[0].answer_span="Bussen kommer alltid presis.";assert.equal(evaluate(a).reason,"invalid_claim_mapping");
 const b=structuredClone(audit);b.claims[0].excerpt_ids=["A999"];assert.equal(evaluate(b).reason,"unknown_excerpt");
});
test("no evidence or only one source cannot receive approval",()=>{
 const a=structuredClone(audit);a.claims[0].excerpt_ids=[];assert.equal(evaluate(a).reason,"missing_claim_evidence");
 const b=structuredClone(audit);for(const c of b.claims)c.excerpt_ids=["A1"];assert.equal(evaluate(b).reason,"missing_second_source");
});
test("duplicate answer mapping or duplicate excerpt is rejected",()=>{
 const a=structuredClone(audit);a.claims.push(a.claims[0]);assert.equal(evaluate(a).reason,"invalid_claim_mapping");
 const b=structuredClone(audit);b.claims[0].excerpt_ids=["A1","A1"];assert.equal(evaluate(b).reason,"invalid_claim_mapping");
});
test("one audit request preserves answer and uses public source data",async()=>{
 const requests=[];
 const client={responses:{create:async r=>{requests.push(r);return {status:"completed",output_text:JSON.stringify(audit)};}}};
 const r=await auditExistingAnswer({client,model:"test-model",input,answer});
 assert.equal(r.status,"candidate");assert.equal(requests.length,1);assert.equal(requests[0].store,false);
 assert.deepEqual(JSON.parse(requests[0].input[1].content).excerpts,excerptsForAudit(input));
 assert.equal(JSON.parse(requests[0].input[1].content).answer,answer);
});
test("provider failure never turns into a candidate",async()=>{
 const client={responses:{create:async()=>{throw Error("provider failed")}}};
 await assert.rejects(auditExistingAnswer({client,model:"test-model",input,answer}),/provider failed/);
});
