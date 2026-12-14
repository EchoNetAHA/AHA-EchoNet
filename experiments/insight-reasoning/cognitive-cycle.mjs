// AHA AI owns reasoning; existing insight modules own discovery and review.
// No new reasoning algorithm, database, automatic publication or paid retry.
import {discoverWork,selectWork,selectResumableGraphWork} from "./tankekraft-work-register.mjs";
import {prepareInvestigationCatalog,checkInvestigationDraft} from "./investigation-catalog.mjs";
import {reconcileResearchAgenda,currentResearch,enqueueResearch,changeResearch} from "./research-agenda.mjs";
import {prepareGeneratorRequest} from "./generator-research-handoff.mjs";
import {runCatalogCase} from "./hosted-catalog-proposal.mjs";
import {deriveHypothesisMemory} from "./hypothesis-history.mjs";
import {readV32ReasoningReviewContext} from "./generator-v32-reasoning-context.mjs";

export function planCognitiveCycle({agenda,...options}){
 const work=discoverWork(options);
 const current=reconcileResearchAgenda({agenda,documents:options.documents,completeSnapshot:options.completeSnapshot??false});
 const tasks=selectWork({state:work.state,documents:options.documents,graph:options.graph,graphApi:options.graphApi,limit:6});
 const research=currentResearch({agenda:current,documents:options.documents});
 return {state:work.state,agenda:current,added:work.added,tasks,research,associationPass:work.association.pass,
  continuation:prioritizeContinuation({state:work.state,documents:options.documents,tasks,research,graphContinuation:selectResumableGraphWork({state:work.state,graph:options.graph,graphApi:options.graphApi})}),
  policy:{model_calls:0,canonical_write:false,signals_are_evidence:false}};
}
const blocked=(reason,calls=0)=>({status:"blocked",reason,delegations:calls,canonical_write:false});
const publicOnly=d=>d?.public_research_approved===true&&[d,d.meta].every(x=>!x||!(x.private||x.sensitive||x.private_psychology||x.deleted||x.deleted_at||x.deletedAt||x.archived||["deleted","archived","rejected"].includes(x.status)));
function permitted(context){
 return context.opened_sources.every(s=>context.documents.some(d=>d.id===s.record_id&&publicOnly(d)));
}
// Explicit operator opt-in for external processing. A trusted caller supplies
// a fresh context reader so edited/revoked sources cannot produce a new task.
// Explicitly opted-in research context, scoped to the very same current
// source pair. No new premise IDs, excerpts, reviewer identities or evidence.
export function prepareCognitiveResearchContext(context){
 const scoped=context.documents.filter(d=>context.opened_sources.some(r=>r.record_id===d.id&&r.revision===d.revision&&r.url===d.url&&r.text===d.text));
 const view=deriveResearchMemory({agenda:context.agenda,documents:scoped,hypothesisHistories:context.hypothesisHistories});
 const short=x=>x.slice(0,500);
 const previous_work=view.entries.filter(r=>r.parent_task_id===context.task_id).slice(-4).map(r=>({
  state:r.state,question:short(r.question),hypothesis:short(r.hypothesis_to_test),limitation:short(r.known_limitation),alternative:short(r.alternative_to_test)
 }));
 const previous_hypotheses=view.hypotheses.cases.slice(-3).map(h=>({
  status:h.status,revisions:h.revisions.slice(-4).map(r=>({action:r.action,status:r.status,claim:short(r.claim)}))
 }));
 return {previous_work,previous_hypotheses,verification:"review_context_only_not_evidence"};
}
export async function delegateCognitiveResearch({readCurrent,delegate,publicResearchOptIn=false,researchMemoryOptIn=false,reviewHistoryOptIn=false,reviewHistoryDirectory,allowTestReviewContext=false,now}={}){
 if(publicResearchOptIn!==true)return blocked("explicit_opt_in_required");
 if(reviewHistoryOptIn===true&&researchMemoryOptIn!==true)return blocked("explicit_review_memory_opt_in_required");
 if(typeof readCurrent!=="function"||typeof delegate!=="function"||!Number.isSafeInteger(now)||now<0)return blocked("invalid_cycle_configuration");
 const before=await readCurrent();
 const catalog=prepareInvestigationCatalog(before);
 if(catalog.status!=="ready_for_proposal")return blocked(catalog.reason??catalog.status);
 if(!permitted(before))return blocked("public_editorial_sources_required");
 const frozen=JSON.stringify(catalog.input),task=before.task_id,agenda=JSON.stringify(before.agenda);
 let researchContext=null,reviewIdentity=null;
 try{if(researchMemoryOptIn===true)researchContext=prepareCognitiveResearchContext(before);
  if(reviewHistoryOptIn===true){const review=await readV32ReasoningReviewContext({directory:reviewHistoryDirectory,context:before,allowTestReviewContext});researchContext={...researchContext,source_review_context:review.context};reviewIdentity=review.identity;}
 }
 catch{return blocked("research_memory_unavailable");}
 const memoryIdentity=JSON.stringify(researchContext);
 let proposal;
 try{proposal=await delegate(structuredClone(catalog.input),researchContext===null?undefined:structuredClone(researchContext));}
 catch{return blocked("aha_ai_failed",1);}
 const after=await readCurrent();
 const fresh=prepareInvestigationCatalog(after);
 if(fresh.status!=="ready_for_proposal"||!permitted(after)||task!==after.task_id||frozen!==JSON.stringify(fresh.input)||agenda!==JSON.stringify(after.agenda))return blocked("context_changed_during_reasoning",1);
 if(researchMemoryOptIn===true){
  try{let current=prepareCognitiveResearchContext(after);
   if(reviewHistoryOptIn===true){const review=await readV32ReasoningReviewContext({directory:reviewHistoryDirectory,context:after,allowTestReviewContext});if(review.identity!==reviewIdentity)return blocked("context_changed_during_reasoning",1);current={...current,source_review_context:review.context};}
   if(JSON.stringify(current)!==memoryIdentity)return blocked("context_changed_during_reasoning",1);}
  catch{return blocked("context_changed_during_reasoning",1);}
 }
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
 if(options.allowTestReviewContext===true&&!options.fetcher)return Promise.resolve(blocked("test_review_context_requires_injected_transport"));
 return delegateCognitiveResearch({...options,delegate:async (input,researchContext)=>{
  const result=await runCatalogCase(input,{...(options.fetcher?{fetcher:options.fetcher}:{}),researchContext});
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

// A derived view of current work, not another queue. Open source tasks resume
// before new discovery at equal age. Research proposals need human review;
// queued/collecting work is only a hint to the existing generator worker.
export function prioritizeContinuation({state,documents,tasks,research,graphContinuation=[],limit=6}){
 if(!Number.isInteger(limit)||limit<1||limit>24)throw Error("invalid_continuation_limit");
 const active=research.filter(r=>["proposed","queued","collecting","review"].includes(r.state));
 const parents=new Set(research.map(r=>r.parent_task_id));
 const byId=new Map(documents.map(d=>[d.id,d]));
 const visible=r=>r.refs.every(ref=>{const d=byId.get(ref.id);return d?.approved_for_local_analysis===true&&d.revision===ref.revision&&d.url===ref.url&&[d,d.meta].every(x=>!x||!(x.private||x.sensitive||x.private_psychology||x.deleted||x.deleted_at||x.deletedAt||x.archived||["deleted","archived","rejected"].includes(x.status)));});
 const rows=[
  ...active.map(r=>({id:r.id,kind:r.state==="proposed"?"review_hypothesis":r.state==="review"?"review_evidence":r.state==="queued"?"generator_collection":"check_generator_progress",priority:r.priority,created_at:r.created_at,resume:true})),
  ...state.associations.rows.filter(r=>["curating","review"].includes(r.state)&&!parents.has(r.id)&&visible(r)).map(r=>({id:r.id,kind:r.state==="curating"?"resume_curation":"review_source_pair",priority:1,created_at:r.created_at,resume:true})),
  ...graphContinuation.filter(r=>!parents.has(r.id)).map(r=>({id:r.id,kind:r.state==="review"?"review_graph_investigation":"resume_graph_investigation",priority:r.priority,created_at:r.created_at,resume:true})),
  ...tasks.filter(r=>!parents.has(r.id)).map(r=>({id:r.id,kind:r.work_kind==="graph_investigation"?"investigate_graph_signal":"open_source_pair",priority:r.priority,created_at:r.created_at,resume:false}))
 ];
 // Oldest work first prevents starvation. No similarity or priority score
 // is interpreted as factual confidence or model permission.
 return rows.sort((a,b)=>a.created_at-b.created_at||Number(b.resume)-Number(a.resume)||b.priority-a.priority||a.id.localeCompare(b.id)).slice(0,limit);
}


// Read-only research memory over the existing agenda, not another archive.
// A workflow decision is not evidence that a hypothesis is true or false.
export function deriveResearchMemory({agenda,documents,hypothesisHistories}){
 const eligible=documents.filter(d=>d.approved_for_local_analysis===true&&publicOnly(d));
 const rows=currentResearch({agenda,documents:eligible});
 const states={proposed:0,queued:0,collecting:0,review:0,closed:0,dismissed:0};
 for(const row of rows)states[row.state]++;
 const entries=rows.map(r=>({
  id:r.id,parent_task_id:r.parent_task_id,state:r.state,question:r.question,
  hypothesis_to_test:r.hypothesis_to_test,known_limitation:r.known_limitation,
  alternative_to_test:r.alternative_to_test,source_refs:r.source_refs,
  created_at:r.created_at,updated_at:r.updated_at,
  assessment:"not_established_by_workflow",requires_independent_review:true
 }));
 return {status:"current_research_memory",counts:states,
  active_count:states.proposed+states.queued+states.collecting+states.review,
  terminal_count:states.closed+states.dismissed,entries,hypotheses:deriveHypothesisMemory({histories:hypothesisHistories,documents:eligible}),
  policy:{derived_only:true,canonical_write:false,model_calls:0,automatic_verification:false}};
}
