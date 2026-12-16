// Read-only bridge from a completed public pilot archive into the local draft queue.
import {isAbsolute,join} from "node:path";
import {publicPilotContext} from "./run-aha-public-research-pilot.mjs";
import {exportDiscoveryCheckpoint} from "../server/ahaResearchDiscoveryCheckpoint.js";
import {previewOpenFullText,readOpenFullTextBlocks} from "../server/ahaResearchOpenFullText.js";
import {previewTranslationQueue,runTranslationRound,exportTranslationDrafts} from "../server/ahaResearchTranslationQueue.js";
const DOI="10.1186/s12889-024-17973-5",PMCID="PMC10865713";
const CHECKPOINT="52389098a71733d303e4e55899c9a684ada2d35bdc56c8d41583864e0715b461";
const blocked=reason=>({status:"blocked",reason,sourceRequests:0,publicationAllowed:false,verifiedObservations:0});
export async function previewArchivedTranslation({directory,expectedReport,translatorRef,reviewRef,operatorApproved=false}={}){
 if(operatorApproved!==true||!isAbsolute(directory??"")||expectedReport?.status!=="fulltext_ready_for_factual_review"||expectedReport.publicationAllowed!==false||expectedReport.receipt?.doi!==DOI||expectedReport.receipt?.pmcid!==PMCID||!["europe-pmc","ncbi-pmc-oai"].includes(expectedReport.receipt.provider)||!Array.isArray(expectedReport.anchors))return blocked("explicit_archive_report_required");
 try{
  const discoveryContext={...await publicPilotContext(),query:"How do urban green spaces influence heat-related mortality in elderly? A realist synthesis",queryReviewRef:"public-realist-synthesis-targeted-query-v1"};
  const discoveryFilename=join(directory,"targeted-discovery.sqlite");
  const checkpoint=exportDiscoveryCheckpoint({context:discoveryContext,filename:discoveryFilename,editorialApproval:true});
  if(checkpoint.checkpointDigest!==CHECKPOINT||expectedReport.checkpoint?.checkpointDigest!==CHECKPOINT)return blocked("checkpoint_mismatch");
  const candidate=checkpoint.candidates.find(c=>c.doi===DOI);
  if(!candidate)return blocked("target_missing");
  const context={discoveryContext,discoveryFilename,candidateId:candidate.id,reviewRef:"public-pmc10865713-pinned-identity-v2",approvedPmcid:PMCID,provider:expectedReport.receipt.provider,editorialApproval:true};
  const f=previewOpenFullText(context);
  if(f.status!=="awaiting_fulltext_approval")return blocked("archive_approval_mismatch");
  const archiveContext={context,approval:{...f.preview,executionReviewRef:"public-licensed-fulltext-pilot-v1"},filename:join(directory,"fulltext.sqlite")};
  const a=readOpenFullTextBlocks({...archiveContext,editorialApproval:true});
  if(a.status!=="archive_blocks_ready"||JSON.stringify(a.receipt)!==JSON.stringify(expectedReport.receipt)||a.blocks.length!==expectedReport.blockCount||a.omittedParagraphs!==expectedReport.omittedParagraphs||a.coverage!==expectedReport.coverage||JSON.stringify(a.blocks.map(({id,section,sha256})=>({id,section,sha256})))!==JSON.stringify(expectedReport.anchors))return blocked("archive_report_mismatch");
  const input={archiveContext,blockIds:a.blocks.map(b=>b.id),translatorRef,reviewRef,editorialApproval:true};
  const preview=previewTranslationQueue(input);
  if(preview.status!=="awaiting_translation_approval")return blocked("translation_plan_rejected");
  return {status:"awaiting_archived_translation_approval",input,plan:preview.plan,approvalDigest:preview.approvalDigest,sourceRequests:0,publicationAllowed:false,verifiedObservations:0};
 }catch{return blocked("archive_reopen_failed");}
}
export async function runArchivedTranslationRound({archiveOptions,approvalDigest,draftFilename,translateLocal,operatorApproved=false,localAdapterApproved=false,maxBlocks=4}={}){
 if(operatorApproved!==true||localAdapterApproved!==true||!isAbsolute(draftFilename??"")||typeof translateLocal!=="function")return blocked("explicit_local_round_required");
 const readCurrent=async()=>{
  const p=await previewArchivedTranslation(archiveOptions);
  if(p.status!=="awaiting_archived_translation_approval"||p.approvalDigest!==approvalDigest)throw Error("archive_plan_changed");
  return p.input;
 };
 try{
  await readCurrent();
  const result=await runTranslationRound({readCurrent,approvalDigest,filename:draftFilename,translateLocal,operatorApproved,localAdapterApproved,maxBlocks});
  return {...result,sourceRequests:0,publicationAllowed:false};
 }catch{return blocked("archive_plan_changed");}
}
export async function exportArchivedTranslationDrafts({archiveOptions,approvalDigest,draftFilename,operatorApproved=false}={}){
 if(operatorApproved!==true)return blocked("explicit_draft_export_required");
 const p=await previewArchivedTranslation(archiveOptions);
 if(p.status!=="awaiting_archived_translation_approval"||p.approvalDigest!==approvalDigest)return blocked("archive_plan_changed");
 return {...exportTranslationDrafts({input:p.input,approvalDigest,filename:draftFilename,operatorApproved:true}),sourceRequests:0,publicationAllowed:false};
}
