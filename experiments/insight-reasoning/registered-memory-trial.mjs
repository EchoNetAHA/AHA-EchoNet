// Coordinator-only local trial. All raw files remain in a private directory.
// Reserve before transport; no replay of a reserved case after crash.
import {readFile,writeFile,open,unlink,stat,realpath} from "node:fs/promises";
import {createHash,randomBytes} from "node:crypto";
import {isAbsolute,relative,sep,join,resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {loadFrozenDevelopment,preflightHoldout} from "./evaluation-preflight.mjs";
import {freezeMemoryComparisonContext,compareResearchMemory} from "./memory-comparison.mjs";
import {packMemoryReview,scoreMemoryReview} from "./memory-review.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=r=>{throw Error(r);};
const validId=x=>typeof x==="string"&&/^H[0-9]{2}$/u.test(x);
const root=fileURLToPath(new URL("../../",import.meta.url));
const HEX=/^[a-f0-9]{64}$/u;
const maxBytes=32_000_000;
async function readJson(path){
 const info=await stat(path);if(!info.isFile()||info.size>maxBytes)fail("invalid_trial_file");
 const bytes=await readFile(path);if(bytes.length>maxBytes)fail("invalid_trial_file");return JSON.parse(bytes.toString());
}
const writeNew=(path,value)=>writeFile(path,JSON.stringify(value,null,2)+"\n",{flag:"wx",mode:0o600});
async function optional(path){try{return await readJson(path);}catch(e){if(e.code==="ENOENT")return null;throw e;}}
async function privateDir(directory){
 if(typeof directory!=="string"||!isAbsolute(directory))fail("absolute_private_directory_required");
 const d=await realpath(directory),repo=await realpath(root),rel=relative(repo,d);
 if(rel===""||(!rel.startsWith(".."+sep)&&rel!==".."&&!isAbsolute(rel)))fail("trial_must_be_outside_checkout");
 const info=await stat(d);if(!info.isDirectory()||(info.mode&0o077)!==0)fail("private_directory_permissions_required");return d;
}
async function locked(directory,fn){
 const dir=await privateDir(directory),lock=join(dir,"trial.lock");
 const handle=await open(lock,"wx",0o600);
 try{return await fn(dir);}finally{await handle.close();await unlink(lock);}
}
export function bindTrialContext(caseInput,context){
 if(!validId(caseInput?.id))fail("invalid_trial_case");
 const frozen=freezeMemoryComparisonContext(context);
 const same=caseInput.question===frozen.input.question&&caseInput.sources.length===2&&caseInput.sources.every((s,i)=>["id","url","text"].every(k=>s[k]===frozen.input.sources[i]?.[k]));
 if(!same)fail("holdout_catalog_mismatch");
 return {id:caseInput.id,inputSha256:hash(frozen.input),memorySha256:hash(frozen.memory),contextSha256:frozen.identity};
}
export function createTrialRegistration({development,corpus,labels,attestation,contexts,now=Date.now()}={}){
 const preflight=preflightHoldout({development,corpus,labels,attestation});
 if(attestation.memoryFrozenBeforeResponses!==true||attestation.memoryCuratedWithoutRubric!==true)fail("memory_provenance_declaration_required");
 if(!Number.isSafeInteger(now)||now<0||!Array.isArray(contexts)||contexts.length!==40||new Set(contexts.map(x=>x?.id)).size!==40||contexts.some(x=>!corpus.some(c=>c.id===x.id)))fail("complete_context_set_required");
 const cases=corpus.map(c=>({...bindTrialContext(c,contexts.find(x=>x.id===c.id).context),expected:labels.find(x=>x.id===c.id).expected}));
 return {schema:"aha_registered_memory_trial_v1",createdAt:now,preflight,cases,contextsSha256:hash(contexts),publicationAllowed:false};
}
function validateRegistration(reg,expected){
 if(!HEX.test(expected??"")||hash(reg)!==expected||reg?.schema!=="aha_registered_memory_trial_v1"||!Array.isArray(reg.cases)||reg.cases.length!==40||new Set(reg.cases.map(x=>x.id)).size!==40||reg.cases.some(x=>!validId(x.id)||!["insight","abstain"].includes(x.expected)||![x.inputSha256,x.memorySha256,x.contextSha256].every(s=>HEX.test(s)))||reg.publicationAllowed!==false)fail("trial_registration_changed");
 return reg;
}
async function readInputs(dir){
 const [corpus,labels,attestation,contexts]=await Promise.all(["corpus.json","rubric.json","attestation.json","contexts.json"].map(n=>readJson(join(dir,n))));
 return {corpus,labels,attestation,contexts};
}
export async function registerMemoryTrial({directory,now=Date.now()}={}){
 return locked(directory,async dir=>{
  const inputs=await readInputs(dir),development=await loadFrozenDevelopment();
  const trial=createTrialRegistration({development,...inputs,now});
  const orderKey=randomBytes(32).toString("hex"),blindKey=randomBytes(32).toString("hex");
  const reg={...trial,orderKeySha256:hash(orderKey),blindKeySha256:hash(blindKey)};
  const bundle={registration:reg,orderKey,blindKey};
  await writeNew(join(dir,"registration.json"),bundle);
  return {status:"trial_registered",registrationSha256:hash(reg),cases:40,modelCalls:0,publicationAllowed:false};
 });
}
async function registered(dir,expected){
 const b=await readJson(join(dir,"registration.json"));validateRegistration(b.registration,expected);
 if(!HEX.test(b.orderKey)||!HEX.test(b.blindKey)||b.orderKey===b.blindKey||hash(b.orderKey)!==b.registration.orderKeySha256||hash(b.blindKey)!==b.registration.blindKeySha256)fail("invalid_trial_keys");
 return b;
}
export async function runRegisteredMemoryCase({directory,registrationSha256,caseId,fetcher,publicResearchOptIn=false,comparisonOptIn=false}={}){
 if(publicResearchOptIn!==true||comparisonOptIn!==true||typeof fetcher!=="function"||!validId(caseId))fail("explicit_case_opt_in_required");
 return locked(directory,async dir=>{
  const b=await registered(dir,registrationSha256),reg=b.registration,row=reg.cases.find(x=>x.id===caseId);
  if(!row)fail("unregistered_trial_case");if(await optional(join(dir,"finalized.json")))fail("trial_finalized");
  const inputs=await readInputs(dir),development=await loadFrozenDevelopment(),current=createTrialRegistration({development,...inputs,now:reg.createdAt});
  if(hash({...current,orderKeySha256:reg.orderKeySha256,blindKeySha256:reg.blindKeySha256})!==registrationSha256)fail("trial_input_changed");
  // Exclusive reservation survives interruption; never retry a reserved ID.
  await writeNew(join(dir,caseId+".attempt.json"),{caseId,registrationSha256,startedAt:Date.now()});
  const readCurrent=async()=>{
   const fresh=await readInputs(dir);
   if(hash(fresh.contexts)!==reg.contextsSha256||hash(fresh.corpus)!==reg.preflight.holdoutCorpusSha256||hash(fresh.labels)!==reg.preflight.holdoutRubricSha256||hash(fresh.attestation)!==reg.preflight.attestationSha256)fail("trial_input_changed");
   const context=fresh.contexts.find(x=>x.id===caseId)?.context,source=fresh.corpus.find(x=>x.id===caseId);
   const bound=bindTrialContext(source,context);
   if(bound.contextSha256!==row.contextSha256||bound.inputSha256!==row.inputSha256||bound.memorySha256!==row.memorySha256)fail("trial_input_changed");
   return context;
  };
  const comparison=await compareResearchMemory({caseId,readCurrent,fetcher,publicResearchOptIn,comparisonOptIn,orderKey:b.orderKey});
  await writeNew(join(dir,caseId+".result.json"),{registrationSha256,comparison});
  return {status:comparison.status,caseId,requests:comparison.requests,publicationAllowed:false};
 });
}
export async function finalizeMemoryTrial({directory,registrationSha256}={}){
 return locked(directory,async dir=>{
  const b=await registered(dir,registrationSha256),reg=b.registration,comparisons=[];
  for(const row of reg.cases){
   const result=await optional(join(dir,row.id+".result.json"));
   if(!result)continue;
   const c=result.comparison,attempt=await optional(join(dir,row.id+".attempt.json"));
   if(attempt?.registrationSha256!==registrationSha256||attempt.caseId!==row.id||result.registrationSha256!==registrationSha256||c?.caseId!==row.id)fail("trial_result_mismatch");
   if(c.status==="comparison_ready_for_blind_review"&&(c.input_sha256!==row.inputSha256||c.memory_sha256!==row.memorySha256||c.context_sha256!==row.contextSha256||hash(c.review_input)!==row.inputSha256))fail("trial_result_mismatch");
   comparisons.push(c);
  }
  const packet=packMemoryReview({plan:reg.cases.map(({id,expected})=>({id,expected})),comparisons,secret:b.blindKey});
  // Finalization prevents further model calls even if a later file write fails.
  await writeNew(join(dir,"finalized.json"),{registrationSha256,sheetSha256:hash(packet.sheet),keySha256:hash(packet.privateKey)});
  await writeNew(join(dir,"reviewer-sheet.json"),packet.sheet);
  await writeNew(join(dir,"reviewer-key.json"),packet.privateKey);
  return {status:"trial_finalized",plannedCases:40,pairedCases:packet.sheet.length,unavailableCases:packet.privateKey.errors.length,sheetSha256:hash(packet.sheet),publicationAllowed:false};
 });
}
export async function reportMemoryTrial({directory,registrationSha256}={}){
 return locked(directory,async dir=>{
  const b=await registered(dir,registrationSha256),reg=b.registration;
  const [finalized,sheet,privateKey,...reviews]=await Promise.all(["finalized.json","reviewer-sheet.json","reviewer-key.json","review-a.json","review-b.json"].map(n=>readJson(join(dir,n))));
  if(finalized.registrationSha256!==registrationSha256||hash(sheet)!==finalized.sheetSha256||hash(privateKey)!==finalized.keySha256||hash(privateKey.plan)!==hash(reg.cases.map(({id,expected})=>({id,expected}))))fail("finalized_packet_changed");
  const report=scoreMemoryReview({sheet,privateKey,reviews});
  await writeNew(join(dir,"evaluation-report.json"),{registrationSha256,...report});
  return report;
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [mode,directory,registrationSha256,caseId]=process.argv.slice(2);
 try{
  let result;
  if(mode==="register"&&process.argv.length===4)result=await registerMemoryTrial({directory});
  else if(mode==="run-one"&&process.argv.length===6)result=await runRegisteredMemoryCase({directory,registrationSha256,caseId,fetcher:fetch,publicResearchOptIn:process.env.AHA_PUBLIC_RESEARCH_OPT_IN==="yes",comparisonOptIn:process.env.AHA_MEMORY_TRIAL_OPT_IN==="yes"});
  else if(mode==="finalize"&&process.argv.length===5)result=await finalizeMemoryTrial({directory,registrationSha256});
  else if(mode==="report"&&process.argv.length===5)result=await reportMemoryTrial({directory,registrationSha256});
  else fail("invalid_trial_command");
  console.log(JSON.stringify(result));
 }catch{console.error(JSON.stringify({status:"trial_operation_blocked",publicationAllowed:false}));process.exitCode=1;}
}
