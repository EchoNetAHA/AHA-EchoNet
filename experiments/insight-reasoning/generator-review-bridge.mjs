// Read-side extension to the actual Generator V3 review queue.
// Existing inventory tasks retain their exact identities, provenance and
// review decisions. Research suggestions are not fabricated inventory findings.
import {prepareGeneratorRequest} from "./generator-research-handoff.mjs";
const str=x=>typeof x==="string"&&x.trim().length>0;
const fail=s=>{throw Error(s)};
export function extendGeneratorReviewQueue({queue,registry,validateRegistry,requests=[]}={}){
 if(!queue||queue.version!==3||queue.mode!=="review-only"||queue.writeEnabled!==false||queue.productionJobs!==0||!Array.isArray(queue.tasks)||queue.tasks.length>10000||!Array.isArray(requests)||requests.length>128)fail("unsafe_generator_queue");
 if(typeof validateRegistry!=="function"||validateRegistry(registry)!==true)fail("invalid_generator_registry");
 const surfaces=new Map(registry.surfaces.map(s=>[s.id,s])),ids=new Set();
 for(const t of queue.tasks){
  if(!str(t?.id)||ids.has(t.id)||!surfaces.has(t.surfaceId)||t.ownerRepository!==surfaces.get(t.surfaceId).ownerRepository||t.taskType!=="review"||t.productionAllowed!==false||t.executionStatus!=="blocked")fail("unsafe_inventory_task");
  ids.add(t.id);
 }
 const admitted=new Map(),rejected=[];
 for(const [i,context] of requests.entries()){
  // Do not trust a serialized "approved" request. Rebuild from current
  // agenda and opted-in sources each time.
  const r=prepareGeneratorRequest({...context,registry,validateRegistry});
  if(r.status!=="ready_for_generator_review"){rejected.push({index:i,reason:r.reason});continue;}
  const q=r.request,old=admitted.get(q.id);
  if(old){
   if(JSON.stringify(old)!==JSON.stringify(q))fail("conflicting_research_request");
   continue;
  }
  admitted.set(q.id,q);
 }
 const researchReviews=[...admitted.values()].map(q=>({
  id:q.id,taskType:"research-request",parentResearchId:q.parent_research_id,parentTaskId:q.parent_task_id,
  question:q.question,hypothesis:q.hypothesis_to_test,alternative:q.alternative_to_test,limitation:q.known_limitation,
  sourceRefs:q.source_refs,sourceBudget:q.source_budget,requestedPriority:q.priority,...(q.evidence_requirement?{evidenceRequirement:q.evidence_requirement}:{}),
  targets:q.routes.map(r=>({surfaceId:r.surface_id,product:r.product,ownerRepository:r.owner_repository,publicationGate:r.publication_gate,sourceRequirements:r.source_requirements,
   // Surface overlap is a reconciliation hint, not a proof of duplication.
   existingReviewTaskIds:queue.tasks.filter(t=>t.surfaceId===r.surface_id).map(t=>t.id).sort(),
   overlapStatus:"not_assessed",adapterStatus:r.adapter===null?"inactive":"unverified"})),
  reviewStatus:"pending-owner-review",executionStatus:"blocked",productionAllowed:false,
  blockers:["owner-review-required","current-work-reconciliation-required","source-evidence-not-collected","production-adapter-not-activated"]
 })).sort((a,b)=>b.requestedPriority-a.requestedPriority||a.id.localeCompare(b.id));
 return {version:3,mode:"review-only",writeEnabled:false,productionJobs:0,
  inventoryQueue:JSON.parse(JSON.stringify(queue)),researchReviews,rejected,
  summary:{inventoryReviews:queue.tasks.length,researchReviews:researchReviews.length,blockedResearch:researchReviews.length,productionJobs:0},
  policy:{derived_view_only:true,persistent_write:false,network_enabled:false,model_calls:0,canonical_write:false}};
}
// Use the generator's planner, not a second inventory planner. No attempt to
// serialize researchReviews back into its incompatible V3 tasks array.
export function planGeneratorReviewWithResearch({planQueue,registry,snapshot,previous=null,workChecks=[],validateRegistry,requests=[]}={}){
 if(typeof planQueue!=="function")fail("generator_planner_unavailable");
 const queue=planQueue(registry,snapshot,previous,workChecks);
 return extendGeneratorReviewQueue({queue,registry,validateRegistry,requests});
}
