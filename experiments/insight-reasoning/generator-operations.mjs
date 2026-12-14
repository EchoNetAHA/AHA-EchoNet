// Local operational status for the actual V23 worker. Not a knowledge gate.
// No source excerpts, proposals, approval hashes, paths or raw errors in status.
import {mkdir,stat,open,readFile,rename,unlink} from "node:fs/promises";
import {join,isAbsolute,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {randomUUID} from "node:crypto";
import {runFreshGeneratorRound} from "./run-fresh-generator-round.mjs";
import {safeScheduleError} from "./run-scheduled-cognitive-round.mjs";
const schema="aha_cognitive_operations_v1";
const time=x=>Number.isSafeInteger(x)&&x>=0;
const count=x=>Number.isSafeInteger(x)&&x>=0;
const reasons=new Set(["explicit_public_acquisition_opt_in_required","private_state_directory_required","explicit_source_hash_approval_required","invalid_source_approval","source_approval_changed_during_round","source_receipt_not_approved","generator_report_not_complete_or_read_only","generator_report_incomplete","generator_receipt_mismatch","Invalid acquisition receipt","invalid_schedule_configuration","invalid_schedule_clock","invalid_schedule_envelope","schedule_snapshot_not_fresh","schedule_envelope_changed","complete_public_snapshot_required","source_revision_required","snapshot_changed_during_cycle","clock_regression","worker_locked","required_input_unavailable","invalid_input_or_checkpoint","cognitive_round_failed"]);
const fail=r=>{throw Error(r)};
function safeReason(e){return reasons.has(e?.message)?e.message:safeScheduleError(e);}
function validSuccess(x){
 return x===null||x&&time(x.at)&&count(x.revision)&&count(x.acquiredSources)&&count(x.sourceJobs)&&x.acquiredSources===x.sourceJobs&&x.sourceJobs>0&&time(x.snapshotGeneratedAt)&&x.snapshotGeneratedAt<=x.at&&["fixed-catalog-live","injected-test"].includes(x.mode);
}
function validate(x){
 if(x?.schema!==schema||!count(x.attempts)||x.attempts<1||!count(x.completed)||!count(x.blocked)||!count(x.interrupted)||!count(x.consecutiveFailures)||!time(x.startedAt)||!["running","completed","blocked"].includes(x.status)||x.attempts!==x.completed+x.blocked+x.interrupted+Number(x.status==="running")||!validSuccess(x.lastSuccess)||x.completed===0&&x.lastSuccess!==null||x.completed>0&&x.lastSuccess===null||x.consecutiveFailures>x.blocked+x.interrupted||x.status==="running"&&(x.finishedAt!==null||x.reason!==null)||x.status!=="running"&&(!time(x.finishedAt)||x.finishedAt<x.startedAt)||x.status==="completed"&&(x.reason!==null||x.consecutiveFailures!==0||x.lastSuccess?.at!==x.finishedAt)||x.status==="blocked"&&(!reasons.has(x.reason)||x.consecutiveFailures<1)||x.lastSuccess&&x.lastSuccess.at>(x.finishedAt??x.startedAt))fail("invalid_operations_status");
 return x;
}
async function readStatus(directory){
 try{
  const p=join(directory,"operations.json"),s=await stat(p);if(!s.isFile()||s.size>32768)fail("invalid_operations_status");
  const raw=await readFile(p,"utf8");if(Buffer.byteLength(raw)>32768)fail("invalid_operations_status");
  return validate(JSON.parse(raw));
 }catch(e){if(e.code==="ENOENT")return null;throw e;}
}
async function atomicStatus(dir,data){
 validate(data);
 const tmp=join(dir,".operations-"+randomUUID()+".tmp"),h=await open(tmp,"wx",0o600);
 try{await h.writeFile(JSON.stringify(data)+"\n");await h.sync();await h.close();await rename(tmp,join(dir,"operations.json"));}
 catch(e){try{await h.close();}catch{}try{await unlink(tmp);}catch{}throw e;}
}
export function assessOperations(status,{now=Date.now(),intervalMs=30*60_000,graceMs=10*60_000,runLimitMs=5*60_000}={}){
 if(!time(now)||!count(intervalMs)||intervalMs<60_000||!count(graceMs)||!count(runLimitMs)||runLimitMs<60_000)fail("invalid_health_configuration");
 if(status===null)return {health:"not_started",attempts:0,publicationAllowed:false};
 const s=validate(status);
 if(now<(s.finishedAt??s.startedAt))return {health:"clock_regression",attempts:s.attempts,publicationAllowed:false};
 const age=s.lastSuccess?now-s.lastSuccess.at:null;
 const health=s.status==="running"?(now-s.startedAt>runLimitMs?"interrupted_or_overdue":"running"):s.status==="blocked"?"blocked":age>intervalMs+graceMs?"overdue":s.lastSuccess.mode==="injected-test"?"test_only":"healthy";
 return {health,status:s.status,attempts:s.attempts,completed:s.completed,blocked:s.blocked,interrupted:s.interrupted,consecutiveFailures:s.consecutiveFailures,lastSuccessAgeMs:age,lastSuccess:s.lastSuccess?{at:s.lastSuccess.at,revision:s.lastSuccess.revision,acquiredSources:s.lastSuccess.acquiredSources,sourceJobs:s.lastSuccess.sourceJobs,snapshotGeneratedAt:s.lastSuccess.snapshotGeneratedAt,mode:s.lastSuccess.mode}:null,reason:s.reason,publicationAllowed:false};
}
export async function readOperationsHealth({directory,...options}={}){
 if(typeof directory!=="string"||!isAbsolute(directory))fail("invalid_schedule_configuration");
 return assessOperations(await readStatus(directory),options);
}
export async function runMonitoredGeneratorRound({directory,approvalFile,generatorRoot,publicAcquisitionOptIn=false,testTransport,allowTestReport=false,clock=Date.now}={}){
 if(![directory,approvalFile,generatorRoot].every(x=>typeof x==="string"&&isAbsolute(x))||typeof clock!=="function")fail("invalid_schedule_configuration");
 await mkdir(directory,{recursive:true,mode:0o700});const info=await stat(directory);
 if(!info.isDirectory()||(info.mode&0o077)!==0)fail("private_state_directory_required");
 const lock=join(directory,"operations.lock"),handle=await open(lock,"wx",0o600);
 try{
  const previous=await readStatus(directory),startedAt=clock();
  if(!time(startedAt)||previous&&startedAt<(previous.finishedAt??previous.startedAt))fail("invalid_schedule_clock");
  const interrupted=Number(previous?.status==="running");
  const running={schema,status:"running",attempts:(previous?.attempts??0)+1,completed:previous?.completed??0,blocked:previous?.blocked??0,interrupted:(previous?.interrupted??0)+interrupted,consecutiveFailures:(previous?.consecutiveFailures??0)+interrupted,startedAt,finishedAt:null,reason:null,lastSuccess:previous?.lastSuccess??null};
  await atomicStatus(directory,running);
  let result,error;
  try{result=await runFreshGeneratorRound({directory,approvalFile,generatorRoot,publicAcquisitionOptIn,testTransport,allowTestReport});}catch(e){error=e;}
  const finishedAt=clock();if(!time(finishedAt)||finishedAt<startedAt)fail("invalid_schedule_clock");
  if(error){
   const reason=safeReason(error);
   await atomicStatus(directory,{...running,status:"blocked",blocked:running.blocked+1,consecutiveFailures:running.consecutiveFailures+1,finishedAt,reason});
   return {status:"round_blocked",reason,health:"blocked",modelCalls:0,canonicalWrite:false,publicationAllowed:false};
  }
  const lastSuccess={at:finishedAt,revision:result.revision,acquiredSources:result.acquiredSources,sourceJobs:result.sourceJobs,snapshotGeneratedAt:result.snapshotGeneratedAt,mode:result.acquisitionMode};
  await atomicStatus(directory,{...running,status:"completed",completed:running.completed+1,consecutiveFailures:0,finishedAt,lastSuccess});
  return {status:"round_completed",revision:result.revision,acquiredSources:result.acquiredSources,health:assessOperations(await readStatus(directory),{now:finishedAt}).health,modelCalls:0,canonicalWrite:false,publicationAllowed:false};
 }finally{await handle.close();await unlink(lock);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  const [mode,directory,approvalFile,generatorRoot]=process.argv.slice(2);
  let result;
  if(mode==="run"&&process.argv.length===6)result=await runMonitoredGeneratorRound({directory,approvalFile,generatorRoot,publicAcquisitionOptIn:process.env.AHA_PUBLIC_ACQUISITION_OPT_IN==="yes"});
  else if(mode==="status"&&process.argv.length===4)result=await readOperationsHealth({directory});
  else fail("invalid_schedule_configuration");
  console.log(JSON.stringify(result));if(result.status==="round_blocked"||!["healthy","test_only","running"].includes(result.health))process.exitCode=1;
 }catch(e){console.error(JSON.stringify({status:"operations_blocked",reason:safeReason(e),modelCalls:0,canonicalWrite:false,publicationAllowed:false}));process.exitCode=1;}
}
