import test from "node:test";
import assert from "node:assert/strict";
import {loadFrozenDevelopment,preflightHoldout} from "../experiments/insight-reasoning/evaluation-preflight.mjs";
import {prepareHoldoutReview,assessHoldoutCloseout,buildBlankHoldoutReview} from "../experiments/insight-reasoning/holdout-closeout.mjs";
import {V2_REVISION} from "../experiments/insight-reasoning/legacy-v2.mjs";
async function fixture(){
 const development=await loadFrozenDevelopment();
 const corpus=Array.from({length:40},(_,i)=>({id:"H"+String(i+1).padStart(2,"0"),public_sources:true,question:"Synthetic closeout question "+i,sources:["A","B"].map(id=>({id,url:"https://example.invalid/closeout/"+i+"/"+id,text:"Synthetic fixture excerpt "+i+" "+id,section:"Fixture",verified_on:"2026-12-14",privateRubricMarker:"not for sheet"}))}));
 const labels=corpus.map((c,i)=>({id:c.id,expected:i<20?"insight":"abstain",basis:"Synthetic expected answer"}));
 const attestation={schema:"aha_external_holdout_attestation_v1",independentSelection:true,noPromptTuning:true,originalSourcesReviewed:true,publicSourcesOnly:true,evaluatorReference:"Synthetic fixture, no independent review"};
 const rows=corpus.map((c,i)=>({id:c.id,model:"synthetic-test",calls:3,status:i<20?"candidate":"abstained",baseline:"Synthetic baseline",candidate:{claim:"Synthetic candidate",rationale:"R",limitation:"L",next_check:"N",evidence:[]},research_trace:{pre_review:{status:i<20?"insight":"abstain",claim:"Synthetic raw",evidence:[]}},legacy_v2:{status:i<20?"candidate":"abstained",text:"Synthetic V2",revision:V2_REVISION,calls:1}}));
 const args={development,corpus,labels,attestation,registeredPreflight:preflightHoldout({development,corpus,labels,attestation}),rows,secret:"a".repeat(64)};
 const prepared=prepareHoldoutReview(args);
 const ratings=prepared.pack.key.flatMap((k,i)=>["X","Y","Z","W"].map(label=>{
  const good=i<20?i<({reasoning:16,baseline:13,pre_review:14,legacy_v2:15}[k[label]]):true;
  return {id:k.id,label,novelty:good?2:0,both_sources:good?2:0,correctness:good?2:0,scope:good?2:0,usefulness:good?2:0,serious:false,abstained:i>=20};
 }));
 const reviews=["Synthetic reviewer A","Synthetic reviewer B"].map(reviewerReference=>({schema:"aha_independent_holdout_review_v1",reviewerReference,sheetSha256:prepared.identity.sheetSha256,independentReview:true,armKeyUnseen:true,rubricUnseen:true,ratings:structuredClone(ratings)}));
 return {args,prepared,reviews,labels};
}
test("complete synthetic four-arm closeout computes exact thresholds but cannot authorize deployment",async()=>{
 const f=await fixture(),r=assessHoldoutCloseout(f);
 assert.equal(r.ratingsReceived,320);assert.equal(r.reviewCount,2);
 assert.equal(r.proposedThresholdsMet,true);assert.equal(r.reports[0].eligibleReasoningUseful,16);
 assert.equal(r.reports[0].positiveUsefulGap,.15);assert.equal(r.reports[0].legacyUsefulGap,.05);
 assert.equal(r.publicationAllowed,false);assert.equal(r.mergeAuthorized,false);assert.equal(r.independence,"declared_not_verified");assert.equal(r.modelCalls,0);
 assert.ok(!JSON.stringify(f.prepared.sheet).includes("privateRubricMarker"));assert.ok(!JSON.stringify(r).includes("Synthetic reviewer"));
});
test("reject incomplete, changed, duplicated or unbound inputs",async()=>{
 const f=await fixture();
 assert.throws(()=>prepareHoldoutReview({...f.args,rows:f.args.rows.slice(1)}),/complete_four_arm_results_required/);
 assert.throws(()=>prepareHoldoutReview({...f.args,rows:f.args.rows.map((r,i)=>i? r:{...r,legacy_v2:{...r.legacy_v2,revision:"wrong"}})}),/complete_four_arm_results_required/);
 assert.throws(()=>prepareHoldoutReview({...f.args,registeredPreflight:{}}),/registered_holdout_changed/);
 assert.throws(()=>assessHoldoutCloseout({...f,reviews:[f.reviews[0],f.reviews[0]]}),/two_distinct_review_declarations_required/);
 assert.throws(()=>assessHoldoutCloseout({...f,reviews:[f.reviews[0],{...f.reviews[1],ratings:f.reviews[1].ratings.slice(1)}]}),/complete_blind_review_required/);
 assert.throws(()=>assessHoldoutCloseout({...f,labels:f.labels.map((l,i)=>i?l:{...l,basis:"changed"})}),/invalid_closeout_binding/);
 assert.throws(()=>assessHoldoutCloseout({...f,reviews:[f.reviews[0],{...f.reviews[1],sheetSha256:"0".repeat(64)}]}),/complete_blind_review_required/);
});
test("serious error or too few useful reasoning answers in either review prevents threshold result",async()=>{
 const f=await fixture(),label=["X","Y","Z","W"].find(l=>f.prepared.pack.key[0][l]==="reasoning");
 f.reviews[1].ratings.find(r=>r.id==="H01"&&r.label===label).serious=true;
 const r=assessHoldoutCloseout(f);
 assert.equal(r.proposedThresholdsMet,false);assert.equal(r.disagreements.serious,1);assert.equal(r.reports[1].thresholds.zeroSeriousReasoningErrors,false);
 assert.equal(r.reports[1].eligibleReasoningUseful,15);
});
test("positive blocked output cannot be counted as a useful candidate",async()=>{
 const f=await fixture();f.args.rows[0].status="blocked";
 const prepared=prepareHoldoutReview(f.args);
 for(const r of f.reviews)r.sheetSha256=prepared.identity.sheetSha256;
 const result=assessHoldoutCloseout({...f,prepared});
 assert.equal(result.reports[0].noncandidateUsefulRatings,1);assert.equal(result.reports[0].eligibleReasoningUseful,15);assert.equal(result.proposedThresholdsMet,false);
});

