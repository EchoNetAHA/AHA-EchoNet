// Cross-branch compatibility adapter. The research ledger owns dependency
// propagation; experimental hypothesis history is NOT a knowledge ledger.
// No writes, subscriptions, automatic activation or inferred product links.
import {validateHypothesisHistory} from "./hypothesis-history.mjs";
const str=(x,n=160)=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=n;
const fail=s=>{throw Error(s)};
export function previewHypothesisImpact({history,events,subscriptions,replayResearchKnowledge,binding,decision,editorialApproval=false}={}){
 const h=validateHypothesisHistory(history),entry=h.entries.at(-1);
 if(typeof replayResearchKnowledge!=="function"||!entry||!["review","qualify","withdraw"].includes(entry.action))fail("reviewed_history_required");
 const before=replayResearchKnowledge(events,subscriptions);
 if(!before)fail("invalid_research_ledger");
 if(!binding||!str(binding.claim)||!str(binding.version)||!str(binding.scope)||binding.historyEntry!==entry.id)fail("explicit_claim_binding_required");
 const head=before.heads.find(x=>x.claim===binding.claim);
 const v=before.versions.find(x=>x.id===binding.version);
 if(!head||head.version!==binding.version||head.scope!==binding.scope||v?.status!=="active"||v.statement!==(entry.prior_claim??entry.proposal.claim))fail("claim_binding_not_current");
 const policy={preview_only:true,canonical_write:false,publication_allowed:false,automatic_activation:false,model_calls:0};
 // Insufficient evidence alone is neither withdrawal nor contradiction.
 const reviewRequest={claim:binding.claim,version:binding.version,history_entry:entry.id,history_status:entry.status,action:"editorial-impact-review",status:"proposed"};
 if(decision===undefined)return {status:"review_required",reviewRequest,notices:[],policy};
 if(editorialApproval!==true||!decision||!str(decision.id)||!str(decision.reviewRef)||!str(decision.reason,4000)||!["withdraw","contest"].includes(decision.action))fail("explicit_impact_decision_required");
 if(decision.action==="withdraw"&&entry.status!=="withdrawn"||decision.action==="contest"&&!["contested","counterevidence_requires_review"].includes(entry.status))fail("decision_not_supported_by_history");
 const event={id:decision.id,claim:binding.claim,scope:binding.scope,expected:binding.version,action:decision.action,evidenceRef:"hypothesis-history:"+entry.id,reviewRef:decision.reviewRef,reason:decision.reason};
 const after=replayResearchKnowledge([...events,event],subscriptions);
 if(!after)fail("ledger_preview_rejected");
 const notices=after.outbox.filter(n=>n.event===event.id);
 return {status:"impact_preview",reviewRequest,event,changes:after.journal.at(-1).changes,notices,reopened:after.reopened,policy};
}
