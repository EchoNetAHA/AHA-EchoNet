// Local draft translation queue. Original archive is immutable; no built-in network client.
import {createHash} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {isAbsolute} from "node:path";
import {readOpenFullTextBlocks} from "./ahaResearchOpenFullText.js";
import {previewNorwegianResearchText} from "./ahaResearchNorwegianTranslation.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const str=(s,n)=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=n&&!/[\u0000-\u001f\u007f]/.test(s);
const blocked=reason=>({status:"blocked",reason,publicationAllowed:false,verifiedObservations:0});
export function previewTranslationQueue({archiveContext,blockIds,translatorRef,reviewRef,editorialApproval=false}={}){
 if(editorialApproval!==true||!str(translatorRef,160)||!str(reviewRef,160)||!Array.isArray(blockIds)||!blockIds.length||blockIds.length>256||new Set(blockIds).size!==blockIds.length)return blocked("explicit_translation_plan_required");
 const a=readOpenFullTextBlocks({...archiveContext,editorialApproval:true});
 if(a.status!=="archive_blocks_ready")return blocked("current_archive_required");
 const selected=a.blocks.filter(b=>blockIds.includes(b.id));
 if(selected.length!==blockIds.length)return blocked("unknown_translation_block");
 const plan={schema:"aha_translation_queue_v1",language:"nb-NO",sourceSha256:a.receipt.sha256,archiveDigest:a.archiveDigest,translatorRef,reviewRef,blocks:selected.map(b=>({blockId:b.id,blockSha256:b.sha256}))};
 return {status:"awaiting_translation_approval",plan,approvalDigest:hash(plan),publicationAllowed:false,verifiedObservations:0};
}
function open(filename){
 const db=new DatabaseSync(filename);
 db.exec("PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS aha_translation_attempt_v1 (digest TEXT NOT NULL, block_id TEXT NOT NULL, state TEXT NOT NULL, draft TEXT, PRIMARY KEY(digest,block_id))");
 return db;
}
export async function runTranslationRound({readCurrent,approvalDigest,filename,translateLocal,operatorApproved=false,localAdapterApproved=false,maxBlocks=4}={}){
 if(operatorApproved!==true||localAdapterApproved!==true||typeof readCurrent!=="function"||typeof translateLocal!=="function"||!isAbsolute(filename??"")||!Number.isInteger(maxBlocks)||maxBlocks<1||maxBlocks>8)return blocked("explicit_local_translation_execution_required");
 let db,processed=0;
 try{
  const fresh=async()=>{const input=await readCurrent(),p=previewTranslationQueue(input);if(p.status!=="awaiting_translation_approval"||p.approvalDigest!==approvalDigest)throw Error("translation_context_changed");return {input,p};};
  const {p}=await fresh();db=open(filename);
  for(let i=0;i<maxBlocks;i++){
   const {input}=await fresh();let job;
   db.exec("BEGIN IMMEDIATE");
   try{
    const rows=db.prepare("SELECT block_id,state FROM aha_translation_attempt_v1 WHERE digest=?").all(approvalDigest);
    if(rows.some(r=>r.state!=="completed")){db.exec("COMMIT");return {status:"review_required",processed,publicationAllowed:false,verifiedObservations:0};}
    job=p.plan.blocks.find(b=>!rows.some(r=>r.block_id===b.blockId));
    if(!job){db.exec("COMMIT");break;}
    db.prepare("INSERT INTO aha_translation_attempt_v1 VALUES(?,?,'reserved',NULL)").run(approvalDigest,job.blockId);
    db.exec("COMMIT");
   }catch(e){db.exec("ROLLBACK");throw e;}
   try{
    const a=readOpenFullTextBlocks({...input.archiveContext,editorialApproval:true});
    const b=a.blocks?.find(b=>b.id===job.blockId&&b.sha256===job.blockSha256);
    if(a.status!=="archive_blocks_ready"||a.archiveDigest!==p.plan.archiveDigest||a.receipt.sha256!==p.plan.sourceSha256||!b)throw Error("translation_source_changed");
    await fresh();
    const out=await translateLocal({language:"nb-NO",originalText:b.text,originalSection:[...b.section],blockId:b.id,blockSha256:b.sha256});
    if(!str(out?.norwegianText,6000)||!Array.isArray(out.norwegianSection)||out.norwegianSection.length!==b.section.length||!out.norwegianSection.every(x=>str(x,240)))throw Error("invalid_translation_draft");
    await fresh();
    const draft={...job,norwegianText:out.norwegianText,norwegianSection:[...out.norwegianSection]};
    if(db.prepare("UPDATE aha_translation_attempt_v1 SET state='completed',draft=? WHERE digest=? AND block_id=? AND state='reserved'").run(JSON.stringify(draft),approvalDigest,job.blockId).changes!==1)throw Error("reservation_lost");
    processed++;
   }catch{
    db.prepare("UPDATE aha_translation_attempt_v1 SET state='held',draft=NULL WHERE digest=? AND block_id=? AND state='reserved'").run(approvalDigest,job.blockId);
    return {status:"review_required",processed,publicationAllowed:false,verifiedObservations:0};
   }
  }
  await fresh();
  const rows=db.prepare("SELECT block_id,state FROM aha_translation_attempt_v1 WHERE digest=?").all(approvalDigest);
  const completed=rows.filter(r=>r.state==="completed").length;
  return {status:completed===p.plan.blocks.length?"drafts_ready":"pending",processed,completed,total:p.plan.blocks.length,publicationAllowed:false,verifiedObservations:0};
 }catch{return blocked("translation_round_failed");}finally{db?.close();}
}
export function exportTranslationDrafts({input,approvalDigest,filename,operatorApproved=false}={}){
 if(operatorApproved!==true||!isAbsolute(filename??""))return blocked("explicit_draft_export_required");
 let db;
 try{
  const p=previewTranslationQueue(input);
  if(p.status!=="awaiting_translation_approval"||p.approvalDigest!==approvalDigest)return blocked("translation_plan_changed");
  db=new DatabaseSync(filename,{readOnly:true});
  const rows=db.prepare("SELECT block_id,state,draft FROM aha_translation_attempt_v1 WHERE digest=?").all(approvalDigest);
  const blocks=[];
  for(const b of p.plan.blocks){
   const row=rows.find(r=>r.block_id===b.blockId);
   if(row?.state!=="completed")continue;
   const d=JSON.parse(row.draft);
   if(d.blockId!==b.blockId||d.blockSha256!==b.blockSha256||!str(d.norwegianText,6000)||!Array.isArray(d.norwegianSection)||!d.norwegianSection.every(x=>str(x,240)))return blocked("invalid_draft_record");
   blocks.push({blockId:d.blockId,blockSha256:d.blockSha256,norwegianText:d.norwegianText,norwegianSection:d.norwegianSection});
  }
  const record={schema:"aha_translation_draft_v1",approvalDigest,language:"nb-NO",sourceSha256:p.plan.sourceSha256,archiveDigest:p.plan.archiveDigest,translatorRef:p.plan.translatorRef,blocks};
  return {status:"drafts_awaiting_review",record,draftDigest:hash(record),completed:blocks.length,total:p.plan.blocks.length,publicationAllowed:false,verifiedObservations:0};
 }catch{return blocked("draft_export_failed");}finally{db?.close();}
}
export function reviewTranslationDrafts({input,approvalDigest,filename,expectedDraftDigest,reviewerRef,editorialApproval=false}={}){
 if(editorialApproval!==true||!str(reviewerRef,160))return blocked("explicit_language_review_required");
 const d=exportTranslationDrafts({input,approvalDigest,filename,operatorApproved:true});
 if(d.status!=="drafts_awaiting_review"||!d.completed||d.completed!==d.total||d.draftDigest!==expectedDraftDigest||reviewerRef===d.record.translatorRef)return blocked("current_complete_draft_review_required");
 return previewNorwegianResearchText({archiveContext:input.archiveContext,editorialApproval:true,translation:{...d.record,reviewerRef,reviewed:true}});
}
