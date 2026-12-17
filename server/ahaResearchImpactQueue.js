// Convert a current, independently reviewed impact proposal into review-only research tasks.
import {createHash} from "node:crypto";
import {readImpactJournal,previewImpactJournal} from "./ahaResearchImpactJournal.js";
import {replayResearchKnowledge} from "./ahaResearchKnowledgeRevision.js";
import {buildResearchQueue} from "./ahaResearchQueue.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
const blocked=reason=>({status:"blocked",reason,sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false});
export async function previewImpactResearchQueue({filename,recordDigest,impact,selections,asOf,editorialApproval=false}={}){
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
  return {status:"awaiting_resource_assessment",...record,approvalDigest:hash(record),sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
 }catch{return blocked("impact_queue_projection_failed");}
}
