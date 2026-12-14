// Separate session-local research agenda. No new source retrieval or model calls.
// Admission must pass the current investigation catalog. Research questions
// are hypotheses to investigate, never new evidence or approved insights.
import {prepareFollowup} from "./investigation-followup.mjs";
import {planExplanatoryInvestigation} from "./mechanism-register.mjs";
import {planOutcomeResearch,validateOutcomeRequirement} from "./outcome-research-plan.mjs";
import {planOutcomeChallenge} from "./outcome-challenge.mjs";
const SCHEMA="aha_research_agenda_v1",MAX=128;
const time=x=>Number.isSafeInteger(x)&&x>=0;
const str=x=>typeof x==="string"&&x.trim().length>0&&x.length<=3000;
const fail=s=>{throw Error(s)};
const norm=s=>s.normalize("NFC").toLocaleLowerCase("nb").trim().replace(/\s+/gu," ").replace(/[.!?]+$/u,"").trim();
const allowed=d=>d?.approved_for_local_analysis===true&&[d,d.meta].every(x=>!x||!(x.private===true||x.private_psychology===true||x.sensitive===true||x.deleted===true||x.deleted_at||x.deletedAt||x.archived===true||["deleted","archived","rejected"].includes(x.status)));
const idOf=(refs,question)=>JSON.stringify(["research_followup_v1",...refs.map(r=>[r.record_id,r.revision,r.url]),norm(question)]);
const states=["proposed","queued","collecting","review","closed","dismissed"];
const transitions={proposed:["queued","dismissed"],queued:["collecting","dismissed"],collecting:["queued","review","dismissed"],review:["collecting","closed","dismissed"],closed:[],dismissed:[]};
export function emptyResearchAgenda(){return {schema:SCHEMA,rows:[]};}
export function validateResearchAgenda(agenda){
 if(agenda?.schema!==SCHEMA||!Array.isArray(agenda.rows)||agenda.rows.length>MAX)fail("invalid_research_agenda");
 const rows=agenda.rows.map(r=>{
  if(!r||!str(r.parent_task_id)||!str(r.question)||!str(r.hypothesis_to_test)||!str(r.known_limitation)||!str(r.alternative_to_test)||!Array.isArray(r.source_refs)||r.source_refs.length<2||r.source_refs.length>8||r.source_refs.some(s=>!str(s?.record_id)||!str(s.revision)||!str(s.url))||new Set(r.source_refs.map(s=>s.record_id)).size!==r.source_refs.length||new Set(r.source_refs.map(s=>s.url)).size!==r.source_refs.length||!states.includes(r.state)||!time(r.created_at)||!time(r.updated_at)||r.updated_at<r.created_at||![1,2,3].includes(r.priority))fail("invalid_research_row");
  const source_refs=r.source_refs.map(({record_id,revision,url})=>({record_id,revision,url})).sort((a,b)=>a.record_id.localeCompare(b.record_id));
  if(r.id!==idOf(source_refs,r.question))fail("invalid_research_id");
  return {id:r.id,parent_task_id:r.parent_task_id,source_refs,question:r.question,hypothesis_to_test:r.hypothesis_to_test,known_limitation:r.known_limitation,alternative_to_test:r.alternative_to_test,state:r.state,priority:r.priority,created_at:r.created_at,updated_at:r.updated_at,...(r.evidence_requirement===undefined?{}:{evidence_requirement:validateOutcomeRequirement(r.evidence_requirement)})};
 });
 if(new Set(rows.map(r=>r.id)).size!==rows.length)fail("duplicate_research_id");
 return {schema:SCHEMA,rows};
}
function indexOf(documents){
 if(!Array.isArray(documents)||documents.length>64)fail("research_snapshot_budget");
 const index=new Map();
 for(const d of documents){if(!str(d?.id)||index.has(d.id))fail("invalid_research_snapshot");index.set(d.id,d);}
 return index;
}
function matches(ref,d){return allowed(d)&&d.id===ref.record_id&&d.revision===ref.revision&&d.url===ref.url;}
export function reconcileResearchAgenda({agenda,documents,completeSnapshot=false}){
 const q=validateResearchAgenda(agenda),index=indexOf(documents);
 // Remove metadata and hypothesis text when parent approval is revoked or
 // revision changes. Missing partial batches merely suspend visibility.
 q.rows=q.rows.filter(r=>!r.source_refs.some(ref=>index.has(ref.record_id)?!matches(ref,index.get(ref.record_id)):completeSnapshot));
 return q;
}
export function enqueueResearch({agenda,now,priority=1,proposal,...context}){
 if(!time(now)||![1,2,3].includes(priority))fail("invalid_research_options");
 const q=reconcileResearchAgenda({agenda,documents:context.documents});
 const result=prepareFollowup({...context,proposal});
 if(result.status!=="proposed_research")return {status:"blocked",reason:result.reason,agenda:q};
 const source_refs=result.source_refs.slice().sort((a,b)=>a.record_id.localeCompare(b.record_id));
 const id=idOf(source_refs,result.question);
 if(q.rows.some(r=>r.id===id))return {status:"already_registered",agenda:q,id};
 if(q.rows.length>=MAX)return {status:"capacity_reached",agenda:q};
 q.rows.push({id,parent_task_id:result.parent_task_id,source_refs,question:result.question,hypothesis_to_test:result.hypothesis_to_test,known_limitation:result.known_limitation,alternative_to_test:result.alternative_to_test,state:"proposed",priority,created_at:now,updated_at:now});
 return {status:"registered",agenda:validateResearchAgenda(q),id};
}
export function currentResearch({agenda,documents}){
 const index=indexOf(documents);
 return validateResearchAgenda(agenda).rows.filter(r=>r.source_refs.every(ref=>matches(ref,index.get(ref.record_id)))).sort((a,b)=>a.created_at-b.created_at||b.priority-a.priority||a.id.localeCompare(b.id));
}
export function changeResearch({agenda,documents,id,to,now,priority}){
 if(!time(now)||priority!==undefined&&![1,2,3].includes(priority))fail("invalid_research_options");
 const q=reconcileResearchAgenda({agenda,documents}),r=q.rows.find(r=>r.id===id);
 if(!r||!currentResearch({agenda:q,documents}).some(x=>x.id===id)||now<r.updated_at||!transitions[r.state].includes(to))return {status:"blocked",reason:"research_transition_unavailable",agenda:q};
 r.state=to;r.updated_at=now;if(priority!==undefined)r.priority=priority;
 return {status:"updated",agenda:validateResearchAgenda(q)};
}

