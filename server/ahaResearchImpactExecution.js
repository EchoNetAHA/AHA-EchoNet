// Execute a bounded offline evidence audit for a selected impact investigation.
import {createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {isAbsolute,dirname,resolve} from "node:path";
import {lstatSync,realpathSync,openSync,closeSync,constants} from "node:fs";
import {planImpactResearchPortfolio} from "./ahaResearchImpactQueue.js";
import {reviewNavigatedEvidence} from "./ahaResearchNorwegianEvidence.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const id=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=160;
const blocked=reason=>({status:"blocked",reason,sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false});
function openPrivate(filename){
 if(!isAbsolute(filename??"")||typeof process.getuid!=="function")throw Error("private_execution_required");
 const parent=dirname(filename),s=lstatSync(parent);
 if(!s.isDirectory()||s.uid!==process.getuid()||(s.mode&0o077)!==0||realpathSync(parent)!==resolve(parent))throw Error("private_directory_required");
 try{closeSync(openSync(filename,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL,0o600));}catch(e){if(e.code!=="EEXIST")throw e;}
 for(const suffix of ["","-journal","-wal","-shm"]){
  try{const f=lstatSync(filename+suffix);if(!f.isFile()||f.uid!==process.getuid()||(f.mode&0o077)!==0)throw Error("private_file_required");}
  catch(e){if(suffix&&e.code==="ENOENT")continue;throw e;}
 }
 const db=new DatabaseSync(filename);
 try{db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS aha_impact_execution_v1 (slot INTEGER PRIMARY KEY CHECK(slot=1), approval TEXT NOT NULL, state TEXT NOT NULL, result TEXT, result_sha TEXT)");return db;}
 catch(e){db.close();throw e;}
}
export async function executeLocalImpactAudit({filename,readCurrent,portfolioDigest,optionId,executionRef,operatorApproved=false}={}){
 if(operatorApproved!==true||typeof readCurrent!=="function"||!sha(portfolioDigest)||!id(optionId)||!id(executionRef))return blocked("explicit_local_execution_required");
 let db,reserved=false;
 try{
  const fresh=async()=>{
   const input=await readCurrent(),p=await planImpactResearchPortfolio(input);
   if(p.status!=="awaiting_execution_review"||p.approvalDigest!==portfolioDigest)throw Error("portfolio_changed");
   const selected=p.portfolio.plan.selected.find(o=>o.id===optionId);
   if(!selected||selected.covers.length>32||selected.resources.cost!==0)throw Error("zero_cost_selected_option_required");
   return {input,p,selected};
  };
  const initial=await fresh();
  const approval=hash({portfolioDigest,optionId,executionRef,mode:"local-original-audit-v1"});
  db=openPrivate(filename);db.exec("BEGIN IMMEDIATE");
  try{
   const old=db.prepare("SELECT * FROM aha_impact_execution_v1 WHERE slot=1").get();
   if(old){
    db.exec("COMMIT");
    if(old.approval!==approval)return blocked("execution_slot_already_bound");
    if(old.state!=="complete")return { ...blocked("interrupted_or_held_execution"),status:"review_required"};
    if(typeof old.result!=="string"||Buffer.byteLength(old.result)>1000000)return blocked("execution_result_invalid");
    const result=JSON.parse(old.result);
    if(hash(result)!==old.result_sha||result.approval!==approval)return blocked("execution_result_integrity");
    return {...result,resultDigest:old.result_sha,status:"already_executed",replay:true,sourceRequests:0,modelCalls:0};
   }
   db.prepare("INSERT INTO aha_impact_execution_v1 VALUES(1,?,'reserved',NULL,NULL)").run(approval);
   db.exec("COMMIT");reserved=true;
  }catch(e){db.exec("ROLLBACK");throw e;}
  const {input,p,selected}=await fresh();
  const impact=input.context.impact,assessment=impact.assessment;
  const r=reviewNavigatedEvidence({...assessment,editorialApproval:true});
  if(r.status!=="scientific_review_candidate"||r.scientificReview.reviewDigest!==impact.expectedScientificReviewDigest)throw Error("original_review_changed");
  const review=r.scientificReview;
  const findings=selected.covers.map(gapId=>{
   const b=p.bindings.find(x=>x.gapId===gapId);
   if(!b)throw Error("gap_binding_missing");
   const direct=b.knowledgeClaim===impact.binding.claim&&b.statement===review.claim;
   return {gapId,knowledgeClaim:b.knowledgeClaim,knowledgeVersion:b.knowledgeVersion,statement:b.statement,status:direct?"existing_source_review_revalidated":"additional_evidence_required",scientificReviewDigest:direct?review.reviewDigest:null,source:direct?review.matrix.map(m=>({doi:m.doi,pmcid:m.pmcid,sha256:m.sha256,status:m.status,coverage:m.coverage,locators:m.locators.map(({quote,...l})=>({...l,quoteSha256:createHash("sha256").update(quote).digest("hex")}))})):[],scientificDecision:"pending-independent-assessment"};
  });
  await fresh();
  const result={schema:"aha_local_impact_audit_v1",approval,portfolioDigest,optionId,executionRef,findings,sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false,resourceAccounting:"actual local effort and time require separate reviewed settlement"};
  if(Buffer.byteLength(JSON.stringify(result))>1000000)throw Error("execution_result_size");
  const resultDigest=hash(result);
  if(db.prepare("UPDATE aha_impact_execution_v1 SET state='complete',result=?,result_sha=? WHERE slot=1 AND approval=? AND state='reserved'").run(JSON.stringify(result),resultDigest,approval).changes!==1)throw Error("reservation_changed");
  reserved=false;
  return {...result,resultDigest,status:"executed_awaiting_review",replay:false};
 }catch{
  if(reserved)try{db.prepare("UPDATE aha_impact_execution_v1 SET state='held' WHERE slot=1 AND state='reserved'").run();}catch{}
  return blocked("local_execution_failed_or_held");
 }finally{db?.close();}
}
