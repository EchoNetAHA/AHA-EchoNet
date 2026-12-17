// Norwegian search is a navigation aid, never the authority for scientific quotations.
import {createHash} from "node:crypto";
import {searchNorwegianResearch} from "./ahaResearchNorwegianLibrary.js";
import {readOpenFullTextBlocks} from "./ahaResearchOpenFullText.js";
import {reviewOpenFullText} from "./ahaResearchFullTextReview.js";
import {previewCognitiveKnowledgeRevision} from "./ahaResearchCognitiveRevision.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const blocked=reason=>({status:"blocked",reason,sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false});
export function previewNorwegianEvidence({search,editorialApproval=false}={}){
 if(editorialApproval!==true)return blocked("explicit_evidence_navigation_required");
 try{
  const found=searchNorwegianResearch({...search,localReadApproved:true});
  if(found.status!=="reviewed_norwegian_matches")return blocked("current_library_search_required");
  const archives=new Map(),candidates=[];
  for(const hit of found.matches){
   const binding=search.archiveBindings.find(b=>b.reviewDigest===hit.reviewDigest);
   if(!binding)return blocked("archive_binding_missing");
   if(!archives.has(hit.reviewDigest)){
    const archive=readOpenFullTextBlocks({...binding.current.input.archiveContext,editorialApproval:true});
    if(archive.status!=="archive_blocks_ready"||archive.receipt.sha256!==hit.sourceSha256)return blocked("current_original_required");
    archives.set(hit.reviewDigest,archive);
   }
   const a=archives.get(hit.reviewDigest),b=a.blocks.find(x=>x.id===hit.blockId&&x.sha256===hit.blockSha256);
   if(!b)return blocked("original_anchor_missing");
   candidates.push({reviewDigest:hit.reviewDigest,recordDigest:binding.recordDigest,doi:a.receipt.doi,pmcid:a.receipt.pmcid,sourceSha256:a.receipt.sha256,archiveDigest:a.archiveDigest,researchId:a.researchId,requestDigest:a.requestDigest,blockId:b.id,blockSha256:b.sha256,originalText:b.text,originalSection:b.section,norwegianText:hit.norwegianText,norwegianSection:hit.norwegianSection,quoteAuthority:"original-only",assessment:"not-assessed"});
  }
  const record={schema:"aha_norwegian_evidence_navigation_v1",query:search.query,candidates,more:found.more};
  return {status:"evidence_candidates_ready",record,navigationDigest:hash(record),sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false};
 }catch{return blocked("evidence_navigation_failed");}
}
export function reviewNavigatedEvidence({search,navigationDigest,reviewDigest,review,editorialApproval=false}={}){
 if(editorialApproval!==true||!Array.isArray(review?.assessment?.locators)||review.assessment.locators.length>8)return blocked("explicit_original_assessment_required");
 try{
  const p=previewNorwegianEvidence({search,editorialApproval:true});
  if(p.status!=="evidence_candidates_ready"||p.navigationDigest!==navigationDigest)return blocked("navigation_changed");
  const matches=p.record.candidates.filter(c=>c.reviewDigest===reviewDigest);
  const binding=search.archiveBindings.find(b=>b.reviewDigest===reviewDigest);
  if(!matches.length||!binding)return blocked("selected_source_not_found");
  if(review.sourceSha256!==matches[0].sourceSha256||review.archiveDigest!==matches[0].archiveDigest||review.requestDigest!==matches[0].requestDigest)return blocked("assessment_snapshot_mismatch");
  for(const l of review.assessment.locators){
   const b=matches.find(c=>c.blockId===l?.blockId&&c.blockSha256===l.blockSha256);
   if(!b||!Number.isSafeInteger(l.offset)||l.offset<0||!Number.isSafeInteger(l.length)||l.length<12||l.offset+l.length>b.originalText.length||b.originalText.slice(l.offset,l.offset+l.length)!==l.quote)return blocked("exact_original_excerpt_required");
  }
  const r=reviewOpenFullText({archiveContext:binding.current.input.archiveContext,review,editorialApproval:true});
  if(r.status!=="reviewed_pending_independent_decision")return blocked("scientific_review_rejected");
  return {status:"scientific_review_candidate",navigationDigest,languageReviewDigest:reviewDigest,scientificReview:r,sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false};
 }catch{return blocked("scientific_review_failed");}
}

// An original-based review may propose a change to an exact current knowledge version.
// This remains a preview; a Norwegian search hit cannot authorize a canonical write.
export async function previewNavigatedKnowledgeImpact({assessment,expectedScientificReviewDigest,events,subscriptions=[],binding,decision,editorialApproval=false}={}){
 if(editorialApproval!==true||!assessment||typeof expectedScientificReviewDigest!=="string"||! /^[a-f0-9]{64}$/.test(expectedScientificReviewDigest))return blocked("explicit_knowledge_impact_review_required");
 try{
  const reviewed=reviewNavigatedEvidence({...assessment,editorialApproval:true});
  if(reviewed.status!=="scientific_review_candidate"||reviewed.scientificReview.reviewDigest!==expectedScientificReviewDigest||binding?.reviewDigest!==expectedScientificReviewDigest)return blocked("scientific_review_changed");
  const selected=assessment.search.archiveBindings.find(b=>b.reviewDigest===assessment.reviewDigest);
  if(!selected)return blocked("selected_archive_required");
  const result=await previewCognitiveKnowledgeRevision({receiptContext:{kind:"open-fulltext",archiveContext:selected.current.input.archiveContext,review:assessment.review,editorialApproval:true},events,subscriptions,binding,decision,editorialApproval:true});
  if(!["review_required","revision_preview"].includes(result.status))return blocked(result.reason??"knowledge_impact_rejected");
  return {...result,navigationDigest:reviewed.navigationDigest,languageReviewDigest:reviewed.languageReviewDigest,scientificReviewDigest:expectedScientificReviewDigest,sourceRequests:0,modelCalls:0,verifiedObservations:0,resolvedGaps:0,canonicalWrite:false,publicationAllowed:false};
 }catch{return blocked("knowledge_impact_failed");}
}
