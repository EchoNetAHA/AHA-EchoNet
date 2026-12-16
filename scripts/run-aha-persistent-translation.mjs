// Persistent local workflow, deliberately no download or network client.
import {lstat,readFile,writeFile} from "node:fs/promises";
import {isAbsolute,join} from "node:path";
import {pathToFileURL} from "node:url";
import {previewArchivedTranslation,runArchivedTranslationRound,exportArchivedTranslationDrafts} from "./run-aha-archived-translation-round.mjs";
import {createArgosTranslationAdapter} from "../server/ahaResearchArgosAdapter.js";
const blocked=reason=>({status:"blocked",reason,publicationAllowed:false,sourceRequests:0});
async function privateFile(path,optional=false){
 try{const s=await lstat(path);if(!s.isFile()||(s.mode&0o077)!==0||s.uid!==process.getuid())throw Error("private_file_required");return true;}
 catch(e){if(optional&&e.code==="ENOENT")return false;throw e;}
}
export async function runPersistentTranslation({directory,imageId,action,approvalDigest,operatorApproved=false,maxBlocks=8,adapterFactory=createArgosTranslationAdapter}={}){
 if(operatorApproved!==true||!isAbsolute(directory??"")||typeof process.getuid!=="function"||!/^sha256:[0-9a-f]{64}$/.test(imageId??"")||!["plan","round","export"].includes(action))return blocked("explicit_private_workflow_required");
 try{
  const s=await lstat(directory);
  if(!s.isDirectory()||(s.mode&0o077)!==0||s.uid!==process.getuid())return blocked("private_directory_required");
  const reportPath=join(directory,"verified-report.json"),draftFilename=join(directory,"translation-drafts.sqlite");
  for(const name of ["verified-report.json","targeted-discovery.sqlite","fulltext.sqlite"])await privateFile(join(directory,name));
  for(const suffix of ["","-wal","-shm"])await privateFile(draftFilename+suffix,true);
  const expectedReport=JSON.parse(await readFile(reportPath,"utf8"));
  const archiveOptions={directory,expectedReport,translatorRef:"argos-en-nb-1.9:"+imageId,reviewRef:"persistent-private-translation-v50",operatorApproved:true};
  const p=await previewArchivedTranslation(archiveOptions);
  if(p.status!=="awaiting_archived_translation_approval")return blocked("archive_plan_rejected");
  if(action==="plan")return {status:"awaiting_translation_approval",approvalDigest:p.approvalDigest,total:p.plan.blocks.length,sourceSha256:p.plan.sourceSha256,sourceRequests:0,publicationAllowed:false};
  if(approvalDigest!==p.approvalDigest)return blocked("approval_digest_mismatch");
  if(action==="round"){
   const translateLocal=adapterFactory({imageId,operatorApproved:true});
   return await runArchivedTranslationRound({archiveOptions,approvalDigest,draftFilename,translateLocal,operatorApproved:true,localAdapterApproved:true,maxBlocks});
  }
  const d=await exportArchivedTranslationDrafts({archiveOptions,approvalDigest,draftFilename,operatorApproved:true});
  if(d.status!=="drafts_awaiting_review"||d.completed!==d.total)return blocked("complete_drafts_required");
  const output=join(directory,"drafts-"+d.draftDigest+".json"),bytes=JSON.stringify(d.record,null,2)+"\n";
  try{await writeFile(output,bytes,{mode:0o600,flag:"wx"});}
  catch(e){if(e.code!=="EEXIST")throw e;await privateFile(output);if(await readFile(output,"utf8")!==bytes)return blocked("existing_export_conflict");}
  return {status:"private_drafts_exported",completed:d.completed,total:d.total,draftDigest:d.draftDigest,sourceRequests:0,publicationAllowed:false};
 }catch{return blocked("private_workflow_failed");}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 process.umask(0o077);
 const [action,directory,approvalDigest]=process.argv.slice(2);
 const result=await runPersistentTranslation({action,directory,approvalDigest,imageId:process.env.AHA_ARGOS_IMAGE,operatorApproved:process.env.AHA_PRIVATE_TRANSLATION==="RUN_PRIVATE_TRANSLATION"});
 console.log(JSON.stringify(result));if(result.status==="blocked"||result.status==="review_required")process.exitCode=1;
}
