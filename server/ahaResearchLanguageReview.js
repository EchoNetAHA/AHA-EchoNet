// Independent language-review proposal. Machine drafts and originals remain immutable.
import {createHash} from "node:crypto";
import {exportTranslationDrafts} from "./ahaResearchTranslationQueue.js";
import {readOpenFullTextBlocks} from "./ahaResearchOpenFullText.js";
import {previewNorwegianResearchText} from "./ahaResearchNorwegianTranslation.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const str=(x,n)=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=n&&!/[\u0000-\u001f\u007f]/.test(x);
const blocked=reason=>({status:"blocked",reason,publicationAllowed:false,verifiedObservations:0});
function current({input,approvalDigest,filename,expectedDraftDigest}){
 const d=exportTranslationDrafts({input,approvalDigest,filename,operatorApproved:true});
 if(d.status!=="drafts_awaiting_review"||!d.completed||d.completed!==d.total||d.draftDigest!==expectedDraftDigest)return null;
 const a=readOpenFullTextBlocks({...input.archiveContext,editorialApproval:true});
 if(a.status!=="archive_blocks_ready"||a.receipt.sha256!==d.record.sourceSha256||a.archiveDigest!==d.record.archiveDigest)return null;
 return {d,a};
}
export function previewLanguageReview({input,approvalDigest,filename,expectedDraftDigest,editorialApproval=false}={}){
 if(editorialApproval!==true)return blocked("explicit_language_review_required");
 try{
  const v=current({input,approvalDigest,filename,expectedDraftDigest});if(!v)return blocked("current_complete_draft_required");
  const {d,a}=v;
  const blocks=d.record.blocks.map(b=>{
   const original=a.blocks.find(x=>x.id===b.blockId&&x.sha256===b.blockSha256);
   if(!original)throw Error("anchor_missing");
   return {blockId:b.blockId,blockSha256:b.blockSha256,machineDraftSha256:hash(b),originalText:original.text,originalSection:original.section,draftText:b.norwegianText,draftSection:b.norwegianSection,reviewStatus:"not-reviewed"};
  });
  return {status:"language_review_ready",draftDigest:d.draftDigest,sourceSha256:a.receipt.sha256,archiveDigest:a.archiveDigest,translatorRef:d.record.translatorRef,blocks,publicationAllowed:false,verifiedObservations:0};
 }catch{return blocked("language_review_preview_failed");}
}
export function previewCorrectedTranslation({input,approvalDigest,filename,expectedDraftDigest,reviewerRef,decisions,editorialApproval=false}={}){
 if(editorialApproval!==true||!str(reviewerRef,160)||!Array.isArray(decisions)||!decisions.length||decisions.length>256)return blocked("explicit_block_review_required");
 try{
  const v=current({input,approvalDigest,filename,expectedDraftDigest});if(!v)return blocked("current_complete_draft_required");
  const {d,a}=v;
  if(reviewerRef===d.record.translatorRef||decisions.length!==d.completed||new Set(decisions.map(x=>x?.blockId)).size!==d.completed)return blocked("separate_complete_review_required");
  const blocks=[],audit=[];
  for(const b of d.record.blocks){
   const decision=decisions.find(x=>x?.blockId===b.blockId),original=a.blocks.find(x=>x.id===b.blockId&&x.sha256===b.blockSha256);
   if(!decision||!original||decision.blockSha256!==b.blockSha256||decision.machineDraftSha256!==hash(b)||!["accept","correct","hold"].includes(decision.action)||!str(decision.reason,1000))return blocked("review_anchor_mismatch");
   let translated=null;
   if(decision.action==="correct"){
    if(!str(decision.norwegianText,6000)||!Array.isArray(decision.norwegianSection)||decision.norwegianSection.length!==original.section.length||!decision.norwegianSection.every(s=>str(s,240)))return blocked("invalid_corrected_translation");
    translated={blockId:b.blockId,blockSha256:b.blockSha256,norwegianText:decision.norwegianText,norwegianSection:[...decision.norwegianSection]};
    if(hash(translated)===hash(b))return blocked("correction_must_change_draft");
   }else{
    if(Object.hasOwn(decision,"norwegianText")||Object.hasOwn(decision,"norwegianSection"))return blocked("unexpected_review_replacement");
    if(decision.action==="accept")translated=b;
   }
   if(translated)blocks.push(translated);
   audit.push({blockId:b.blockId,blockSha256:b.blockSha256,machineDraftSha256:hash(b),action:decision.action,reason:decision.reason,reviewedBlockSha256:translated?hash(translated):null});
  }
  const display=previewNorwegianResearchText({archiveContext:input.archiveContext,editorialApproval:true,translation:{...d.record,blocks,reviewerRef,reviewed:true}});
  if(display.status!=="norwegian_display_ready")return blocked("review_display_invalid");
  const reviewRecord={schema:"aha_language_review_v1",draftDigest:d.draftDigest,sourceSha256:a.receipt.sha256,archiveDigest:a.archiveDigest,translatorRef:d.record.translatorRef,reviewerRef,translationDigest:display.translationDigest,decisions:audit};
  return {status:audit.some(x=>x.action==="hold")?"language_review_partial":"language_review_complete",reviewRecord,reviewDigest:hash(reviewRecord),display,counts:{accepted:audit.filter(x=>x.action==="accept").length,corrected:audit.filter(x=>x.action==="correct").length,held:audit.filter(x=>x.action==="hold").length},publicationAllowed:false,verifiedObservations:0};
 }catch{return blocked("language_review_failed");}
}
