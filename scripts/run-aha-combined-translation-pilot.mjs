// Explicit one-article pilot; private temporary original and draft journals only.
import {mkdir,writeFile,readFile,chmod} from "node:fs/promises";
import {isAbsolute,join} from "node:path";
import {pathToFileURL} from "node:url";
import {runPublicFulltextPilot} from "./run-aha-public-fulltext-pilot.mjs";
import {exportPublicFulltextArchive} from "./export-aha-public-fulltext-archive.mjs";
import {previewArchivedTranslation,runArchivedTranslationRound,exportArchivedTranslationDrafts} from "./run-aha-archived-translation-round.mjs";
import {createArgosTranslationAdapter} from "../server/ahaResearchArgosAdapter.js";
const evidenceUrl=new URL("../docs/research-evidence/public-fulltext-success-49639966331.json",import.meta.url);
export async function runCombinedTranslationPilot({directory,imageId,fetcher,approved=false}={}){
 if(approved!==true||!isAbsolute(directory??"")||typeof fetcher!=="function")throw Error("explicit_combined_pilot_required");
 const translateLocal=createArgosTranslationAdapter({imageId,operatorApproved:true});
 await mkdir(directory,{recursive:true,mode:0o700});await chmod(directory,0o700);
 const expected=JSON.parse(await readFile(evidenceUrl,"utf8")).report;
 const opts={directory:join(directory,"source"),approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,provider:"ncbi-pmc-oai"};
 let sourceRequests=0,localCalls=0;
 const report=await runPublicFulltextPilot({...opts,fetcher:async(url,options)=>{if(++sourceRequests!==1)throw Error("source_request_cap");return fetcher(url,options);}});
 if(report.status!=="fulltext_ready_for_factual_review"||report.receipt?.doi!==expected.receipt.doi||report.receipt?.pmcid!==expected.receipt.pmcid||report.receipt?.license!==expected.receipt.license||report.blockCount!==79||report.omittedParagraphs!==expected.omittedParagraphs||report.coverage!==expected.coverage||JSON.stringify(report.anchors)!==JSON.stringify(expected.anchors))throw Error("reviewed_source_anchors_changed");
 const backup=await exportPublicFulltextArchive({sourceDirectory:opts.directory,privateParent:directory,expectedReport:report,operatorApproved:true});
 if(backup.status!=="private_archive_exported"||backup.sourceRequests!==0)throw Error("archive_backup_failed");
 const archiveOptions={directory:backup.directory,expectedReport:report,translatorRef:"argos-en-nb-1.9:"+imageId,reviewRef:"public-pmc10865713-combined-pilot-v48",operatorApproved:true};
 const p=await previewArchivedTranslation(archiveOptions);
 if(p.status!=="awaiting_archived_translation_approval"||p.plan.blocks.length!==79)throw Error("translation_plan_failed");
 const args={archiveOptions,approvalDigest:p.approvalDigest,draftFilename:join(backup.directory,"translation-drafts.sqlite"),operatorApproved:true,localAdapterApproved:true,maxBlocks:8,translateLocal:async b=>{localCalls++;return translateLocal(b);}};
 let rounds=0,last;
 for(let i=0;i<10;i++){
  last=await runArchivedTranslationRound(args);rounds++;
  console.log(JSON.stringify({round:rounds,status:last.status,processed:last.processed??0,completed:last.completed??null,total:79,localCalls,sourceRequests,publicationAllowed:false}));
  if(last.status==="drafts_ready")break;
  if(last.status!=="pending"||!last.processed)throw Error("translation_round_held");
 }
 if(last?.status!=="drafts_ready")throw Error("translation_incomplete");
 const beforeReplay=localCalls,replay=await runArchivedTranslationRound(args);
 if(replay.status!=="drafts_ready"||replay.processed!==0||localCalls!==beforeReplay)throw Error("translation_replay_not_idempotent");
 const draft=await exportArchivedTranslationDrafts(args);
 if(draft.status!=="drafts_awaiting_review"||draft.completed!==79||draft.total!==79||draft.publicationAllowed!==false)throw Error("draft_export_incomplete");
 await writeFile(join(backup.directory,"private-translation-drafts.json"),JSON.stringify(draft.record),{mode:0o600,flag:"wx"});
 const summary={schema:"aha_combined_local_translation_pilot_v1",status:"all_drafts_awaiting_language_review",doi:report.receipt.doi,pmcid:report.receipt.pmcid,license:report.receipt.license,originalSha256:report.receipt.sha256,originalByteCount:report.receipt.byteCount,previousOriginalSha256:expected.receipt.sha256,sourceAnchorsMatch:true,blockCount:79,omittedParagraphs:report.omittedParagraphs,coverage:report.coverage,sourceRequests,archiveReplayRequests:0,rounds,localModelCalls:localCalls,replayModelCalls:0,paidModelCalls:0,modelImageId:imageId,draftDigest:draft.draftDigest,translatedDrafts:79,languageReviewed:false,verifiedObservations:0,publicationAllowed:false,rawArchiveUploaded:false,draftsUploaded:false,permanentPrivateStorage:false};
 await writeFile(join(directory,"combined-summary.json"),JSON.stringify(summary,null,2)+"\n",{mode:0o600,flag:"wx"});
 return summary;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.env.AHA_COMBINED_TRANSLATION_PILOT!=="RUN_ONE_ARCHIVED_ARTICLE"||process.argv.length!==3)throw Error("explicit_pilot_approval_required");
 try{console.log(JSON.stringify(await runCombinedTranslationPilot({directory:process.argv[2],imageId:process.env.AHA_ARGOS_IMAGE,fetcher:globalThis.fetch,approved:true})));}
 catch(e){const safe=["explicit_combined_pilot_required","reviewed_source_anchors_changed","archive_backup_failed","translation_plan_failed","translation_round_held","translation_incomplete","translation_replay_not_idempotent","draft_export_incomplete"];console.log(JSON.stringify({status:"held",reason:safe.includes(e.message)?e.message:"combined_pilot_failed",publicationAllowed:false}));process.exitCode=1;}
}
