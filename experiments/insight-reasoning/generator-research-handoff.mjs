// Read-only handoff into the real Knowledge Generator registry contract.
// The caller supplies its existing registry and validator. No new generator,
// no inferred surface coverage, no publication or remote transmission.
import {currentResearch} from "./research-agenda.mjs";
const str=x=>typeof x==="string"&&x.trim().length>0;
const blocked=reason=>({status:"blocked",reason,model_calls:0,write_enabled:false});
export function prepareGeneratorRequest({agenda,documents,id,registry,validateRegistry,targets,editorialApproval=false,sourceBudget=4}={}){
 if(editorialApproval!==true)return blocked("explicit_editorial_approval_required");
 if(typeof validateRegistry!=="function")return blocked("registry_validator_unavailable");
 try{if(validateRegistry(registry)!==true)return blocked("registry_invalid");}catch{return blocked("registry_invalid");}
 if(registry?.version!==1||registry.mode!=="inventory-only"||registry.policy?.writeEnabled!==false||registry.policy?.networkEnabled!==false||registry.policy?.privateDataEnabled!==false)return blocked("registry_not_read_only");
 if(!Number.isInteger(sourceBudget)||sourceBudget<1||sourceBudget>12||!Array.isArray(targets)||targets.length<1||targets.length>6)return blocked("invalid_request_budget");
 const row=currentResearch({agenda,documents}).find(r=>r.id===id);
 if(!row||row.state!=="queued")return blocked("research_not_approved_for_collection");
 if(!row.source_refs.every(ref=>documents.some(d=>d.id===ref.record_id&&d.public_research_approved===true&&[d,d.meta].every(x=>!x||!(x.private===true||x.private_psychology===true||x.sensitive===true)))))return blocked("public_editorial_sources_required");
 const routes=[],seen=new Set();
 for(const target of targets){
  if(!str(target?.surface_id)||!str(target.product))return blocked("invalid_target");
  const surface=registry.surfaces.find(s=>s.id===target.surface_id);
  if(!surface||!surface.products.includes(target.product)||surface.writeEnabled!==false||surface.publicationGate!=="owner-review-and-required-ci")return blocked("unregistered_or_unsafe_target");
  const key=JSON.stringify([surface.id,target.product]);
  if(seen.has(key))return blocked("duplicate_target");
  seen.add(key);
  routes.push({surface_id:surface.id,product:target.product,owner_repository:surface.ownerRepository,source_requirements:[...surface.sourceRequirements],publication_gate:surface.publicationGate,adapter:surface.adapter,schema_status:surface.schemaStatus,coverage:surface.coverage,activation_blocker:surface.blocker});
 }
 routes.sort((a,b)=>a.surface_id.localeCompare(b.surface_id)||a.product.localeCompare(b.product));
 const request_id=JSON.stringify(["generator_research_v1",row.id,...routes.map(r=>[r.surface_id,r.product])]);
 return {status:"ready_for_generator_review",request:{schema:"aha_generator_research_request_v1",id:request_id,parent_research_id:row.id,parent_task_id:row.parent_task_id,question:row.question,hypothesis_to_test:row.hypothesis_to_test,alternative_to_test:row.alternative_to_test,known_limitation:row.known_limitation,priority:row.priority,source_refs:row.source_refs,routes,source_budget:sourceBudget,...(row.evidence_requirement?{evidence_requirement:row.evidence_requirement}:{}),evidence_status:"not_collected",coverage_status:"unknown",status:"proposed",requires_owner_review:true,requires_evidence_validation:true},policy:{local_only:true,network_enabled:false,write_enabled:false,model_calls:0,automatic_publication:false}};
}
