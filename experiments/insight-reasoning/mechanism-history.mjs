// Local research history for a single mechanism lineage.
// Store only hashes and controlled assessment metadata, not source excerpts,
// hypotheses, research questions or reviewer names. A hash chain is an
// integrity check, not a signature or protection against a trusted operator.
import {mkdir,open,readFile,rename,unlink} from "node:fs/promises";
import {join} from "node:path";
import {createHash,randomUUID} from "node:crypto";
import {reassessCollectedMechanism} from "./mechanism-reassessment.mjs";
import {mechanismEvidenceRequirements} from "./mechanism-register.mjs";
const SCHEMA="aha_mechanism_history_v1",MAX=128,MAX_BYTES=1000000;
const digest=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const time=x=>Number.isSafeInteger(x)&&x>=0;
const fail=s=>{throw Error(s)};
const blocked=reason=>({status:"blocked",reason,model_calls:0,source_requests:0,canonical_write:false});
const states=["not_assessed","curated_support","weak","contradicted","invalid","unsupported","unknown","unavailable"];
const assessmentStates=["blocked","association_or_hypothesis_only","insufficient_explanatory_basis","needs_independent_explanatory_review"];
const changes=["unchanged","counterevidence_added","curated_support_added","assessment_changed"];
const relations=["supports","contradicts","not_addressed","uncertain"];
const empty=()=>({schema:SCHEMA,mechanism:null,proposal_digest:null,base_digest:null,head:null,entries:[]});
const keys=(x,ks)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k));
const bodyKeys=["sequence","at","previous_entry","previous_digest","next_digest","check_id","previous_state","current_state","before_assessment","after_assessment","change","source_revision","review_digest","research_digest","relation"];
function validate(s){
 if(!keys(s,["schema","mechanism","proposal_digest","base_digest","head","entries"])||s.schema!==SCHEMA||!Array.isArray(s.entries)||s.entries.length>MAX)fail("invalid_mechanism_history");
 if(!s.entries.length){
  if([s.mechanism,s.proposal_digest,s.base_digest,s.head].some(x=>x!==null))fail("invalid_empty_history");
  return s;
 }
 const req=mechanismEvidenceRequirements(s.mechanism);
 if(!req||!sha(s.proposal_digest)||!sha(s.base_digest)||!sha(s.head))fail("invalid_history_identity");
 const ids=new Set();let previous=null,last=s.base_digest,at=-1;
 for(const [i,e] of s.entries.entries()){
  if(!keys(e,[...bodyKeys,"entry_digest"])||e.sequence!==i+1||!time(e.at)||e.at<at||e.previous_entry!==previous||e.previous_digest!==last||!sha(e.next_digest)||e.next_digest===last||!sha(e.source_revision)||!sha(e.review_digest)||!sha(e.research_digest)||ids.has(e.review_digest)||!req.checks.some(x=>x.check_id===e.check_id)&&e.check_id!=="rival_explanation"||!states.includes(e.previous_state)||!states.includes(e.current_state)||!assessmentStates.includes(e.before_assessment)||!assessmentStates.includes(e.after_assessment)||!changes.includes(e.change)||!relations.includes(e.relation))fail("invalid_history_entry");
  const body=Object.fromEntries(bodyKeys.map(k=>[k,e[k]]));
  if(digest(body)!==e.entry_digest)fail("history_integrity_failure");
  ids.add(e.review_digest);previous=e.entry_digest;last=e.next_digest;at=e.at;
 }
 if(previous!==s.head)fail("history_head_mismatch");
 return s;
}
async function read(directory){
 if(typeof directory!=="string"||!directory.trim())fail("invalid_history_directory");
 try{
  const raw=await readFile(join(directory,"mechanism-history.json"),"utf8");
  if(Buffer.byteLength(raw)>MAX_BYTES)fail("history_size_limit");
  return validate(JSON.parse(raw));
 }catch(e){if(e.code==="ENOENT")return empty();throw e;}
}
export async function readMechanismHistory(directory){
 const history=await read(directory);
 return {status:"history_read",history,head:history.head,count:history.entries.length,canonical_write:false,model_calls:0};
}
export async function recordMechanismReassessment({directory,expectedHead,request,historyApproval=false,now}={}){
 if(historyApproval!==true)return blocked("explicit_history_approval_required");
 if(typeof directory!=="string"||!directory.trim()||!time(now)||expectedHead!==null&&!sha(expectedHead))return blocked("invalid_history_options");
 let lock,lockPath,tmp;
 try{
  await mkdir(directory,{recursive:true,mode:0o700});
  lockPath=join(directory,"mechanism-history.lock");
  lock=await open(lockPath,"wx",0o600);
  const old=await read(directory);
  if(old.head!==expectedHead)return blocked("stale_history_head");
  if(old.entries.length>=MAX)return blocked("history_capacity");
  if(old.entries.length&&now<old.entries.at(-1).at)return blocked("history_time_reversal");
  const proposalDigest=digest(request?.proposal);
  if(old.entries.length&&(old.proposal_digest!==proposalDigest||old.mechanism!==request?.proposal?.mechanism_id))return blocked("history_proposal_mismatch");
  const previousDigest=digest([request?.proposal,request?.catalog,request?.alternative_binding??null]);
  if(old.entries.length&&old.entries.at(-1).next_digest!==previousDigest)return blocked("history_catalog_mismatch");
  // Recompute rather than accepting a caller-supplied reassessment result.
  const result=await reassessCollectedMechanism(request);
  if(result.status!=="reassessment_ready_for_review")return blocked(result.reason);
  const rev=result.revision,reviewDigest=digest([rev.reviewer_id,rev.review_id]);
  if(old.entries.some(e=>e.review_digest===reviewDigest))return blocked("history_review_already_recorded");
  if(rev.previous_digest!==previousDigest||rev.next_digest!==digest([request.proposal,result.catalog,result.alternative_binding??null])||rev.next_digest===previousDigest)return blocked("history_reassessment_digest_mismatch");
  const body={sequence:old.entries.length+1,at:now,previous_entry:old.head,previous_digest:rev.previous_digest,next_digest:rev.next_digest,check_id:result.check_id,previous_state:result.previous_state,current_state:result.current_state,before_assessment:result.before.assessment.status,after_assessment:result.after.assessment.status,change:result.change,source_revision:rev.source_revision,review_digest:reviewDigest,research_digest:digest(rev.research_id),relation:rev.relation};
  const entry={...body,entry_digest:digest(body)};
  const history=validate({schema:SCHEMA,mechanism:request.proposal.mechanism_id,proposal_digest:proposalDigest,base_digest:old.base_digest??previousDigest,head:entry.entry_digest,entries:[...old.entries,entry]});
  const raw=JSON.stringify(history);
  if(Buffer.byteLength(raw)>MAX_BYTES)return blocked("history_size_limit");
  // Exclusive single-host lock, fsync temporary file, atomic replacement.
  // Interrupted locks require trusted-operator recovery; never auto-replay.
  tmp=join(directory,randomUUID()+".tmp");
  const h=await open(tmp,"wx",0o600);
  try{await h.writeFile(raw);await h.sync();}finally{await h.close();}
  await rename(tmp,join(directory,"mechanism-history.json"));tmp=null;
  return {status:"history_recorded",history,head:history.head,entry,reassessment:result,requires_independent_review:true,publication_allowed:false,canonical_write:false,model_calls:0,source_requests:0};
 }catch(e){return blocked(e.code==="EEXIST"&&!lock?"history_locked":"history_validation_or_storage_failed");}
 finally{if(tmp)await unlink(tmp).catch(()=>{});if(lock){await lock.close();await unlink(lockPath);}}
}

