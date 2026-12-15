import test from "node:test";
import assert from "node:assert/strict";
import {runComparison,validateCase,checkCandidate} from "./core.mjs";
const input={question:"Hva betyr dette for levering?",sources:[{id:"A",text:"Leveransen er planlagt klokken 08:00."},{id:"B",text:"Porten åpner klokken 09:00."}]};
const candidate={status:"insight",claim:"Planlagt levering ligger én time før portåpning.",epistemic:"inference",evidence:[{source_id:"A",quote:input.sources[0].text,premise:"Planlagt levering 08:00"},{source_id:"B",quote:input.sources[1].text,premise:"Porten åpner 09:00"}],rationale:"09:00 minus 08:00 er 60 minutter.",limitation:"Faktisk leveringstid er ukjent.",next_check:"Avklar mottak før portåpning."};
const baseline={answer:"Leveringen er planlagt før porten åpner."};
function fixture(...answers){const requests=[];return {requests,client:{responses:{create:async request=>{requests.push(request);return {status:"completed",output_text:JSON.stringify(answers.shift())};}}}};}
test("model-first experiment, source-bound, same input in both arms",async()=>{
 const {client,requests}=fixture(baseline,candidate,{verdict:"accept",reason:"Both sources support the planned gap."});
 const r=await runComparison({client,model:"test-model",input});
 assert.equal(r.status,"candidate");assert.equal(r.calls,3);assert.equal(requests.length,3);
 assert.deepEqual(JSON.parse(requests[0].input[1].content),JSON.parse(requests[1].input[1].content));
 assert.ok(requests.every(r=>r.store===false&&r.model==="test-model"));
});
test("fabricated or wrongly attributed quote cannot reach review",async()=>{
 const invalid={...candidate,evidence:[{...candidate.evidence[0],source_id:"B"},candidate.evidence[1]]};
 const {client,requests}=fixture(baseline,invalid);
 const r=await runComparison({client,model:"test-model",input});
 assert.equal(r.status,"blocked");assert.equal(r.reason,"invalid_quote");assert.equal(requests.length,2);
});
test("one source is insufficient",()=>{
 assert.equal(checkCandidate({...candidate,evidence:[candidate.evidence[0],candidate.evidence[0]]},validateCase(input)),"missing_second_source");
});
test("review rejection never returns the rejected candidate",async()=>{
 const {client}=fixture(baseline,candidate,{verdict:"reject",reason:"Unsupported assumption."});
 const r=await runComparison({client,model:"test-model",input});
 assert.equal(r.status,"blocked");assert.equal(r.candidate,undefined);
});
test("abstention is a successful research outcome",async()=>{
 const {client,requests}=fixture(baseline,{status:"abstain",claim:"",epistemic:"none",evidence:[],rationale:"",limitation:"Ingen ny sammenheng.",next_check:""});
 const r=await runComparison({client,model:"test-model",input});
 assert.equal(r.status,"abstained");assert.equal(requests.length,2);
});
test("reject duplicate sources before any model call",async()=>{
 const {client,requests}=fixture();
 await assert.rejects(runComparison({client,model:"test-model",input:{...input,sources:[input.sources[0],{id:"B",text:input.sources[0].text}]}}),/invalid_case/);
 assert.equal(requests.length,0);
});
test("provider failure is not a fabricated answer",async()=>{
 const client={responses:{create:async()=>{throw new Error("provider unavailable");}}};
 await assert.rejects(runComparison({client,model:"test-model",input}),/provider unavailable/);
});

