import test from "node:test";
import assert from "node:assert/strict";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {assessOutcomeChallenge,planOutcomeChallenge} from "./outcome-challenge.mjs";
import {emptyResearchAgenda,enqueueOutcomeResearch,changeResearch} from "./research-agenda.mjs";
import {prepareGeneratorRequest} from "./generator-research-handoff.mjs";
const scope={population:"older adults",setting:"urban heat",outcome:"health outcomes",period:"heat waves",condition:"combined cooling"};
const proposal={stance:"interpretation",basis_ids:["premise_1","premise_2"],claim:"Combined cooling effectively protects older adults.",bridge:"Cooling and vulnerability.",limitation:"No measured combined health effect.",alternative:"Other interventions may help.",next_check:"Compare local outcomes."};
const review={claim:proposal.claim,kind:"causal_effect",reason:"Effectiveness is asserted.",reviewer:"development-review",scope,outcome_bindings:[]};
async function context(){
 const c=await prepareHeatCase(),input=c.catalog.input;
 const challengeReview={claim:proposal.claim,reviewer:"development-review",assessments:[]};
 return {input,proposal,review,challengeReview,agenda:emptyResearchAgenda(),documents:c.context.documents,sourceBindings:c.context.opened_sources.map(s=>({source_id:s.id,record_id:s.record_id,revision:s.revision})),parent_task_id:c.context.task_id,editorialApproval:true,now:3};
}
// Synthetic assignments test the contract only, NOT the actual meaning of EPA/CDC.
const binding=(source,relation,strength="causal",s=scope)=>({source_id:source.id,relation,strength,scope:s,reason:"Synthetic mapping for structural tests only.",quotes:[source.text]});
test("absence of assessment is not absence of effect",async()=>{
 const c=await context(),r=assessOutcomeChallenge(c);
 assert.equal(r.disposition,"direct_outcome_evidence_not_established");
 assert.equal(r.counts.not_assessed,2);assert.equal(r.counts.curated_counterevidence,0);
 assert.equal(r.policy.claim_verified,false);
});
test("same-scope support and counterevidence are treated symmetrically",async()=>{
 const c=await context(),[a,b]=c.input.sources;
 const challengeReview={...c.challengeReview,assessments:[binding(a,"supports"),binding(b,"contradicts")]};
 const r=assessOutcomeChallenge({...c,challengeReview});
 assert.equal(r.disposition,"contested");assert.equal(r.counts.curated_support,1);assert.equal(r.counts.curated_counterevidence,1);
 assert.equal(r.policy.independent_review,"required");
 const plan=planOutcomeChallenge({...c,challengeReview});
 assert.deepEqual(plan.tasks.map(t=>t.requirement.kind),["counterevidence","rival_explanation"]);
});
test("weak contradiction does not count as causal counterevidence",async()=>{
 const c=await context(),[a,b]=c.input.sources;
 const r=assessOutcomeChallenge({...c,challengeReview:{...c.challengeReview,assessments:[binding(a,"contradicts","observation"),binding(b,"supports","recommendation")]}});
 assert.equal(r.counts.curated_counterevidence,0);assert.equal(r.counts.curated_support,0);
 assert.ok(r.matrix.every(x=>x.status==="insufficient_strength"));
});
test("scope mismatch and unaddressed sources are never treated as refutation",async()=>{
 const c=await context(),[a,b]=c.input.sources;
 const r=assessOutcomeChallenge({...c,challengeReview:{...c.challengeReview,assessments:[binding(a,"contradicts","causal",{...scope,population:"children"}),{...binding(b,"not_addressed",null),quotes:[]}]}});
 assert.deepEqual(r.matrix.map(x=>x.status),["scope_unresolved","not_addressed"]);
 assert.equal(r.counts.curated_counterevidence,0);
});
test("invalid evidence anchors and forged assessment identity fail closed",async()=>{
 const c=await context(),a=binding(c.input.sources[0],"contradicts");
 for(const assessments of [[{...a,quotes:["Fabricated quotation here."]}],[a,a],[{...a,source_id:"unknown"}]]){
  assert.equal(assessOutcomeChallenge({...c,challengeReview:{...c.challengeReview,assessments}}).status,"blocked");
 }
 assert.equal(assessOutcomeChallenge({...c,challengeReview:{...c.challengeReview,claim:"Different claim"}}).status,"blocked");
});
test("challenge tasks preserve explicit scope, review lifecycle and generator evidence requirements",async()=>{
 const c=await context(),r=enqueueOutcomeResearch(c);
 assert.equal(r.status,"registered");assert.equal(r.registered,2);
 assert.ok(r.agenda.rows.every(x=>x.state==="proposed"&&x.evidence_requirement.minimum_strength==="causal"));
 assert.equal(enqueueOutcomeResearch({...c,agenda:r.agenda,now:4}).status,"already_registered");
 assert.equal(enqueueOutcomeResearch({...c,editorialApproval:false}).status,"blocked");
 const q=changeResearch({agenda:r.agenda,documents:c.documents,id:r.ids[0],to:"queued",now:4});
 const registry={version:1,mode:"inventory-only",policy:{writeEnabled:false,networkEnabled:false,privateDataEnabled:false},surfaces:[{id:"innsiktsmotor",products:["premisser"],writeEnabled:false,publicationGate:"owner-review-and-required-ci",ownerRepository:"EchoNetAHA/AHA-EchoNet",sourceRequirements:["traceable-source"],adapter:null,schemaStatus:"unverified",coverage:null,blocker:"not activated"}]};
 const req=prepareGeneratorRequest({agenda:q.agenda,documents:c.documents,id:r.ids[0],registry,validateRegistry:()=>true,targets:[{surface_id:"innsiktsmotor",product:"premisser"}],editorialApproval:true});
 assert.equal(req.status,"ready_for_generator_review");
 assert.equal(req.request.evidence_requirement.kind,"counterevidence");
 assert.equal(req.policy.network_enabled,false);
});
