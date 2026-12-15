// Read-only projection of explicitly approved cognitive work into the existing
// research queue. Neither approval to route nor a gap means verified evidence.
import {createHash} from "node:crypto";
import {prepareGeneratorRequest} from "../experiments/insight-reasoning/generator-research-handoff.mjs";
import {buildResearchQueue} from "./ahaResearchQueue.js";
import {replanResearchPortfolio} from "./ahaResearchDynamicPortfolio.js";
const hash=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
const blocked=reason=>({status:"blocked",reason,queue:null,bindings:[],modelCalls:0,sourceRequests:0,writeEnabled:false,publicationAllowed:false});
function projectCognitiveResearchQueue({agenda,documents,registry,validateRegistry,selections,asOf,editorialApproval=false}={}){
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
   const sourceHashes=request.source_refs.map(ref=>{
    const doc=documents.find(d=>d.id===ref.record_id);
    if(typeof doc?.text!=="string"||!doc.text.length||doc.text.length>8000)throw Error("invalid_source_text");
    return {id:ref.record_id,hash:hash(doc.text)};
   });
   const identity=hash(request.parent_research_id),snapshot=hash([request,sourceHashes]);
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
  return {status:"awaiting_resource_assessment",queue,bindings,batches,modelCalls:0,sourceRequests:0,writeEnabled:false,publicationAllowed:false,verifiedObservations:0};
 }catch{return blocked("invalid_current_context");}
}

export function previewCognitiveResearchQueue(context){
 const {batches,...preview}=projectCognitiveResearchQueue(context);
 return preview;
}
// Resource judgments and candidate coverage are explicit planning inputs,
// bound to the exact current request. Never infer them from priority or evidence.
export function planCognitiveResearchPortfolio({assessments=[],investigations=[],budgets,units,events=[],previousSelectedIds=[],...context}={}){
 const projection=projectCognitiveResearchQueue(context);
 if(projection.status==="blocked")return projection;
 const fail=reason=>({...blocked(reason),portfolio:null});
 const bindings=new Map(projection.bindings.map(b=>[b.gapId,b]));
 const matches=x=>bindings.has(x?.gapId)&&bindings.get(x.gapId).requestDigest===x.requestDigest;
 try{
  if(!Array.isArray(assessments)||assessments.length>16||assessments.some(x=>!matches(x))||new Set(assessments.map(x=>x.gapId)).size!==assessments.length)return fail("invalid_or_stale_assessment");
  const rows=assessments.map(({gapId,consequence,knowledgeValue,sourceReadiness,resources,evidenceRef,reviewerRef})=>({gapId,consequence,knowledgeValue,sourceReadiness,resources,evidenceRef,reviewerRef}));
  const queue=buildResearchQueue(projection.batches,context.asOf,rows);
  if(!queue)return fail("invalid_resource_assessment");
  const assessed=new Set(queue.assessed.map(x=>x.id));
  const validId=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
  if(!Array.isArray(investigations)||investigations.length>16||investigations.some(i=>!validId(i?.id)||!Array.isArray(i.covers)||!i.covers.length||i.covers.length>16||i.covers.some(c=>!matches(c)||!assessed.has(c.gapId))||new Set(i.covers.map(c=>c.gapId)).size!==i.covers.length)||new Set(investigations.map(i=>i.id)).size!==investigations.length)return fail("invalid_or_stale_investigation");
  const options=investigations.map(i=>{
   const refs=i.covers.map(c=>({gapId:c.gapId,requestDigest:c.requestDigest})).sort((a,b)=>a.gapId.localeCompare(b.gapId));
   const resources={cost:i.resources?.cost,time:i.resources?.time,effort:i.resources?.effort};
   const id="cognitive-option:"+hash([i.id,refs,resources,i.evidenceRef,i.reviewerRef]);
   return {id,covers:refs.map(c=>c.gapId),resources,evidenceRef:i.evidenceRef,reviewerRef:i.reviewerRef,localOptionId:i.id,requestBindings:refs};
  });
  const portfolio=replanResearchPortfolio({queue,investigations:options.map(({localOptionId,requestBindings,...o})=>o),budgets,units,events,previousSelectedIds});
  if(!portfolio)return fail("invalid_budget_or_portfolio");
  return {status:"awaiting_execution_review",queue,bindings:projection.bindings,options,portfolio,modelCalls:0,sourceRequests:0,writeEnabled:false,publicationAllowed:false,verifiedObservations:0,resolvedGaps:0};
 }catch{return fail("invalid_portfolio_context");}
}
