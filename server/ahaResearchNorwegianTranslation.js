// Norwegian display layer. Original archive remains the only quote authority.
// A reviewed translation is not an independent observation or a truth decision.
import {createHash} from "node:crypto";
import {readOpenFullTextBlocks} from "./ahaResearchOpenFullText.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const str=(s,n)=>typeof s==="string"&&s.trim()===s&&s.length>0&&s.length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(s);
const blocked=reason=>({status:"blocked",reason,displayLanguage:"nb-NO",publicationAllowed:false,verifiedObservations:0});
export function previewNorwegianResearchText({archiveContext,translation,editorialApproval=false}={}){
 if(editorialApproval!==true||translation?.language!=="nb-NO"||!str(translation.translatorRef,160)||!str(translation.reviewerRef,160)||translation.translatorRef===translation.reviewerRef||translation.reviewed!==true||!Array.isArray(translation.blocks)||translation.blocks.length>256)return blocked("explicit_translation_review_required");
 try{
  const a=readOpenFullTextBlocks({...archiveContext,editorialApproval:true});
  if(a.status!=="archive_blocks_ready"||translation.sourceSha256!==a.receipt.sha256||translation.archiveDigest!==a.archiveDigest)return blocked("translation_source_changed");
  const map=new Map();
  for(const t of translation.blocks){
   const b=a.blocks.find(b=>b.id===t?.blockId);
   if(!b||map.has(t.blockId)||t.blockSha256!==b.sha256||!str(t.norwegianText,6000)||!Array.isArray(t.norwegianSection)||t.norwegianSection.length!==b.section.length||!t.norwegianSection.every(s=>str(s,240)))return blocked("invalid_translation_anchor");
   map.set(b.id,{blockId:b.id,blockSha256:b.sha256,norwegianText:t.norwegianText,norwegianSection:[...t.norwegianSection]});
  }
  const translations=a.blocks.filter(b=>map.has(b.id)).map(b=>map.get(b.id));
  const record={schema:"aha_research_translation_v1",language:"nb-NO",sourceSha256:a.receipt.sha256,archiveDigest:a.archiveDigest,translatorRef:translation.translatorRef,reviewerRef:translation.reviewerRef,blocks:translations};
  return {status:"norwegian_display_ready",record,translationDigest:hash(record),displayLanguage:"nb-NO",coverage:{translated:translations.length,total:a.blocks.length,untranslated:a.blocks.length-translations.length,sourceCoverage:a.coverage},display:a.blocks.map(b=>{
   const t=map.get(b.id);
   return {blockId:b.id,blockSha256:b.sha256,originalText:b.text,originalSection:b.section,norwegianText:t?.norwegianText??null,norwegianSection:t?.norwegianSection??null,displayText:t?.norwegianText??b.text,displayStatus:t?"reviewed-translation":"original-untranslated",quoteAuthority:"original-only"};
  }),publicationAllowed:false,verifiedObservations:0,resolvedGaps:0};
 }catch{return blocked("translation_validation_failed");}
}
// Localized projection of an already exported exact translation bundle.
// A pinned digest and current archive are required; no original is overwritten.
export function reopenNorwegianResearchText({archiveContext,record,expectedDigest,editorialApproval=false}={}){
 if(editorialApproval!==true||typeof expectedDigest!=="string"||!record||record.schema!=="aha_research_translation_v1")return blocked("explicit_translation_read_required");
 const p=previewNorwegianResearchText({archiveContext,editorialApproval,translation:{...record,reviewed:true}});
 return p.translationDigest===expectedDigest&&p.status==="norwegian_display_ready"?p:blocked("translation_digest_mismatch");
}
