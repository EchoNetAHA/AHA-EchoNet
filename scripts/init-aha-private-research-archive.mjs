// Initialize a single explicitly approved pilot on a durable private filesystem.
import {lstat,realpath,mkdir,chmod,readFile,writeFile} from "node:fs/promises";
import {isAbsolute,join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {runPublicFulltextPilot} from "./run-aha-public-fulltext-pilot.mjs";
import {previewArchivedTranslation} from "./run-aha-archived-translation-round.mjs";
const blocked=(reason,sourceRequests=0)=>({status:"blocked",reason,sourceRequests,publicationAllowed:false,verifiedObservations:0});
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const pinned=new URL("../docs/research-evidence/public-fulltext-success-49639966331.json",import.meta.url);
async function privateNode(path,type){
 const s=await lstat(path);
 if(!(type==="dir"?s.isDirectory():s.isFile())||(s.mode&0o077)!==0||s.uid!==process.getuid())throw Error("private_storage_required");
}
function sameAnchors(report,expected){
 return report?.status==="fulltext_ready_for_factual_review"&&report.publicationAllowed===false&&report.receipt?.doi===expected?.receipt?.doi&&report.receipt?.pmcid===expected?.receipt?.pmcid&&report.receipt?.license===expected?.receipt?.license&&report.receipt?.provider===expected?.receipt?.provider&&report.checkpoint?.checkpointDigest===expected?.checkpoint?.checkpointDigest&&report.blockCount===expected?.blockCount&&report.omittedParagraphs===expected?.omittedParagraphs&&report.coverage===expected?.coverage&&equal(report.anchors,expected?.anchors);
}
// The caller must supply a trusted report. CLI uses only the committed reviewed evidence.
export async function initializePrivateResearchArchive({privateRoot,expectedReport,fetcher,operatorApproved=false}={}){
 if(operatorApproved!==true||typeof process.getuid!=="function"||!isAbsolute(privateRoot??"")||typeof fetcher!=="function"||expectedReport?.receipt?.pmcid!=="PMC10865713"||expectedReport?.receipt?.doi!=="10.1186/s12889-024-17973-5"||expectedReport?.receipt?.provider!=="ncbi-pmc-oai"||expectedReport?.receipt?.license!=="CC-BY-4.0"||!Array.isArray(expectedReport.anchors)||!expectedReport.anchors.length)return blocked("explicit_pinned_archive_initialization_required");
 let sourceRequests=0;
 try{
  await privateNode(privateRoot,"dir");
  if(await realpath(privateRoot)!==resolve(privateRoot))return blocked("canonical_private_root_required");
  const directory=join(privateRoot,"PMC10865713"),reportPath=join(directory,"verified-report.json");
  let created=false;
  try{await mkdir(directory,{mode:0o700});created=true;}catch(e){if(e.code!=="EEXIST")throw e;}
  await privateNode(directory,"dir");
  if(!created){
   // Incomplete or interrupted acquisitions are held; never repeat a source request blindly.
   try{await privateNode(reportPath,"file");}catch{return blocked("existing_archive_requires_reconciliation");}
   for(const n of ["targeted-discovery.sqlite","fulltext.sqlite"])await privateNode(join(directory,n),"file");
   const stored=JSON.parse(await readFile(reportPath,"utf8"));
   if(!sameAnchors(stored,expectedReport))return blocked("existing_archive_identity_mismatch");
   const p=await previewArchivedTranslation({directory,expectedReport:stored,translatorRef:"private-archive-validation",reviewRef:"private-archive-init-v52",operatorApproved:true});
   if(p.status!=="awaiting_archived_translation_approval")return blocked("existing_archive_validation_failed");
   return {status:"existing_private_archive_verified",blockCount:p.plan.blocks.length,sourceSha256:p.plan.sourceSha256,sourceRequests:0,publicationAllowed:false};
  }
  const report=await runPublicFulltextPilot({directory,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,provider:"ncbi-pmc-oai",fetcher:async(url,opts)=>{
   if(sourceRequests!==0)throw Error("source_request_cap");
   sourceRequests++;return fetcher(url,opts);
  }});
  if(!sameAnchors(report,expectedReport))return blocked("source_held_or_anchors_changed",sourceRequests);
  for(const n of ["targeted-discovery.sqlite","fulltext.sqlite"]){await chmod(join(directory,n),0o600);await privateNode(join(directory,n),"file");}
  const p=await previewArchivedTranslation({directory,expectedReport:report,translatorRef:"private-archive-validation",reviewRef:"private-archive-init-v52",operatorApproved:true});
  if(p.status!=="awaiting_archived_translation_approval")return blocked("new_archive_validation_failed",sourceRequests);
  await writeFile(reportPath,JSON.stringify(report,null,2)+"\n",{mode:0o600,flag:"wx"});
  return {status:"private_archive_initialized",blockCount:p.plan.blocks.length,sourceSha256:p.plan.sourceSha256,previousSourceSha256:expectedReport.receipt.sha256,sourceRequests,publicationAllowed:false};
 }catch{return blocked("private_archive_initialization_failed",sourceRequests);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 process.umask(0o077);
 const expectedReport=JSON.parse(await readFile(pinned,"utf8")).report;
 const result=await initializePrivateResearchArchive({privateRoot:process.argv[2],expectedReport,fetcher:globalThis.fetch,operatorApproved:process.argv.length===3&&process.env.AHA_PRIVATE_ARCHIVE==="INITIALIZE_ONE_LICENSED_ARTICLE"});
 console.log(JSON.stringify(result));if(result.status==="blocked")process.exitCode=1;
}
