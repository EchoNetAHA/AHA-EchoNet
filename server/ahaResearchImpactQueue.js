// Convert a current, independently reviewed impact proposal into review-only research tasks.
import {createHash} from "node:crypto";
import {readImpactJournal,previewImpactJournal} from "./ahaResearchImpactJournal.js";
import {replayResearchKnowledge} from "./ahaResearchKnowledgeRevision.js";
import {buildResearchQueue} from "./ahaResearchQueue.js";
import {replanResearchPortfolio} from "./ahaResearchDynamicPortfolio.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
const blocked=reason=>({status:"blocked",reason,sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false});
async function projectImpactResearchQueue({filename,recordDigest,impact,selections,asOf,editorialApproval=false}={}){
 if(editorialApproval!==true||!sha(recordDigest)||!Array.isArray(selections)||!selections.length||selections.length>32||selections.some(s=>!id(s?.claim)||!id(s.version)||typeof s.question!=="string"||s.question.trim()!==s.question||!s.question.length||s.question.length>4000||!Array.isArray(s.products)||!s.products.length||s.products.length>32||!s.products.every(id)||new Set(s.products).size!==s.products.length)||new Set(selections.map(s=>s.claim)).size!==selections.length)return blocked("explicit_research_selection_required");
 try{
  const stored=readImpactJournal({filename,recordDigest,localReadApproved:true});
  if(stored.status!=="historical_impact_record")return blocked("current_journal_record_required");
  const current=await previewImpactJournal({impact,editorialApproval:true});
  if(current.status!=="awaiting_local_journal_commit"||current.approvalDigest!==recordDigest||JSON.stringify(current.record)!==JSON.stringify(stored.record))return blocked("journal_context_changed");
  const ledger=replayResearchKnowledge([...impact.events,current.record.event],impact.subscriptions??[]);
  if(!ledger)return blocked("invalid_projected_ledger");
  const bindings=[],items=[];
  for(const s of selections){
   const r=current.record.reopened.find(x=>x.claim===s.claim&&x.version===s.version);
   const h=ledger.heads.find(x=>x.claim===s.claim&&x.version===s.version);
   const v=ledger.versions.find(x=>x.id===s.version&&x.claim===s.claim);
   if(!r||!h||!v||h.status!==r.reason||!["contested","stale","withdrawn"].includes(r.reason))return blocked("selection_not_current_reopened_claim");
   // Scope and version come from the projected ledger. Products and question are explicit planning inputs.
   const claim="revision:"+hash([s.claim,s.version,h.scope]);
   const scope=h.scope;
   items.push({claim,scope,question:s.question,products:[...s.products].sort(),rules:[{id:"independent-reassessment",kind:"insight-review",policyRef:"aha:impact-research-v1",observed:{snapshotRef:"sha256:"+recordDigest,state:"pending"}}]});
   bindings.push({claim,scope,knowledgeClaim:s.claim,knowledgeVersion:s.version,reason:r.reason,statement:v.statement,journalDigest:recordDigest});
  }
  const batch={batchId:"impact:"+recordDigest,adapter:"knowledge-impact-journal",sourceRef:"sha256:"+recordDigest,items};
  const queue=buildResearchQueue([batch],asOf);
  if(!queue||queue.unassessed.length!==bindings.length||queue.assessed.length||queue.conflicted.length)return blocked("research_queue_projection_failed");
  for(const b of bindings){const g=queue.unassessed.find(x=>x.claim===b.claim&&x.scope===b.scope);if(!g)return blocked("gap_binding_missing");b.gapId=g.id;}
  const record={schema:"aha_impact_research_queue_v1",journalDigest:recordDigest,asOf,queue,bindings};
  return {status:"awaiting_resource_assessment",...record,batch,approvalDigest:hash(record),sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
 }catch{return blocked("impact_queue_projection_failed");}
}

export async function previewImpactResearchQueue(context){
 const {batch,...preview}=await projectImpactResearchQueue(context);
 return preview;
}
// Resource estimates are explicit reviewed inputs, not inferred from a journal entry.
// Every estimate and option is tied to the same fresh queue snapshot.
export async function planImpactResearchPortfolio({context,queueDigest,assessments=[],investigations=[],budgets,units,events=[],previousSelectedIds=[],editorialApproval=false}={}){
 if(editorialApproval!==true||!sha(queueDigest))return blocked("explicit_impact_portfolio_required");
 try{
  const p=await projectImpactResearchQueue(context);
  if(p.status!=="awaiting_resource_assessment"||p.approvalDigest!==queueDigest)return blocked("impact_queue_changed");
  const bindings=new Map(p.bindings.map(b=>[b.gapId,b]));
  const matches=x=>bindings.has(x?.gapId)&&x.queueDigest===queueDigest;
  if(!Array.isArray(assessments)||assessments.length>32||assessments.some(x=>!matches(x))||new Set(assessments.map(x=>x.gapId)).size!==assessments.length)return blocked("invalid_or_stale_resource_assessment");
  const rows=assessments.map(({gapId,consequence,knowledgeValue,sourceReadiness,resources,evidenceRef,reviewerRef})=>({gapId,consequence,knowledgeValue,sourceReadiness,resources,evidenceRef,reviewerRef}));
  const queue=buildResearchQueue([p.batch],p.asOf,rows);
  if(!queue||queue.conflicted.length)return blocked("invalid_resource_assessment");
  const assessed=new Set(queue.assessed.map(x=>x.id));
  if(!Array.isArray(investigations)||investigations.length>16||investigations.some(i=>!id(i?.id)||!Array.isArray(i.covers)||!i.covers.length||i.covers.length>32||i.covers.some(c=>!matches(c)||!assessed.has(c.gapId))||new Set(i.covers.map(c=>c.gapId)).size!==i.covers.length)||new Set(investigations.map(i=>i.id)).size!==investigations.length)return blocked("invalid_or_stale_investigation");
  const options=investigations.map(i=>{
   const covers=i.covers.map(c=>c.gapId).sort(),resources={cost:i.resources?.cost,time:i.resources?.time,effort:i.resources?.effort};
   return {id:"impact-option:"+hash([queueDigest,i.id,covers,resources,i.evidenceRef,i.reviewerRef]),localOptionId:i.id,covers,resources,evidenceRef:i.evidenceRef,reviewerRef:i.reviewerRef};
  });
  const portfolio=replanResearchPortfolio({queue,investigations:options.map(({localOptionId,...o})=>o),budgets,units,events,previousSelectedIds});
  if(!portfolio)return blocked("invalid_budget_or_portfolio");
  const record={schema:"aha_impact_portfolio_v1",queueDigest,queue,bindings:p.bindings,options,portfolio};
  return {status:"awaiting_execution_review",...record,approvalDigest:hash(record),sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
 }catch{return blocked("impact_portfolio_failed");}
}
