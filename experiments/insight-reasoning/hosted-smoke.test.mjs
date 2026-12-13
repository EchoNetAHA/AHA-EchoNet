import test from "node:test";
import assert from "node:assert/strict";
import {parseHosted,runHostedCase,sourceExcerpts} from "./hosted-smoke.mjs";
const input={id:"test",question:"Hva viser kildene?",sources:[{id:"A",text:"Bussen går klokken 08:00."},{id:"B",text:"Møtet begynner klokken 08:30."}]};
const answer=["STATUS: insight","EPISTEMIC: inference","CLAIM: Det er tretti minutter mellom planlagt avgang og møtestart.","QUOTE_A: A1","PREMISE_A: Avgang klokken åtte.","QUOTE_B: B1","PREMISE_B: Møtestart halv ni.","RATIONALE: Forskjellen er 30 minutter.","LIMITATION: Reisetiden er ukjent.","NEXT_CHECK: Undersøk reisetid."].join("\n");
const v2={ok:true,policy:{canonical_write:false,persistent_write:false},validation_status:"passed",synthesis:{candidates:[]},cost_control:{model_call_count:1}};
function fake(replies){
 const requests=[];
 const fetcher=async(url,options)=>{requests.push({url,body:JSON.parse(options.body)});const data=replies.shift();return {ok:data.ok===true,status:data.ok===true?200:503,json:async()=>data};};
 return {fetcher,requests};
}
const chat=reply=>({ok:true,model:"gpt-4.1-mini-2025-04-14",reply});
test("hosted textual format retains verbatim quotes",()=>{
 const r=parseHosted("aha_reasoning",answer,sourceExcerpts(input.sources));
 assert.equal(r.evidence[0].quote,input.sources[0].text);
 assert.throws(()=>parseHosted("aha_reasoning","free text"),/format/);
});
test("bounded hosted smoke uses no memory and keeps deployed V2 distinct",async()=>{
 const {fetcher,requests}=fake([chat("Baseline"),chat(answer),chat("VERDICT: accept\nREASON: Kildene støtter slutningen."),v2]);
 const r=await runHostedCase(input,{fetcher});
 assert.equal(r.status,"completed");assert.equal(r.result.status,"candidate");
 assert.equal(requests.length,4);assert.equal(r.deployed_v2.reported_calls,1);
 for(const req of requests.slice(0,3)){assert.equal(req.body.memory_context,null);assert.deepEqual(req.body.profile,{});}
 assert.equal(requests[3].body.context.cost_control.synthesis_validation_attempt_limit,1);
 assert.equal(requests[3].body.source_pair,undefined);
 assert.equal(requests[3].body.text,input.sources.map(x=>x.text).join("\n\n"));
 assert.equal(r.deployed_v2.mode,"single_document_not_paired");
});
test("provider or format failure stops without retries",async()=>{
 const {fetcher,requests}=fake([chat("Baseline"),chat("free text")]);
 const r=await runHostedCase(input,{fetcher});
 assert.equal(r.status,"experiment_error");assert.equal(requests.length,2);
});
test("unconfirmed deployed budget does not become a completed comparison",async()=>{
 const {fetcher,requests}=fake([chat("Baseline"),chat(answer),chat("VERDICT: accept\nREASON: Kildene støtter slutningen."),{...v2,cost_control:{}}]);
 const r=await runHostedCase(input,{fetcher});
 assert.equal(r.status,"partial");assert.equal(requests.length,4);
});

test("unexpected provider version still fails closed",async()=>{
 const {fetcher,requests}=fake([{ok:true,model:"gpt-4.1-mini",reply:"Baseline"}]);
 const r=await runHostedCase(input,{fetcher});
 assert.equal(r.status,"experiment_error");assert.equal(r.error,"hosted_model_mismatch");assert.equal(requests.length,1);
});