test("grounded refusal is reviewed and cannot be returned as an insight",async()=>{
 const refusal={...candidate,status:"abstain",epistemic:"none",claim:"",rationale:"Materialet angir tider, ikke faktisk levering.",limitation:"Ingen observasjon av faktisk levering."};
 const {client,requests}=fixture(baseline,refusal,{verdict:"accept",reason:"Correct limitation."});
 const r=await runComparison({client,model:"test-model",input});
 assert.equal(r.status,"abstained");assert.equal(r.candidate,undefined);
 assert.equal(r.refusal.evidence.length,2);assert.match(r.reason,/Materialet/);
 assert.equal(requests.length,3);
});
test("grounded refusal cannot use invented or one-sided evidence",()=>{
 const refusal={...candidate,status:"abstain",epistemic:"none",claim:""};
 assert.equal(checkCandidate({...refusal,evidence:[{...candidate.evidence[0],quote:"Invented sentence"},candidate.evidence[1]]},validateCase(input)),"invalid_quote");
 assert.equal(checkCandidate({...refusal,evidence:[candidate.evidence[0],candidate.evidence[0]]},validateCase(input)),"missing_second_source");
 assert.equal(checkCandidate({...refusal,claim:"Unsupported conclusion"},validateCase(input)),"invalid_abstention");
});
test("review can reject an unjustified refusal",async()=>{
 const refusal={...candidate,status:"abstain",epistemic:"none",claim:""};
 const {client}=fixture(baseline,refusal,{verdict:"reject",reason:"A useful relation was missed."});
 const r=await runComparison({client,model:"test-model",input});
 assert.equal(r.status,"blocked");assert.equal(r.refusal,undefined);
});

const audit={verdict:"accept",reason:"All checks satisfied.",question_fit:"yes",scope_supported:"yes",consistent:"yes",evidence_sufficient:"yes",useful:"yes"};
test("scope audit accepts only when each criterion passes",async()=>{
 const {client,requests}=fixture(baseline,candidate,audit);
 const r=await runComparison({client,model:"test-model",input,scopeAudit:true});
 assert.equal(r.status,"candidate");assert.equal(requests.length,3);
});
test("scope audit rejects inconsistent verdict and reviews one independent revision",async()=>{
 const rejected={...audit,scope_supported:"no",reason:"Claim exceeds the studied scope."};
 const revised={...candidate,claim:"Planlagt levering, ikke observert levering, ligger én time før portåpning."};
 const {client,requests}=fixture(baseline,candidate,rejected,revised,audit);
 const r=await runComparison({client,model:"test-model",input,scopeAudit:true,includeResearchTrace:true});
 assert.equal(r.status,"candidate");assert.deepEqual(r.candidate,revised);
 assert.equal(requests.length,5);assert.equal(r.calls,5);
 assert.equal(r.research_trace.attempts.length,2);
 assert.equal(JSON.parse(requests[3].input[1].content).feedback.scope_supported,"no");
 assert.equal(requests[4].text.format.name,"aha_scope_review");
});
test("scope audit never publishes a twice rejected candidate",async()=>{
 const rejected={...audit,question_fit:"no"};
 const {client,requests}=fixture(baseline,candidate,rejected,candidate,rejected);
 const r=await runComparison({client,model:"test-model",input,scopeAudit:true});
 assert.equal(r.status,"blocked");assert.equal(r.candidate,undefined);assert.equal(requests.length,5);
});
test("scope revision must still pass exact evidence validation",async()=>{
 const {client,requests}=fixture(baseline,candidate,{...audit,consistent:"no"},{...candidate,evidence:[{...candidate.evidence[0],quote:"Fabricated evidence"},candidate.evidence[1]]});
 const r=await runComparison({client,model:"test-model",input,scopeAudit:true});
 assert.equal(r.status,"blocked");assert.equal(r.reason,"invalid_quote");assert.equal(requests.length,4);
});
test("scope audit checks even a minimal refusal for missed valid synthesis",async()=>{
 const refusal={status:"abstain",epistemic:"none",claim:"",evidence:[],rationale:"",limitation:"Ingen sammenheng.",next_check:""};
 const {client,requests}=fixture(baseline,refusal,{...audit,useful:"no"},candidate,audit);
 const r=await runComparison({client,model:"test-model",input,scopeAudit:true});
 assert.equal(r.status,"candidate");assert.equal(requests.length,5);
});
test("missing scope criterion cannot be accepted",async()=>{
 const {client}=fixture(baseline,candidate,{verdict:"accept",reason:"Looks fine"});
 await assert.rejects(runComparison({client,model:"test-model",input,scopeAudit:true}),/invalid_scope_review/);
});
