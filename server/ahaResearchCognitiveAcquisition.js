// Bounded RFC pilot only. Reuse the real resource planner and acquisition
// bridge. No implicit live transport, semantic approval or canonical writes.
import {createHash} from "node:crypto";
import {planCognitiveResearchPortfolio} from "./ahaResearchCognitiveHandoff.js";
import {loadResearchAcquisition} from "./ahaResearchAcquisitionBridge.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
const blocked=reason=>({status:"blocked",reason,receipts:[],verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false});
async function prepare({context,packet,workerRef,mappings}={}){
 const plan=planCognitiveResearchPortfolio(context);
 if(plan.status!=="awaiting_execution_review")return blocked(plan.reason??"portfolio_unavailable");
 if(!Array.isArray(mappings)||!mappings.length||mappings.length>48)return blocked("invalid_mapping");
 const selected=new Map(plan.portfolio.plan.selected.map(o=>[o.id,o]));
 const byGap=new Map(plan.bindings.map(b=>[b.gapId,b]));
 const counts=new Map(),bindings=[],links=new Set();
 for(const m of mappings){
  const b=byGap.get(m?.researchGapId),o=selected.get(m?.optionId);
  if(!b||!o||b.requestDigest!==m.requestDigest||!o.covers.includes(b.gapId)||!id(m.candidateId)||!id(m.generatorGapId)||!id(m.evidenceRef)||!id(m.reviewerRef))return blocked("stale_or_unselected_mapping");
  const key=JSON.stringify([m.candidateId,b.gapId]);
  if(links.has(key))return blocked("duplicate_source_gap_mapping");
  links.add(key);
  const sources=counts.get(b.gapId)??new Set();
  sources.add(m.candidateId);counts.set(b.gapId,sources);
  if(sources.size>b.sourceBudget)return blocked("research_source_budget_exceeded");
  bindings.push({candidateId:m.candidateId,generatorGapId:m.generatorGapId,researchGapId:b.gapId,optionId:o.id,evidenceRef:m.evidenceRef,reviewerRef:m.reviewerRef});
 }
 const api=await loadResearchAcquisition();
 const input={queue:plan.queue,portfolio:plan.portfolio.plan,packet,workerRef,bindings};
 const bridge=api.prepare(input);
 if(!bridge)return blocked("rfc_pilot_mapping_rejected");
 const requestBindings=plan.bindings.filter(b=>counts.has(b.gapId));
 const optionIds=[...new Set(bindings.map(b=>b.optionId))].sort();
 const terms={scope:"bounded-rfc-pilot",bridgeApprovalDigest:bridge.approvalDigest,requestBindings,optionIds,selectedOptions:plan.portfolio.plan.selected.filter(o=>optionIds.includes(o.id)),units:plan.portfolio.plan.units,ledgerAvailable:plan.portfolio.ledger.available,eventIds:plan.portfolio.ledger.eventIds};
 const preview={...terms,candidateIds:bridge.candidateIds,maxRequests:bridge.maxRequests,approvalDigest:hash(terms),publicationAllowed:false,productionEnabled:false};
 return {status:"awaiting_execution_review",preview,api,input,bridge};
}
export async function previewCognitiveAcquisition(args){
 try{const p=await prepare(args);return p.status==="blocked"?p:{status:p.status,preview:p.preview};}
 catch{return blocked("invalid_acquisition_context");}
}
// The caller must provide a current context reader and explicitly injected
// acquisition. Source-worker SQLite owns idempotent retrieval. This API does
// not authorize or persist global resource spending.
export async function runCognitiveAcquisition({readCurrent,packet,workerRef,mappings,approval,filename,acquisition}={}){
 if(typeof readCurrent!=="function"||typeof acquisition!=="function"||!id(approval?.reviewRef))return blocked("explicit_injected_execution_required");
 try{
  const fixed=structuredClone({packet,workerRef,mappings,approval});
  const before=await prepare({context:await readCurrent(),packet:fixed.packet,workerRef:fixed.workerRef,mappings:fixed.mappings});
  if(before.status==="blocked")return before;
  if(fixed.approval.approvalDigest!==before.preview.approvalDigest||fixed.approval.maxRequests!==before.preview.maxRequests||JSON.stringify(fixed.approval.candidateIds)!==JSON.stringify(before.preview.candidateIds))return blocked("execution_approval_mismatch");
  const result=await before.api.run({input:before.input,filename,approval:{approvalDigest:before.bridge.approvalDigest,candidateIds:before.bridge.candidateIds,maxRequests:before.bridge.maxRequests,reviewRef:fixed.approval.reviewRef},acquisition});
  if(!result)return blocked("acquisition_rejected");
  const after=await prepare({context:await readCurrent(),packet:fixed.packet,workerRef:fixed.workerRef,mappings:fixed.mappings});
  if(after.status==="blocked"||after.preview.approvalDigest!==before.preview.approvalDigest)return blocked("context_changed_during_acquisition");
  const byGap=new Map(before.preview.requestBindings.map(b=>[b.gapId,b]));
  const reviewItems=result.receipts.flatMap(receipt=>receipt.bindings.map(m=>{
   const b=byGap.get(m.researchGapId);
   return {researchId:b.researchId,gapId:b.gapId,requestDigest:b.requestDigest,optionId:m.optionId,sourceId:receipt.sourceId,url:receipt.url,sha256:receipt.sha256,byteCount:receipt.byteCount,evidenceRef:receipt.evidenceRef,status:"retrieved-awaiting-factual-review",independence:"not-established"};
  }));
  return {status:result.status,reviewItems,jobs:result.jobs,mode:result.mode,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false};
 }catch{return blocked("acquisition_failed_or_context_unavailable");}
}