// A mechanism-specific follow-up must originate in the same checked draft
// and the current source snapshot. Register questions only, never evidence.
// The ordinary review/queue transitions and generator gate still apply.
export function enqueueMechanismResearch({agenda,now,priority=1,proposal,mechanism,editorialApproval=false,...context}={}){
 if(!time(now)||![1,2,3].includes(priority))fail("invalid_research_options");
 const q=reconcileResearchAgenda({agenda,documents:context.documents});
 const blocked=reason=>({status:"blocked",reason,agenda:q,registered:0,model_calls:0,source_requests:0});
 if(editorialApproval!==true)return blocked("explicit_editorial_approval_required");
 const checked=prepareFollowup({...context,proposal});
 if(checked.status!=="proposed_research")return blocked(checked.reason);
 if(!mechanism||mechanism.claim!==checked.hypothesis_to_test||mechanism.boundary!==checked.known_limitation||mechanism.alternative!==checked.alternative_to_test||mechanism.next_check!==checked.question)return blocked("mechanism_draft_mismatch");
 if(!checked.source_refs.every(ref=>context.documents.some(d=>matches(ref,d)&&d.public_research_approved===true)))return blocked("public_editorial_sources_required");
 // Recompute from the validated hypothesis. No external plan, catalog,
 // or model-supplied assessment may mark any check as supported here.
 const plan=planExplanatoryInvestigation({proposal:mechanism});
 if(plan.status!=="research_gaps_identified"||!Array.isArray(plan.tasks)||!plan.tasks.length)return blocked("invalid_mechanism_research_plan");
 const source_refs=checked.source_refs.slice().sort((a,b)=>a.record_id.localeCompare(b.record_id));
 const rows=[];
 for(const task of plan.tasks){
  const question=mechanismResearchQuestion(plan,task);
  const limitation=checked.known_limitation+" Kontroll "+task.check_id+": "+task.state+". Minste evidensstyrke: "+task.minimum_strength+". Ikke faglig verifisert.";
  if(!str(question)||!str(limitation))return blocked("mechanism_question_size_limit");
  const id=idOf(source_refs,question);
  rows.push({id,parent_task_id:checked.parent_task_id,source_refs,question,hypothesis_to_test:checked.hypothesis_to_test,known_limitation:limitation,alternative_to_test:checked.alternative_to_test,state:"proposed",priority,created_at:now,updated_at:now});
 }
 const fresh=rows.filter(row=>!q.rows.some(r=>r.id===row.id));
 if(q.rows.length+fresh.length>MAX)return {...blocked("capacity_reached"),status:"capacity_reached"};
 q.rows.push(...fresh);
 return {status:fresh.length?"registered":"already_registered",agenda:validateResearchAgenda(q),ids:rows.map(r=>r.id),registered:fresh.length,model_calls:0,source_requests:0,automatic_collection:false};
}

