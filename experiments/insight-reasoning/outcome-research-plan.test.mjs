import test from "node:test";
import assert from "node:assert/strict";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {planOutcomeResearch} from "./outcome-research-plan.mjs";
import {emptyResearchAgenda,enqueueOutcomeResearch,currentResearch,changeResearch,reconcileResearchAgenda} from "./research-agenda.mjs";
import {prepareGeneratorRequest} from "./generator-research-handoff.mjs";
const scope={population:"older adults",setting:"urban heat",outcome:"health outcomes",period:"heat waves",condition:"combined cooling"};
const proposal={stance:"interpretation",basis_ids:["premise_1","premise_2"],claim:"Combined cooling effectively protects older adults.",bridge:"Cooling and vulnerability.",limitation:"No measured combined health effect.",alternative:"Other interventions may help.",next_check:"Compare local outcomes."};
const review={claim:proposal.claim,kind:"causal_effect",reason:"Effectiveness is asserted.",reviewer:"development-review",scope,outcome_bindings:[]};
async function context(){
 const c=await prepareHeatCase(),input=structuredClone(c.catalog.input);
 const documents=c.context.documents.slice();
 const text="A synthetic third source recommends community cooling centers.";
 input.sources.push({id:"C",url:"https://example.org/cooling",text});
 documents.push({id:"c",revision:"1",url:"https://example.org/cooling",text,approved_for_local_analysis:true,public_research_approved:true});
 const sourceBindings=[...c.context.opened_sources.map(s=>({source_id:s.id,record_id:s.record_id,revision:s.revision})),{source_id:"C",record_id:"c",revision:"1"}];
 return {agenda:emptyResearchAgenda(),documents,input,proposal,review,sourceBindings,parent_task_id:c.context.task_id,editorialApproval:true,now:3};
}
test("causal gap produces three distinct typed research questions, not evidence",async()=>{
 const c=await context(),r=enqueueOutcomeResearch(c);
 assert.equal(r.status,"registered");assert.equal(r.registered,3);
 assert.deepEqual(r.plan.tasks.map(t=>t.requirement.kind),["direct_outcome","comparative_effect","context_measurement"]);
 assert.deepEqual(r.plan.tasks.map(t=>t.requirement.minimum_strength),["causal","causal","observation"]);
 assert.ok(r.agenda.rows.every(x=>x.state==="proposed"&&x.source_refs.length===3&&x.question.includes(scope.condition)));
 assert.equal(r.automatic_collection,false);assert.equal(r.source_requests,0);
});
test("observed outcome does not generate an unsupported causal research requirement",async()=>{
 const c=await context(),r=planOutcomeResearch({...c,review:{...review,kind:"observed_outcome"}});
 assert.equal(r.tasks.length,2);assert.ok(r.tasks.every(t=>t.requirement.minimum_strength==="observation"));
});
test("missing scope and planning-only claim do not enter acquisition queue",async()=>{
 const c=await context();
 for(const patch of [{scope:{...scope,period:null}},{kind:"planning_proposal"}]){
  const r=enqueueOutcomeResearch({...c,review:{...review,...patch}});
  assert.equal(r.status,"blocked");assert.equal(r.agenda.rows.length,0);
 }
 assert.deepEqual(planOutcomeResearch({...c,review:{...review,scope:{...scope,period:null}}}).missing_scope,["period"]);
});
test("all three source revisions and exact excerpt texts are checked",async()=>{
 const c=await context();
 for(const patch of [{text:"Changed excerpt"},{revision:"2"},{public_research_approved:false},{meta:{private:true}}]){
  const r=enqueueOutcomeResearch({...c,documents:[...c.documents.slice(0,2),{...c.documents[2],...patch}]});
  assert.equal(r.status,"blocked");assert.equal(r.registered,0);
 }
 assert.equal(enqueueOutcomeResearch({...c,editorialApproval:false}).status,"blocked");
});
test("deduplicates and suspends or purges on source loss, supports ordinary review",async()=>{
 const c=await context(),r=enqueueOutcomeResearch(c);
 assert.equal(enqueueOutcomeResearch({...c,agenda:r.agenda,now:4}).status,"already_registered");
 const q=changeResearch({agenda:r.agenda,documents:c.documents,id:r.ids[0],to:"queued",now:4});
 assert.equal(q.status,"updated");
 assert.equal(currentResearch({agenda:q.agenda,documents:c.documents.slice(0,2)}).length,0);
 assert.equal(reconcileResearchAgenda({agenda:q.agenda,documents:c.documents.map(d=>d.id==="c"?{...d,revision:"2"}:d)}).rows.length,0);
});
test("generator handoff retains typed requirement and does not enable production",async()=>{
 const c=await context(),r=enqueueOutcomeResearch(c),q=changeResearch({agenda:r.agenda,documents:c.documents,id:r.ids[0],to:"queued",now:4});
 const registry={version:1,mode:"inventory-only",policy:{writeEnabled:false,networkEnabled:false,privateDataEnabled:false},surfaces:[{id:"innsiktsmotor",products:["premisser"],writeEnabled:false,publicationGate:"owner-review-and-required-ci",ownerRepository:"EchoNetAHA/AHA-EchoNet",sourceRequirements:["traceable-source"],adapter:null,schemaStatus:"unverified",coverage:null,blocker:"not activated"}]};
 const req=prepareGeneratorRequest({agenda:q.agenda,documents:c.documents,id:r.ids[0],registry,validateRegistry:()=>true,targets:[{surface_id:"innsiktsmotor",product:"premisser"}],editorialApproval:true});
 assert.equal(req.status,"ready_for_generator_review");
 assert.deepEqual(req.request.evidence_requirement,r.agenda.rows[0].evidence_requirement);
 assert.equal(req.request.source_refs.length,3);assert.equal(req.policy.write_enabled,false);
});
