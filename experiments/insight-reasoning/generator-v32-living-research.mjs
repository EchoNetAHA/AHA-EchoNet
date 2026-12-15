// Research overlay on the EXISTING living views. No draft is promoted to insight.
import {createHash} from "node:crypto";
import {snapshotFromV32} from "./generator-v32-bridge.mjs";
import {deriveV32ReviewHistory,runV32ReviewHistory} from "./generator-v32-review-history.mjs";
import {deriveCognitiveOrganization} from "./cognitive-organization.mjs";
import {validateLiving,emptyLiving} from "./living-collections.mjs";
import {currentResearch} from "./research-agenda.mjs";
import {loadOfflineCognitiveApis} from "./run-cognitive-cycle.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=r=>{throw Error(r);};
const key=x=>typeof x==="string"?x.normalize("NFC").trim().toLowerCase().replace(/\s+/gu," "):"";
function organizationInputs(context,subscriptions,conceptBindings){
 const snapshot=snapshotFromV32(context),state=validateLiving(subscriptions??emptyLiving());
 if(!Array.isArray(conceptBindings)||conceptBindings.length>512)fail("living_research_binding_budget");
 const seen=new Set(),byDoc=new Map(),stale=[];
 for(const b of conceptBindings){
  if(b?.schema!=="aha_v32_concept_binding_v1"||b.editorialApproval!==true||typeof b.recordId!=="string"||typeof b.revision!=="string"||typeof b.url!=="string"||!b.concept||key(b.concept)!==b.concept||!state.subscriptions.some(s=>s.concept===b.concept))fail("living_research_binding_invalid");
  const id=hash([b.recordId,b.concept]);if(seen.has(id))fail("living_research_duplicate_binding");seen.add(id);
  const d=snapshot.documents.find(d=>d.id===b.recordId&&d.revision===b.revision&&d.url===b.url);
  if(!d){stale.push(id);continue;}
  if(!byDoc.has(d.id))byDoc.set(d.id,[]);
  byDoc.get(d.id).push(b.concept);
 }
 // Ephemeral labels only: never mutate source documents or the persistent
 // worker's revision fingerprints. No inferred or provisional insight inputs.
 const documents=snapshot.documents.map(d=>({...d,concepts:[...(byDoc.get(d.id)??[])].sort()}));
 return {documents,state,staleBindings:stale.length};
}
export function validateV32ConceptBindings({context,subscriptions,conceptBindings=[]}={}){
 const {documents,staleBindings}=organizationInputs(context,subscriptions,conceptBindings);
 return {approvedDocuments:documents.length,staleBindings};
}
function buildView({context,historyView,subscriptions,conceptBindings=[],apis}){
 const {documents,state,staleBindings}=organizationInputs(context,subscriptions,conceptBindings);
 if(historyView?.status!=="review_history_derived"||historyView.plan?.reportDigest!==context.report.reportDigest||historyView.plan.agendaDigest!==hash(context.agenda))fail("living_research_history_not_current");
 const rows=currentResearch({agenda:context.agenda,documents}).filter(r=>["proposed","queued","collecting","review"].includes(r.state));
 const base=deriveCognitiveOrganization({documents,insights:[],subscriptions:state,apis}).view;
 const collections=base.collections.map(collection=>{
  const members=new Set(collection.documents.map(d=>d.id));
  const questions=rows.filter(r=>r.source_refs.some(ref=>members.has(ref.record_id))).map(r=>{
   const id=hash(r.id),history=historyView.lineages.filter(l=>l.researchId===r.id);
   const sourceIds=r.source_refs.map(ref=>ref.record_id);
   const trail=history.flatMap(l=>l.revisions.map((v,i)=>({id:hash([l.linkKey,l.head,i]),sourceId:l.sourceId,action:v.action,at:v.at,disposition:v.disposition,assessmentStatus:l.status}))).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id));
   return {id,question:r.question,state:r.state,sourceIds,memberSourceIds:sourceIds.filter(x=>members.has(x)),membership:sourceIds.every(x=>members.has(x))?"all_parent_sources":"partial_parent_sources",trail,requiresReview:true,truthStatus:"not_established"};
  });
  // Deliberately separate graph layer. Base list/path/map and insight engine
  // are unchanged. An assessment node is a workflow event, not a source fact.
  const nodes=[],edges=[];
  for(const q of questions){
   const qid="research:"+q.id;nodes.push({id:qid,type:"research_question",title:q.question,truthStatus:"not_established"});
   for(const id of q.memberSourceIds)edges.push({from:qid,to:"document:"+id,type:"research_parent_source"});
   for(const v of q.trail){
    const vid="assessment:"+v.id;nodes.push({id:vid,type:"review_event",title:v.disposition??v.action,at:v.at});
    edges.push({from:qid,to:vid,type:"recorded_review_event"});
   }
  }
  return {...collection,research:{status:"derived_review_only",questions,researchTrail:questions.flatMap(q=>q.trail.map(v=>({...v,researchId:q.id}))).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id)),network:{nodes,edges},canonicalWrite:false}};
 });
 return {status:"living_research_derived",collections,projectionStatus:base.projection_status,staleBindings,withheldLineages:historyView.withheldLineages,historyHead:historyView.head,policy:{derivedOnly:true,canonicalWrite:false,listsWrite:false,pathsWrite:false,mindmapWrite:false,modelCalls:0,publicationAllowed:false}};
}
export function deriveV32LivingResearch({context,history,subscriptions,conceptBindings=[],apis}={}){
 const historyView=deriveV32ReviewHistory({history,context});
 return buildView({context,historyView,subscriptions,conceptBindings,apis});
}
// Read the V30 durable archive via its existing reader, then build a view
// with the actual legacy organizing APIs. No additional persistent store.
export async function readV32LivingResearch({directory,readCurrent,subscriptions,conceptBindings=[]}={}){
 if(typeof readCurrent!=="function")fail("living_research_context_required");
 const {apis}=await loadOfflineCognitiveApis();
 const first=await readCurrent(),identity=hash([first.report,first.approvals,first.agenda,first.plan,first.discovery]);
 const stable=async()=>{
  const next=await readCurrent();
  if(hash([next.report,next.approvals,next.agenda,next.plan,next.discovery])!==identity)fail("living_research_context_changed");
  return next;
 };
 const historyView=await runV32ReviewHistory({directory,readCurrent:stable});
 return buildView({context:await stable(),historyView,subscriptions,conceptBindings,apis});
}
