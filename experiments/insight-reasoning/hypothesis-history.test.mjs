import test from "node:test";
import assert from "node:assert/strict";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {emptyHypothesisHistory,validateHypothesisHistory,appendHypothesisRevision} from "./hypothesis-history.mjs";
const scope={population:"older adults",setting:"urban heat",outcome:"health outcomes",period:"heat waves",condition:"combined cooling"};
const proposal={stance:"interpretation",basis_ids:["premise_1","premise_2"],claim:"Combined cooling effectively protects older adults.",bridge:"Cooling and vulnerability are relevant.",limitation:"No measured combined health effect.",alternative:"Other measures may help.",next_check:"Compare health outcomes."};
const review={claim:proposal.claim,kind:"causal_effect",reason:"Asserts effectiveness.",reviewer:"editorial test",scope,outcome_bindings:[]};
const replacement={...proposal,stance:"hypothesis",claim:"Cities could evaluate complementary cooling measures."};
const replacementReview={...review,claim:replacement.claim,kind:"planning_proposal"};
async function fixture(){
 const c=await prepareHeatCase();
 const ctx={input:c.catalog.input,documents:c.context.documents,sourceBindings:c.context.opened_sources.map(s=>({source_id:s.id,record_id:s.record_id,revision:s.revision})),editorialApproval:true,reviewer:"editorial test",reason:"Development review.",now:1};
 const first=appendHypothesisRevision({...ctx,history:emptyHypothesisHistory("T01"),action:"draft",proposal});
 const challengeReview={claim:proposal.claim,reviewer:"editorial test",assessments:[]};
 return {...ctx,history:first.history,expectedHead:first.entry.id,now:2,review,challengeReview};
}
test("absence of evidence records not established rather than refuted",async()=>{
 const c=await fixture(),r=appendHypothesisRevision({...c,action:"review"});
 assert.equal(r.entry.status,"not_established");assert.equal(r.history.entries.length,2);
 assert.equal(r.entry.proposal.claim,proposal.claim);assert.equal(r.policy.claim_verified,false);
 assert.deepEqual(r.history.entries[0],c.history.entries[0]);
});
test("replacement preserves exact earlier proposal and rechecks new hypothesis",async()=>{
 const c=await fixture(),r=appendHypothesisRevision({...c,action:"qualify",replacement,replacementReview});
 assert.equal(r.entry.status,"replacement_hypothesis");assert.equal(r.entry.prior_claim,proposal.claim);
 assert.equal(r.entry.proposal.claim,replacement.claim);assert.equal(r.history.entries[0].proposal.claim,proposal.claim);
 assert.equal(r.entry.replacement_assessment.result.status,"needs_semantic_review");
 assert.equal(r.policy.publication_allowed,false);
 assert.throws(()=>appendHypothesisRevision({...c,action:"qualify",replacement:{...replacement,stance:"interpretation"},replacementReview}),/invalid_qualified_replacement/);
});
test("withdrawal is explicit and does not imply proof of falsity",async()=>{
 const c=await fixture(),r=appendHypothesisRevision({...c,action:"withdraw"});
 assert.equal(r.entry.status,"withdrawn");assert.equal(r.entry.prior_assessment.result.disposition,"direct_outcome_evidence_not_established");
 assert.equal(r.policy.claim_verified,false);
 assert.throws(()=>appendHypothesisRevision({...c,action:"draft",proposal:replacement,history:r.history,expectedHead:r.entry.id,now:3}),/withdrawn_history_requires_new_case/);
 assert.throws(()=>appendHypothesisRevision({...c,action:"withdraw",editorialApproval:false}),/invalid_revision_decision/);
});
test("conflicting curated evidence is recorded as contested, not resolved",async()=>{
 const c=await fixture();
 // Deliberately synthetic annotations, NOT the actual meaning of the sources.
 const assessments=c.input.sources.map((s,i)=>({source_id:s.id,relation:i===0?"supports":"contradicts",reason:"Synthetic structural test.",scope,strength:"causal",quotes:[s.text]}));
 const r=appendHypothesisRevision({...c,action:"review",challengeReview:{...c.challengeReview,assessments}});
 assert.equal(r.entry.status,"contested");assert.equal(r.entry.prior_assessment.result.counts.curated_counterevidence,1);
});
test("hash chain tamper and outdated head are rejected",async()=>{
 const c=await fixture(),h=structuredClone(c.history);
 h.entries[0].proposal.claim="Changed history.";
 assert.throws(()=>validateHypothesisHistory(h),/revision_chain_mismatch/);
 assert.throws(()=>appendHypothesisRevision({...c,action:"review",expectedHead:"old"}),/revision_head_changed/);
});
test("changed text at same revision, revoked approval and incorrect source binding fail",async()=>{
 const c=await fixture();
 const documents=c.documents.map((d,i)=>i===0?{...d,text:d.text+" Changed."}:d);
 const input={...c.input,sources:c.input.sources.map((s,i)=>i===0?{...s,text:s.text+" Changed."}:s)};
 assert.throws(()=>appendHypothesisRevision({...c,action:"review",input,documents}),/same_revision_source_changed/);
 assert.throws(()=>appendHypothesisRevision({...c,action:"review",documents:c.documents.map(d=>({...d,public_research_approved:false}))}),/revision_source_not_current_or_public/);
 assert.throws(()=>appendHypothesisRevision({...c,action:"review",sourceBindings:c.sourceBindings.slice(0,1)}),/invalid_revision_sources/);
});
