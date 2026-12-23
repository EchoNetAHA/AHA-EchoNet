// Execute a bounded offline evidence audit for a selected impact investigation.
import {createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {isAbsolute,dirname,resolve} from "node:path";
import {lstatSync,realpathSync,openSync,closeSync,fstatSync,constants} from "node:fs";
import {planImpactResearchPortfolio,previewImpactResearchQueue} from "./ahaResearchImpactQueue.js";
import {reviewNavigatedEvidence} from "./ahaResearchNorwegianEvidence.js";
import {readImpactJournal} from "./ahaResearchImpactJournal.js";
import {replayResearchKnowledge} from "./ahaResearchKnowledgeRevision.js";
import {replayResearchBudget} from "./ahaResearchDynamicPortfolio.js";
import {discoverCatalogSources,publicSourceEntry,collectPublicSource} from "../experiments/insight-reasoning/public-source-collector.mjs";
import {readFileSync,writeFileSync,fsyncSync} from "node:fs";
import {acquirePublicOpenFullText,verifyOpenFullTextArchive} from "./ahaResearchOpenFullText.js";
import {fetchPublicCrossrefMetadata} from "./ahaResearchSourceDiscovery.js";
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
  const findings=auditFindings(input,p,selected);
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

function auditFindings(input,p,selected){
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
 return findings;
}

// One persistent resource ledger per explicitly provisioned budget period.
// Result completion does not release capacity; an independent settlement does.
const keys=["cost","time","effort"];
const vec=x=>x&&keys.every(k=>Number.isSafeInteger(x[k])&&x[k]>=0&&x[k]<=1e9);
const pick=x=>Object.fromEntries(keys.map(k=>[k,x[k]]));
function budgetDb(filename){
 const db=openPrivate(filename);
 try{
 db.exec("CREATE TABLE IF NOT EXISTS aha_impact_budget_v1 (slot INTEGER PRIMARY KEY CHECK(slot=1), body TEXT NOT NULL, digest TEXT NOT NULL); CREATE TABLE IF NOT EXISTS aha_impact_budget_results_v1 (run_id TEXT PRIMARY KEY, approval TEXT NOT NULL, state TEXT NOT NULL, body TEXT, digest TEXT)");
 return db;
 }catch(e){db.close();throw e;}
}
function readBudget(db){
 const row=db.prepare("SELECT body,digest FROM aha_impact_budget_v1 WHERE slot=1").get();
 if(!row)return null;
 if(Buffer.byteLength(row.body)>4000000)throw Error("budget_size");
 const b=JSON.parse(row.body);
 if(hash(b)!==row.digest||b.schema!=="aha_impact_budget_v1"||!id(b.periodRef)||!vec(b.budgets)||!keys.every(k=>id(b.units[k]))||!replayResearchBudget(b.budgets,b.events))throw Error("budget_integrity");
 return {body:b,digest:row.digest};
}
function writeBudget(db,b,old){
 const bytes=JSON.stringify(b),digest=hash(b);
 if(Buffer.byteLength(bytes)>4000000)throw Error("budget_size");
 if(old){if(db.prepare("UPDATE aha_impact_budget_v1 SET body=?,digest=? WHERE slot=1 AND digest=?").run(bytes,digest,old).changes!==1)throw Error("budget_changed");}
 else db.prepare("INSERT INTO aha_impact_budget_v1 VALUES(1,?,?)").run(bytes,digest);
 return digest;
}
function tx(db,fn){db.exec("BEGIN IMMEDIATE");try{const r=fn();db.exec("COMMIT");return r;}catch(e){db.exec("ROLLBACK");throw e;}}
export function initializeImpactBudget({filename,periodRef,budgets,units,operatorApproved=false}={}){
 if(operatorApproved!==true||!id(periodRef)||!vec(budgets)||!units||!keys.every(k=>id(units[k])))return blocked("explicit_budget_required");
 let db;
 try{
  db=budgetDb(filename);
  return tx(db,()=>{
   const b={schema:"aha_impact_budget_v1",periodRef,budgets:pick(budgets),units:pick(units),events:[]},old=readBudget(db);
   if(old){
    if(old.body.periodRef!==periodRef||hash(old.body.budgets)!==hash(b.budgets)||hash(old.body.units)!==hash(b.units))return blocked("budget_period_already_bound");
    return {status:"existing_budget",budgetDigest:old.digest,ledger:replayResearchBudget(old.body.budgets,old.body.events)};
   }
   return {status:"budget_initialized",budgetDigest:writeBudget(db,b),ledger:replayResearchBudget(b.budgets,[])};
  });
 }catch{return blocked("budget_initialization_failed");}finally{db?.close();}
}
async function budgetPlan(readCurrent,b){
 const input=await readCurrent();
 if(input.events?.length||input.previousSelectedIds?.length||!vec(input.budgets)||!input.units||hash(pick(input.budgets))!==hash(b.budgets)||hash(pick(input.units))!==hash(b.units))throw Error("budget_context_mismatch");
 const p=await planImpactResearchPortfolio({...input,events:b.events});
 if(p.status!=="awaiting_execution_review")throw Error("current_portfolio_required");
 return {input,p};
}
export async function previewBudgetedImpact({filename,readCurrent,operatorApproved=false}={}){
 if(operatorApproved!==true||typeof readCurrent!=="function")return blocked("explicit_budget_plan_required");
 let db;
 try{db=budgetDb(filename);const b=readBudget(db);if(!b)return blocked("initialize_budget_first");
  const {p}=await budgetPlan(readCurrent,b.body);
  if(readBudget(db)?.digest!==b.digest)return blocked("budget_changed");
  return {...p,budgetDigest:b.digest,periodRef:b.body.periodRef};
 }catch{return blocked("budget_plan_failed");}finally{db?.close();}
}
export async function executeBudgetedImpactAudit({filename,readCurrent,budgetDigest,portfolioDigest,optionId,executionRef,operatorApproved=false}={}){
 if(operatorApproved!==true||typeof readCurrent!=="function"||!sha(budgetDigest)||!sha(portfolioDigest)||!id(optionId)||!id(executionRef))return blocked("explicit_budget_execution_required");
 let db,runId,reserved=false;
 try{
  db=budgetDb(filename);const b=readBudget(db);
  if(!b||b.digest!==budgetDigest)return blocked("budget_changed");
  const {input,p}=await budgetPlan(readCurrent,b.body);
  const selected=p.portfolio.plan.selected.find(o=>o.id===optionId);
  if(p.approvalDigest!==portfolioDigest||!selected||selected.resources.cost!==0||selected.covers.length>32)return blocked("current_zero_cost_option_required");
  const approval=hash({budgetDigest,portfolioDigest,optionId,executionRef}),start={id:"start:"+approval,runId:"run:"+approval,action:"start",reviewRef:executionRef,option:selected};
  runId=start.runId;
  tx(db,()=>{
   if(readBudget(db)?.digest!==budgetDigest)throw Error("budget_changed");
   const next={...b.body,events:[...b.body.events,start]};
   if(!replayResearchBudget(next.budgets,next.events))throw Error("reservation_rejected");
   db.prepare("INSERT INTO aha_impact_budget_results_v1 VALUES(?,?,'reserved',NULL,NULL)").run(runId,approval);
   writeBudget(db,next,budgetDigest);
  });reserved=true;
  const refreshed=await budgetPlan(readCurrent,b.body);
  if(refreshed.p.approvalDigest!==portfolioDigest)throw Error("portfolio_changed");
  const findings=auditFindings(refreshed.input,refreshed.p,selected);
  if((await budgetPlan(readCurrent,b.body)).p.approvalDigest!==portfolioDigest)throw Error("portfolio_changed");
  const result={schema:"aha_budgeted_impact_audit_v1",runId,approval,portfolioDigest,optionId,executionRef,findings,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
  const bytes=JSON.stringify(result),digest=hash(result);
  if(Buffer.byteLength(bytes)>1000000)throw Error("result_size");
  if(db.prepare("UPDATE aha_impact_budget_results_v1 SET state='review',body=?,digest=? WHERE run_id=? AND state='reserved'").run(bytes,digest,runId).changes!==1)throw Error("reservation_changed");
  reserved=false;
  return {...result,status:"executed_awaiting_settlement",resultDigest:digest,sourceRequests:0,modelCalls:0};
 }catch{
  if(reserved)try{db.prepare("UPDATE aha_impact_budget_results_v1 SET state='held' WHERE run_id=? AND state='reserved'").run(runId);}catch{}
  return blocked("budget_execution_failed_or_held");
 }finally{db?.close();}
}
export function settleBudgetedImpact({filename,runId,resultDigest,budgetDigest,consumed,reviewerRef,operatorApproved=false}={}){
 if(operatorApproved!==true||!id(runId)||!sha(resultDigest)||!sha(budgetDigest)||!vec(consumed)||!id(reviewerRef))return blocked("explicit_settlement_required");
 let db;
 try{
  db=budgetDb(filename);
  return tx(db,()=>{
   const b=readBudget(db),row=db.prepare("SELECT * FROM aha_impact_budget_results_v1 WHERE run_id=?").get(runId);
   if(!b||!row||!["review","settled"].includes(row.state)||row.digest!==resultDigest||typeof row.body!=="string"||Buffer.byteLength(row.body)>1000000)return blocked("reviewed_execution_required");
   const result=JSON.parse(row.body);
   if(hash(result)!==resultDigest||result.runId!==runId||result.approval!==row.approval||reviewerRef===result.executionRef)return blocked("independent_result_review_required");
   const event={id:"settle:"+resultDigest,runId,action:"complete",reviewRef:reviewerRef,consumed:pick(consumed),outcomeRef:"sha256:"+resultDigest};
   if(row.state==="settled"){
    const previous=b.body.events.find(e=>e.id===event.id);
    return previous&&hash(previous)===hash(event)?{status:"already_settled",budgetDigest:b.digest,ledger:replayResearchBudget(b.body.budgets,b.body.events),resolvedGaps:0,publicationAllowed:false}:blocked("settlement_conflict");
   }
   if(b.digest!==budgetDigest)return blocked("budget_changed");
   const next={...b.body,events:[...b.body.events,event]},ledger=replayResearchBudget(next.budgets,next.events);
   if(!ledger)return blocked("settlement_exceeds_reservation");
   const digest=writeBudget(db,next,b.digest);
   if(db.prepare("UPDATE aha_impact_budget_results_v1 SET state='settled' WHERE run_id=? AND state='review'").run(runId).changes!==1)throw Error("settlement_changed");
   return {status:"settled",budgetDigest:digest,ledger,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
  });
 }catch{return blocked("settlement_failed");}finally{db?.close();}
}
export function readBudgetedImpactResult({filename,runId,resultDigest,operatorApproved=false}={}){
 if(operatorApproved!==true||!id(runId)||!sha(resultDigest))return blocked("explicit_result_read_required");
 let db;
 try{
  db=budgetDb(filename);const b=readBudget(db),row=db.prepare("SELECT * FROM aha_impact_budget_results_v1 WHERE run_id=?").get(runId);
  if(!b||!row||!["review","settled"].includes(row.state)||row.digest!==resultDigest||typeof row.body!=="string"||Buffer.byteLength(row.body)>1000000)return blocked("result_unavailable");
  const result=JSON.parse(row.body);
  if(hash(result)!==resultDigest||result.runId!==runId||result.approval!==row.approval)return blocked("result_integrity");
  return {status:"historical_execution_result",result,resultDigest,settlement:row.state,currentAuthorization:"requires-revalidation",publicationAllowed:false};
 }catch{return blocked("result_read_failed");}finally{db?.close();}
}

// A narrow real network execution path: exactly one catalog source for one
// selected research gap. Candidate relevance and scientific validity are not inferred.
function collectionDirectory(directory){
 if(!isAbsolute(directory??"")||realpathSync(directory)!==resolve(directory))throw Error("canonical_archive_required");
 const s=lstatSync(directory);
 if(!s.isDirectory()||s.uid!==process.getuid()||(s.mode&0o077)!==0)throw Error("private_archive_required");
}
async function collectionPlan(readCurrent,b,optionId,discoveryQuestion){
 if(typeof discoveryQuestion!=="string"||discoveryQuestion.trim()!==discoveryQuestion||!discoveryQuestion.length||discoveryQuestion.length>1000)throw Error("explicit_discovery_question_required");
 const {input,p}=await budgetPlan(readCurrent,b);
 const option=p.portfolio.plan.selected.find(o=>o.id===optionId);
 if(!option||option.covers.length!==1||option.resources.cost!==0)throw Error("single_zero_cost_option_required");
 const gap=p.bindings.find(x=>x.gapId===option.covers[0]);
 if(!gap)throw Error("current_gap_required");
 const audit=auditFindings(input,p,option);
 if(audit.length!==1||audit[0].status!=="additional_evidence_required")throw Error("additional_source_needed");
 const candidates=discoverCatalogSources({question:discoveryQuestion,limit:3});
 const record={schema:"aha_impact_source_plan_v1",portfolioDigest:p.approvalDigest,periodRef:b.periodRef,optionId,gapId:gap.gapId,knowledgeClaim:gap.knowledgeClaim,knowledgeVersion:gap.knowledgeVersion,discoveryQuestion,candidates};
 return {p,option,record,sourcePlanDigest:hash(record)};
}
export async function previewBudgetedSourceCollection({filename,readCurrent,optionId,discoveryQuestion,operatorApproved=false}={}){
 if(operatorApproved!==true||typeof readCurrent!=="function"||!id(optionId))return blocked("explicit_source_planning_required");
 let db;
 try{
  db=budgetDb(filename);const b=readBudget(db);if(!b)return blocked("initialize_budget_first");
  const p=await collectionPlan(readCurrent,b.body,optionId,discoveryQuestion);
  if(readBudget(db)?.digest!==b.digest)return blocked("budget_changed");
  return {status:p.record.candidates.length?"awaiting_source_approval":"no_catalog_match",budgetDigest:b.digest,sourcePlanDigest:p.sourcePlanDigest,record:p.record,sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false};
 }catch{return blocked("source_plan_failed");}finally{db?.close();}
}
export async function executeBudgetedSourceCollection({filename,archiveDirectory,readCurrent,budgetDigest,sourcePlanDigest,optionId,sourceId,discoveryQuestion,executionRef,fetcher=globalThis.fetch,operatorApproved=false,networkApproved=false}={}){
 if(operatorApproved!==true||networkApproved!==true||typeof readCurrent!=="function"||typeof fetcher!=="function"||!sha(budgetDigest)||!sha(sourcePlanDigest)||!id(optionId)||!id(sourceId)||!id(executionRef))return blocked("explicit_network_execution_required");
 let db,runId,reserved=false,sourceRequests=0;
 try{
  collectionDirectory(archiveDirectory);
  db=budgetDb(filename);const b=readBudget(db);
  if(!b||b.digest!==budgetDigest)return blocked("budget_changed");
  const p=await collectionPlan(readCurrent,b.body,optionId,discoveryQuestion),candidate=p.record.candidates.find(c=>c.id===sourceId),entry=publicSourceEntry(sourceId);
  if(p.sourcePlanDigest!==sourcePlanDigest||!candidate||!entry||entry.url!==candidate.url)return blocked("approved_catalog_candidate_required");
  const approval=hash({budgetDigest,sourcePlanDigest,optionId,sourceId,url:entry.url,archiveDirectory,executionRef}),start={id:"start:"+approval,runId:"run:"+approval,action:"start",reviewRef:executionRef,option:p.option};
  runId=start.runId;
  tx(db,()=>{
   if(readBudget(db)?.digest!==budgetDigest)throw Error("budget_changed");
   const next={...b.body,events:[...b.body.events,start]};
   if(!replayResearchBudget(next.budgets,next.events))throw Error("reservation_rejected");
   db.prepare("INSERT INTO aha_impact_budget_results_v1 VALUES(?,?,'reserved',NULL,NULL)").run(runId,approval);
   writeBudget(db,next,budgetDigest);
  });reserved=true;
  if((await collectionPlan(readCurrent,b.body,optionId,discoveryQuestion)).sourcePlanDigest!==sourcePlanDigest)throw Error("source_plan_changed");
  collectionDirectory(archiveDirectory);
  // Count actual attempted transport calls, not a claimed successful acquisition.
  const receipt=await collectPublicSource({id:sourceId,archiveDirectory,networkApproved:true,fetcher:async(...args)=>{if(sourceRequests>=1)throw Error("source_request_limit");sourceRequests++;return fetcher(...args);}});
  const archivePath=resolve(archiveDirectory,receipt.archive_ref),stat=lstatSync(archivePath);
  if(!stat.isFile()||stat.uid!==process.getuid()||(stat.mode&0o077)!==0||stat.size!==receipt.bytes||stat.size>512000||createHash("sha256").update(readFileSync(archivePath)).digest("hex")!==receipt.sha256)throw Error("archive_integrity");
  if((await collectionPlan(readCurrent,b.body,optionId,discoveryQuestion)).sourcePlanDigest!==sourcePlanDigest)throw Error("source_plan_changed");
  const result={schema:"aha_budgeted_source_collection_v1",runId,approval,portfolioDigest:p.p.approvalDigest,sourcePlanDigest,optionId,executionRef,gapId:p.record.gapId,knowledgeVersion:p.record.knowledgeVersion,receipt,sourceRequests,modelCalls:0,scientificDecision:"not-reviewed",verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
  const bytes=JSON.stringify(result),digest=hash(result);
  if(db.prepare("UPDATE aha_impact_budget_results_v1 SET state='review',body=?,digest=? WHERE run_id=? AND state='reserved'").run(bytes,digest,runId).changes!==1)throw Error("reservation_changed");
  reserved=false;
  return {...result,status:"source_archived_awaiting_review_and_settlement",resultDigest:digest};
 }catch{
  if(reserved)try{db.prepare("UPDATE aha_impact_budget_results_v1 SET state='held' WHERE run_id=? AND state='reserved'").run(runId);}catch{}
  return {...blocked("source_collection_failed_or_held"),sourceRequests,...(runId?{runId}:{})};
 }finally{db?.close();}
}

// Scholarly metadata discovery: a broader search, not acquisition or scientific review.
async function scholarlyPlan(readCurrent,b,optionId,query,queryReviewRef,limit){
 if(!id(queryReviewRef)||typeof query!=="string"||query.trim()!==query||!query.length||query.length>500||/[\u0000-\u001f\u007f]/.test(query)||!Number.isSafeInteger(limit)||limit<1||limit>8)throw Error("explicit_public_query_required");
 const {input,p}=await budgetPlan(readCurrent,b);
 const selected=p.portfolio.plan.selected.find(o=>o.id===optionId);
 if(!selected||selected.covers.length!==1||selected.resources.cost!==0)throw Error("single_zero_cost_option_required");
 const finding=auditFindings(input,p,selected)[0];
 if(finding?.status!=="additional_evidence_required")throw Error("additional_source_needed");
 const r=reviewNavigatedEvidence({...input.context.impact.assessment,editorialApproval:true});
 if(r.status!=="scientific_review_candidate")throw Error("current_original_review_required");
 const originalUrls=[...new Set(r.scientificReview.matrix.map(m=>"https://doi.org/"+m.doi))].sort();
 const record={schema:"aha_impact_scholarly_plan_v1",provider:"crossref",periodRef:b.periodRef,portfolioDigest:p.approvalDigest,optionId,gapId:finding.gapId,knowledgeVersion:finding.knowledgeVersion,query,queryReviewRef,limit,originalUrls,maxRequests:1};
 return {selected,record,sourcePlanDigest:hash(record)};
}
export async function previewBudgetedScholarlyDiscovery({filename,readCurrent,optionId,query,queryReviewRef,limit=4,publicQueryApproved=false,operatorApproved=false}={}){
 if(publicQueryApproved!==true||operatorApproved!==true||typeof readCurrent!=="function"||!id(optionId))return blocked("explicit_public_query_approval_required");
 let db;
 try{
  db=budgetDb(filename);const b=readBudget(db);if(!b)return blocked("initialize_budget_first");
  const p=await scholarlyPlan(readCurrent,b.body,optionId,query,queryReviewRef,limit);
  if(readBudget(db)?.digest!==b.digest)return blocked("budget_changed");
  return {status:"awaiting_scholarly_discovery_approval",budgetDigest:b.digest,sourcePlanDigest:p.sourcePlanDigest,record:p.record,sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false};
 }catch{return blocked("scholarly_plan_failed");}finally{db?.close();}
}
export async function executeBudgetedScholarlyDiscovery({filename,readCurrent,budgetDigest,sourcePlanDigest,optionId,query,queryReviewRef,limit=4,executionRef,fetcher=globalThis.fetch,publicQueryApproved=false,operatorApproved=false,networkApproved=false}={}){
 if(publicQueryApproved!==true||operatorApproved!==true||networkApproved!==true||typeof readCurrent!=="function"||typeof fetcher!=="function"||!sha(budgetDigest)||!sha(sourcePlanDigest)||!id(optionId)||!id(executionRef))return blocked("explicit_scholarly_execution_required");
 let db,runId,reserved=false,sourceRequests=0;
 try{
  db=budgetDb(filename);const b=readBudget(db);if(!b||b.digest!==budgetDigest)return blocked("budget_changed");
  const fresh=()=>scholarlyPlan(readCurrent,b.body,optionId,query,queryReviewRef,limit);
  const p=await fresh();if(p.sourcePlanDigest!==sourcePlanDigest)return blocked("source_plan_changed");
  const approval=hash({budgetDigest,sourcePlanDigest,optionId,executionRef,provider:"crossref"}),start={id:"start:"+approval,runId:"run:"+approval,action:"start",reviewRef:executionRef,option:p.selected};
  runId=start.runId;
  tx(db,()=>{
   if(readBudget(db)?.digest!==budgetDigest)throw Error("budget_changed");
   const next={...b.body,events:[...b.body.events,start]};
   if(!replayResearchBudget(next.budgets,next.events))throw Error("reservation_rejected");
   db.prepare("INSERT INTO aha_impact_budget_results_v1 VALUES(?,?,'reserved',NULL,NULL)").run(runId,approval);
   writeBudget(db,next,budgetDigest);
  });reserved=true;
  if((await fresh()).sourcePlanDigest!==sourcePlanDigest)throw Error("source_plan_changed");
  const candidates=await fetchPublicCrossrefMetadata({query,limit,originalUrls:p.record.originalUrls,networkApproved:true,fetcher:async(...args)=>{if(sourceRequests>=1)throw Error("source_request_limit");sourceRequests++;return fetcher(...args);}});
  if((await fresh()).sourcePlanDigest!==sourcePlanDigest)throw Error("source_plan_changed");
  const result={schema:"aha_budgeted_scholarly_discovery_v1",runId,approval,portfolioDigest:p.record.portfolioDigest,sourcePlanDigest,optionId,executionRef,gapId:p.record.gapId,knowledgeVersion:p.record.knowledgeVersion,provider:"crossref",candidates,sourceRequests,modelCalls:0,scientificDecision:"not-reviewed",verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
  const bytes=JSON.stringify(result),digest=hash(result);
  if(Buffer.byteLength(bytes)>1000000)throw Error("result_size");
  if(db.prepare("UPDATE aha_impact_budget_results_v1 SET state='review',body=?,digest=? WHERE run_id=? AND state='reserved'").run(bytes,digest,runId).changes!==1)throw Error("reservation_changed");
  reserved=false;
  return {...result,status:"metadata_candidates_awaiting_review_and_settlement",resultDigest:digest};
 }catch{
  if(reserved)try{db.prepare("UPDATE aha_impact_budget_results_v1 SET state='held' WHERE run_id=? AND state='reserved'").run(runId);}catch{}
  return {...blocked("scholarly_discovery_failed_or_held"),sourceRequests,...(runId?{runId}:{})};
 }finally{db?.close();}
}

// A new, separately budgeted option is required for a selected, settled metadata candidate.
async function fulltextPlan(db,readCurrent,b,optionId,metadataRunId,metadataDigest,candidateId,reviewRef){
 if(!id(metadataRunId)||!sha(metadataDigest)||!id(candidateId)||!id(reviewRef))throw Error("explicit_candidate_review_required");
 const row=db.prepare("SELECT * FROM aha_impact_budget_results_v1 WHERE run_id=?").get(metadataRunId);
 if(row?.state!=="settled"||row.digest!==metadataDigest||typeof row.body!=="string"||Buffer.byteLength(row.body)>1000000)throw Error("settled_metadata_required");
 const old=JSON.parse(row.body);
 if(hash(old)!==metadataDigest||old.approval!==row.approval||old.runId!==metadataRunId||old.schema!=="aha_budgeted_scholarly_discovery_v1"||old.provider!=="crossref"||!Array.isArray(old.candidates)||old.candidates.length>8)throw Error("metadata_integrity");
 const candidate=old.candidates.find(c=>c.id===candidateId);
 if(!candidate||typeof candidate.doi!=="string"||candidate.id!=="doi:"+hash(candidate.doi)||candidate.provider!=="crossref"||candidate.fullTextRetrieved!==false||candidate.status!=="metadata-candidate-awaiting-review")throw Error("reviewed_candidate_required");
 const {input,p}=await budgetPlan(readCurrent,b),selected=p.portfolio.plan.selected.find(o=>o.id===optionId);
 if(!selected||selected.covers.length!==1||selected.resources.cost!==0||selected.id===old.optionId)throw Error("new_single_zero_cost_option_required");
 const finding=auditFindings(input,p,selected)[0];
 if(finding?.status!=="additional_evidence_required"||finding.gapId!==old.gapId||finding.knowledgeVersion!==old.knowledgeVersion)throw Error("metadata_gap_changed");
 const record={schema:"aha_impact_fulltext_plan_v1",periodRef:b.periodRef,portfolioDigest:p.approvalDigest,optionId,gapId:finding.gapId,knowledgeVersion:finding.knowledgeVersion,metadataRunId,metadataDigest,candidateId,doi:candidate.doi,candidateDigest:hash(candidate),reviewRef,provider:"europe-pmc",maxRequests:2};
 return {record,selected,sourcePlanDigest:hash(record)};
}
export async function previewBudgetedFullText({filename,readCurrent,optionId,metadataRunId,metadataDigest,candidateId,reviewRef,operatorApproved=false}={}){
 if(operatorApproved!==true||typeof readCurrent!=="function"||!id(optionId))return blocked("explicit_fulltext_plan_required");
 let db;
 try{
  db=budgetDb(filename);const b=readBudget(db);if(!b)return blocked("initialize_budget_first");
  const p=await fulltextPlan(db,readCurrent,b.body,optionId,metadataRunId,metadataDigest,candidateId,reviewRef);
  if(readBudget(db)?.digest!==b.digest)return blocked("budget_changed");
  return {status:"awaiting_fulltext_approval",budgetDigest:b.digest,sourcePlanDigest:p.sourcePlanDigest,record:p.record,sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false};
 }catch{return blocked("fulltext_plan_failed");}finally{db?.close();}
}
export async function executeBudgetedFullText({filename,archiveDirectory,readCurrent,budgetDigest,sourcePlanDigest,optionId,metadataRunId,metadataDigest,candidateId,reviewRef,executionRef,fetcher=globalThis.fetch,operatorApproved=false,networkApproved=false}={}){
 if(operatorApproved!==true||networkApproved!==true||typeof readCurrent!=="function"||typeof fetcher!=="function"||!sha(budgetDigest)||!sha(sourcePlanDigest)||!id(optionId)||!id(executionRef))return blocked("explicit_fulltext_execution_required");
 let db,runId,reserved=false,sourceRequests=0;
 try{
  collectionDirectory(archiveDirectory);db=budgetDb(filename);const b=readBudget(db);
  if(!b||b.digest!==budgetDigest)return blocked("budget_changed");
  const fresh=()=>fulltextPlan(db,readCurrent,b.body,optionId,metadataRunId,metadataDigest,candidateId,reviewRef);
  const p=await fresh();if(p.sourcePlanDigest!==sourcePlanDigest)return blocked("source_plan_changed");
  const approval=hash({budgetDigest,sourcePlanDigest,archiveDirectory,executionRef}),start={id:"start:"+approval,runId:"run:"+approval,action:"start",reviewRef:executionRef,option:p.selected};
  runId=start.runId;
  tx(db,()=>{
   if(readBudget(db)?.digest!==budgetDigest)throw Error("budget_changed");
   const next={...b.body,events:[...b.body.events,start]};
   if(!replayResearchBudget(next.budgets,next.events))throw Error("reservation_rejected");
   db.prepare("INSERT INTO aha_impact_budget_results_v1 VALUES(?,?,'reserved',NULL,NULL)").run(runId,approval);
   writeBudget(db,next,budgetDigest);
  });reserved=true;
  const check=async()=>{if((await fresh()).sourcePlanDigest!==sourcePlanDigest)throw Error("source_plan_changed");};
  const acquired=await acquirePublicOpenFullText({doi:p.record.doi,networkApproved:true,beforeRequest:check,fetcher:async(...args)=>{if(sourceRequests>=2)throw Error("source_request_limit");sourceRequests++;return fetcher(...args);}});
  await check();collectionDirectory(archiveDirectory);
  const archiveRef=acquired.receipt.sha256+".xml",file=resolve(archiveDirectory,archiveRef);
  const verify=()=>{const st=lstatSync(file);if(!st.isFile()||st.uid!==process.getuid()||(st.mode&0o077)!==0||st.size!==acquired.receipt.byteCount||createHash("sha256").update(readFileSync(file)).digest("hex")!==acquired.receipt.sha256)throw Error("archive_integrity");};
  try{const fd=openSync(file,"wx",0o600);try{writeFileSync(fd,acquired.raw);fsyncSync(fd);}finally{closeSync(fd);}}catch(e){if(e.code!=="EEXIST")throw e;}
  verify();await check();
  const result={schema:"aha_budgeted_fulltext_v1",runId,approval,portfolioDigest:p.record.portfolioDigest,sourcePlanDigest,optionId,executionRef,gapId:p.record.gapId,knowledgeVersion:p.record.knowledgeVersion,metadataDigest,candidateId,receipt:acquired.receipt,archiveRef,anchors:acquired.anchors,coverage:acquired.coverage,omittedParagraphs:acquired.omittedParagraphs,sourceRequests,modelCalls:0,scientificDecision:"not-reviewed",verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
  const bytes=JSON.stringify(result),digest=hash(result);if(Buffer.byteLength(bytes)>1000000)throw Error("result_size");
  if(db.prepare("UPDATE aha_impact_budget_results_v1 SET state='review',body=?,digest=? WHERE run_id=? AND state='reserved'").run(bytes,digest,runId).changes!==1)throw Error("reservation_changed");
  reserved=false;return {...result,status:"fulltext_archived_awaiting_review_and_settlement",resultDigest:digest};
 }catch{
  if(reserved)try{db.prepare("UPDATE aha_impact_budget_results_v1 SET state='held' WHERE run_id=? AND state='reserved'").run(runId);}catch{}
  return {...blocked("fulltext_collection_failed_or_held"),sourceRequests,...(runId?{runId}:{})};
 }finally{db?.close();}
}

// No new reservation or source request: only a settled, private archive may
// become a current review packet, never an automatically accepted observation.
export async function readBudgetedFullTextEvidence({filename,archiveDirectory,readCurrent,runId,resultDigest,reviewerRef,operatorApproved=false}={}){
 if(operatorApproved!==true||typeof readCurrent!=="function"||!id(runId)||!sha(resultDigest)||!id(reviewerRef))return blocked("explicit_evidence_review_required");
 let db,fd;
 try{
  if(!isAbsolute(filename??""))return blocked("private_database_required");
  collectionDirectory(dirname(filename));collectionDirectory(archiveDirectory);
  for(const suffix of ["","-journal","-wal","-shm"]){
   try{const st=lstatSync(filename+suffix);if(!st.isFile()||st.uid!==process.getuid()||(st.mode&0o077)!==0)throw Error("private_file_required");}
   catch(e){if(!suffix||e.code!=="ENOENT")throw e;}
  }
  db=new DatabaseSync(filename,{readOnly:true});
  const budget=readBudget(db);
  const row=db.prepare("SELECT * FROM aha_impact_budget_results_v1 WHERE run_id=?").get(runId);
  if(!budget||row?.state!=="settled"||row.digest!==resultDigest||typeof row.body!=="string"||Buffer.byteLength(row.body)>1000000)return blocked("settled_fulltext_required");
  const result=JSON.parse(row.body);
  if(hash(result)!==resultDigest||result.runId!==runId||result.approval!==row.approval||result.schema!=="aha_budgeted_fulltext_v1"||result.scientificDecision!=="not-reviewed"||result.publicationAllowed!==false||result.canonicalWrite!==false||result.verifiedObservations!==0||result.resolvedGaps!==0||reviewerRef===result.executionRef||!sha(result.receipt?.sha256)||result.archiveRef!==result.receipt.sha256+".xml")return blocked("fulltext_result_integrity_or_independence");
  const fresh=async()=>{
   const input=await readCurrent(),q=await previewImpactResearchQueue(input.context);
   if(q.status!=="awaiting_resource_assessment"||q.approvalDigest!==input.queueDigest)throw Error("current_queue_required");
   const binding=q.bindings.find(b=>b.gapId===result.gapId&&b.knowledgeVersion===result.knowledgeVersion);
   if(!binding)throw Error("stale_archive_gap");
   const finding=auditFindings(input,{bindings:q.bindings},{covers:[binding.gapId]})[0];
   if(finding.status!=="additional_evidence_required")throw Error("additional_evidence_not_required");
   return {queueDigest:q.approvalDigest,binding};
  };
  const current=await fresh();
  fd=openSync(resolve(archiveDirectory,result.archiveRef),constants.O_RDONLY|constants.O_NOFOLLOW);
  const st=fstatSync(fd);
  if(!st.isFile()||st.uid!==process.getuid()||(st.mode&0o077)!==0||st.size!==result.receipt.byteCount||st.size<1||st.size>4000000)return blocked("private_archive_integrity");
  const inspected=verifyOpenFullTextArchive({raw:readFileSync(fd),receipt:result.receipt,anchors:result.anchors,coverage:result.coverage,omittedParagraphs:result.omittedParagraphs});
  if(hash(await fresh())!==hash(current)||readBudget(db)?.digest!==budget.digest)return blocked("review_context_changed");
  const packet={schema:"aha_budgeted_fulltext_review_packet_v1",runId,resultDigest,reviewerRef,queueDigest:current.queueDigest,gapId:result.gapId,knowledgeVersion:result.knowledgeVersion,knowledgeClaim:current.binding.knowledgeClaim,statement:current.binding.statement,claimScope:current.binding.scope,receipt:result.receipt,...inspected,scientificDecision:"pending-independent-assessment",sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
  return {status:"evidence_ready_for_independent_review",packet,packetDigest:hash(packet)};
 }catch{return blocked("archive_review_failed_or_context_changed");}
 finally{if(fd!==undefined)closeSync(fd);db?.close();}
}

// The reviewer supplies judgments; anchored quotes establish provenance, not truth.
// A single article cannot itself close a research gap or revise canonical knowledge.
export async function previewBudgetedScientificAssessment({evidenceContext,packetDigest,assessment,operatorApproved=false}={}){
 if(operatorApproved!==true||!sha(packetDigest)||!assessment)return blocked("explicit_scientific_assessment_required");
 const str=(x,max)=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=max;
 try{
  const a=await readBudgetedFullTextEvidence(evidenceContext);
  if(a.status!=="evidence_ready_for_independent_review"||a.packetDigest!==packetDigest)return blocked("evidence_packet_changed");
  const p=a.packet,s=assessment;
  if(s.claim!==p.statement||s.claimScope!==p.claimScope||s.reviewerRef!==p.reviewerRef||!["supports","contradicts","uncertain","not_addressed"].includes(s.relation)||!["full","partial","unresolved"].includes(s.scopeMatch)||![null,"observation","association","causal"].includes(s.strength)||!str(s.reason,2000)||!str(s.method,1000)||!str(s.limitations,2000)||!str(s.alternativeExplanation,2000)||!Array.isArray(s.locators)||s.locators.length>8)return blocked("invalid_scientific_assessment");
  const directional=["supports","contradicts"].includes(s.relation);
  if(directional&&(!s.locators.length||s.strength===null))return blocked("original_evidence_required");
  const seen=new Set(),locators=s.locators.map(l=>{
   const b=p.blocks.find(x=>x.id===l?.blockId&&x.sha256===l.blockSha256);
   if(!b||!Number.isSafeInteger(l.offset)||l.offset<0||!Number.isSafeInteger(l.length)||l.length<12||l.length>1500||l.offset+l.length>b.text.length||b.text.slice(l.offset,l.offset+l.length)!==l.quote||!str(l.quote,1500))throw Error("unanchored_excerpt");
   const key=JSON.stringify([b.id,l.offset,l.length]);if(seen.has(key))throw Error("duplicate_excerpt");seen.add(key);
   return {blockId:b.id,blockSha256:b.sha256,section:b.section,offset:l.offset,length:l.length,quote:l.quote};
  });
  const disposition=!directional?"insufficient_or_uncertain_evidence":s.scopeMatch!=="full"?"scope_requires_reassessment":s.relation==="contradicts"?"counterevidence_requires_independent_decision":"support_requires_independent_decision";
  const record={schema:"aha_budgeted_scientific_assessment_v1",runId:p.runId,resultDigest:p.resultDigest,packetDigest,queueDigest:p.queueDigest,gapId:p.gapId,knowledgeClaim:p.knowledgeClaim,knowledgeVersion:p.knowledgeVersion,claim:p.statement,claimScope:p.claimScope,reviewerRef:p.reviewerRef,source:{doi:p.receipt.doi,pmcid:p.receipt.pmcid,sha256:p.receipt.sha256,license:p.receipt.license,coverage:p.coverage,omittedParagraphs:p.omittedParagraphs,independence:"not-established"},assessment:{relation:s.relation,scopeMatch:s.scopeMatch,strength:s.strength,reason:s.reason,method:s.method,limitations:s.limitations,alternativeExplanation:s.alternativeExplanation,locators},disposition,scientificDecision:"reviewer-assessment-awaiting-independent-decision",sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
  return {status:"scientific_assessment_candidate",record,reviewDigest:hash(record)};
 }catch{return blocked("scientific_assessment_failed");}
}

// Append-only private assessments. Approval binds exact source, review, and claim version.
export async function registerBudgetedScientificAssessment({expectedReviewDigest,registrationApproved=false,...args}={}){
 if(registrationApproved!==true||!sha(expectedReviewDigest))return blocked("explicit_assessment_registration_required");
 let db;
 try{
  const preview=await previewBudgetedScientificAssessment(args);
  if(preview.status!=="scientific_assessment_candidate"||preview.reviewDigest!==expectedReviewDigest)return blocked("scientific_assessment_changed");
  const r=preview.record,bytes=JSON.stringify(r);
  if(Buffer.byteLength(bytes)>100000)return blocked("assessment_size");
  db=budgetDb(args.evidenceContext.filename);
  return tx(db,()=>{
   const row=db.prepare("SELECT state,digest,body FROM aha_impact_budget_results_v1 WHERE run_id=?").get(r.runId);
   if(!row||row.state!=="settled"||row.digest!==r.resultDigest||typeof row.body!=="string"||hash(JSON.parse(row.body))!==r.resultDigest)return blocked("settled_source_changed");
   db.exec("CREATE TABLE IF NOT EXISTS aha_impact_scientific_assessments_v1 (digest TEXT PRIMARY KEY, run_id TEXT NOT NULL, body TEXT NOT NULL)");
   const previous=db.prepare("SELECT run_id,body FROM aha_impact_scientific_assessments_v1 WHERE digest=?").get(expectedReviewDigest);
   if(previous){
    if(previous.run_id!==r.runId||previous.body!==bytes)return blocked("assessment_integrity");
    return {...preview,status:"assessment_already_registered"};
   }
   db.prepare("INSERT INTO aha_impact_scientific_assessments_v1 VALUES(?,?,?)").run(expectedReviewDigest,r.runId,bytes);
   return {...preview,status:"assessment_registered_awaiting_independent_decision"};
  });
 }catch{return blocked("assessment_registration_failed");}
 finally{db?.close();}
}

// Synthesis is a selected, auditable evidence matrix, not a majority vote.
// Multiple reviews of one DOI are grouped, and study independence remains unknown.
export async function previewBudgetedEvidenceSynthesis({filename,archiveDirectory,readCurrent,reviewDigests,synthesizerRef,operatorApproved=false}={}){
 if(operatorApproved!==true||!id(synthesizerRef)||typeof readCurrent!=="function"||!Array.isArray(reviewDigests)||reviewDigests.length<2||reviewDigests.length>12||!reviewDigests.every(sha)||new Set(reviewDigests).size!==reviewDigests.length)return blocked("explicit_synthesis_selection_required");
 let db;
 try{
  if(!isAbsolute(filename??""))return blocked("private_database_required");
  collectionDirectory(dirname(filename));collectionDirectory(archiveDirectory);
  for(const suffix of ["","-journal","-wal","-shm"]){
   try{const st=lstatSync(filename+suffix);if(!st.isFile()||st.uid!==process.getuid()||(st.mode&0o077)!==0)throw Error("private_file_required");}
   catch(e){if(!suffix||e.code!=="ENOENT")throw e;}
  }
  db=new DatabaseSync(filename,{readOnly:true});
  const budget=readBudget(db);if(!budget)return blocked("current_budget_required");
  const read=db.prepare("SELECT run_id,body FROM aha_impact_scientific_assessments_v1 WHERE digest=?");
  const records=[];
  for(const digest of [...reviewDigests].sort()){
   const row=read.get(digest);
   if(!row||typeof row.body!=="string"||Buffer.byteLength(row.body)>100000)return blocked("registered_assessment_required");
   const r=JSON.parse(row.body);
   if(hash(r)!==digest||r.schema!=="aha_budgeted_scientific_assessment_v1"||row.run_id!==r.runId||r.reviewerRef===synthesizerRef)return blocked("assessment_integrity_or_reviewer_separation");
   const p=await previewBudgetedScientificAssessment({evidenceContext:{filename,archiveDirectory,readCurrent,runId:r.runId,resultDigest:r.resultDigest,reviewerRef:r.reviewerRef,operatorApproved:true},packetDigest:r.packetDigest,assessment:{...r.assessment,claim:r.claim,claimScope:r.claimScope,reviewerRef:r.reviewerRef},operatorApproved:true});
   if(p.status!=="scientific_assessment_candidate"||p.reviewDigest!==digest||JSON.stringify(p.record)!==row.body)return blocked("assessment_or_archive_changed");
   records.push({digest,record:r});
  }
  const first=records[0].record;
  const binding=r=>[r.queueDigest,r.gapId,r.knowledgeClaim,r.knowledgeVersion,r.claim,r.claimScope];
  if(records.some(x=>hash(binding(x.record))!==hash(binding(first))))return blocked("mixed_claim_or_version");
  const groups=new Map();
  for(const {digest,record:r} of records){
   const source=r.source,key=source.doi,old=groups.get(key);
   if(old&&hash(old.source)!==hash(source))return blocked("conflicting_article_snapshots");
   const g=old??{source,assessments:[]};g.assessments.push({reviewDigest:digest,reviewerRef:r.reviewerRef,disposition:r.disposition,...r.assessment});groups.set(key,g);
  }
  const articles=[...groups.values()].sort((a,b)=>a.source.doi.localeCompare(b.source.doi)).map(g=>{
   const directional=g.assessments.filter(a=>a.scopeMatch==="full"&&["supports","contradicts"].includes(a.relation));
   const relations=[...new Set(directional.map(a=>a.relation))].sort();
   return {...g,reviewAgreement:relations.length===2?"conflicting":relations.length===1?relations[0]:"undetermined",partialOrUncertain:g.assessments.length-directional.length};
  });
  const support=articles.filter(g=>g.reviewAgreement==="supports").length,counter=articles.filter(g=>g.reviewAgreement==="contradicts").length,conflict=articles.filter(g=>g.reviewAgreement==="conflicting").length;
  const disposition=conflict||support&&counter?"conflicting_evidence_requires_review":articles.length<2?"single_article_requires_additional_sources":support||counter?"directional_evidence_requires_independence_and_method_review":"insufficient_comparable_evidence";
  // Revalidate all selected immutable records and the current queue after the last archive read.
  const input=await readCurrent(),q=await previewImpactResearchQueue(input.context);
  if(q.status!=="awaiting_resource_assessment"||q.approvalDigest!==first.queueDigest||input.queueDigest!==first.queueDigest||readBudget(db)?.digest!==budget.digest||records.some(({digest,record})=>read.get(digest)?.body!==JSON.stringify(record)))return blocked("synthesis_context_changed");
  const record={schema:"aha_budgeted_evidence_synthesis_v1",synthesizerRef,reviewDigests:[...reviewDigests].sort(),queueDigest:first.queueDigest,gapId:first.gapId,knowledgeClaim:first.knowledgeClaim,knowledgeVersion:first.knowledgeVersion,claim:first.claim,claimScope:first.claimScope,articles,counts:{assessments:records.length,distinctArticles:articles.length,supportingArticles:support,counterArticles:counter,conflictedArticles:conflict,undeterminedArticles:articles.length-support-counter-conflict},disposition,selectionCoverage:"explicit-selection-not-comprehensive",studyIndependence:"not-established",scientificDecision:"requires-independent-method-and-scope-assessment",sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
  return {status:"evidence_synthesis_candidate",record,synthesisDigest:hash(record)};
 }catch{return blocked("evidence_synthesis_failed");}
 finally{db?.close();}
}

// Separate decision over a revalidated synthesis; current knowledge is replayed
// including the original journal event. Only a preview is produced.
export async function previewBudgetedKnowledgeDecision({synthesisContext,synthesisDigest,decision,operatorApproved=false}={}){
 const str=(x,max)=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=max;
 if(operatorApproved!==true||!sha(synthesisDigest)||!decision||!id(decision.reviewerRef)||!id(decision.reviewRef)||!str(decision.reason,4000)||!str(decision.nextCheck,2000)||!["hold","request-additional-evidence","propose-revision"].includes(decision.action))return blocked("explicit_synthesis_decision_required");
 try{
  const p=await previewBudgetedEvidenceSynthesis(synthesisContext);
  if(p.status!=="evidence_synthesis_candidate"||p.synthesisDigest!==synthesisDigest)return blocked("synthesis_changed");
  const r=p.record,d=decision;
  if(d.reviewerRef===r.synthesizerRef||r.articles.some(a=>a.assessments.some(v=>v.reviewerRef===d.reviewerRef)))return blocked("separate_decision_reviewer_required");
  if(d.knowledgeClaim!==r.knowledgeClaim||d.knowledgeVersion!==r.knowledgeVersion||d.claimScope!==r.claimScope)return blocked("decision_claim_binding_changed");
  const input=await synthesisContext.readCurrent(),context=input.context,q=await previewImpactResearchQueue(context);
  if(q.status!=="awaiting_resource_assessment"||q.approvalDigest!==r.queueDigest||input.queueDigest!==r.queueDigest)return blocked("decision_queue_changed");
  const stored=readImpactJournal({filename:context.filename,recordDigest:context.recordDigest,localReadApproved:true});
  if(stored.status!=="historical_impact_record")return blocked("current_impact_journal_required");
  const events=[...context.impact.events,stored.record.event],subscriptions=context.impact.subscriptions??[],ledger=replayResearchKnowledge(events,subscriptions);
  const head=ledger?.heads.find(h=>h.claim===r.knowledgeClaim),v=ledger?.versions.find(v=>v.id===r.knowledgeVersion&&v.claim===r.knowledgeClaim);
  if(!head||head.version!==r.knowledgeVersion||head.scope!==r.claimScope||v?.statement!==r.claim||!["contested","stale","withdrawn"].includes(head.status))return blocked("current_reopened_claim_required");
  let event=null,changes=[],notices=[],reopened=[],independenceAssessments=[];
  if(d.action==="propose-revision"){
   // No revision from one article, unresolved conflicts, or a simple vote.
   if(r.counts.distinctArticles<2||r.counts.conflictedArticles||r.counts.undeterminedArticles||r.counts.supportingArticles&&r.counts.counterArticles||r.articles.some(a=>a.partialOrUncertain!==0)||!id(d.eventId)||!str(d.statement,4000)||d.statement===r.claim||!Array.isArray(d.dependsOn)||d.dependsOn.length>32||!d.dependsOn.every(id)||new Set(d.dependsOn).size!==d.dependsOn.length)return blocked("comparable_multiple_article_evidence_required");
   if(!Array.isArray(d.independenceAssessments)||d.independenceAssessments.length!==r.articles.length)return blocked("explicit_study_independence_review_required");
   const refs=new Set();
   for(const a of r.articles){
    const matches=d.independenceAssessments.filter(x=>x?.doi===a.source.doi),i=matches[0];
    if(matches.length!==1||i.sourceSha256!==a.source.sha256||!id(i.studyRef)||refs.has(i.studyRef)||!str(i.independenceReason,2000)||!str(i.methodReason,2000)||!str(i.relevanceToRevision,2000))return blocked("distinct_study_basis_required");
    refs.add(i.studyRef);independenceAssessments.push({doi:i.doi,sourceSha256:i.sourceSha256,studyRef:i.studyRef,independenceReason:i.independenceReason,methodReason:i.methodReason,relevanceToRevision:i.relevanceToRevision});
   }
   event={id:d.eventId,claim:r.knowledgeClaim,scope:r.claimScope,expected:r.knowledgeVersion,action:"revise",statement:d.statement,dependsOn:[...d.dependsOn],evidenceRef:"budgeted-evidence-synthesis:"+synthesisDigest,reviewRef:d.reviewRef,reason:d.reason};
   const after=replayResearchKnowledge([...events,event],subscriptions);
   if(!after)return blocked("projected_knowledge_revision_rejected");
   changes=after.journal.at(-1).changes;const changed=new Set(changes.map(x=>x.claim));
   notices=after.outbox.filter(n=>n.event===event.id);reopened=after.reopened.filter(x=>changed.has(x.claim));
  }else if(["eventId","statement","dependsOn","independenceAssessments"].some(k=>d[k]!==undefined))return blocked("hold_cannot_change_knowledge");
  const again=await previewBudgetedEvidenceSynthesis(synthesisContext);
  if(again.status!=="evidence_synthesis_candidate"||again.synthesisDigest!==synthesisDigest)return blocked("decision_context_changed");
  const record={schema:"aha_budgeted_knowledge_decision_v1",synthesisDigest,reviewDigests:r.reviewDigests,queueDigest:r.queueDigest,journalDigest:context.recordDigest,projectedLedgerDigest:hash({events,subscriptions}),knowledgeClaim:r.knowledgeClaim,knowledgeVersion:r.knowledgeVersion,claimScope:r.claimScope,previousStatus:head.status,reviewerRef:d.reviewerRef,reviewRef:d.reviewRef,action:d.action,reason:d.reason,nextCheck:d.nextCheck,independenceAssessments,independenceStatus:event?"reviewer-attested-not-independently-verified":"not-established",event,changes,notices,reopened,sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
  return {status:event?"knowledge_revision_proposal":"knowledge_gap_remains_open",record,decisionDigest:hash(record)};
 }catch{return blocked("knowledge_decision_failed");}
}
