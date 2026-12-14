import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {packMemoryReview,scoreMemoryReview} from "../experiments/insight-reasoning/memory-review.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const plan=[{id:"H01",expected:"insight"},{id:"H02",expected:"abstain"}];
const proposal={claim:"Synthetic claim",bridge:"Synthetic bridge",limitation:"Synthetic limitation",alternative:"Synthetic alternative",next_check:"Synthetic check",basis_ids:["p1","p2"],stance:"hypothesis"};
function comparison(caseId){
 const review_input={question:"Synthetic question "+caseId,sources:[{id:"A",url:"https://example.invalid/a",text:"Fixture A"},{id:"B",url:"https://example.invalid/b",text:"Fixture B"}],premises:[],assessments:[],steps:[]};
 return {caseId,status:"comparison_ready_for_blind_review",requests:2,publicationAllowed:false,review_input,input_sha256:hash(review_input),memory_sha256:hash("fixture"),arms:{control:{proposal},memory:{proposal}}};
}
function fixture(comparisons=plan.map(p=>comparison(p.id))){
 const p=packMemoryReview({plan,comparisons,secret:"private-test-review-key"});
 const ratings=p.privateKey.key.flatMap(k=>["X","Y"].map(label=>{
  const good=k[label]==="memory",negative=k.id==="H02";
  return {id:k.id,label,novelty:good?2:0,both_sources:2,correctness:2,scope:2,usefulness:good?2:0,serious:false,abstained:negative};
 }));
 const reviews=["reviewer-a","reviewer-b"].map(reviewerReference=>({reviewerReference,independentReview:true,blindToArm:true,sheetSha256:p.privateKey.sheetSha256,ratings:structuredClone(ratings)}));
 return {...p,reviews};
}
test("paired scoring reuses existing rubric and exposes both reviewers separately",()=>{
 const f=fixture(),r=scoreMemoryReview(f);
 assert.equal(r.status,"ratings_complete");assert.equal(r.plannedCases,2);assert.equal(r.pairedCases,2);
 assert.equal(r.reviewers[0].positiveUsefulGap,1);assert.equal(r.reviewers[1].negativeUsefulRefusalGap,1);
 assert.equal(r.agreement.criterionAgreements,20);assert.equal(r.publicationAllowed,false);
 assert.ok(!JSON.stringify(f.sheet).includes("memory_sha256"));
});
test("missing comparisons and missing ratings never produce complete results or improvement rates",()=>{
 const f=fixture([comparison("H01")]),r=scoreMemoryReview(f);
 assert.equal(r.status,"ratings_incomplete");assert.equal(r.unavailableCases,1);assert.equal(r.reviewers[0].positiveUsefulGap,null);
 const g=fixture();g.reviews[1].ratings.pop();const q=scoreMemoryReview(g);
 assert.equal(q.status,"ratings_incomplete");assert.equal(q.reviewers[0].positiveUsefulGap,null);
});
test("review packet tampering and duplicate reviewers or ratings are blocked",()=>{
 const f=fixture();f.sheet[0].question="Changed";assert.throws(()=>scoreMemoryReview(f),/review_packet_changed/);
 const g=fixture();g.reviews[1].reviewerReference=g.reviews[0].reviewerReference;assert.throws(()=>scoreMemoryReview(g),/two_blind_reviewer/);
 const h=fixture();h.reviews[1].ratings.push(h.reviews[1].ratings[0]);assert.throws(()=>scoreMemoryReview(h),/invalid_rating/);
});
test("serious errors and disagreement remain visible instead of being averaged away",()=>{
 const f=fixture(),k=f.privateKey.key[0],label=k.X==="memory"?"X":"Y";
 f.reviews[1].ratings.find(x=>x.id===k.id&&x.label===label).serious=true;
 const r=scoreMemoryReview(f);assert.equal(r.reviewers[1].memory.serious,1);assert.equal(r.reviewers[1].positiveUsefulGap,0);assert.equal(r.agreement.seriousDisagreements,1);
});
