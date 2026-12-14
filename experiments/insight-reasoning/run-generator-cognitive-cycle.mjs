// Scheduled, cost-free bridge for an already acquired public Generator report.
// Only trusted local checkouts and operator-approved source hashes are allowed.
// Never reads or writes the general cognitive checkpoint.
import {readFile} from "node:fs/promises";
import {join,resolve,isAbsolute} from "node:path";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {snapshotFromGeneratorReport} from "./generator-receipt-snapshot.mjs";
import {runOfflineCognitiveDiscovery,summarizeDiscovery} from "./run-cognitive-cycle.mjs";
import {runScheduledCognitiveRound,safeScheduleError} from "./run-scheduled-cognitive-round.mjs";
export async function runGeneratorCognitiveCycle({directory,reportFile,approvalFile,generatorRoot,now=Date.now(),allowTestReport=false}){
 const require=createRequire(import.meta.url);
 const {catalog}=require(resolve(generatorRoot,"scripts/knowledge-generator-source-acquisition.cjs"));
 const {validReceipt}=require(resolve(generatorRoot,"scripts/knowledge-generator-cycle.cjs"));
 return runOfflineCognitiveDiscovery({directory:join(directory,"generator-v16"),now,readSnapshot:async()=>{
  const report=JSON.parse(await readFile(reportFile,"utf8")),approvedHashes=JSON.parse(await readFile(approvalFile,"utf8"));
  return snapshotFromGeneratorReport({report,catalog,validateReceipt:validReceipt,approvedHashes,allowTestReport});
 }});
}
// Freshness is derived from the actual retrieval timestamps, never the
// report file mtime, scheduler start or a newly written envelope timestamp.
export function generatorScheduleEnvelope({report,catalog,validateReceipt,approvedHashes,allowTestReport=false,now}={}){
 if(!Number.isSafeInteger(now)||now<0)throw Error("invalid_schedule_clock");
 const snapshot=snapshotFromGeneratorReport({report,catalog,validateReceipt,approvedHashes,allowTestReport});
 const times=report.sources.map(s=>Date.parse(s.receipt.retrievedAt));
 if(times.some(t=>!Number.isSafeInteger(t)||t<0||t>now))throw Error("schedule_snapshot_not_fresh");
 return {schema:"aha_cognitive_schedule_input_v1",generated_at:Math.min(...times),snapshot,
  // Keep both input identities in the envelope so an approval or report
  // replacement is detected even if the normalized excerpts are unchanged.
  report,approvedHashes};
}
export async function runScheduledGeneratorCognitiveCycle({directory,reportFile,approvalFile,generatorRoot,clock=Date.now,maxAgeMs=45*60_000,allowTestReport=false}={}){
 if(![directory,reportFile,approvalFile,generatorRoot].every(p=>typeof p==="string"&&isAbsolute(p))||typeof clock!=="function")throw Error("invalid_schedule_configuration");
 const require=createRequire(import.meta.url);
 const {catalog}=require(resolve(generatorRoot,"scripts/knowledge-generator-source-acquisition.cjs"));
 const {validReceipt}=require(resolve(generatorRoot,"scripts/knowledge-generator-cycle.cjs"));
 async function readJson(path){
  const raw=await readFile(path,"utf8");
  if(Buffer.byteLength(raw)>2_000_000)throw Error("invalid_schedule_envelope");
  return JSON.parse(raw);
 }
 return runScheduledCognitiveRound({directory:join(directory,"generator-v16"),clock,maxAgeMs,readEnvelope:async()=>{
  const report=await readJson(reportFile),approvedHashes=await readJson(approvalFile);
  return generatorScheduleEnvelope({report,catalog,validateReceipt:validReceipt,approvedHashes,allowTestReport,now:clock()});
 }});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const scheduled=process.argv[2]==="--scheduled";
 const [directory,reportFile,approvalFile,generatorRoot]=process.argv.slice(scheduled?3:2);
 if(scheduled){
  try{
   if(process.argv.length!==7)throw Error("invalid_schedule_configuration");
   console.log(JSON.stringify(await runScheduledGeneratorCognitiveCycle({directory,reportFile,approvalFile,generatorRoot})));
  }catch(e){
   console.error(JSON.stringify({status:"round_blocked",reason:safeScheduleError(e),modelCalls:0,canonicalWrite:false}));
   process.exitCode=1;
  }
 }else{
  if(!directory||!reportFile||!approvalFile||!generatorRoot||process.argv.length!==6)throw Error("Usage: node run-generator-cognitive-cycle.mjs [--scheduled] <private-state-root> <report.json> <approved-hashes.json> <trusted-generator-checkout>");
  console.log(JSON.stringify(summarizeDiscovery(await runGeneratorCognitiveCycle({directory,reportFile,approvalFile,generatorRoot}))));
 }
}
