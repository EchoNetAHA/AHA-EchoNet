// Node-only durable research preparation journal. Inspired by the existing
// Bildefabrikken exclusive-lock journal. Single machine, trusted operator,
// no live provider, no deployment, no scheduler, no product writes.
import {mkdir,open,readFile,rename,unlink} from "node:fs/promises";
import {join} from "node:path";
import {randomUUID,createHash} from "node:crypto";
import {prepareGeneratorRequest} from "./generator-research-handoff.mjs";
const SCHEMA="aha_research_worker_journal_v1";
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const fail=s=>{throw Error(s)};
const statuses=["queued","reserved","prepared","held"];
function current(context){
 const r=prepareGeneratorRequest(context);
 if(r.status!=="ready_for_generator_review")fail(r.reason??"request_not_ready");
 const q=r.request;
 // Persist hashes and request identity, not question, hypothesis or excerpts.
 const sourceHash=digest(q.source_refs.map(ref=>{
  const d=context.documents.find(d=>d.id===ref.record_id);
  if(typeof d?.text!=="string"||d.text.length>8000||!d.text.trim())fail("invalid_current_source");
  return [ref.record_id,ref.revision,ref.url,d.text];
 }));
 return {id:digest(q.id),requestHash:digest(q),sourceHash,priority:q.priority,sourceBudget:q.source_budget};
}
function validate(s){
 if(s?.schema!==SCHEMA||typeof s.stopped!=="boolean"||!integer(s.maxAttempts,1,128)||!integer(s.attempts,0,s.maxAttempts)||!Array.isArray(s.rows)||s.rows.length>128)fail("invalid_worker_journal");
 const ids=new Set();
 for(const r of s.rows){
  if(![r.id,r.requestHash,r.sourceHash].every(x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x))||ids.has(r.id)||!statuses.includes(r.state)||!integer(r.priority,1,3)||!integer(r.sourceBudget,1,12)||!integer(r.createdAt,0,Number.MAX_SAFE_INTEGER)||!integer(r.attempts,0,1)||((r.state==="queued")!==(r.attempts===0))||r.state==="reserved"&&typeof r.reservation!=="string")fail("invalid_worker_row");
  ids.add(r.id);
 }
 if(s.rows.filter(r=>r.state==="reserved").length>1||s.rows.reduce((n,r)=>n+r.attempts,0)!==s.attempts)fail("invalid_worker_reservations");
 return s;
}
export async function openResearchJournal(directory,{maxAttempts=12}={}){
 if(!integer(maxAttempts,1,128))fail("invalid_attempt_budget");
 await mkdir(directory,{recursive:true,mode:0o700});
 const lockPath=join(directory,"research.lock"),statePath=join(directory,"research.json");
 const lock=await open(lockPath,"wx",0o600);
 let s,closed=false,tail=Promise.resolve();
 async function persist(next){
  validate(next);
  const tmp=join(directory,randomUUID()+".tmp"),h=await open(tmp,"wx",0o600);
  try{try{await h.writeFile(JSON.stringify(next));await h.sync();}finally{await h.close();}await rename(tmp,statePath);}
  catch(e){await unlink(tmp).catch(()=>{});throw e;}
 }
 try{
  await lock.writeFile(String(process.pid));
  try{s=JSON.parse(await readFile(statePath,"utf8"));}catch(e){if(e.code!=="ENOENT")throw e;s={schema:SCHEMA,stopped:false,maxAttempts,attempts:0,rows:[]};}
  validate(s);
  if(s.maxAttempts!==maxAttempts)fail("journal_budget_mismatch");
  // A previous reservation is never silently replayed, even in dry mode.
  for(const r of s.rows)if(r.state==="reserved"){r.state="held";r.reservation=null;s.stopped=true;}
  await persist(s);
 }catch(e){await lock.close();await unlink(lockPath);throw e;}
 function transact(fn){
  if(closed)return Promise.reject(Error("journal_closed"));
  const job=tail.then(async()=>{const next=structuredClone(s),result=fn(next);await persist(next);s=next;return structuredClone(result);});
  tail=job.catch(()=>{});return job;
 }
 return {
  enqueue(context,{now=Date.now()}={}){
   const r=current(context);
   if(!integer(now,0,Number.MAX_SAFE_INTEGER))fail("invalid_time");
   return transact(next=>{
    const old=next.rows.find(x=>x.id===r.id);
    if(old){if(old.requestHash!==r.requestHash||old.sourceHash!==r.sourceHash)fail("research_identity_conflict");return {status:"already_registered",id:r.id};}
    if(next.rows.length>=128)fail("journal_capacity");
    next.rows.push({...r,state:"queued",attempts:0,createdAt:now,reservation:null});return {status:"registered",id:r.id};
   });
  },
  reserve(contexts){
   if(!Array.isArray(contexts)||contexts.length>128)fail("invalid_contexts");
   return transact(next=>{
    if(next.stopped||next.attempts>=next.maxAttempts||next.rows.some(r=>r.state==="reserved"))return null;
    const candidates=next.rows.filter(r=>r.state==="queued").sort((a,b)=>a.createdAt-b.createdAt||b.priority-a.priority||a.id.localeCompare(b.id));
    // Only matching, currently authorized contexts are eligible.
    const fresh=new Map();
    for(const c of contexts){try{const r=current(c);if(fresh.has(r.id))fail("duplicate_current_context");fresh.set(r.id,r);}catch(e){if(e.message==="duplicate_current_context")throw e;}}
    const task=candidates.find(r=>{const x=fresh.get(r.id);return x&&x.requestHash===r.requestHash&&x.sourceHash===r.sourceHash;});
    if(!task)return null;
    task.state="reserved";task.reservation=randomUUID();task.attempts=1;next.attempts++;
    return {id:task.id,reservation:task.reservation,sourceBudget:task.sourceBudget};
   });
  },
  finish({id,reservation,outcome}){
   if(!["prepared","held"].includes(outcome))fail("invalid_outcome");
   return transact(next=>{
    const r=next.rows.find(x=>x.id===id);
    if(!r||r.state!=="reserved"||r.reservation!==reservation)fail("reservation_mismatch");
    r.state=outcome;r.reservation=null;if(outcome==="held")next.stopped=true;
    return {id,state:r.state};
   });
  },
  stop(){return transact(next=>{next.stopped=true;return {stopped:true};});},
  snapshot(){return transact(next=>next);},
  async close(){if(closed)return;closed=true;await tail;await lock.close();await unlink(lockPath);}
 };
}
// Real preparation only: validate, reserve, and release as a blocked review
// request. No external call, no evidence obtained, no claim of research done.
export async function runPreparationRound(journal,contexts,{maxTasks=4}={}){
 if(!integer(maxTasks,1,12))fail("invalid_round_budget");
 const receipts=[];
 for(let i=0;i<maxTasks;i++){
  const task=await journal.reserve(contexts);if(!task)break;
  receipts.push(await journal.finish({...task,outcome:"prepared"}));
 }
 return {prepared:receipts.length,receipts,source_requests:0,model_calls:0,production_jobs:0,publication_allowed:false};
}
