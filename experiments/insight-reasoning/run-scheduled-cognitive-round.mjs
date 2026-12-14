// Scheduler entry point, not a second research worker. One offline pass.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {isAbsolute} from "node:path";
import {pathToFileURL} from "node:url";
import {runOfflineCognitiveDiscovery,summarizeDiscovery} from "./run-cognitive-cycle.mjs";
const SCHEMA="aha_cognitive_schedule_input_v1",MAX_BYTES=16_000_000;
const fail=reason=>{throw Error(reason);};
const time=n=>Number.isSafeInteger(n)&&n>=0;
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
export async function runScheduledCognitiveRound({directory,readEnvelope,clock=Date.now,maxAgeMs=45*60_000}={}){
 if(typeof directory!=="string"||!isAbsolute(directory)||typeof readEnvelope!=="function"||typeof clock!=="function"||!Number.isSafeInteger(maxAgeMs)||maxAgeMs<60_000||maxAgeMs>86_400_000)fail("invalid_schedule_configuration");
 const now=clock();
 if(!time(now))fail("invalid_schedule_clock");
 let identity=null,generatedAt=null;
 const readSnapshot=async()=>{
  const envelope=await readEnvelope(),current=clock();
  if(!time(current)||current<now)fail("invalid_schedule_clock");
  if(envelope?.schema!==SCHEMA||!time(envelope.generated_at)||!envelope.snapshot||Buffer.byteLength(JSON.stringify(envelope))>MAX_BYTES)fail("invalid_schedule_envelope");
  if(envelope.generated_at>current||current-envelope.generated_at>maxAgeMs)fail("schedule_snapshot_not_fresh");
  const digest=hash(envelope);
  if(identity!==null&&digest!==identity)fail("schedule_envelope_changed");
  identity=digest;generatedAt=envelope.generated_at;
  // The existing worker enforces complete snapshots, public permission,
  // current revisions, no concurrent commits and atomic checkpoint writes.
  return envelope.snapshot;
 };
 const result=await runOfflineCognitiveDiscovery({directory,readSnapshot,now});
 return {status:"round_completed",snapshotGeneratedAt:generatedAt,...summarizeDiscovery(result),roundStatus:"completed",modelCalls:0,canonicalWrite:false};
}
export function safeScheduleError(error){
 if(error?.code==="EEXIST")return "worker_locked";
 if(error?.code==="ENOENT")return "required_input_unavailable";
 if(error instanceof SyntaxError)return "invalid_input_or_checkpoint";
 const allowed=["invalid_schedule_configuration","invalid_schedule_clock","invalid_schedule_envelope","schedule_snapshot_not_fresh","schedule_envelope_changed","complete_public_snapshot_required","source_revision_required","snapshot_changed_during_cycle","clock_regression"];
 return allowed.includes(error?.message)?error.message:"cognitive_round_failed";
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const [directory,snapshotFile]=process.argv.slice(2);
  if(process.argv.length!==4||!directory||!snapshotFile||!isAbsolute(snapshotFile))fail("invalid_schedule_configuration");
  const result=await runScheduledCognitiveRound({directory,readEnvelope:async()=>{
   const raw=await readFile(snapshotFile,"utf8");
   if(Buffer.byteLength(raw)>MAX_BYTES)fail("invalid_schedule_envelope");
   return JSON.parse(raw);
  }});
  console.log(JSON.stringify(result));
 }catch(e){
  // Never send source text, path, hypothesis or stack trace to service logs.
  console.error(JSON.stringify({status:"round_blocked",reason:safeScheduleError(e),modelCalls:0,canonicalWrite:false}));
  process.exitCode=1;
 }
}
