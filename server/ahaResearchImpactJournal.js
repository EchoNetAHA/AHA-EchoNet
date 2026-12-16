// Durable local review journal; never a canonical knowledge ledger or delivery queue.
import {createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {isAbsolute,dirname,resolve} from "node:path";
import {lstatSync,realpathSync,openSync,closeSync,constants} from "node:fs";
import {previewNavigatedKnowledgeImpact} from "./ahaResearchNorwegianEvidence.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const blocked=reason=>({status:"blocked",reason,sourceRequests:0,modelCalls:0,verifiedObservations:0,canonicalWrite:false,publicationAllowed:false});
function privateDb(filename,readOnly){
 if(!isAbsolute(filename??"")||typeof process.getuid!=="function")throw Error("private_journal_required");
 const parent=dirname(filename),s=lstatSync(parent);
 if(!s.isDirectory()||s.uid!==process.getuid()||(s.mode&0o077)!==0||realpathSync(parent)!==resolve(parent))throw Error("private_parent_required");
 if(!readOnly){
  try{closeSync(openSync(filename,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL,0o600));}catch(e){if(e.code!=="EEXIST")throw e;}
 }
 for(const suffix of ["","-wal","-shm"]){
  try{const f=lstatSync(filename+suffix);if(!f.isFile()||f.uid!==process.getuid()||(f.mode&0o077)!==0)throw Error("private_file_required");}
  catch(e){if(suffix&&e.code==="ENOENT")continue;throw e;}
 }
 const db=new DatabaseSync(filename,{readOnly});
 try{
  db.exec("PRAGMA busy_timeout=5000");
  if(!readOnly)db.exec("PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS aha_impact_journal_v1 (digest TEXT PRIMARY KEY,event_id TEXT NOT NULL,ledger_sha TEXT NOT NULL,body TEXT NOT NULL);");
  return db;
 }catch(e){db.close();throw e;}
}
export async function previewImpactJournal({impact,editorialApproval=false}={}){
 if(editorialApproval!==true||!impact?.decision)return blocked("explicit_review_decision_required");
 try{
  const p=await previewNavigatedKnowledgeImpact({...impact,editorialApproval:true});
  if(p.status!=="revision_preview")return blocked("current_revision_preview_required");
  const record={schema:"aha_impact_journal_v1",ledgerDigest:hash({events:impact.events,subscriptions:impact.subscriptions??[]}),navigationDigest:p.navigationDigest,languageReviewDigest:p.languageReviewDigest,scientificReviewDigest:p.scientificReviewDigest,request:p.request,event:p.event,independentReviewerRef:impact.decision.reviewerRef,changes:p.changes,notices:p.notices,reopened:p.reopened};
  if(Buffer.byteLength(JSON.stringify(record))>2000000)return blocked("journal_record_size");
  return {status:"awaiting_local_journal_commit",record,approvalDigest:hash(record),canonicalWrite:false,publicationAllowed:false,verifiedObservations:0};
 }catch{return blocked("journal_preview_failed");}
}
export async function commitImpactJournal({filename,readCurrent,approvalDigest,localCommitApproved=false}={}){
 if(localCommitApproved!==true||typeof readCurrent!=="function"||!sha(approvalDigest))return blocked("explicit_journal_commit_required");
 let db;
 try{
  const p=await previewImpactJournal({impact:await readCurrent(),editorialApproval:true});
  if(p.status!=="awaiting_local_journal_commit"||p.approvalDigest!==approvalDigest)return blocked("journal_approval_mismatch");
  const q=await previewImpactJournal({impact:await readCurrent(),editorialApproval:true});
  if(q.status!==p.status||q.approvalDigest!==approvalDigest)return blocked("journal_context_changed");
  const body=JSON.stringify(q.record);
  db=privateDb(filename,false);db.exec("BEGIN IMMEDIATE");
  try{
   const old=db.prepare("SELECT body FROM aha_impact_journal_v1 WHERE digest=?").get(approvalDigest);
   if(old&&old.body!==body)throw Error("journal_identity_conflict");
   if(!old){
    if(db.prepare("SELECT COUNT(*) AS n FROM aha_impact_journal_v1").get().n>=10000)throw Error("journal_capacity");
    db.prepare("INSERT INTO aha_impact_journal_v1 VALUES(?,?,?,?)").run(approvalDigest,q.record.event.id,q.record.ledgerDigest,body);
   }
   db.exec("COMMIT");
   return {status:old?"already_journaled":"journaled",recordDigest:approvalDigest,affectedClaims:q.record.changes.length,pendingNotices:q.record.notices.length,canonicalWrite:false,publicationAllowed:false,verifiedObservations:0};
  }catch(e){db.exec("ROLLBACK");throw e;}
 }catch{return blocked("journal_commit_failed");}finally{db?.close();}
}
export function readImpactJournal({filename,recordDigest,localReadApproved=false}={}){
 if(localReadApproved!==true||!sha(recordDigest))return blocked("explicit_journal_read_required");
 let db;
 try{
  db=privateDb(filename,true);
  const row=db.prepare("SELECT body,event_id,ledger_sha FROM aha_impact_journal_v1 WHERE digest=?").get(recordDigest);
  if(!row||Buffer.byteLength(row.body)>2000000)return blocked("journal_record_missing");
  const record=JSON.parse(row.body);
  if(record.schema!=="aha_impact_journal_v1"||hash(record)!==recordDigest||record.event.id!==row.event_id||record.ledgerDigest!==row.ledger_sha)return blocked("journal_integrity_failed");
  return {status:"historical_impact_record",record,recordDigest,currentAuthorization:"requires-revalidation",noticeDelivery:"not-delivered",canonicalWrite:false,publicationAllowed:false,verifiedObservations:0};
 }catch{return blocked("journal_read_failed");}finally{db?.close();}
}
