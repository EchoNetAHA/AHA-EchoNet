import test from "node:test";
import assert from "node:assert/strict";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {reviewOutcomeClaim} from "./outcome-claim-review.mjs";
const scope={population:"older adults",setting:"urban heat",outcome:"health outcomes",period:"heat waves",condition:"vegetation and community cooling centers"};
const proposal={stance:"interpretation",basis_ids:["premise_1","premise_2"],claim:"Combined cooling measures effectively protect older adults.",bridge:"The two sources describe cooling and vulnerability.",limitation:"No measured combined effect.",alternative:"Indoor cooling alone may address some exposure.",next_check:"Compare exposure and health outcomes for separate and combined interventions."};
const review={claim:proposal.claim,kind:"causal_effect",reason:"This is an effectiveness assertion, not merely a recommendation.",reviewer:"development-review",scope,outcome_bindings:[]};
test("no direct outcome evidence despite relevant complementary premises",async()=>{
 const input=(await prepareHeatCase()).catalog.input,r=reviewOutcomeClaim({input,proposal,review});
 assert.equal(r.status,"insufficient_outcome_basis");assert.equal(r.reason,"direct_outcome_evidence_missing");
 assert.equal(r.research_need.minimum_strength,"causal");assert.equal(r.policy.semantic_claim_verified,false);
});
test("causal cooling mechanism cannot prove a different health outcome",async()=>{
 const input=(await prepareHeatCase()).catalog.input,r=reviewOutcomeClaim({input,proposal,review:{...review,outcome_bindings:[{basis_id:"premise_1",source_ids:["A"],reason:"Try to use cooling mechanism as health evidence."}]}});
 assert.equal(r.status,"insufficient_outcome_basis");assert.equal(r.reason,"outcome_scope_or_strength_mismatch");
});
test("recommendation with same scope is still not causal evidence",async()=>{
 const input=structuredClone((await prepareHeatCase()).catalog.input);
 const id="recommend",strength="recommendation",statement="Consider combined cooling measures for older adults.";
 input.premises.push({id,statement,strength,scope});
 input.assessments.push({premise_id:id,source_id:"A",relation:"supports",reason:"Synthetic structural test, not actual support.",quotes:[input.sources[0].text],scope,strength});
 input.steps.push({id,kind:"premise",premise_id:id,source_ids:["A"],scope,strength});
 const r=reviewOutcomeClaim({input,proposal:{...proposal,basis_ids:[...proposal.basis_ids,id]},review:{...review,outcome_bindings:[{basis_id:id,source_ids:["A"],reason:"Recommendation alone."}]}});
 assert.equal(r.status,"insufficient_outcome_basis");
});
test("correctly bounded hypothetical or planning claim remains a draft",async()=>{
 const input=(await prepareHeatCase()).catalog.input,p={...proposal,stance:"hypothesis",claim:"Cities could investigate combined cooling measures."};
 const r=reviewOutcomeClaim({input,proposal:p,review:{...review,claim:p.claim,kind:"planning_proposal"}});
 assert.equal(r.status,"needs_semantic_review");assert.equal(r.policy.automatic_promotion,false);
});
test("review is bound to exact claim; unselected or invented bindings blocked",async()=>{
 const input=(await prepareHeatCase()).catalog.input;
 assert.equal(reviewOutcomeClaim({input,proposal,review:{...review,claim:"Different claim"}}).reason,"explicit_claim_review_required");
 assert.equal(reviewOutcomeClaim({input,proposal,review:{...review,outcome_bindings:[{basis_id:"invented",source_ids:["A"],reason:"fake"}]}}).reason,"invalid_outcome_binding");
});
test("same-scope causal mapping still requires independent review",async()=>{
 const input=structuredClone((await prepareHeatCase()).catalog.input),id="effect",strength="causal";
 // Deliberately synthetic curated mapping to exercise only the contract.
 input.premises.push({id,statement:"Synthetic effect mapping.",strength,scope});
 input.assessments.push({premise_id:id,source_id:"A",relation:"supports",reason:"Synthetic test only.",quotes:[input.sources[0].text],scope,strength});
 input.steps.push({id,kind:"premise",premise_id:id,source_ids:["A"],scope,strength});
 const r=reviewOutcomeClaim({input,proposal:{...proposal,basis_ids:[...proposal.basis_ids,id]},review:{...review,outcome_bindings:[{basis_id:id,source_ids:["A"],reason:"Synthetic mapping only."}]}});
 assert.equal(r.status,"needs_independent_outcome_review");assert.equal(r.policy.semantic_claim_verified,false);
});
