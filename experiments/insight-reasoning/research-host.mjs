// A bounded, scheduler-friendly host over the existing SQLite and cognitive
// checkpoints. No models, no automatic premise/agenda approval, no new queue.
import {createHash,randomUUID} from "node:crypto";
import {createRequire} from "node:module";
import {open,stat,lstat,mkdir,rename,unlink,realpath,readFile} from "node:fs/promises";
import {constants} from "node:fs";
import {isAbsolute,join,resolve,relative,sep,dirname} from "node:path";
import {pathToFileURL} from "node:url";
import {snapshotFromV32,runV32Discovery} from "./generator-v32-bridge.mjs";
import {runOfflineCognitiveDiscovery} from "./run-cognitive-cycle.mjs";
import {readPersistentResearchAgenda} from "./cognitive-worker.mjs";
import {runIntegratedResearchRound} from "./generator-integrated-round.mjs";
import {validateV32ConceptBindings} from "./generator-v32-living-research.mjs";
import {validateLiving} from "./living-collections.mjs";
import {validateWorkControl,selectApprovedWork} from "./work-control.mjs";
import {runV32Feedback} from "./generator-v32-feedback.mjs";
import {validateScientificPlanning} from "../../server/ahaResearchGraphAdapter.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=r=>{throw Error(r)};
const absolute=x=>typeof x==="string"&&isAbsolute(x);
const outside=(root,p)=>{const r=relative(root,p);return r===".."||r.startsWith(".."+sep);};
const time=x=>Number.isSafeInteger(x)&&x>=0;
const count=x=>Number.isSafeInteger(x)&&x>=0;
const statusSchema="aha_research_host_status_v1";
const known=new Set(["host_generator_checkout_mismatch","host_operator_lock_review_required","network_history_invalid","work_control_invalid","feedback_authorization_changed","feedback_request_changed_or_budget_exceeded","invalid_public_graph_review_inventory","host_configuration_invalid","host_private_path_required","host_input_changed","host_network_opt_in_required","host_clock_invalid","host_status_invalid","host_test_delivery_forbidden","host_worker_unavailable","integrated_context_changed","integrated_review_history_changed","v32_input_changed_during_round","v32_explicit_approval_required","v32_approved_item_not_current","v32_approved_excerpt_not_current","v32_read_only_report_required","source_revision_required","snapshot_changed_during_cycle","clock_regression"]);
const safe=e=>e?.code==="EEXIST"?"worker_locked":e?.code==="ENOENT"?"required_input_unavailable":known.has(e?.message)?e.message:"research_round_failed";
async function privateJson(file,limit){
 const h=await open(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const s=await h.stat();if(!s.isFile()||(s.mode&0o077)!==0||s.size>limit)fail("host_private_path_required");
  const b=Buffer.alloc(limit+1);let n=0;
  while(n<b.length){const r=await h.read(b,n,b.length-n,null);if(!r.bytesRead)break;n+=r.bytesRead;}
  if(n>limit)fail("host_private_path_required");return JSON.parse(b.subarray(0,n).toString("utf8"));
 }finally{await h.close();}
}
async function privateDirectory(p,root,create=false){
 if(!absolute(p))fail("host_configuration_invalid");
 if(create)await mkdir(p,{recursive:true,mode:0o700});
 const d=await realpath(p),s=await stat(d);
 if(!outside(root,d)||!s.isDirectory()||(s.mode&0o077)!==0)fail("host_private_path_required");
 return d;
}
function validateConfig(c){
 if(c?.schema!=="aha_research_host_v1"||![c.stateDirectory,c.generatorRoot,c.cycleDirectory].every(absolute)||!Number.isInteger(c.maxSourceRequests)||c.maxSourceRequests<0||c.maxSourceRequests>3||![true,false].includes(c.publicAcquisitionApproved)||c.maxSourceRequests>0&&!c.publicAcquisitionApproved||!Number.isInteger(c.sourceBudget)||c.sourceBudget<1||c.sourceBudget>12||!Array.isArray(c.conceptBindings)||c.conceptBindings.length>512||!c.approvals)fail("host_configuration_invalid");
 validateLiving(c.subscriptions);
 if(c.networkHistory!==undefined&&(c.networkHistory?.recordingApproved!==true||typeof c.networkHistory.includeInOwnerSnapshot!=="boolean"))fail("host_configuration_invalid");
 if(c.workControl!==undefined)validateWorkControl(c.workControl);
 if(c.scientificPlanning!==undefined)validateScientificPlanning(c.scientificPlanning);
 if(c.delivery!==undefined&&(c.delivery?.deliveryApproved!==true||!absolute(c.delivery.file)||typeof c.delivery.ownerId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c.delivery.ownerId)))fail("host_configuration_invalid");
 return c;
}
function validateStatus(s){
 if(s?.schema!==statusSchema||!["running","completed","blocked"].includes(s.status)||!count(s.attempts)||s.attempts<1||![s.completed,s.blocked,s.interrupted].every(count)||s.attempts!==s.completed+s.blocked+s.interrupted+Number(s.status==="running")||!time(s.startedAt)||s.status==="running"&&(s.finishedAt!==null||s.reason!==null)||s.status!=="running"&&(!time(s.finishedAt)||s.finishedAt<s.startedAt)||s.status==="completed"&&s.reason!==null||s.status==="blocked"&&typeof s.reason!=="string")fail("host_status_invalid");
 return s;
}
async function readStatus(dir){
 try{return validateStatus(await privateJson(join(dir,"host-status.json"),65536));}catch(e){if(e.code==="ENOENT")return null;throw e;}
}
async function atomicStatus(dir,s){
 validateStatus(s);const p=join(dir,".host-"+randomUUID()+".tmp"),h=await open(p,"wx",0o600);
 try{try{await h.writeFile(JSON.stringify(s));await h.sync();}finally{await h.close();}await rename(p,join(dir,"host-status.json"));}
 catch(e){await unlink(p).catch(()=>{});throw e;}
 const d=await open(dir,"r");try{await d.sync();}finally{await d.close();}
}
export function assessResearchHost(s,now=Date.now()){
 if(!time(now))fail("host_clock_invalid");
 if(!s)return {health:"not_started",attempts:0,publicationAllowed:false};
 validateStatus(s);
 const health=now<(s.finishedAt??s.startedAt)?"clock_regression":s.status==="running"?(now-s.startedAt>10*60_000?"interrupted_or_overdue":"running"):s.status==="blocked"?"blocked":now-s.finishedAt>45*60_000?"overdue":s.lastResult?.mode==="injected-test"?"test_only":"healthy";
 return {health,status:s.status,attempts:s.attempts,completed:s.completed,blocked:s.blocked,interrupted:s.interrupted,startedAt:s.startedAt,finishedAt:s.finishedAt,reason:s.reason,lastResult:s.lastResult??null,publicationAllowed:false};
}
async function loadHost(configFile,checkout,{createState=true}={}){
 if(!absolute(configFile)||!absolute(checkout))fail("host_configuration_invalid");
 const root=await realpath(checkout);
 await privateDirectory(dirname(configFile),root);
 const config=validateConfig(await privateJson(configFile,1_000_000));
 const directory=await privateDirectory(config.stateDirectory,root,createState);
 const cycleDirectory=await privateDirectory(config.cycleDirectory,root);
 if(!outside(directory,cycleDirectory)||!outside(cycleDirectory,directory))fail("host_private_path_required");
 const generatorRoot=await realpath(config.generatorRoot);
 if(!outside(generatorRoot,directory)||!outside(generatorRoot,cycleDirectory))fail("host_private_path_required");
 if(config.delivery){
  const d=await privateDirectory(dirname(config.delivery.file),root);
  if(!outside(directory,d)||!outside(cycleDirectory,d)||resolve(config.delivery.file)===resolve(configFile))fail("host_private_path_required");
 }
 return {config,directory,cycleDirectory,generatorRoot,root};
}
// Inspect the existing state without creating a worker, reserving sources or
// writing application state. SQLite read-only connections may use WAL sidecars.
export async function preflightResearchHost({configFile,checkout=process.cwd(),networkOptIn=false,testAcquisition,allowTestReport=false}={}){
 if(testAcquisition!==undefined&&(typeof testAcquisition!=="function"||allowTestReport!==true))fail("host_configuration_invalid");
 const {config,directory,cycleDirectory,generatorRoot,root}=await loadHost(configFile,checkout,{createState:false});
 if(generatorRoot!==root)fail("host_generator_checkout_mismatch");
 if(config.maxSourceRequests>0&&networkOptIn!==true)fail("host_network_opt_in_required");
 if(testAcquisition!==undefined&&config.delivery)fail("host_test_delivery_forbidden");
 const checkLocks=async names=>{for(const name of names){
  try{await lstat(join(directory,name));fail("host_operator_lock_review_required");}catch(e){if(e.code!=="ENOENT")throw e;}
 }};
 await checkLocks(["research-host.lock","integrated-research.lock","network-history/history.lock"]);
 for(const name of ["orchestration.sqlite","continuation.sqlite"]){
  const f=await lstat(join(cycleDirectory,name));
  if(!f.isFile()||f.isSymbolicLink())fail("host_private_path_required");
 }
 const require=createRequire(import.meta.url),get=name=>require(resolve(generatorRoot,"scripts/knowledge-generator-"+name+".cjs"));
 const {readResearchInventory}=get("research-continuation"),{validateRegistry}=get("registry");
 const registry=JSON.parse(await readFile(resolve(generatorRoot,"data/kunnskapsgenerator/registry.v1.json"),"utf8"));
 if(validateRegistry(registry)!==true)fail("host_configuration_invalid");
 const {summary:report,plan}=readResearchInventory(cycleDirectory,testAcquisition);
 const context={report,approvals:config.approvals,allowTestReport};
 const binding=validateV32ConceptBindings({context,subscriptions:config.subscriptions,conceptBindings:config.conceptBindings});
 const lane=join(directory,"generator-v32",report.checkpointDigest);
 await checkLocks([join("generator-v32",report.checkpointDigest,"cognitive.lock"),join("generator-v32-reviews",report.checkpointDigest,"review-history.lock")]);
 let recursive=null;
 if(!report.pending&&!report.reserved&&!report.failed){
  let exists=false;
  try{const f=await lstat(join(cycleDirectory,"recursive.sqlite"));if(!f.isFile()||f.isSymbolicLink())fail("host_private_path_required");exists=true;}catch(e){if(e.code!=="ENOENT")throw e;}
  if(exists){const {rows}=get("recursive-discovery").readRecursive(cycleDirectory,testAcquisition);recursive=Object.fromEntries(["pending","reserved","retrieved","failed"].map(state=>[state,rows.filter(r=>r.state===state).length]));}
 }
 let worker=null;
 try{worker=await readPersistentResearchAgenda({directory:lane});}catch(e){if(e.code!=="ENOENT")throw e;}
 const policy=config.workControl??{schema:"aha_work_control_v1",acquisitionMode:"ordinary",mappings:[]};
 let selected=null;
 if(policy.mappings.length){
  if(!worker)fail("host_worker_unavailable");
  selected=selectApprovedWork({...context,policy,plan,agenda:worker.agenda,routing:{registry,validateRegistry,targets:[{surface_id:"innsiktsmotor",product:"forskningsspørsmål"}],sourceBudget:config.sourceBudget}});
 }
 const status=await readStatus(directory);
 const current=validateConfig(await privateJson(configFile,1_000_000));
 if(hash(current)!==hash(config))fail("host_input_changed");
 const operatorReviewRequired=report.reserved>0||report.failed>0||(recursive?.reserved??0)>0||(recursive?.failed??0)>0||status?.status==="running";
 return {health:operatorReviewRequired?"operator_review_required":report.mode==="injected-test"?"test_only":"preflight_ready",mode:report.mode,workerInitialized:worker!==null,hostStatus:status?.status??"not_started",sources:{retrieved:report.retrieved,pending:report.pending,reserved:report.reserved,failed:report.failed,approved:binding.approvedDocuments},staleBindings:binding.staleBindings,staleMappings:selected?.staleMappings??0,acquisitionMode:policy.acquisitionMode,maxSourceRequests:config.maxSourceRequests,historyEnabled:config.networkHistory!==undefined,deliveryConfigured:config.delivery!==undefined,recursive,operatorReviewRequired,sourceRequests:0,modelCalls:0,publicationAllowed:false};
}
export async function readResearchHostHealth({configFile,checkout=process.cwd(),now=Date.now()}={}){
 const {directory}=await loadHost(configFile,checkout);return assessResearchHost(await readStatus(directory),now);
}
export async function runResearchHost({configFile,checkout=process.cwd(),networkOptIn=false,clock=Date.now,testAcquisition,allowTestReport=false}={}){
 if(typeof clock!=="function"||testAcquisition!==undefined&&(typeof testAcquisition!=="function"||allowTestReport!==true))fail("host_configuration_invalid");
 const {config,directory,cycleDirectory,generatorRoot,root}=await loadHost(configFile,checkout);
 const lockPath=join(directory,"research-host.lock"),lock=await open(lockPath,"wx",0o600);
 try{
  const previous=await readStatus(directory),startedAt=clock();
  if(!time(startedAt)||previous&&startedAt<(previous.finishedAt??previous.startedAt))fail("host_clock_invalid");
  const running={schema:statusSchema,status:"running",attempts:(previous?.attempts??0)+1,completed:previous?.completed??0,blocked:previous?.blocked??0,interrupted:(previous?.interrupted??0)+Number(previous?.status==="running"),startedAt,finishedAt:null,reason:null,lastResult:previous?.lastResult??null};
  await atomicStatus(directory,running);
  let result,error;
  try{
   if(config.maxSourceRequests>0&&networkOptIn!==true)fail("host_network_opt_in_required");
   if(testAcquisition!==undefined&&config.delivery)fail("host_test_delivery_forbidden");
   const require=createRequire(import.meta.url),get=name=>require(resolve(generatorRoot,"scripts/knowledge-generator-"+name+".cjs"));
   const {continueResearch}=get("research-continuation"),{runRecursive}=get("recursive-discovery"),{validateRegistry}=get("registry");
   const registry=JSON.parse(await readFile(resolve(generatorRoot,"data/kunnskapsgenerator/registry.v1.json"),"utf8"));
   if(validateRegistry(registry)!==true)fail("host_configuration_invalid");
   const routing={registry,validateRegistry,targets:[{surface_id:"innsiktsmotor",product:"forskningsspørsmål"}],sourceBudget:config.sourceBudget};
   const digest=hash(config),stable=async()=>{
    const next=validateConfig(await privateJson(configFile,1_000_000));if(hash(next)!==digest)fail("host_input_changed");return next;
   };
   const injected=testAcquisition===undefined?{}:{acquisition:testAcquisition};
   const readReport=()=>continueResearch({directory:cycleDirectory,maxRequests:0,...injected});
   const first=await readReport();validateV32ConceptBindings({context:{report:first,approvals:config.approvals,allowTestReport},subscriptions:config.subscriptions,conceptBindings:config.conceptBindings});
   const policy=config.workControl??{schema:"aha_work_control_v1",acquisitionMode:"ordinary",mappings:[]};
   const lane=join(directory,"generator-v32",first.checkpointDigest);
   const {readResearchCheckpoint}=get("coordinated-cycle"),{planQueue}=get("research-queue");
   const plan=planQueue(readResearchCheckpoint(cycleDirectory).packet);
   const readTargetInputs=async()=>{const c=await stable(),report=await readReport(),s=await readPersistentResearchAgenda({directory:lane});return {report,approvals:c.approvals,plan,agenda:s.agenda,routing,allowTestReport};};
   let waves=0;
   // At most three single-job reservations across both levels. The operator's
   // explicit public-acquisition policy is distinct from excerpt approval.
   while(waves<config.maxSourceRequests){
    await stable();
    const report=await readReport();snapshotFromV32({report,approvals:config.approvals,allowTestReport});
    if(policy.acquisitionMode==="approved_targeted_only"){
     if(!policy.mappings.length)break;
     const selection=selectApprovedWork({...await readTargetInputs(),policy});
     if(!selection.selected)break;
     const {mapping,authorizationDigest}=selection.selected;
     const result=await runV32Feedback({maxRequests:1,publicAcquisitionOptIn:networkOptIn,allowTestReport,readInputs:async()=>{
      const inputs=await readTargetInputs(),next=selectApprovedWork({...inputs,policy:{...policy,mappings:[mapping]}});
      if(next.staleMappings||next.selected&&next.selected.authorizationDigest!==authorizationDigest)throw Error("feedback_authorization_changed");
      return {...inputs,mapping};
     },continueTargeted:args=>continueResearch({directory:cycleDirectory,...args,...injected})});
     if(!result.wavesInvoked)break;
    }else if(report.pending){
     await continueResearch({directory:cycleDirectory,maxRequests:1,...injected,expectedPlanDigest:report.planDigest,expectedCheckpointDigest:report.checkpointDigest});
    }else if(report.retrieved===report.totalCandidates&&!report.failed&&!report.reserved){
     const recursive=await runRecursive({directory:cycleDirectory,maxRequests:0,...injected});
     if(!recursive.pending)break;
     await runRecursive({directory:cycleDirectory,maxRequests:1,...injected});
    }else break;
    waves++;await stable();
   }
   const report=await readReport();snapshotFromV32({report,approvals:config.approvals,allowTestReport});
   const now=clock();if(!time(now)||now<startedAt)fail("host_clock_invalid");
   const discovery=await runV32Discovery({directory,readReport,readApprovals:async()=> (await stable()).approvals,runDiscovery:runOfflineCognitiveDiscovery,now,allowTestReport});
   const readCurrent=async()=>{
    const c=await stable(),s=await readPersistentResearchAgenda({directory:lane});
    return {approvals:c.approvals,agenda:s.agenda,routing,subscriptions:c.subscriptions,conceptBindings:c.conceptBindings,scientificPlanning:c.scientificPlanning,workControl:policy,continuation:discovery.continuation,networkHistory:c.networkHistory};
   };
   const round=await runIntegratedResearchRound({directory,generatorRoot,cycleDirectory,readCurrent,delivery:config.delivery?{...config.delivery,checkout:root}:undefined,clock,testAcquisition,allowTestReport});
   const {sourceRequests,...inventory}=round;
   result={...inventory,mode:report.mode,workerRevision:discovery.revision,pendingTasks:discovery.pendingTasks,approvedSources:discovery.approvedSources,inventorySourceRequests:sourceRequests,acquisitionWavesInvoked:waves,acquisitionRequestUpperBound:waves};
  }catch(e){error=e;}
  const finishedAt=clock();if(!time(finishedAt)||finishedAt<startedAt)fail("host_clock_invalid");
  if(error){
   const s={...running,status:"blocked",blocked:running.blocked+1,finishedAt,reason:safe(error)};
   await atomicStatus(directory,s);return assessResearchHost(s,finishedAt);
  }
  const s={...running,status:"completed",completed:running.completed+1,finishedAt,lastResult:result};
  await atomicStatus(directory,s);return assessResearchHost(s,finishedAt);
 }finally{try{await lock.close();}finally{await unlink(lockPath);}}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  const [mode,configFile]=process.argv.slice(2);if(process.argv.length!==4||!["run","status","preflight"].includes(mode))fail("host_configuration_invalid");
  const args={configFile};const result=mode==="run"?await runResearchHost({...args,networkOptIn:process.env.AHA_PUBLIC_ACQUISITION_OPT_IN==="yes"}):mode==="preflight"?await preflightResearchHost({...args,networkOptIn:process.env.AHA_PUBLIC_ACQUISITION_OPT_IN==="yes"}):await readResearchHostHealth(args);
  console.log(JSON.stringify(result));if(!["healthy","test_only","running","preflight_ready"].includes(result.health))process.exitCode=1;
 }catch(e){console.error(JSON.stringify({health:"blocked",reason:safe(e),publicationAllowed:false}));process.exitCode=1;}
}
