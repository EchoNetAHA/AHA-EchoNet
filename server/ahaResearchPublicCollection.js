// Non-RFC bridge to existing fixed-catalog public HTML worker.
// Explicit reviewed plan, no arbitrary URLs, no default network transport.
import {createHash} from "node:crypto";
import {isAbsolute,join} from "node:path";
import {planCognitiveResearchPortfolio} from "./ahaResearchCognitiveHandoff.js";
import {prepareGeneratorRequest} from "../experiments/insight-reasoning/generator-research-handoff.mjs";
import {normalizeSourcePlan,sourcePlanIdentity} from "../experiments/insight-reasoning/public-source-collector.mjs";
import {openResearchJournal,runSourceCollectionRound,verifyCollectedResearch} from "../experiments/insight-reasoning/research-worker-journal.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const id=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=160;
const blocked=reason=>({status:"blocked",reason,receipts:[],publicationAllowed:false,productionEnabled:false});
function prepare({context,researchId,optionId,sourcePlan,reviewRef}={}){
 const p=planCognitiveResearchPortfolio(context);
 if(p.status!=="awaiting_execution_review"||!id(reviewRef))return blocked("reviewed_portfolio_required");
 const b=p.bindings.find(b=>b.researchId===researchId),o=p.portfolio.plan.selected.find(o=>o.id===optionId);
 const selection=context.selections.find(s=>s.id===researchId);
 if(!b||!o||!selection||!o.covers.includes(b.gapId))return blocked("selected_research_required");
 const workerContext={agenda:context.agenda,documents:context.documents,registry:context.registry,validateRegistry:context.validateRegistry,id:researchId,targets:selection.targets,sourceBudget:b.sourceBudget,editorialApproval:true};
 const q=prepareGeneratorRequest(workerContext);
 if(q.status!=="ready_for_generator_review")return blocked("generator_request_unavailable");
 const sources=sourcePlanIdentity(sourcePlan,b.sourceBudget);
 if(sources.some(([,url])=>q.request.source_refs.some(r=>r.url===url)))return blocked("original_source_not_new_evidence");
 const terms={researchId,gapId:b.gapId,requestDigest:b.requestDigest,option:o,sourcePlan:normalizeSourcePlan(sourcePlan,b.sourceBudget),sources,reviewRef,units:p.portfolio.plan.units,available:p.portfolio.ledger.available,eventIds:p.portfolio.ledger.eventIds};
 return {status:"awaiting_collection_review",preview:{...terms,approvalDigest:hash(terms),publicationAllowed:false,productionEnabled:false},workerContext:{...workerContext,sourcePlan:terms.sourcePlan}};
}
export function previewPublicResearchCollection(args){
 try{const p=prepare(args);return p.preview?{status:p.status,preview:p.preview}:p;}catch{return blocked("invalid_collection_plan");}
}
export async function runPublicResearchCollection({readCurrent,approval,directory,fetcher,networkApproved=false,maxAttempts=12}={}){
 if(networkApproved!==true||typeof readCurrent!=="function"||typeof fetcher!=="function"||!isAbsolute(directory??"")||!id(approval?.executionReviewRef))return blocked("explicit_collection_execution_required");
 let journal,requests=0;
 try{
  const expected=approval.approvalDigest;
  const fresh=async()=>{const p=prepare(await readCurrent());if(p.status!=="awaiting_collection_review"||p.preview.approvalDigest!==expected)throw Error("collection_context_changed");return p;};
  const p=await fresh();
  journal=await openResearchJournal(directory,{maxAttempts});
  await journal.enqueue(p.workerContext);
  const result=await runSourceCollectionRound(journal,[p.workerContext],{archiveDirectory:join(directory,"raw-sources"),networkApproved:true,fetcher:async(url,opts)=>{
   const latest=await fresh();
   if(!latest.preview.sources.some(([,u])=>u===url))throw Error("unapproved_source_url");
   requests++;return fetcher(url,opts);
  }});
  const latest=await fresh(),snapshot=await journal.snapshot();
  const receipts=latest.preview.sourcePlan.map(source_id=>verifyCollectedResearch({snapshot,context:latest.workerContext,source_id}));
  if(receipts.some(r=>r.status!=="collected_research_current"))return {...blocked(result.held?"collection_held":"collection_incomplete"),sourceRequests:requests};
  return {status:"awaiting_factual_review",researchId:latest.preview.researchId,requestDigest:latest.preview.requestDigest,receipts:receipts.map(r=>r.receipt),sourceRequests:requests,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false};
 }catch{return {...blocked("collection_context_or_worker_failed"),sourceRequests:requests};}
 finally{if(journal)await journal.close();}
}