// Read-only replay from separately retained original archive requests.
// Each step is reconstructed from its predecessor, never from a supplied
// final catalog or a serialized claim of successful reassessment.
export async function replayMechanismHistory({directory,expectedHead,proposal,baseCatalog,baseAlternative=null,steps,replayApproval=false}={}){
 if(replayApproval!==true)return blocked("explicit_replay_approval_required");
 if(!sha(expectedHead)||!Array.isArray(steps)||steps.length<1||steps.length>MAX)return blocked("invalid_replay_options");
 try{
  const history=await read(directory);
  if(history.head!==expectedHead)return blocked("stale_history_head");
  if(history.entries.length!==steps.length)return blocked("replay_step_count_mismatch");
  if(digest(proposal)!==history.proposal_digest||digest([proposal,baseCatalog,baseAlternative])!==history.base_digest)return blocked("replay_base_mismatch");
  let catalog=structuredClone(baseCatalog),alternative_binding=structuredClone(baseAlternative);
  const verified=[];
  for(const [i,e] of history.entries.entries()){
   const step=steps[i];
   const reject=reason=>({...blocked(reason),verified_count:verified.length,failed_sequence:e.sequence});
   if(!step||step.check_id!==e.check_id||digest([proposal,catalog,alternative_binding])!==e.previous_digest)return reject("replay_step_identity_mismatch");
   const result=await reassessCollectedMechanism({proposal,catalog,alternative_binding,check_id:step.check_id,collection:step.collection,mappingApproval:step.mappingApproval,discrimination:step.discrimination});
   if(result.status!=="reassessment_ready_for_review")return reject(result.reason);
   const rev=result.revision;
   const body={sequence:e.sequence,at:e.at,previous_entry:e.previous_entry,previous_digest:rev.previous_digest,next_digest:rev.next_digest,check_id:result.check_id,previous_state:result.previous_state,current_state:result.current_state,before_assessment:result.before.assessment.status,after_assessment:result.after.assessment.status,change:result.change,source_revision:rev.source_revision,review_digest:digest([rev.reviewer_id,rev.review_id]),research_digest:digest(rev.research_id),relation:rev.relation};
   if(digest(body)!==e.entry_digest||digest([proposal,result.catalog,result.alternative_binding??null])!==e.next_digest)return reject("replay_result_mismatch");
   catalog=result.catalog;alternative_binding=result.alternative_binding??null;
   verified.push({sequence:e.sequence,entry_digest:e.entry_digest,check_id:e.check_id,previous_state:e.previous_state,current_state:e.current_state});
  }
  if((await read(directory)).head!==expectedHead)return blocked("history_changed_during_replay");
  return {status:"history_reproduced",head:expectedHead,verified_count:verified.length,verified,catalog,alternative_binding,scientific_validation:false,requires_independent_review:true,publication_allowed:false,canonical_write:false,model_calls:0,source_requests:0};
 }catch{return blocked("history_replay_validation_failed");}
}
