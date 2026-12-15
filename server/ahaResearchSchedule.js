// Persistent, operator-approved time gate for the existing finite round.
// No timers or background process here. A trusted host invokes tick.
import {DatabaseSync} from "node:sqlite";
import {parseResearchOperation} from "../experiments/insight-reasoning/research-operation-contract.mjs";
import {createHash} from "node:crypto";
import {isAbsolute,resolve} from "node:path";
import {previewResearchCycle,runResearchCycleRound,inspectResearchCycle,setResearchCyclePaused} from "./ahaResearchCycleRunner.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=160;
const clock=x=>Number.isSafeInteger(x)&&x>=0&&x<=8e15;
const blocked=reason=>({status:"blocked",reason,publicationAllowed:false,automaticPublication:false});
function prepare({cycleFilename,plan,cycleApprovalDigest,intervalMinutes=30,maxJobs=4,reviewRef,editorialApproval=false}={}){
 const cycle=previewResearchCycle(plan);
 if(editorialApproval!==true||!isAbsolute(cycleFilename??"")||cycle.status!=="awaiting_cycle_approval"||cycle.approvalDigest!==cycleApprovalDigest||!Number.isInteger(intervalMinutes)||intervalMinutes<5||intervalMinutes>1440||!Number.isInteger(maxJobs)||maxJobs<1||maxJobs>4||!id(reviewRef))return null;
 const terms={cycleFilename:resolve(cycleFilename),cycleApprovalDigest,intervalMinutes,maxJobs,reviewRef};
 return {status:"awaiting_schedule_approval",...terms,approvalDigest:hash(terms),publicationAllowed:false};
}
export function previewResearchSchedule(args){try{return prepare(args)??blocked("invalid_schedule");}catch{return blocked("invalid_schedule");}}
function openLedger(filename){
 if(!isAbsolute(filename??""))throw Error("absolute_schedule_path_required");
 const db=new DatabaseSync(filename);
 try{
  db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS aha_schedule_v1(id INTEGER PRIMARY KEY CHECK(id=1),digest TEXT NOT NULL,paused INTEGER NOT NULL,next_due INTEGER NOT NULL,last_start INTEGER,last_finish INTEGER,state TEXT NOT NULL,rounds INTEGER NOT NULL,last_result TEXT); CREATE TABLE IF NOT EXISTS aha_schedule_history_v1(round INTEGER PRIMARY KEY, started INTEGER NOT NULL, state TEXT NOT NULL, result TEXT NOT NULL)");
  return db;
 }catch(e){db.close();throw e;}
}
function tx(db,fn){db.exec("BEGIN IMMEDIATE");try{const r=fn();db.exec("COMMIT");return r;}catch(e){db.exec("ROLLBACK");throw e;}}
function row(db,p){
 const s=db.prepare("SELECT * FROM aha_schedule_v1 WHERE id=1").get();
 if(!s||s.digest!==p.approvalDigest)throw Error("schedule_approval_mismatch");
 return s;
}
function view(s){
 return {status:s.state==="reserved"?"in_progress_or_interrupted":s.paused?"paused":s.state,nextDue:s.next_due,lastStart:s.last_start,lastFinish:s.last_finish,rounds:s.rounds,lastResult:s.last_result?JSON.parse(s.last_result):null,publicationAllowed:false,automaticPublication:false};
}
function validate(args){
 const p=previewResearchSchedule(args.schedule);
 if(args.operatorApproved!==true||p.status!=="awaiting_schedule_approval"||!sha(args.approvalDigest)||p.approvalDigest!==args.approvalDigest||!isAbsolute(args.filename??"")||resolve(args.filename)===p.cycleFilename)return null;
 return p;
}
const cycleArgs=(p,schedule)=>({filename:p.cycleFilename,plan:schedule.plan,approvalDigest:p.cycleApprovalDigest,operatorApproved:true});
export function inspectResearchSchedule(args={}){
 const p=validate(args);if(!p)return blocked("explicit_schedule_read_required");
 let db;try{db=openLedger(args.filename);return view(row(db,p));}catch{return blocked("schedule_not_initialized_or_unavailable");}finally{db?.close();}
}
// An explicit pause also pauses the underlying cycle if it already exists.
// If that second write fails, report it; the schedule stays paused.
export function setResearchSchedulePaused(args={}){
 const p=validate(args);if(!p||typeof args.paused!=="boolean"||!clock(args.now))return blocked("explicit_schedule_control_required");
 let db;
 try{
  db=openLedger(args.filename);
  if(args.paused){
   const s=tx(db,()=>{
    db.prepare("INSERT OR IGNORE INTO aha_schedule_v1 VALUES(1,?,1,?,NULL,NULL,'ready',0,NULL)").run(p.approvalDigest,args.now);
    row(db,p);db.prepare("UPDATE aha_schedule_v1 SET paused=1 WHERE id=1").run();return row(db,p);
   });
   const cycle=setResearchCyclePaused({...cycleArgs(p,args.schedule),paused:true});
   return {...view(s),cycleControl:cycle.status};
  }
  const s=row(db,p);
  if(s.state==="reserved"||s.state==="review_required"||s.state==="finished")return blocked("schedule_reconciliation_required");
  const cycle=inspectResearchCycle(cycleArgs(p,args.schedule));
  if(cycle.status==="in_progress_or_interrupted")return blocked("cycle_reconciliation_required");
  if(cycle.status==="paused"){
   const resumed=setResearchCyclePaused({...cycleArgs(p,args.schedule),paused:false});
   if(resumed.status!=="ready")return blocked("cycle_resume_failed");
  }else if(cycle.status!=="ready"&&cycle.status!=="blocked")return blocked("cycle_resume_failed");
  return tx(db,()=>{
   const latest=row(db,p);
   if(latest.state!=="ready"||latest.paused!==1)return blocked("schedule_resume_conflict");
   db.prepare("UPDATE aha_schedule_v1 SET paused=0,next_due=? WHERE id=1").run(args.now);
   return view(row(db,p));
  });
 }catch{return blocked("schedule_control_failed");}finally{db?.close();}
}
export async function tickResearchSchedule(args={}){
 const p=validate(args);
 if(!p||!clock(args.now)||typeof args.readCurrent!=="function"||typeof args.fetcher!=="function"||args.networkApproved!==true)return blocked("explicit_schedule_execution_required");
 let db,reserved=false;
 try{
  db=openLedger(args.filename);
  const start=tx(db,()=>{
   db.prepare("INSERT OR IGNORE INTO aha_schedule_v1 VALUES(1,?,0,?,NULL,NULL,'ready',0,NULL)").run(p.approvalDigest,args.now);
   const s=row(db,p);
   if(s.paused||s.state!=="ready")return {run:false,result:view(s)};
   if(s.last_start!==null&&args.now<s.last_start)return {run:false,result:blocked("clock_regression")};
   if(args.now<s.next_due)return {run:false,result:{...view(s),status:"not_due"}};
   db.prepare("UPDATE aha_schedule_v1 SET state='reserved',last_start=?,next_due=?,rounds=rounds+1 WHERE id=1").run(args.now,args.now+p.intervalMinutes*60000);
   return {run:true};
  });
  if(!start.run)return start.result;
  reserved=true;
  const guard=()=>{const s=row(db,p);if(s.paused||s.state!=="reserved")throw Error("schedule_paused");};
  const ca=cycleArgs(p,args.schedule);
  const outcome=await runResearchCycleRound({...ca,maxJobs:p.maxJobs,readCurrent:async(...a)=>{guard();const context=await args.readCurrent(...a);guard();return context;},fetcher:async(...a)=>{guard();return args.fetcher(...a);}});
  const attempts=outcome.attempts??[];
  const held=attempts.some(a=>a.state==="held"||a.state==="reserved");
  const cycle=previewResearchCycle(args.schedule.plan);
  const pending=cycle.jobs.filter(j=>!attempts.some(a=>a.job===j.jobId));
  const summary={cycleStatus:outcome.status,processed:outcome.processed??0,completed:attempts.filter(a=>a.state==="completed").length,held:attempts.filter(a=>a.state==="held").length,pending:pending.length,budget:outcome.budget??null};
  return tx(db,()=>{
   const s=row(db,p);
   const state=held||outcome.status==="blocked"||outcome.status==="in_progress_or_interrupted"?"review_required":!pending.length||outcome.budget&&outcome.budget.available<pending[0]?.cap?"finished":outcome.status==="paused"&&!s.paused?"review_required":"ready";
   db.prepare("UPDATE aha_schedule_v1 SET state=?,last_finish=?,last_result=? WHERE id=1 AND state='reserved'").run(state,args.now,JSON.stringify(summary));
   db.prepare("INSERT INTO aha_schedule_history_v1 VALUES(?,?,?,?)").run(s.rounds,s.last_start,state,JSON.stringify(summary));
   reserved=false;return {...view(row(db,p)),executed:true};
  });
 }catch{
  if(db&&reserved)try{db.prepare("UPDATE aha_schedule_v1 SET state='review_required',last_result=? WHERE id=1 AND state='reserved'").run(JSON.stringify({cycleStatus:"uncertain"}));}catch{}
  return blocked("schedule_failed_or_state_uncertain");
 }finally{db?.close();}
}

export function exportResearchOperation(args={}){
 const p=validate(args);
 if(!p||!clock(args.now))return blocked("explicit_operation_export_required");
 let db;
 try{
  db=openLedger(args.filename);
  return tx(db,()=>{
   const s=view(row(db,p)),history=db.prepare("SELECT round,started,state,result FROM aha_schedule_history_v1 ORDER BY round DESC LIMIT 12").all().map(h=>({...h,result:JSON.parse(h.result)}));
   return parseResearchOperation({schema:"aha_research_operation_v1",status:s.status,observedAt:args.now,intervalMinutes:p.intervalMinutes,rounds:s.rounds,nextDue:s.nextDue,lastStart:s.lastStart,lastResult:s.lastResult,history,publicationAllowed:false});
  });
 }catch{return blocked("operation_export_unavailable");}finally{db?.close();}
}
