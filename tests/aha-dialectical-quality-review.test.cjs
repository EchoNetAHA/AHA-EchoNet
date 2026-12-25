const test=require("node:test"),assert=require("node:assert/strict");
const corpus=require("../server/fixtures/aha-dialectical-quality-v1.json");
const authored=require("../server/fixtures/aha-dialectical-authored-reference-v1.json");
const pilot=()=>import("../server/ahaDialecticalModelPilotV1.js");
const api=()=>import("../server/ahaDialecticalQualityReviewV1.js");
async function fakeReport(maxCalls=12){
 const {runSyntheticDialecticalBenchmark:run}=await pilot();
 return run({model:"fake",allowPaidSynthetic:true,maxCalls,client:{responses:{create:async req=>{
   const src=JSON.parse(req.input[1].content).new_source;
   const c=corpus.cases.find(x=>x.incoming===src),r=authored.rows.find(x=>x.id===c.id);
   return {status:"completed",output_parsed:r.decision};
 }}}});
}
function completedReview(w){
 return {worksheet_id:w.worksheet_id,reviewer_id:"test-only",cases:w.cases.map(c=>{
   const ratings={};
   for(const k of ["A","B"]){
     const o=c.options[k];
     ratings[k]=!o?null:o.contribution===null?{appropriate:true,reason:"Synthetic judgment only."}:
       {scores:Object.fromEntries(w.rubric.dimensions.map(d=>[d,2])),reason:"Synthetic judgment only."};
   }
   return {id:c.id,preferred:c.options.A?"A":"B",ratings,reason:"Synthetic preference."};
 })};
}
test("worksheet contains texts and anonymous options, not labels, origins or model identity",async()=>{
 const {makeDialecticalQualityWorksheet:make}=await api(),report=await fakeReport(),w=make(report);
 assert.equal(w.cases.length,12);assert.deepEqual(make(report),w);
 assert.ok(w.cases.every(c=>Object.keys(c).sort().join(",")==="id,new_source,options,previous_statement"));
 assert.doesNotMatch(JSON.stringify(w),/"expected"|"focus"|"origins"|"model_status"|"model"\s*:/);
});
test("scoring keeps model availability and contribution quality separate from reference",async()=>{
 const {makeDialecticalQualityWorksheet:make,scoreDialecticalQualityWorksheet:score}=await api();
 const report=await fakeReport(2),w=make(report),r=score(report,completedReview(w));
 assert.equal(r.model_unavailable,10);assert.equal(r.totals.model.available,2);assert.equal(r.totals.reference.available,12);
 assert.equal(r.totals.reference.useful_contributions,6);assert.equal(r.totals.reference.appropriate_abstentions,6);
 assert.equal(r.reviewer_independence_verified,false);assert.equal(r.model_execution_authenticated,false);
 assert.equal(r.semantic_value_verified,false);assert.equal(r.canonical_write,false);
});
test("structurally valid but intellectually weak contributions fail the human rubric",async()=>{
 const {makeDialecticalQualityWorksheet:make,scoreDialecticalQualityWorksheet:score}=await api();
 const report=await fakeReport(),w=make(report),review=completedReview(w);
 for(const c of review.cases)for(const k of ["A","B"])if(c.ratings[k]?.scores)c.ratings[k].scores.novelty=0;
 const r=score(report,review);
 assert.equal(r.totals.model.useful_contributions,0);assert.equal(r.totals.model.weak_or_inappropriate,6);
 assert.equal(r.totals.reference.useful_contributions,0);
});
test("reject tampered anchors, mismatched budget, stale worksheet and invalid ratings",async()=>{
 const {makeDialecticalQualityWorksheet:make,scoreDialecticalQualityWorksheet:score}=await api(),report=await fakeReport(),w=make(report);
 const bad=structuredClone(report),row=bad.rows.find(r=>r.draft?.source_anchor);
 row.draft.source_anchor.start_utf16++;
 assert.throws(()=>make(bad),/anchor mismatch/);
 assert.throws(()=>make({...report,model_requests_attempted:1}),/accounting/);
 assert.throws(()=>score(report,{...completedReview(w),worksheet_id:"stale"}),/stale/);
 const r=completedReview(w),rated=r.cases.find(c=>c.ratings.A?.scores||c.ratings.B?.scores);
 (rated.ratings.A?.scores||rated.ratings.B.scores).novelty=3;
 assert.throws(()=>score(report,r),/Score must/);
});

test("replayed new review rejects forged structural claim anchors",async()=>{
 const {makeDialecticalQualityWorksheet:make}=await api(),report=await fakeReport();
 const source=report.rows.find(r=>r.draft?.source_anchor).draft.source_anchor;
 assert.match(source.source_text_hash,/^[a-f0-9]{64}$/);
 for(const [key,val] of [["source_text_hash","b".repeat(64)],["literal_claim_ids",["made-up"]],["claim_alignment","made-up"]]){
  const bad=structuredClone(report),anchor=bad.rows.find(r=>r.draft?.source_anchor).draft.source_anchor;
  anchor[key]=val;
  assert.throws(()=>make(bad),/structural source anchor mismatch/);
 }
});

test("synthetic benchmark replay cannot impersonate an explicit manual source selector",async()=>{
 const {makeDialecticalQualityWorksheet:make}=await api(),report=await fakeReport();
 const row=report.rows.find(r=>r.draft?.source_anchor);
 row.draft.source_anchor.selection_method="explicit_literal_span";
 assert.throws(()=>make(report),/source anchor mismatch/);
});