test("excerpt lookup rejects fabricated and cross-source identifiers",()=>{
 const excerpts=sourceExcerpts(input.sources);
 for(const wrong of ["B1","A999","Bussen går klokken 08:00."]){
  assert.throws(()=>parseHosted("aha_reasoning",answer.replace("QUOTE_A: A1","QUOTE_A: "+wrong),excerpts),/hosted_unknown_source_excerpt/);
 }
});
test("source excerpts remain literal across multiple sentences",()=>{
 const sources=[{id:"A",text:"Første setning er dokumentert. Andre setning har en begrensning."},{id:"B",text:"En uavhengig observasjon finnes."}];
 const excerpts=sourceExcerpts(sources);
 assert.deepEqual(excerpts.map(e=>e.id),["A1","A2","B1"]);
 assert.ok(excerpts.every(e=>sources.find(s=>s.id===e.source_id).text.includes(e.text)));
});

test("hosted grounded abstention is accepted only after critical review",async()=>{
 const refusal=answer.replace("STATUS: insight","STATUS: abstain").replace("EPISTEMIC: inference","EPISTEMIC: none").replace(/CLAIM: [^\n]*/u,"CLAIM:").replace("RATIONALE: Forskjellen er 30 minutter.","RATIONALE: Tidene fastslår ikke faktisk reisetid.");
 const {fetcher,requests}=fake([chat("Baseline"),chat(refusal),chat("VERDICT: accept\nREASON: Begrensningen er underbygget."),v2]);
 const r=await runHostedCase(input,{fetcher});
 assert.equal(r.status,"completed");assert.equal(r.result.status,"abstained");
 assert.equal(r.result.refusal.evidence.length,2);assert.equal(requests.length,4);
});

test("multiple source excerpts support a composite premise without rewriting source text",()=>{
 const sources=[{id:"A",text:"Bussen går klokken 08:00. Bussen har plass til tjue passasjerer."},input.sources[1]];
 const excerpts=sourceExcerpts(sources);
 const r=parseHosted("aha_reasoning",answer.replace("QUOTE_A: A1","QUOTE_A: A1, A2"),excerpts);
 assert.equal(r.evidence.length,3);
 assert.deepEqual(r.evidence.filter(e=>e.source_id==="A").map(e=>e.quote),excerpts.filter(e=>e.source_id==="A").map(e=>e.text));
});
test("multiple excerpt lookup rejects duplicates, cross-source IDs and excess entries",()=>{
 const sources=[{id:"A",text:"Første setning er dokumentert. Andre setning er dokumentert. Tredje setning er dokumentert. Fjerde setning er dokumentert."},input.sources[1]];
 const excerpts=sourceExcerpts(sources);
 for(const ids of ["A1,A1","A1,B1","A1,A2,A3,A4","A1,A99"]){
  assert.throws(()=>parseHosted("aha_reasoning",answer.replace("QUOTE_A: A1","QUOTE_A: "+ids),excerpts),/hosted_(unknown_source_excerpt|excerpt_count_or_duplicate)/);
 }
});

test("hosted scope audit accepts corrected candidate after five requests, without legacy rerun",async()=>{
 const bad=["VERDICT: accept","QUESTION_FIT: yes","SCOPE_SUPPORTED: no","CONSISTENT: no","EVIDENCE_SUFFICIENT: yes","USEFUL: yes","REASON: For vid påstand."].join("\n");
 const good=bad.replace("SCOPE_SUPPORTED: no","SCOPE_SUPPORTED: yes").replace("CONSISTENT: no","CONSISTENT: yes").replace("For vid påstand.","Avgrenset påstand.");
 const {fetcher,requests}=fake([chat("Baseline"),chat(answer),chat(bad),chat(answer),chat(good)]);
 const r=await runHostedCase(input,{fetcher,scopeAudit:true});
 assert.equal(r.status,"completed");assert.equal(r.variant,"scope-audit-v2");
 assert.equal(r.result.status,"candidate");assert.equal(requests.length,5);
 assert.ok(requests.every(req=>req.url.endsWith("/chat")));
 assert.equal(r.result.research_trace.attempts.length,2);
});
