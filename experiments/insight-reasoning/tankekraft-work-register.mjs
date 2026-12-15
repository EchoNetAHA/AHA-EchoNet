// Unified local work register; preserves the v1 source-pair queue untouched.
// Graph signals are not source evidence and cannot be sent to the model.
// One explicit local storage key for the new envelope, no automatic migration.
import {emptyQueue,validateQueue,reconcileQueue,discoverIntoQueue,selectPending,transitionTask,beginCuration} from "./tankekraft-queue.mjs";
import {discoverGraphSignals} from "./graph-signals.mjs";
export const WORK_KEY="aha_tankekraft_work_register_v2";
const SCHEMA="aha_tankekraft_work_register_v2",MAX_GRAPH=2048;
const states=["pending","curating","review","done","dismissed","stale"];
const transitions={pending:["curating","dismissed"],curating:["pending","review","dismissed"],review:["curating","done","dismissed"],done:[],dismissed:[],stale:[]};
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const time=x=>Number.isSafeInteger(x)&&x>=0;
const fail=reason=>{throw Error(reason);};
const allowed=n=>n?.approved_for_local_analysis===true&&n.private!==true&&n.sensitive!==true&&n.private_psychology!==true&&n.deleted!==true&&!n.deleted_at&&!n.deletedAt&&n.archived!==true&&!["archived","deleted","rejected"].includes(n.status);
const signalId=(type,kind,refs)=>JSON.stringify(["graph_signal_v1",type,kind,...refs.map(r=>[r.id,r.revision])]);
function graphRow(r){
 if(!r||!["knowledge_gap","possible_link"].includes(r.type)||!nonempty(r.kind)||!Array.isArray(r.node_refs)||!r.node_refs.length||r.node_refs.length>64||r.node_refs.some(n=>!nonempty(n?.id)||!nonempty(n.revision))||new Set(r.node_refs.map(n=>n.id)).size!==r.node_refs.length||!states.includes(r.state)||!Number.isInteger(r.priority)||r.priority<1||r.priority>3||!time(r.created_at)||!time(r.updated_at)||r.updated_at<r.created_at)fail("invalid_graph_task");
 const node_refs=r.node_refs.map(n=>({id:n.id,revision:n.revision})).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 if(r.id!==signalId(r.type,r.kind,node_refs))fail("invalid_graph_task_id");
 return {id:r.id,type:r.type,kind:r.kind,node_refs,priority:r.priority,state:r.state,created_at:r.created_at,updated_at:r.updated_at};
}
export function emptyWorkRegister(legacy=emptyQueue()){
 return {schema:SCHEMA,associations:validateQueue(legacy),graph_tasks:[]};
}
export function validateWorkRegister(state){
 if(state?.schema!==SCHEMA||!Array.isArray(state.graph_tasks)||state.graph_tasks.length>MAX_GRAPH)fail("invalid_work_register");
 const graph_tasks=state.graph_tasks.map(graphRow);
 if(new Set(graph_tasks.map(r=>r.id)).size!==graph_tasks.length)fail("duplicate_graph_task");
 return {schema:SCHEMA,associations:validateQueue(state.associations),graph_tasks};
}
function graphIndex(graph){
 if(!graph||!Array.isArray(graph.nodes)||!Array.isArray(graph.edges)||graph.nodes.length>64||graph.edges.length>512)fail("invalid_graph_snapshot");
 const map=new Map();
 for(const n of graph.nodes){
  if(!nonempty(n?.id)||map.has(n.id)||allowed(n)&&!nonempty(n.revision))fail("invalid_graph_snapshot_node");
  map.set(n.id,n);
 }
 return map;
}
function reconcileGraph(rows,index,now,completeGraph){
 return rows.map(row=>{
  if(now<row.updated_at)fail("clock_regression");
  if(row.node_refs.some(r=>index.has(r.id)&&!allowed(index.get(r.id))||completeGraph&&!index.has(r.id)))return null;
  const changed=row.node_refs.some(r=>index.has(r.id)&&index.get(r.id).revision!==r.revision);
  return changed&&row.state!=="stale"?{...row,state:"stale",updated_at:now}:row;
 }).filter(Boolean);
}
export function discoverWork({state=emptyWorkRegister(),documents,insights=[],graph,apis,graphApi,now,completeSnapshot=false,completeGraph=false,threshold=0.22,associationLimit=12,graphLimit=12}){
 if(!time(now)||typeof completeGraph!=="boolean"||!Number.isInteger(graphLimit)||graphLimit<1||graphLimit>24)fail("invalid_work_options");
 const q=validateWorkRegister(state),index=graphIndex(graph);
 const association=discoverIntoQueue({state:q.associations,documents,insights,apis,now,completeSnapshot,threshold,limit:associationLimit});
 q.associations=association.state;
 q.graph_tasks=reconcileGraph(q.graph_tasks,index,now,completeGraph);
 const capacity=MAX_GRAPH-q.graph_tasks.length;
 const observed=discoverGraphSignals({graph,api:graphApi,limit:Math.max(1,Math.min(graphLimit,capacity)),excludeSignalIds:q.graph_tasks.map(r=>r.id)});
 const added=capacity===0?[]:observed.signals.map(r=>graphRow({...r,state:"pending",created_at:now,updated_at:now}));
 q.graph_tasks.push(...added);
 // Missing from the current detected signals is not proof of resolution;
 // legacy diagnostics are bounded. Such tasks are suspended at selection.
 return {state:validateWorkRegister(q),added:{associations:association.added,graph:added.length},association,graph:{...observed,capacity_reached:capacity===0}};
}
export function selectWork({state,documents,graph,graphApi,limit=6}){
 if(!Number.isInteger(limit)||limit<1||limit>24)fail("invalid_work_limit");
 const q=validateWorkRegister(state),index=graphIndex(graph);
 const observed=new Set(discoverGraphSignals({graph,api:graphApi,limit:24}).observed_signal_ids);
 const associations=selectPending({state:q.associations,documents,limit:24}).map(r=>({...r,type:"semantic_association",priority:1,work_kind:"source_pair"}));
 const graphs=q.graph_tasks.filter(r=>r.state==="pending"&&observed.has(r.id)&&r.node_refs.every(ref=>{const n=index.get(ref.id);return allowed(n)&&n.revision===ref.revision;})).map(r=>({...r,work_kind:"graph_investigation"}));
 // FIFO across rounds; higher-priority gaps first within the same round.
 return [...associations,...graphs].sort((a,b)=>a.created_at-b.created_at||b.priority-a.priority||(b.score??0)-(a.score??0)||a.id.localeCompare(b.id)).slice(0,limit);
}
// Resume only previously opened graph tasks whose original signal is still
// observed and whose referenced nodes are still approved and current.
export function selectResumableGraphWork({state,graph,graphApi}){
 const q=validateWorkRegister(state),index=graphIndex(graph);
 const observed=new Set(discoverGraphSignals({graph,api:graphApi,limit:24}).observed_signal_ids);
 return q.graph_tasks.filter(r=>["curating","review"].includes(r.state)&&observed.has(r.id)&&r.node_refs.every(ref=>{const n=index.get(ref.id);return allowed(n)&&n.revision===ref.revision;}));
}
export function changeWorkStatus({state,id,to,now}){
 if(!time(now))fail("invalid_transition_time");
 const q=validateWorkRegister(state);
 if(q.associations.rows.some(r=>r.id===id)){q.associations=transitionTask({state:q.associations,id,to,now});return q;}
 const row=q.graph_tasks.find(r=>r.id===id);
 if(!row||!transitions[row.state].includes(to)||now<row.updated_at)fail("invalid_work_transition");
 row.state=to;row.updated_at=now;return q;
}
export function beginWork({state,id,documents,graph,graphApi,now}){
 if(!time(now))fail("invalid_transition_time");
 const q=validateWorkRegister(state),index=graphIndex(graph);
 q.associations=reconcileQueue({state:q.associations,documents,now});
 q.graph_tasks=reconcileGraph(q.graph_tasks,index,now,false);
 if(q.associations.rows.some(r=>r.id===id)){
  const result=beginCuration({state:q.associations,id,documents,now});
  return {...result,state:{...q,associations:result.state},work_kind:"source_pair"};
 }
 const task=q.graph_tasks.find(r=>r.id===id);
 if(!task||!["pending","curating","review"].includes(task.state))return {status:"blocked",reason:"task_unavailable",state:q};
 const observed=new Set(discoverGraphSignals({graph,api:graphApi,limit:24}).observed_signal_ids);
 if(!observed.has(id)||task.node_refs.some(r=>{const n=index.get(r.id);return !allowed(n)||n.revision!==r.revision;}))return {status:"blocked",reason:"graph_signal_not_current",state:q};
 return {status:task.state==="review"?"needs_graph_review":"needs_graph_investigation",work_kind:"graph_investigation",state:task.state==="pending"?changeWorkStatus({state:q,id,to:"curating",now}):q,investigation:{type:task.type,kind:task.kind,node_refs:task.node_refs,truth_status:"not_evaluated",model_handoff_allowed:false}};
}
export function loadWorkRegister(storage){
 if(!storage?.getItem)fail("storage_unavailable");
 const raw=storage.getItem(WORK_KEY);
 return raw===null?emptyWorkRegister():validateWorkRegister(JSON.parse(raw));
}
export function saveWorkRegister(storage,state){
 if(!storage?.setItem)fail("storage_unavailable");
 const q=validateWorkRegister(state);
 storage.setItem(WORK_KEY,JSON.stringify(q));return q;
}
