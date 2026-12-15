// Fresh fixed-catalog acquisition followed by the existing scheduled worker.
// No new knowledge approval, model calls or canonical writes.
import {mkdir,mkdtemp,open,unlink,rm,readFile,stat} from "node:fs/promises";
import {isAbsolute,join,resolve} from "node:path";
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
import {generatorScheduleEnvelope} from "./run-generator-cognitive-cycle.mjs";
import {runScheduledCognitiveRound,safeScheduleError} from "./run-scheduled-cognitive-round.mjs";
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
async function approval(path,catalog){
 const st=await stat(path);
 if(!st.isFile()||st.size>65536)throw Error("invalid_source_approval");
 const raw=await readFile(path,"utf8");if(Buffer.byteLength(raw)>65536)throw Error("invalid_source_approval");
 const a=JSON.parse(raw);
 if(!a||typeof a!=="object"||Array.isArray(a)||JSON.stringify(Object.keys(a).sort())!==JSON.stringify(catalog.map(s=>s.id).sort())||Object.values(a).some(x=>typeof x!=="string"||! /^[a-f0-9]{64}$/u.test(x)))throw Error("explicit_source_hash_approval_required");
 return a;
}
export async function runFreshGeneratorRound({directory,approvalFile,generatorRoot,publicAcquisitionOptIn=false,testTransport,allowTestReport=false}={}){
 if(publicAcquisitionOptIn!==true)throw Error("explicit_public_acquisition_opt_in_required");
 if(![directory,approvalFile,generatorRoot].every(x=>typeof x==="string"&&isAbsolute(x))||testTransport!==undefined&&(allowTestReport!==true||typeof testTransport!=="function"))throw Error("invalid_schedule_configuration");
 const require=createRequire(import.meta.url);
 const {catalog,acquire}=require(resolve(generatorRoot,"scripts/knowledge-generator-source-acquisition.cjs"));
 const {runCycle,validReceipt}=require(resolve(generatorRoot,"scripts/knowledge-generator-cycle.cjs"));
 await mkdir(directory,{recursive:true,mode:0o700});
 const info=await stat(directory);
 if(!info.isDirectory()||(info.mode&0o077)!==0)throw Error("private_state_directory_required");
 const lock=join(directory,"fresh-generator.lock"),handle=await open(lock,"wx",0o600);
 let scratch;
 try{
  const approved=await approval(approvalFile,catalog),approvalIdentity=digest(approved);
  scratch=await mkdtemp(join(directory,"acquisition-"));
  // A separate SQLite queue each round is deliberate. Completed jobs in
  // older queues must not masquerade as new retrievals.
  const filename=join(scratch,"queue.sqlite");
  const report=await runCycle({filename,...(testTransport===undefined?{}:{acquisition:id=>acquire(id,{transport:testTransport})})});
  const currentApproval=async()=>{
   const a=await approval(approvalFile,catalog);
   if(digest(a)!==approvalIdentity)throw Error("source_approval_changed_during_round");
   return a;
  };
  const result=await runScheduledCognitiveRound({directory:join(directory,"generator-v16"),readEnvelope:async()=>generatorScheduleEnvelope({report,catalog,validateReceipt:validReceipt,approvedHashes:await currentApproval(),allowTestReport:testTransport!==undefined&&allowTestReport===true,now:Date.now()})});
  return {...result,acquiredSources:report.completedSources,sourceJobs:report.sourceJobs,acquisitionMode:report.mode,approvalIdentity,modelCalls:0,canonicalWrite:false};
 }finally{
  try{if(scratch)await rm(scratch,{recursive:true,force:true});}
  finally{await handle.close();await unlink(lock);}
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  if(process.argv.length!==5)throw Error("invalid_schedule_configuration");
  const [directory,approvalFile,generatorRoot]=process.argv.slice(2);
  console.log(JSON.stringify(await runFreshGeneratorRound({directory,approvalFile,generatorRoot,publicAcquisitionOptIn:process.env.AHA_PUBLIC_ACQUISITION_OPT_IN==="yes"})));
 }catch(e){
  const reason=["explicit_public_acquisition_opt_in_required","private_state_directory_required","explicit_source_hash_approval_required","invalid_source_approval","source_approval_changed_during_round","source_receipt_not_approved","generator_report_not_complete_or_read_only"].includes(e?.message)?e.message:safeScheduleError(e);
  console.error(JSON.stringify({status:"round_blocked",reason,modelCalls:0,canonicalWrite:false}));process.exitCode=1;
 }
}
