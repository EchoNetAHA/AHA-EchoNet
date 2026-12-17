// Private, immutable language-review register. Search always revalidates original and draft.
import {createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {isAbsolute} from "node:path";
import {previewCorrectedTranslation} from "./ahaResearchLanguageReview.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const blocked=reason=>({status:"blocked",reason,publicationAllowed:false,verifiedObservations:0,sourceRequests:0,modelCalls:0});
const normalize=x=>x.normalize("NFKC").toLocaleLowerCase("nb-NO");
function open(filename,readOnly){
 if(!isAbsolute(filename??""))throw Error("absolute_library_filename_required");
 const db=new DatabaseSync(filename,{readOnly});
 try{
  db.exec("PRAGMA busy_timeout=5000");
  if(!readOnly)db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS aha_norwegian_review_v1 (review_digest TEXT PRIMARY KEY,source_sha TEXT NOT NULL,body TEXT NOT NULL,body_sha TEXT NOT NULL); CREATE INDEX IF NOT EXISTS aha_norwegian_source_v1 ON aha_norwegian_review_v1(source_sha)");
  return db;
 }catch(e){db.close();throw e;}
}
function verified(review){
 const p=previewCorrectedTranslation(review);
 if(!["language_review_complete","language_review_partial"].includes(p.status))return null;
 const body={schema:"aha_norwegian_review_register_v1",reviewRecord:p.reviewRecord,decisions:review.decisions.map(d=>({blockId:d.blockId,blockSha256:d.blockSha256,machineDraftSha256:d.machineDraftSha256,action:d.action,reason:d.reason,...(d.action==="correct"?{norwegianText:d.norwegianText,norwegianSection:[...d.norwegianSection]}:{})})),translation:p.display.record};
 return {p,body,bodySha:hash(body)};
}
export function registerNorwegianReview({libraryFilename,review,expectedReviewDigest,localCommitApproved=false}={}){
 if(localCommitApproved!==true||!sha(expectedReviewDigest))return blocked("explicit_review_registration_required");
 let db;
 try{
  const v=verified(review);
  if(!v||v.p.reviewDigest!==expectedReviewDigest)return blocked("review_changed");
  const bytes=JSON.stringify(v.body);if(Buffer.byteLength(bytes)>5000000)return blocked("review_size");
  db=open(libraryFilename,false);db.exec("BEGIN IMMEDIATE");
  try{
   const old=db.prepare("SELECT body,body_sha FROM aha_norwegian_review_v1 WHERE review_digest=?").get(expectedReviewDigest);
   if(old&&(old.body!==bytes||old.body_sha!==v.bodySha))throw Error("existing_review_conflict");
   if(!old){
    if(db.prepare("SELECT COUNT(*) AS n FROM aha_norwegian_review_v1").get().n>=10000)throw Error("library_capacity");
    db.prepare("INSERT INTO aha_norwegian_review_v1 VALUES(?,?,?,?)").run(expectedReviewDigest,v.p.reviewRecord.sourceSha256,bytes,v.bodySha);
   }
   db.exec("COMMIT");
   return {status:old?"already_registered":"registered",reviewDigest:expectedReviewDigest,recordDigest:v.bodySha,counts:v.p.counts,publicationAllowed:false,verifiedObservations:0};
  }catch(e){db.exec("ROLLBACK");throw e;}
 }catch{return blocked("review_registration_failed");}finally{db?.close();}
}
export function searchNorwegianResearch({libraryFilename,archiveBindings,query,limit=20,localReadApproved=false}={}){
 if(localReadApproved!==true||typeof query!=="string"||query.trim()!==query||query.length<2||query.length>200||/[\u0000-\u001f\u007f]/.test(query)||!Number.isInteger(limit)||limit<1||limit>100||!Array.isArray(archiveBindings)||!archiveBindings.length||archiveBindings.length>20||new Set(archiveBindings.map(b=>b?.reviewDigest)).size!==archiveBindings.length)return blocked("explicit_bounded_library_search_required");
 let db;
 try{
  db=open(libraryFilename,true);const hits=[];let reviewed=0;
  for(const b of archiveBindings){
   if(!sha(b?.reviewDigest)||!sha(b?.recordDigest))return blocked("explicit_record_digest_required");
   const row=db.prepare("SELECT source_sha,body,body_sha FROM aha_norwegian_review_v1 WHERE review_digest=?").get(b.reviewDigest);
   if(!row||row.body_sha!==b.recordDigest||Buffer.byteLength(row.body)>5000000)return blocked("registered_review_required");
   const stored=JSON.parse(row.body);
   if(hash(stored)!==row.body_sha)return blocked("registered_review_integrity_failed");
   const v=verified({...b.current,reviewerRef:stored.reviewRecord.reviewerRef,expectedDraftDigest:stored.reviewRecord.draftDigest,decisions:stored.decisions});
   if(!v||v.p.reviewDigest!==b.reviewDigest||v.bodySha!==row.body_sha||v.p.reviewRecord.sourceSha256!==row.source_sha)return blocked("current_original_and_draft_required");
   reviewed++;
   for(const d of v.p.display.display){
    if(d.displayStatus!=="reviewed-translation")continue;
    if(!normalize(d.norwegianText).includes(normalize(query))&&!d.norwegianSection.some(s=>normalize(s).includes(normalize(query))))continue;
    hits.push({reviewDigest:b.reviewDigest,sourceSha256:row.source_sha,blockId:d.blockId,blockSha256:d.blockSha256,norwegianText:d.norwegianText,norwegianSection:d.norwegianSection,quoteAuthority:"original-only",scientificReuse:"requires-new-review"});
   }
  }
  return {status:"reviewed_norwegian_matches",reviewedRecords:reviewed,matches:hits.slice(0,limit),more:hits.length>limit,publicationAllowed:false,verifiedObservations:0,sourceRequests:0,modelCalls:0};
 }catch{return blocked("library_search_failed");}finally{db?.close();}
}