test("reviewer handoff contains exactly 160 unanswered ratings, no arm key or expected classes",async()=>{
 const f=await fixture(),form=buildBlankHoldoutReview(f.prepared.sheet);
 assert.equal(form.sheetSha256,f.prepared.identity.sheetSha256);
 assert.equal(form.ratings.length,160);
 assert.equal(new Set(form.ratings.map(r=>r.id+":"+r.label)).size,160);
 assert.equal(form.reviewerReference,"");assert.equal(form.independentReview,false);
 assert.equal(form.armKeyUnseen,false);assert.equal(form.rubricUnseen,false);
 assert.ok(form.ratings.every(r=>["novelty","both_sources","correctness","scope","usefulness","serious","abstained"].every(k=>r[k]===null)));
 for(const forbidden of ["Synthetic expected answer","Synthetic reviewer","pre_review","legacy_v2","armKeySha256","rubricSha256","baseline","privateRubricMarker"])assert.ok(!JSON.stringify(form).includes(forbidden));
 assert.throws(()=>assessHoldoutCloseout({...f,reviews:[{...form,reviewerReference:"A"},{...form,reviewerReference:"B"}]}),/complete_blind_review_required/);
 assert.throws(()=>buildBlankHoldoutReview({...f.prepared.sheet,cases:f.prepared.sheet.cases.slice(1)}),/invalid_blind_sheet/);
});