// Keep the exact research question identity shared with the return path.
export function mechanismResearchQuestion(plan,task){
 const roles=Object.entries(plan.roles).map(([role,value])=>role+": "+value).join("; ");
 return task.question+" Mekanisme: "+plan.mechanism_id+". Kontroll: "+task.check_id+". Hypotese: "+plan.hypothesis+". Roller: "+roles+". Alternativ: "+plan.alternative;
}

// Multi-source admission for a reviewed outcome claim. The catalog is
// checked again and every exact source excerpt is bound to a current,
// explicitly public-approved local document and revision.
export function enqueueOutcomeResearch({agenda,documents,input,proposal,review,challengeReview,sourceBindings,parent_task_id,editorialApproval=false,now,priority=2}={}){
 if(!time(now)||![1,2,3].includes(priority))fail("invalid_research_options");
 const q=reconcileResearchAgenda({agenda,documents});
 const blocked=reason=>({status:"blocked",reason,agenda:q,registered:0,model_calls:0,source_requests:0});
 if(editorialApproval!==true)return blocked("explicit_editorial_approval_required");
 if(!str(parent_task_id)||!Array.isArray(input?.sources)||input.sources.length<2||input.sources.length>8||!Array.isArray(sourceBindings)||sourceBindings.length!==input.sources.length)return blocked("invalid_outcome_source_bindings");
 const refs=[];
 for(const source of input.sources){
  const bindings=sourceBindings.filter(b=>b?.source_id===source.id);
  if(bindings.length!==1)return blocked("invalid_outcome_source_bindings");
  const b=bindings[0],d=documents.find(x=>x.id===b.record_id);
  if(!allowed(d)||d.public_research_approved!==true||!str(b.revision)||d.revision!==b.revision||d.url!==source.url||d.text!==source.text)return blocked("outcome_source_not_current_or_public");
  try{const u=new URL(d.url);if(u.protocol!=="https:"||u.username||u.password)return blocked("invalid_outcome_source_url");}catch{return blocked("invalid_outcome_source_url");}
  refs.push({record_id:d.id,revision:d.revision,url:d.url});
 }
 if(new Set(refs.map(r=>r.record_id)).size!==refs.length||new Set(refs.map(r=>r.url)).size!==refs.length)return blocked("duplicate_outcome_source");
 const plan=challengeReview===undefined?planOutcomeResearch({input,proposal,review}):planOutcomeChallenge({input,proposal,review,challengeReview});
 if(plan.status!=="research_gaps_identified")return {...blocked(plan.reason),plan};
 const source_refs=refs.sort((a,b)=>a.record_id.localeCompare(b.record_id)),rows=[];
 for(const t of plan.tasks){
  const question=t.question+" Hypothesis under review: "+proposal.claim;
  const limitation=proposal.limitation+" Outcome review: "+plan.reason+". Evidence requested; effect not verified.";
  if(!str(question)||!str(limitation))return blocked("outcome_question_size_limit");
  const id=idOf(source_refs,question);
  rows.push({id,parent_task_id,source_refs,question,hypothesis_to_test:proposal.claim,known_limitation:limitation,alternative_to_test:proposal.alternative,state:"proposed",priority,created_at:now,updated_at:now,evidence_requirement:t.requirement});
 }
 for(const row of rows){const old=q.rows.find(r=>r.id===row.id);if(old&&(JSON.stringify(old.evidence_requirement)!==JSON.stringify(row.evidence_requirement)||old.parent_task_id!==row.parent_task_id||old.alternative_to_test!==row.alternative_to_test))return blocked("outcome_identity_conflict");}
 const fresh=rows.filter(r=>!q.rows.some(old=>old.id===r.id));
 if(q.rows.length+fresh.length>MAX)return {...blocked("capacity_reached"),status:"capacity_reached"};
 q.rows.push(...fresh);
 return {status:fresh.length?"registered":"already_registered",agenda:validateResearchAgenda(q),ids:rows.map(r=>r.id),registered:fresh.length,plan,model_calls:0,source_requests:0,automatic_collection:false};
}
