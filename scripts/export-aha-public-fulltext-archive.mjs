// Explicit local backup of a completed public pilot. No public upload or network.
import {DatabaseSync,backup} from "node:sqlite";
import {mkdtemp,chmod,rm,writeFile} from "node:fs/promises";
import {isAbsolute,join} from "node:path";
import {runPublicFulltextPilot} from "./run-aha-public-fulltext-pilot.mjs";
export async function exportPublicFulltextArchive({sourceDirectory,privateParent,expectedReport,operatorApproved=false}={}){
 if(operatorApproved!==true||!isAbsolute(sourceDirectory??"")||!isAbsolute(privateParent??"")||expectedReport?.status!=="fulltext_ready_for_factual_review"||expectedReport.publicationAllowed!==false||!Array.isArray(expectedReport.anchors)||!expectedReport.anchors.length)throw Error("explicit_archive_export_required");
 const destination=await mkdtemp(join(privateParent,"aha-fulltext-"));
 try{
  await chmod(destination,0o700);
  for(const name of ["targeted-discovery.sqlite","fulltext.sqlite"]){
   const db=new DatabaseSync(join(sourceDirectory,name),{readOnly:true});
   try{await backup(db,join(destination,name));}finally{db.close();}
   await chmod(join(destination,name),0o600);
  }
  const replay=await runPublicFulltextPilot({directory:destination,approved:true,restoreVerifiedPilot:true,usePinnedPmcid:true,provider:expectedReport.receipt?.provider,fetcher:async()=>{throw Error("export_network_forbidden");}});
  if(replay.status!==expectedReport.status||replay.sourceRequests!==0||replay.publicationAllowed!==false||JSON.stringify(replay.receipt)!==JSON.stringify(expectedReport.receipt)||JSON.stringify(replay.anchors)!==JSON.stringify(expectedReport.anchors)||replay.omittedParagraphs!==expectedReport.omittedParagraphs||replay.checkpoint.checkpointDigest!==expectedReport.checkpoint?.checkpointDigest)throw Error("archive_export_verification_failed");
  await writeFile(join(destination,"verified-report.json"),JSON.stringify(replay,null,2)+"\n",{mode:0o600,flag:"wx"});
  return {status:"private_archive_exported",directory:destination,sourceRequests:0,blockCount:replay.blockCount,sha256:replay.receipt.sha256,publicationAllowed:false};
 }catch(e){await rm(destination,{recursive:true,force:true});throw e;}
}
