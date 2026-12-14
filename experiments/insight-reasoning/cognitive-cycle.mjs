// AHA AI owns reasoning; existing insight modules own discovery and review.
// No new reasoning algorithm, database, automatic publication or paid retry.
import {discoverWork,selectWork} from "./tankekraft-work-register.mjs";
import {prepareInvestigationCatalog,checkInvestigationDraft} from "./investigation-catalog.mjs";
import {reconcileResearchAgenda,currentResearch,enqueueResearch,changeResearch} from "./research-agenda.mjs";
import {prepareGeneratorRequest} from "./generator-research-handoff.mjs";
import {runCatalogCase} from "./hosted-catalog-proposal.mjs";

export function planCognitiveCycle({agenda,...options}){
 const work=discoverWork(options);
 const current=reconcileResearchAgenda({agenda,documents:options.documents,completeSnapshot:options.completeSnapshot??false});
 return {state:work.state,agenda:current,added:work.added,
  tasks:selectWork({state:work.state,documents:options.documents,graph:options.graph,graphApi:options.graphApi,limit:6}),
  research:currentResearch({agenda:current,documents:options.documents}),
  policy:{model_calls:0,canonical_write:false,signals_are_evidence:false}};
}
const blocked=(reason,calls=0)=>({status:"blocked",reason,delegations:calls,canonical_write:false});
const publicOnly=d=>d?.public_research_approved===true&&[d,d.meta].every(x=>!x||!(x.private||x.sensitive||x.private_psychology||x.deleted||x.deleted_at||x.deletedAt||x.archived||["deleted","archived","rejected"].includes(x.status)));
function permitted(context){
 return context.opened_sources.every(s=>context.documents.some(d=>d.id===s.record_id&&publicOnly(d)));
}
// Explicit operator opt-in for external processing. A trusted caller supplies
// a fresh context reader so edited/revoked sources cannot produce a new task.
export async function delegateCognitiveResearch({readCurrent,delegate,publicResearchOptIn=false,now}={}){
 if(publicResearchOptIn!==true)return blocked("explicit_opt_in_required");
 if(typeof readCurrent!=="function"||typeof delegate!=="function"||!Number.isSafeInteger(now)||now<0)return blocked("invalid_cycle_configuration");
 const before=await readCurrent();
 const catalog=prepareInvestigationCatalog(before);
 if(catalog.status!=="ready_for_proposal")return blocked(catalog.reason??catalog.status);
 if(!permitted(before))return blocked("public_editorial_sources_required");
 const frozen=JSON.stringify(catalog.input),task=before.task_id,agenda=JSON.stringify(before.agenda);
 let proposal;
 try{proposal=await delegate(structuredClone(catalog.input));}
 catch{return blocked("aha_ai_failed",1);}
 const after=await readCurrent();
 const fresh=prepareInvestigationCatalog(after);
 if(fresh.status!=="ready_for_proposal"||!permitted(after)||task!==after.task_id||frozen!==JSON.stringify(fresh.input)||agenda!==JSON.stringify(after.agenda))return blocked("context_changed_during_reasoning",1);
 const checked=checkInvestigationDraft({...after,proposal});
 if(checked.status!=="proposal")return blocked(checked.reason??checked.status,1);
 // Insufficient evidence is not a discovery. Retain the draft for review.
 if(proposal.stance==="insufficient")return {status:"insufficient_basis",draft:checked,agenda:after.agenda,delegations:1,canonical_write:false};
 const next=enqueueResearch({...after,proposal,now});
 return {status:next.status==="registered"||next.status==="already_registered"?"research_review_pending":"research_blocked",
  reason:next.reason??null,id:next.id??null,agenda:next.agenda,draft:checked,delegations:1,
  semantic_conclusion:"not_verified",canonical_write:false,automatic_publication:false};
}
// Real AHA AI route via the existing hosted adapter. Never called by the
// local discovery cycle. The adapter enforces one request and model identity.
export function delegateToHostedAha(options){
 return delegateCognitiveResearch({...options,delegate:async input=>{
  const result=await runCatalogCase(input,options.fetcher?{fetcher:options.fetcher}:{});
  if(result.status!=="completed"||result.result?.status!=="proposal")throw Error("aha_proposal_unavailable");
  return result.result.research_proposal;
 }});
}
// Editorial approval is separate from AI output; reuse the existing generator
// gate and do not create a second queue or mark the hypothesis as knowledge.
export function approveCognitiveResearch({agenda,documents,id,now,editorialApproval,...routing}){
 if(editorialApproval!==true)return blocked("explicit_editorial_approval_required");
 const next=changeResearch({agenda,documents,id,to:"queued",now});
 if(next.status!=="updated")return blocked(next.reason);
 const handoff=prepareGeneratorRequest({...routing,agenda:next.agenda,documents,id,editorialApproval});
 if(handoff.status!=="ready_for_generator_review")return {...handoff,agenda};
 return {...handoff,agenda:next.agenda};
}
