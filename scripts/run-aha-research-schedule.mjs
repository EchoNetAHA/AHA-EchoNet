// Trusted local operator module, never remote input or a public web request.
// Use a host scheduler to invoke one finite tick. No automatic installation.
import {isAbsolute} from "node:path";
import {pathToFileURL} from "node:url";
import {tickResearchSchedule,inspectResearchSchedule,setResearchSchedulePaused,previewResearchSchedule,exportResearchOperation} from "../server/ahaResearchSchedule.js";
const [command,configFile]=process.argv.slice(2);
if(process.argv.length!==4||!["preview","tick","status","pause","resume","export-status"].includes(command)||!isAbsolute(configFile??"")){
 console.error("Usage: node scripts/run-aha-research-schedule.mjs <preview|tick|status|pause|resume|export-status> <absolute-private-operator-module.mjs>");process.exitCode=2;
}else{
 try{
  const m=await import(pathToFileURL(configFile).href);
  if(typeof m.loadResearchSchedule!=="function")throw Error("operator_module_required");
  const config=await m.loadResearchSchedule();
  const args={...config,now:Date.now()};
  const result=command==="export-status"?exportResearchOperation(args):command==="preview"?previewResearchSchedule(args.schedule):command==="status"?inspectResearchSchedule(args):command==="pause"||command==="resume"?setResearchSchedulePaused({...args,paused:command==="pause"}):await tickResearchSchedule({...args,fetcher:globalThis.fetch});
  // No source excerpts, authentication token, private path or config in logs.
  const {status,reason,nextDue,lastStart,lastFinish,rounds,lastResult,approvalDigest,cycleControl}=result;
  console.log(JSON.stringify(command==="export-status"?result:{status,reason,nextDue,lastStart,lastFinish,rounds,lastResult,approvalDigest,cycleControl}));
  if(["blocked","review_required","in_progress_or_interrupted"].includes(status))process.exitCode=1;
 }catch{console.error(JSON.stringify({status:"blocked",reason:"operator_configuration_or_execution_failed"}));process.exitCode=1;}
}
