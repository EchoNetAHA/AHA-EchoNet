// Living AHA collections: derived views, not user-owned list/path records.
// A subscription stores only an explicitly selected concept key. Members,
// source text, titles, paths and maps are reconstructed from current input.
// No mutation of legacy storage, no network calls or model calls.
export const LIVING_KEY="aha_tankekraft_living_collections_v1";
const SCHEMA="aha_living_collections_v1";
const fail=reason=>{throw Error(reason);};
const arr=x=>Array.isArray(x)?x:[];
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const concept=x=>typeof x==="string"?x.normalize("NFC").trim().toLowerCase().replace(/\s+/gu," "):"";
const safeConcept=x=>nonempty(x)&&x.length<=100&&!/[\u0000-\u001f\u007f]/u.test(x)&&!["__proto__","prototype","constructor"].includes(x);
const allowed=r=>r?.approved_for_local_analysis===true&&[r,r.meta].every(x=>!x||!(x.private===true||x.private_psychology===true||x.sensitive===true||x.deleted===true||x.deleted_at||x.deletedAt||x.archived===true||["deleted","archived","rejected","dismissed","proposal"].includes(x.status)))&&r.research_proposal!==true;
const keys=x=>[...new Set(arr(x).map(v=>concept(typeof v==="string"?v:v?.key??v?.label)).filter(safeConcept))].sort();
const time=x=>Number.isSafeInteger(x)&&x>=0;
export function emptyLiving(){return {schema:SCHEMA,subscriptions:[]};}
export function validateLiving(state){
 if(state?.schema!==SCHEMA||!Array.isArray(state.subscriptions)||state.subscriptions.length>64)fail("invalid_living_register");
 const subscriptions=state.subscriptions.map(s=>{
  if(!s||!safeConcept(s.concept)||s.concept!==concept(s.concept)||!time(s.created_at))fail("invalid_living_subscription");
  return {concept:s.concept,created_at:s.created_at};
 });
 if(new Set(subscriptions.map(s=>s.concept)).size!==subscriptions.length)fail("duplicate_living_subscription");
 return {schema:SCHEMA,subscriptions};
}
export function followConcept({state,concept_key,now}){
 const s=validateLiving(state),k=concept(concept_key);
 if(!safeConcept(k)||!time(now))fail("invalid_living_subscription");
 if(s.subscriptions.some(x=>x.concept===k))return s;
 if(s.subscriptions.length>=64)fail("living_capacity");
 s.subscriptions.push({concept:k,created_at:now});return s;
}
export function unfollowConcept({state,concept_key}){
 const s=validateLiving(state);s.subscriptions=s.subscriptions.filter(x=>x.concept!==concept(concept_key));return s;
}
function approvedIndex(records,kind){
 if(!Array.isArray(records)||records.length>64)fail("living_snapshot_budget");
 const index=new Map();
 for(const r of records){
  if(!allowed(r))continue;
  if(!nonempty(r.id)||index.has(r.id))fail("invalid_living_record");
  if(kind==="document"&&(!nonempty(r.revision)||!nonempty(r.url)||!nonempty(r.text)))fail("invalid_living_document");
  index.set(r.id,r);
 }
 return index;
}
// A validated projection is an organizing suggestion, not new fact approval.
// Its members must still exist in the current explicitly approved snapshot.
function currentProjection(insights,api){
 if(!api?.project||!api?.validate)fail("missing_projection_api");
 const p=api.project({insights:JSON.parse(JSON.stringify([...insights.values()]))});
 if(!p||p.schema!=="aha_semantic_projections_v2"||!["ready","ready_with_exclusions"].includes(p.status)||p.validation?.valid!==true||api.validate(p)?.valid!==true)return null;
 if(!["canonical_write","persistent_write","remote_write","lists_write","paths_write","mindmap_write","chamber_write","automatic_projection_authority","production_gate_authority"].every(k=>p.policy?.[k]===false))return null;
 const units=arr(p.projections?.insights);
 if(units.some(u=>!Array.isArray(u.member_ids)||!u.member_ids.length||u.member_ids.some(id=>!insights.has(id))))return null;
 return p.projections;
}
export function buildLivingViews({state=emptyLiving(),documents=[],insights=[],projectionApi}={}){
 const s=validateLiving(state),docs=approvedIndex(documents,"document"),items=approvedIndex(insights,"insight");
 const projection=currentProjection(items,projectionApi);
 const groups=new Map();
 function group(k){if(!groups.has(k))groups.set(k,{concept:k,documents:[],insights:[]});return groups.get(k);}
 for(const d of docs.values())for(const k of keys(d.concepts))group(k).documents.push({id:d.id,revision:d.revision,title:String(d.title||d.id).slice(0,200),url:d.url});
 for(const u of arr(projection?.insights))for(const k of keys(u.concept_keys))group(k).insights.push({id:u.id,member_ids:[...u.member_ids],title:String(u.title||u.id).slice(0,200)});
 const views=s.subscriptions.map(sub=>{
  const g=groups.get(sub.concept);
  if(!g)return {concept:sub.concept,status:"no_current_members",documents:[],insights:[],path:null,map:null};
  const thematic=arr(projection?.lists).find(l=>l.meta?.semantic_basis==="shared_concept"&&concept(l.meta?.semantic_basis_label)===sub.concept);
  const path=thematic?arr(projection?.paths).find(p=>p.meta?.source_list_candidate_id===thematic.id):null;
  // Map view uses only the current concept and its currently approved
  // members. Edges mean registered concept membership, not entailment.
  const map={nodes:[{id:"concept",title:sub.concept,type:"concept"},...g.documents.map(d=>({id:"document:"+d.id,title:d.title,type:"document"})),...g.insights.map(i=>({id:"insight:"+i.id,title:i.title,type:"insight"}))],edges:[...g.documents.map(d=>({from:"concept",to:"document:"+d.id,type:"registered_membership"})),...g.insights.map(i=>({from:"concept",to:"insight:"+i.id,type:"projected_membership"}))]};
  return {...g,status:"current",path:path?{title:path.title,steps:arr(path.steps).map(step=>({title:step.title,refId:step.refId,learningOutcome:step.learningOutcome}))}:null,map};
 });
 const followed=new Set(s.subscriptions.map(x=>x.concept));
 const suggestions=[...groups.values()].filter(g=>!followed.has(g.concept)&&g.documents.length+g.insights.length>=2).map(g=>({concept:g.concept,document_count:g.documents.length,insight_count:g.insights.length})).sort((a,b)=>b.document_count+b.insight_count-a.document_count-a.insight_count||a.concept.localeCompare(b.concept)).slice(0,24);
 return {views,suggestions,projection_status:projection?"available":"unavailable",policy:{local_only:true,derived_only:true,canonical_write:false,lists_write:false,paths_write:false,mindmap_write:false,model_calls:0}};
}
export function loadLiving(storage){
 if(!storage?.getItem)fail("storage_unavailable");
 const raw=storage.getItem(LIVING_KEY);return raw===null?emptyLiving():validateLiving(JSON.parse(raw));
}
export function saveLiving(storage,state){
 if(!storage?.setItem)fail("storage_unavailable");
 const s=validateLiving(state);storage.setItem(LIVING_KEY,JSON.stringify(s));return s;
}
