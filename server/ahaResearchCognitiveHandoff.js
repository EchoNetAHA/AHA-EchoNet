// Read-only projection of explicitly approved cognitive work into the existing
// research queue. Neither approval to route nor a gap means verified evidence.
import {createHash} from "node:crypto";
import {prepareGeneratorRequest} from "../experiments/insight-reasoning/generator-research-handoff.mjs";
import {buildResearchQueue} from "./ahaResearchQueue.js";
const hash=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const blocked=reason=>({status:"blocked",reason,queue:null,bindings:[],modelCalls:0,sourceRequests:0,writeEnabled:false,publicationAllowed:false});
export function previewCognitiveResearchQueue({agenda,documents,registry,validateRegistry,selections,asOf,editorialApproval=false}={}){
 if(editorialApproval!==true)return blocked("explicit_editorial_approval_required");
 if(!Array.isArray(selections)||!selections.length||selections.length>16||
    selections.some(s=>typeof s?.id!=="string"||!s.id.length||s.id.length>32768)||
    new Set(selections.map(s=>s.id)).size!==selections.length)return blocked("invalid_selection");
 const bindings=[],batches=[];
 try{
  for(const s of selections){
   const result=prepareGeneratorRequest({agenda,documents,registry,validateRegistry,id:s.id,targets:s.targets,sourceBudget:s.sourceBudget,editorialApproval:true});
   if(result.status!=="ready_for_generator_review")return blocked(result.reason??"handoff_unavailable");
   const request=result.request;
   const identity=hash(request.parent_research_id),snapshot=hash(request);
   const claim="cognitive:"+identity,scope="public-cognitive-research";
   const products=[...new Set(request.routes.map(r=>r.owner_repository+":"+r.product))].sort();
   batches.push({batchId:"cognitive:"+identity,adapter:"cognitive-agenda",sourceRef:"sha256:"+snapshot,items:[{
    claim,scope,question:request.question,products,
    rules:[{id:"pending-investigation",kind:"question",policyRef:"aha:cognitive-agenda-v1",observed:{snapshotRef:"sha256:"+snapshot,state:"unanswered"}}]
   }]});
   bindings.push({researchId:request.parent_research_id,requestDigest:snapshot,claim,scope,sourceBudget:request.source_budget});
  }
  const queue=buildResearchQueue(batches,asOf);
  if(!queue||queue.assessed.length||queue.conflicted.length||queue.unassessed.length!==bindings.length)return blocked("queue_projection_failed");
  for(const b of bindings){
   const row=queue.unassessed.find(g=>g.claim===b.claim&&g.scope===b.scope);
   if(!row)return blocked("gap_binding_failed");
   b.gapId=row.id;
  }
  bindings.sort((a,b)=>a.gapId.localeCompare(b.gapId));
  return {status:"awaiting_resource_assessment",queue,bindings,modelCalls:0,sourceRequests:0,writeEnabled:false,publicationAllowed:false,verifiedObservations:0};
 }catch{return blocked("invalid_current_context");}
}
