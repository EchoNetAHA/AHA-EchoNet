// Explicitly approved, bounded local research rounds. Existing adapters
// retain approval, archive, and semantic-review ownership. No scheduler.
import {DatabaseSync} from "node:sqlite";
import {createHash} from "node:crypto";
import {isAbsolute} from "node:path";
import {previewResearchSourceDiscovery,runResearchSourceDiscovery} from "./ahaResearchSourceDiscovery.js";
import {previewOpenFullText,runOpenFullText} from "./ahaResearchOpenFullText.js";
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=160;
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const caps={discovery:1,fulltext:2};
const preview={discovery:previewResearchSourceDiscovery,fulltext:previewOpenFullText};
const ready={discovery:"awaiting_discovery_approval",fulltext:"awaiting_fulltext_approval"};
const completed={discovery:"awaiting_source_review",fulltext:"awaiting_factual_review"};
const run={discovery:runResearchSourceDiscovery,fulltext:runOpenFullText};
const blocked=reason=>({status:"blocked",reason,publicationAllowed:false,automaticPublication:false});
function openLedger(filename){
 if(!isAbsolute(filename??""))throw Error("absolute_ledger_path_required");
 const db=new DatabaseSync(filename);
 try{
  db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS aha_cycle_control_v1(id INTEGER PRIMARY KEY CHECK(id=1),digest TEXT NOT NULL,budget INTEGER NOT NULL,paused INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS aha_cycle_attempt_v1(job TEXT PRIMARY KEY,kind TEXT NOT NULL,cap INTEGER NOT NULL,state TEXT NOT NULL,calls INTEGER NOT NULL DEFAULT 0,result TEXT)");
  return db;
 }catch(e){db.close();throw e;}
}
function transaction(db,fn){
 db.exec("BEGIN IMMEDIATE");try{const out=fn();db.exec("COMMIT");return out;}catch(e){db.exec("ROLLBACK");throw e;}
}
function validatePlan({jobs,maxRequests,reviewRef,editorialApproval=false}={}){
 if(editorialApproval!==true||!id(reviewRef)||!Number.isSafeInteger(maxRequests)||maxRequests<1||maxRequests>120||!Array.isArray(jobs)||!jobs.length||jobs.length>32)return null;
 const seen=new Set(),rows=[];
 for(const j of jobs){
  if(!Object.hasOwn(caps,j?.kind)||!sha(j.approvalDigest)||!id(j.executionReviewRef)||!isAbsolute(j.filename??""))return null;
  const jobId=hash([j.kind,j.approvalDigest]);
  if(seen.has(jobId))return null;seen.add(jobId);
  rows.push({jobId,kind:j.kind,approvalDigest:j.approvalDigest,executionReviewRef:j.executionReviewRef,filename:j.filename,cap:caps[j.kind]});
 }
 // A specific order is part of approval. The ledger never automatically
 // promotes metadata candidates to full text or invents new approved jobs.
 const terms={jobs:rows,maxRequests,reviewRef};
 return {status:"awaiting_cycle_approval",...terms,approvalDigest:hash(terms),publicationAllowed:false};
}
export function previewResearchCycle(args){try{return validatePlan(args)??blocked("invalid_cycle_plan");}catch{return blocked("invalid_cycle_plan");}}
function control(db,p){
 const c=db.prepare("SELECT * FROM aha_cycle_control_v1 WHERE id=1").get();
 if(!c||c.digest!==p.approvalDigest||c.budget!==p.maxRequests)throw Error("cycle_approval_mismatch");
 return c;
}
function report(db,p){
 const c=control(db,p),attempts=db.prepare("SELECT job,kind,cap,state,calls,result FROM aha_cycle_attempt_v1 ORDER BY rowid").all();
 const reserved=attempts.filter(a=>a.state==="reserved").reduce((n,a)=>n+a.cap,0);
 // Held attempts conservatively consume the entire reservation, even if no
 // call was durably recorded. A completed attempt consumes recorded calls.
 const charged=attempts.reduce((n,a)=>n+(a.state==="held"?a.cap:a.state==="completed"?a.calls:0),0);
 return {status:c.paused?"paused":reserved?"in_progress_or_interrupted":"ready",attempts:attempts.map(a=>({...a,result:a.result?JSON.parse(a.result):null})),budget:{limit:c.budget,charged,reserved,available:c.budget-charged-reserved},publicationAllowed:false,automaticPublication:false};
}
export function setResearchCyclePaused({filename,plan,approvalDigest,paused,operatorApproved=false}={}){
 const p=previewResearchCycle(plan);if(operatorApproved!==true||typeof paused!=="boolean"||p.status!=="awaiting_cycle_approval"||p.approvalDigest!==approvalDigest)return blocked("explicit_cycle_control_required");
 let db;try{db=openLedger(filename);return transaction(db,()=>{
  control(db,p);db.prepare("UPDATE aha_cycle_control_v1 SET paused=? WHERE id=1").run(paused?1:0);return report(db,p);
 });}catch{return blocked("cycle_control_failed");}finally{db?.close();}
}
export function inspectResearchCycle({filename,plan,approvalDigest,operatorApproved=false}={}){
 const p=previewResearchCycle(plan);if(operatorApproved!==true||p.status!=="awaiting_cycle_approval"||p.approvalDigest!==approvalDigest)return blocked("explicit_cycle_read_required");
 let db;try{db=openLedger(filename);return report(db,p);}catch{return blocked("cycle_read_failed");}finally{db?.close();}
}
// One finite round, max four jobs. Persist reservation before adapter entry.
// A process crash leaves a reserved row; no lease expiry or blind retry.
export async function runResearchCycleRound({filename,plan,approvalDigest,readCurrent,fetcher,operatorApproved=false,maxJobs=4}={}){
 const p=previewResearchCycle(plan);
 if(operatorApproved!==true||p.status!=="awaiting_cycle_approval"||p.approvalDigest!==approvalDigest||typeof readCurrent!=="function"||typeof fetcher!=="function"||!Number.isSafeInteger(maxJobs)||maxJobs<1||maxJobs>4)return blocked("explicit_cycle_execution_required");
 let db,active=null,processed=0;
 try{
  db=openLedger(filename);
  transaction(db,()=>{db.prepare("INSERT OR IGNORE INTO aha_cycle_control_v1 VALUES(1,?,?,0)").run(p.approvalDigest,p.maxRequests);control(db,p);});
  for(const j of p.jobs){
   if(processed>=maxJobs)break;
   const state=report(db,p);
   if(state.status!=="ready")break;
   if(state.attempts.some(a=>a.job===j.jobId))continue;
   if(state.budget.available<j.cap)break;
   const current=async()=>{
    if(control(db,p).paused)throw Error("cycle_paused");
    const context=await readCurrent(j.jobId,j.kind);
    const v=preview[j.kind](context);
    if(v.status!==ready[j.kind]||v.preview.approvalDigest!==j.approvalDigest)throw Error("job_approval_changed");
    return context;
   };
   await current();
   const reserved=transaction(db,()=>{
    const s=report(db,p);
    if(s.status!=="ready"||s.budget.available<j.cap||s.attempts.some(a=>a.job===j.jobId))return false;
    db.prepare("INSERT INTO aha_cycle_attempt_v1(job,kind,cap,state,calls) VALUES(?,?,?,'reserved',0)").run(j.jobId,j.kind,j.cap);return true;
   });
   if(!reserved)break;
   active=j.jobId;processed++;
   const guardedFetch=async(url,options)=>{
    // Check pause and reserve each attempted request before it leaves process.
    transaction(db,()=>{
     if(control(db,p).paused)throw Error("cycle_paused");
     const changed=db.prepare("UPDATE aha_cycle_attempt_v1 SET calls=calls+1 WHERE job=? AND state='reserved' AND calls<cap").run(j.jobId).changes;
     if(changed!==1)throw Error("cycle_request_cap");
    });
    return fetcher(url,options);
   };
   const outcome=await run[j.kind]({readCurrent:current,approval:{approvalDigest:j.approvalDigest,executionReviewRef:j.executionReviewRef},filename:j.filename,fetcher:guardedFetch,networkApproved:true});
   const success=outcome.status===completed[j.kind];
   const result={status:outcome.status,reason:outcome.reason??null,requestDigest:outcome.requestDigest??null,reviewRequired:success};
   transaction(db,()=>{
    if(db.prepare("UPDATE aha_cycle_attempt_v1 SET state=?,result=? WHERE job=? AND state='reserved'").run(success?"completed":"held",JSON.stringify(result),j.jobId).changes!==1)throw Error("cycle_reservation_lost");
   });
   active=null;
   if(!success)break; // explicit review before another potentially unsafe task
  }
  return {...report(db,p),processed};
 }catch{
  if(db&&active)try{db.prepare("UPDATE aha_cycle_attempt_v1 SET state='held',result=? WHERE job=? AND state='reserved'").run(JSON.stringify({status:"uncertain",reviewRequired:true}),active);}catch{}
  return blocked("cycle_failed_or_state_uncertain");
 }finally{db?.close();}
}
