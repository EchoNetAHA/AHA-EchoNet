// Durable, public-editorial-only local cognitive cycle. One trusted operator
// directory, one process lock, atomic snapshot replacement. No provider calls.
import {mkdir,open,readFile,rename,unlink,stat} from "node:fs/promises";
import {join,isAbsolute} from "node:path";
import {createHash,randomUUID} from "node:crypto";
import {emptyWorkRegister,validateWorkRegister,beginWork} from "./tankekraft-work-register.mjs";
import {emptyResearchAgenda,validateResearchAgenda,enqueueResearch,changeResearch} from "./research-agenda.mjs";
import {planCognitiveCycle,approveCognitiveResearch,deriveResearchMemory} from "./cognitive-cycle.mjs";
import {validateLiving} from "./living-collections.mjs";
import {prepareAssociationHandoff} from "./association-bridge.mjs";
import {deriveCognitiveOrganization,validateCognitiveOrganization} from "./cognitive-organization.mjs";
const SCHEMA="aha_cognitive_worker_v1",MAX_BYTES=4_000_000;
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const time=x=>Number.isSafeInteger(x)&&x>=0;
const fail=x=>{throw Error(x);};
const str=x=>typeof x==="string"&&x.trim().length>0;
const allowed=d=>d?.approved_for_local_analysis===true&&d.public_research_approved===true&&[d,d.meta].every(x=>!x||!(x.private||x.sensitive||x.private_psychology||x.deleted||x.deleted_at||x.deletedAt||x.archived||["deleted","archived","rejected"].includes(x.status)));
function publicSnapshot(snapshot){
 if(snapshot?.completeSnapshot!==true||snapshot.completeGraph!==true||!Array.isArray(snapshot.documents)||snapshot.documents.length>64||!Array.isArray(snapshot.graph?.nodes)||snapshot.graph.nodes.length>64||!Array.isArray(snapshot.graph?.edges)||snapshot.graph.edges.length>512)fail("complete_public_snapshot_required");
 for(const rows of [snapshot.documents,snapshot.graph.nodes])if(rows.some(x=>!str(x?.id))||new Set(rows.map(x=>x.id)).size!==rows.length)fail("invalid_snapshot_identity");
 const documents=snapshot.documents.filter(allowed),nodes=snapshot.graph.nodes.filter(allowed);
 if(documents.some(d=>!str(d.revision)||!str(d.url)||!str(d.text)||d.text.length>8000)||nodes.some(n=>!str(n.revision)))fail("invalid_public_snapshot");
 const ids=new Set(nodes.map(n=>n.id));
 const edges=snapshot.graph.edges.filter(e=>ids.has(e?.from)&&ids.has(e?.to)&&e.from!==e.to);
 // Persist only identifiers and fingerprints, not raw source/graph data.
 const organizationRequested=snapshot.completeOrganization===true;
 let insights=[],subscriptions=null;
 if(organizationRequested){
  if(!Array.isArray(snapshot.insights)||snapshot.insights.length>64||new Set(snapshot.insights.map(i=>i?.id)).size!==snapshot.insights.length)fail("invalid_organization_snapshot");
  subscriptions=validateLiving(snapshot.subscriptions);
  insights=snapshot.insights.filter(i=>allowed(i)&&i.status!=="proposal"&&i.research_proposal!==true);
  const docIndex=new Map(documents.map(d=>[d.id,d]));
  if(insights.some(i=>!str(i.id)||!str(i.revision)||!Array.isArray(i.organization_source_refs)||i.organization_source_refs.length<1||i.organization_source_refs.length>8||new Set(i.organization_source_refs.map(r=>r?.id)).size!==i.organization_source_refs.length))fail("invalid_organization_insight");
  insights=insights.filter(i=>i.organization_source_refs.every(r=>{const d=docIndex.get(r.id);return d&&d.revision===r.revision&&d.url===r.url;}));
 }
 const fingerprints=[...documents.map(d=>({kind:"document",id:d.id,revision:d.revision,hash:hash([d.url,d.text,d.title,d.concepts,d.project])})),...nodes.map(n=>({kind:"graph",id:n.id,revision:n.revision,hash:hash([n.label,n.nodeType,n.project,n.concepts,n.tags,n.entities,n.sourceType,n.source,n.sourceId,n.meta?.curationItemId])})),...insights.map(i=>({kind:"insight",id:i.id,revision:i.revision,hash:hash(i)}))].sort((a,b)=>a.kind.localeCompare(b.kind)||a.id.localeCompare(b.id));
 const hypothesisHistories=snapshot.completeHypothesisHistory===true?snapshot.hypothesisHistories:null;
 if(snapshot.completeHypothesisHistory===true&&(!Array.isArray(hypothesisHistories)||hypothesisHistories.length>32||JSON.stringify(hypothesisHistories).length>4_000_000))fail("invalid_hypothesis_memory_snapshot");
 return {documents,graph:{nodes,edges},fingerprints,completeSnapshot:true,completeGraph:true,insights,subscriptions,organizationRequested,hypothesisHistories};
}
function validate(s){
 if(s?.schema!==SCHEMA||!time(s.revision)||!time(s.updated_at)||!Array.isArray(s.fingerprints)||s.fingerprints.length>192||s.fingerprints.some(f=>!["document","graph","insight"].includes(f?.kind)||!str(f.id)||!str(f.revision)||! /^[a-f0-9]{64}$/.test(f.hash))||new Set(s.fingerprints.map(f=>JSON.stringify([f.kind,f.id]))).size!==s.fingerprints.length)fail("invalid_cognitive_checkpoint");
 return {schema:SCHEMA,revision:s.revision,updated_at:s.updated_at,fingerprints:s.fingerprints,state:validateWorkRegister(s.state),agenda:validateResearchAgenda(s.agenda),organization:validateCognitiveOrganization(s.organization)};
}
async function readState(path){
 try{const raw=await readFile(path,"utf8");if(Buffer.byteLength(raw)>MAX_BYTES)fail("cognitive_checkpoint_size");return validate(JSON.parse(raw));}
 catch(e){if(e.code!=="ENOENT")throw e;return {schema:SCHEMA,revision:0,updated_at:0,fingerprints:[],state:emptyWorkRegister(),agenda:emptyResearchAgenda()};}
}
async function persist(directory,path,next){
 const raw=JSON.stringify(validate(next));if(Buffer.byteLength(raw)>MAX_BYTES)fail("cognitive_checkpoint_size");
 const tmp=join(directory,randomUUID()+".tmp"),handle=await open(tmp,"wx",0o600);
 try{try{await handle.writeFile(raw);await handle.sync();}finally{await handle.close();}await rename(tmp,path);}
 catch(e){await unlink(tmp).catch(()=>{});throw e;}
 // Directory sync is supported by the intended POSIX host. A failed sync is
 // reported, not automatically retried; the commit may already be visible.
 const dir=await open(directory,"r");try{await dir.sync();}finally{await dir.close();}
}
// A trusted local host reads the real, atomically persisted agenda rather
// than accepting a second editable copy. Missing state is not an empty agenda.
export async function readPersistentResearchAgenda({directory}={}){
 if(typeof directory!=="string"||!isAbsolute(directory))fail("invalid_cognitive_directory");
 const info=await stat(directory),path=join(directory,"cognitive.json"),file=await stat(path);
 if(!info.isDirectory()||(info.mode&0o077)!==0||!file.isFile()||(file.mode&0o077)!==0||file.size>MAX_BYTES)fail("invalid_private_cognitive_checkpoint");
 const state=await readState(path);
 if(state.revision<1)fail("missing_cognitive_checkpoint");
 return {revision:state.revision,updatedAt:state.updated_at,agenda:state.agenda};
}
// Read the real current curating task without starting a new discovery round.
// This read is not a reservation; final registration uses expectedRevision.
export async function readPersistentCognitiveCase({directory,readSnapshot,taskId,question,curation}={}){
 if(typeof directory!=="string"||!isAbsolute(directory)||typeof readSnapshot!=="function")fail("invalid_cognitive_directory");
 const info=await stat(directory),path=join(directory,"cognitive.json"),file=await stat(path);
 if(!info.isDirectory()||(info.mode&0o077)!==0||!file.isFile()||(file.mode&0o077)!==0||file.size>MAX_BYTES)fail("invalid_private_cognitive_checkpoint");
 const old=await readState(path),input=publicSnapshot(await readSnapshot());
 invalidate(old,input);
 const row=old.state.associations.rows.find(r=>r.id===taskId&&r.state==="curating");
 if(!row)fail("current_editorial_curation_required");
 const handoff=prepareAssociationHandoff({task:{type:"semantic_association",status:"needs_premise_curation",refs:row.refs,question},documents:input.documents});
 if(handoff.status!=="needs_premise_curation")fail("current_source_required");
 return {revision:old.revision,updatedAt:old.updated_at,context:{state:old.state,agenda:old.agenda,task_id:taskId,documents:input.documents,opened_sources:handoff.sources,question,curation,hypothesisHistories:input.hypothesisHistories}};
}
// A full current snapshot is required for each operation. Changed content
// with an unchanged revision invalidates all dependent work before selection.
function invalidate(old,current){
 const currentMap=new Map(current.fingerprints.map(f=>[JSON.stringify([f.kind,f.id]),f]));
 const changed=new Set(old.fingerprints.filter(f=>{const n=currentMap.get(JSON.stringify([f.kind,f.id]));return n&&n.revision===f.revision&&n.hash!==f.hash;}).map(f=>JSON.stringify([f.kind,f.id])));
 // Same-revision content mutation is an identity-contract violation. Do not
 // recreate an identically named task. Operator must increment source revision.
 if(changed.size)fail("source_revision_required");
}
export async function runPersistentCognitiveCycle({directory,readSnapshot,apis,graphApi,now,expectedRevision,operation="discover",taskId,question,curation,proposal,routing,editorialApproval=false}={}){
 if(!str(directory)||typeof readSnapshot!=="function"||!time(now)||!["discover","begin","register","approve","dismiss_proposal"].includes(operation))fail("invalid_cognitive_operation");
 if(operation!=="discover"&&!time(expectedRevision))fail("expected_revision_required");
 await mkdir(directory,{recursive:true,mode:0o700});
 const lockPath=join(directory,"cognitive.lock"),path=join(directory,"cognitive.json");
 const lock=await open(lockPath,"wx",0o600);
 try{
  await lock.writeFile(String(process.pid));
  const old=await readState(path);
  if(expectedRevision!==undefined&&expectedRevision!==old.revision)fail("cognitive_revision_conflict");
  if(now<old.updated_at)fail("clock_regression");
  const snapshot=publicSnapshot(await readSnapshot());
  invalidate(old,snapshot);
  const {fingerprints,...input}=snapshot;
  const plan=planCognitiveCycle({...input,state:old.state,agenda:old.agenda,apis,graphApi,now});
  let state=plan.state,agenda=plan.agenda,result={status:"discovered",added:plan.added,tasks:plan.tasks,research:plan.research,continuation:plan.continuation};
  if(operation==="begin"){
   const opened=beginWork({state,id:taskId,documents:input.documents,graph:input.graph,graphApi,now});
   state=opened.state;
   // Excerpts are returned to the current editor only, never written to disk.
   result=opened.status==="needs_premise_curation"?{status:opened.status,handoff:opened.handoff}:["needs_graph_investigation","needs_graph_review"].includes(opened.status)?{status:opened.status,investigation:opened.investigation}:{status:opened.status,reason:opened.reason};
  }
  if(operation==="register"){
   const row=state.associations.rows.find(r=>r.id===taskId&&r.state==="curating");
   if(!row||editorialApproval!==true)fail("current_editorial_curation_required");
   const opened_sources=row.refs.map((r,i)=>{const d=input.documents.find(d=>d.id===r.id&&d.revision===r.revision&&d.url===r.url);if(!d)fail("current_source_required");return {id:i===0?"A":"B",record_id:d.id,revision:d.revision,url:d.url,text:d.text};});
   if(proposal?.stance==="insufficient")fail("insufficient_basis");
   const registered=enqueueResearch({state,agenda,task_id:taskId,documents:input.documents,opened_sources,question,curation,proposal,now});
   agenda=registered.agenda;result={status:registered.status,id:registered.id??null,reason:registered.reason??null};
  }
  if(operation==="approve"){
   const approved=approveCognitiveResearch({...routing,agenda,documents:input.documents,id:taskId,now,editorialApproval});
   if(approved.status==="ready_for_generator_review")agenda=approved.agenda;
   result={status:approved.status,reason:approved.reason??null,...(approved.request?{request:approved.request}:{})};
  }
  if(operation==="dismiss_proposal"){
   if(editorialApproval!==true)fail("explicit_editorial_approval_required");
   const row=agenda.rows.find(r=>r.id===taskId&&r.state==="proposed");
   if(!row)fail("current_proposal_required");
   const dismissed=changeResearch({agenda,documents:input.documents,id:taskId,to:"dismissed",now});
   if(dismissed.status!=="updated")fail(dismissed.reason);
   agenda=dismissed.agenda;result={status:"proposal_dismissed",id:taskId,semantic_conclusion:"not_verified"};
  }
  const research_memory=deriveResearchMemory({agenda,documents:input.documents,hypothesisHistories:input.hypothesisHistories});
  const organization=input.organizationRequested?deriveCognitiveOrganization({documents:input.documents,insights:input.insights,subscriptions:input.subscriptions,apis,previous:old.organization,pass:plan.associationPass}):null;
  // An unavailable organization snapshot is not a deletion. Retain the last
  // known insight revision fingerprints until an authoritative full snapshot
  // can replace them. Never use retained fingerprints to reconstruct a view.
  const persistedFingerprints=input.organizationRequested?fingerprints:[...fingerprints,...old.fingerprints.filter(f=>f.kind==="insight")];
  const next={schema:SCHEMA,revision:old.revision+1,updated_at:now,fingerprints:persistedFingerprints,state,agenda,organization:organization?.checkpoint??old.organization??null};
  // Detect a source change during the operation. No async external reasoning
  // happens under the lock. Snapshot authority is the caller's responsibility.
  const latest=publicSnapshot(await readSnapshot());
  if(hash([latest.fingerprints,latest.graph.edges,latest.organizationRequested,latest.subscriptions,latest.hypothesisHistories])!==hash([fingerprints,input.graph.edges,input.organizationRequested,input.subscriptions,input.hypothesisHistories]))fail("snapshot_changed_during_cycle");
  await persist(directory,path,next);
  return {...result,revision:next.revision,state,agenda,research_memory,organization:organization?.view??null,policy:{model_calls:0,canonical_write:false,automatic_publication:false}};
 }finally{try{await lock.close();}finally{await unlink(lockPath);}}
}
