// Local research queue. Pure transitions; storage is explicit and isolated.
// Only identifiers/revisions/URLs and processing metadata are retained.
// Never persists source texts, model replies, private profiles or canonical insights.
import {runAssociationPass,prepareAssociationHandoff} from "./association-bridge.mjs";
export const QUEUE_KEY="aha_tankekraft_research_queue_v1";
const SCHEMA="aha_tankekraft_queue_v1",MAX=4096;
const states=["pending","curating","review","done","dismissed","stale"];
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const safeTime=x=>Number.isSafeInteger(x)&&x>=0;
const clone=x=>JSON.parse(JSON.stringify(x));
const fail=reason=>{throw Error(reason);};
const allowed=d=>d?.approved_for_local_analysis===true&&d.deleted!==true&&!d.deleted_at&&!d.deletedAt&&d.archived!==true&&!["archived","rejected","deleted"].includes(d.status)&&d.private!==true&&d.private_psychology!==true&&d.sensitive!==true;
function refsOf(refs){
 if(!Array.isArray(refs)||refs.length!==2||refs.some(r=>!nonempty(r?.id)||!nonempty(r.revision)||!nonempty(r.url))||refs[0].id===refs[1].id||refs[0].url===refs[1].url)fail("invalid_task_refs");
 return refs.map(({id,revision,url})=>({id,revision,url})).sort((a,b)=>a.id.localeCompare(b.id));
}
const idOf=refs=>JSON.stringify(["association_v1",...refs.map(r=>[r.id,r.revision,r.url])]);
function rowOf(row){
 const refs=refsOf(row?.refs);
 if(row.id!==idOf(refs)||!states.includes(row.state)||!safeTime(row.created_at)||!safeTime(row.updated_at)||row.updated_at<row.created_at||!Number.isFinite(row.score)||row.score<0||row.score>1)fail("invalid_queue_row");
 return {id:row.id,refs,state:row.state,score:row.score,created_at:row.created_at,updated_at:row.updated_at};
}
export function emptyQueue(){return {schema:SCHEMA,rows:[]};}
export function validateQueue(state){
 if(state?.schema!==SCHEMA||!Array.isArray(state.rows)||state.rows.length>MAX)fail("invalid_queue");
 const rows=state.rows.map(rowOf);
 if(new Set(rows.map(r=>r.id)).size!==rows.length)fail("duplicate_queue_id");
 return {schema:SCHEMA,rows};
}
function snapshotIndex(documents){
 if(!Array.isArray(documents)||documents.length>64)fail("snapshot_budget");
 const map=new Map();
 for(const d of documents){
  if(!nonempty(d?.id)||map.has(d.id))fail("invalid_snapshot_id");
  if(allowed(d)&&(!nonempty(d.revision)||!nonempty(d.url)))fail("invalid_snapshot_revision");
  map.set(d.id,d);
 }
 return map;
}
export function reconcileQueue({state,documents,now,completeSnapshot=false}){
 if(!safeTime(now)||typeof completeSnapshot!=="boolean")fail("invalid_reconcile_options");
 const q=validateQueue(state),index=snapshotIndex(documents);
 q.rows=q.rows.map(row=>{
  if(now<row.updated_at)fail("clock_regression");
  const revoked=row.refs.some(r=>index.has(r.id)&&!allowed(index.get(r.id)));
  // Explicit privacy revocation/deletion removes the entire metadata record,
  // even a completed receipt. Missing from a declared complete snapshot is
  // also removed. Absence from a partial batch is not evidence of deletion.
  if(revoked||completeSnapshot&&row.refs.some(r=>!index.has(r.id)))return null;
  const changed=row.refs.some(r=>{const d=index.get(r.id);return d&&(d.revision!==r.revision||d.url!==r.url);});
  return changed&&row.state!=="stale"?{...row,state:"stale",updated_at:now}:row;
 }).filter(Boolean);
 return q;
}
export function discoverIntoQueue({state=emptyQueue(),documents,insights=[],apis,now,completeSnapshot=false,threshold=0.22,limit=12}){
 let q=reconcileQueue({state,documents,now,completeSnapshot});
 // Preserve receipts, including dismissed/completed work. Never drop them
 // silently to make room; report the capacity limit instead.
 const available=MAX-q.rows.length;
 if(available===0)return {state:q,status:"queue_capacity_reached",added:0,pass:null};
 const pass=runAssociationPass({documents,insights,apis,threshold,limit:Math.min(limit,available),excludeTaskIds:q.rows.map(r=>r.id)});
 const existing=new Set(q.rows.map(r=>r.id));
 let added=0;
 for(const task of pass.tasks){
  if(existing.has(task.id))continue;
  const row=rowOf({id:task.id,refs:task.refs,state:"pending",score:task.similarity_score,created_at:now,updated_at:now});
  q.rows.push(row);existing.add(row.id);added++;
 }
 return {state:validateQueue(q),status:"discovered",added,pass};
}
export function selectPending({state,documents,limit=3}){
 if(!Number.isInteger(limit)||limit<1||limit>24)fail("invalid_selection_budget");
 const index=snapshotIndex(documents);
 const ready=validateQueue(state).rows.filter(r=>r.state==="pending"&&r.refs.every(ref=>{const d=index.get(ref.id);return allowed(d)&&d.revision===ref.revision&&d.url===ref.url;}));
 // Oldest first prevents starvation from an endless flow of higher scores.
 return ready.sort((a,b)=>a.created_at-b.created_at||b.score-a.score||a.id.localeCompare(b.id)).slice(0,limit);
}
const transitions={pending:["curating","dismissed"],curating:["pending","review","dismissed"],review:["curating","done","dismissed"],done:[],dismissed:[],stale:[]};
export function transitionTask({state,id,to,now}){
 if(!safeTime(now))fail("invalid_transition_time");
 const q=validateQueue(state),row=q.rows.find(r=>r.id===id);
 if(!row||!transitions[row.state].includes(to)||now<row.updated_at)fail("invalid_transition");
 row.state=to;row.updated_at=now;
 return q;
}
export function beginCuration({state,id,documents,now}){
 const q=reconcileQueue({state,documents,now});
 const row=q.rows.find(r=>r.id===id);
 if(!row||row.state!=="pending")return {status:"blocked",reason:"task_unavailable",state:q};
 const handoff=prepareAssociationHandoff({task:{type:"semantic_association",status:"needs_premise_curation",refs:row.refs,question:"Hvilken faglig sammenheng, forskjell eller motsetning kan undersøkes mellom disse kildene?"},documents});
 if(handoff.status!=="needs_premise_curation")return {status:"blocked",reason:handoff.reason,state:q};
 return {status:"needs_premise_curation",state:transitionTask({state:q,id,to:"curating",now}),handoff};
}
// One explicit storage key. Corrupt storage is reported, never silently reset.
export function loadQueue(storage){
 if(!storage?.getItem)fail("storage_unavailable");
 const raw=storage.getItem(QUEUE_KEY);
 return raw===null?emptyQueue():validateQueue(JSON.parse(raw));
}
export function saveQueue(storage,state){
 if(!storage?.setItem)fail("storage_unavailable");
 const q=validateQueue(state);storage.setItem(QUEUE_KEY,JSON.stringify(q));return clone(q);
}
