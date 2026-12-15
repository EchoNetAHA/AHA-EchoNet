// Local reviewed scholarly library. Immutable evidence index, not a truth store.
// Raw XML remains in its acquisition archive. Historical reviews are never
// advertised as currently authorized, independent or verified conclusions.
import {createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {isAbsolute} from "node:path";
import {reviewOpenFullText} from "./ahaResearchFullTextReview.js";
import {readOpenFullTextBlocks} from "./ahaResearchOpenFullText.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const str=(x,n)=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=n;
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const blocked=reason=>({status:"blocked",reason,publicationAllowed:false,verifiedObservations:0,resolvedGaps:0});
function prepare({receiptContext,reviewRef,editorialApproval=false}={}){
 if(editorialApproval!==true||!str(reviewRef,160)||receiptContext?.kind!=="open-fulltext")return blocked("explicit_library_review_required");
 const r=reviewOpenFullText(receiptContext);
 if(r.status!=="reviewed_pending_independent_decision")return blocked("current_article_review_required");
 const a=readOpenFullTextBlocks({...receiptContext.archiveContext,editorialApproval:true});
 if(a.status!=="archive_blocks_ready"||a.archiveDigest!==r.archiveDigest||a.receipt.sha256!==r.matrix[0]?.sha256)return blocked("archive_changed_during_library_review");
 const m=r.matrix[0],articleId="article:"+hash(m.doi),versionId="article-version:"+hash([m.doi,m.sha256]);
 const article={articleId,versionId,doi:m.doi,pmcid:m.pmcid,sha256:m.sha256,license:m.license,url:a.receipt.url,byteCount:a.receipt.byteCount};
 // Keep locators and hashes, not raw full text or source excerpts.
 const evidence={reviewDigest:r.reviewDigest,researchId:r.researchId,requestDigest:r.requestDigest,archiveDigest:r.archiveDigest,articleId,versionId,claim:r.claim,scope:r.scope,minimumStrength:r.minimumStrength,disposition:r.disposition,sourceStatus:m.status,reviewerRef:r.reviewerRef,locators:m.locators.map(({quote,...l})=>({...l,quoteSha256:createHash("sha256").update(quote).digest("hex")})),coverage:m.coverage,independence:"not-established",reviewRef};
 const terms={article,evidence};
 return {status:"awaiting_library_commit",...terms,approvalDigest:hash(terms),publicationAllowed:false,verifiedObservations:0,resolvedGaps:0};
}
export function previewResearchLibraryEntry(args){
 try{return prepare(args);}catch{return blocked("library_preview_failed");}
}
function openLibrary(filename,readOnly=false){
 if(!isAbsolute(filename??""))throw Error("absolute_library_path_required");
 const db=new DatabaseSync(filename,{readOnly});
 try{
  db.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON");
  if(!readOnly)db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS aha_article_version_v1(version_id TEXT PRIMARY KEY,article_id TEXT NOT NULL,doi TEXT NOT NULL,sha TEXT NOT NULL,body TEXT NOT NULL,UNIQUE(doi,sha)); CREATE TABLE IF NOT EXISTS aha_article_review_v1(review_digest TEXT PRIMARY KEY,version_id TEXT NOT NULL REFERENCES aha_article_version_v1(version_id),research_id TEXT NOT NULL,request_digest TEXT NOT NULL,claim TEXT NOT NULL,disposition TEXT NOT NULL,body TEXT NOT NULL); CREATE INDEX IF NOT EXISTS aha_article_review_request_v1 ON aha_article_review_v1(request_digest); CREATE INDEX IF NOT EXISTS aha_article_review_research_v1 ON aha_article_review_v1(research_id)");
  return db;
 }catch(e){db.close();throw e;}
}
export async function commitResearchLibraryEntry({filename,readCurrent,approval,localCommitApproved=false}={}){
 if(localCommitApproved!==true||typeof readCurrent!=="function"||!sha(approval?.approvalDigest))return blocked("explicit_library_commit_required");
 let db;
 try{
  const key=approval.approvalDigest;
  const p=previewResearchLibraryEntry(await readCurrent());
  if(p.status!=="awaiting_library_commit"||p.approvalDigest!==key)return blocked("library_approval_mismatch");
  const q=previewResearchLibraryEntry(await readCurrent());
  if(q.status!==p.status||q.approvalDigest!==key)return blocked("library_context_changed");
  const a=p.article,e=p.evidence,ab=JSON.stringify(a),eb=JSON.stringify(e);
  db=openLibrary(filename);
  db.exec("BEGIN IMMEDIATE");
  try{
   const old=db.prepare("SELECT body FROM aha_article_version_v1 WHERE version_id=?").get(a.versionId);
   const previous=db.prepare("SELECT body FROM aha_article_review_v1 WHERE review_digest=?").get(e.reviewDigest);
   if(old&&old.body!==ab||previous&&previous.body!==eb)throw Error("library_identity_conflict");
   if(previous){db.exec("COMMIT");return {status:"already_registered",articleId:a.articleId,versionId:a.versionId,reviewDigest:e.reviewDigest,publicationAllowed:false};}
   if(db.prepare("SELECT COUNT(*) AS n FROM aha_article_review_v1").get().n>=20000||!old&&db.prepare("SELECT COUNT(*) AS n FROM aha_article_version_v1").get().n>=10000){db.exec("ROLLBACK");return blocked("library_capacity");}
   if(!old)db.prepare("INSERT INTO aha_article_version_v1 VALUES(?,?,?,?,?)").run(a.versionId,a.articleId,a.doi,a.sha256,ab);
   db.prepare("INSERT INTO aha_article_review_v1 VALUES(?,?,?,?,?,?,?)").run(e.reviewDigest,a.versionId,e.researchId,e.requestDigest,e.claim,e.disposition,eb);
   db.exec("COMMIT");
   return {status:"registered",articleId:a.articleId,versionId:a.versionId,reviewDigest:e.reviewDigest,publicationAllowed:false,verifiedObservations:0,resolvedGaps:0};
  }catch(e){db.exec("ROLLBACK");throw e;}
 }catch{return blocked("library_commit_failed_or_state_uncertain");}
 finally{if(db)db.close();}
}
// Historical search only. A matching article/review does not automatically
// authorize use in a different question or establish scientific validity.
export function searchResearchLibrary({filename,doi,researchId,requestDigest,claim,limit=20,localReadApproved=false}={}){
 if(localReadApproved!==true||!Number.isSafeInteger(limit)||limit<1||limit>100||doi!==undefined&&!str(doi,250)||researchId!==undefined&&!str(researchId,32768)||requestDigest!==undefined&&!sha(requestDigest)||claim!==undefined&&!str(claim,4000)||[doi,researchId,requestDigest,claim].every(v=>v===undefined))return blocked("explicit_filtered_library_read_required");
 let db;
 try{
  db=openLibrary(filename,true);
  const clauses=[],args=[];
  for(const [col,v] of [["a.doi",doi],["r.research_id",researchId],["r.request_digest",requestDigest],["r.claim",claim]])if(v!==undefined){clauses.push(col+"=?");args.push(v);}
  const rows=db.prepare("SELECT a.body AS article,r.body AS evidence FROM aha_article_review_v1 r JOIN aha_article_version_v1 a ON a.version_id=r.version_id WHERE "+clauses.join(" AND ")+" ORDER BY a.doi,r.review_digest LIMIT ?").all(...args,limit+1);
  return {status:"historical_review_matches",matches:rows.slice(0,limit).map(x=>({article:JSON.parse(x.article),evidence:JSON.parse(x.evidence),currentAuthorization:"not-revalidated",reuse:"requires-new-review"})),more:rows.length>limit,publicationAllowed:false,verifiedObservations:0,resolvedGaps:0};
 }catch{return blocked("library_read_failed");}
 finally{if(db)db.close();}
}
