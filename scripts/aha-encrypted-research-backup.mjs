// Portable encrypted snapshot of a completed local research archive. No network.
import {createCipheriv,createDecipheriv,createHash,randomBytes} from "node:crypto";
import {DatabaseSync,backup} from "node:sqlite";
import {lstat,realpath,mkdtemp,mkdir,chmod,readFile,writeFile,rm} from "node:fs/promises";
import {isAbsolute,resolve,join,dirname} from "node:path";
import {pathToFileURL} from "node:url";
import {previewArchivedTranslation,exportArchivedTranslationDrafts} from "./run-aha-archived-translation-round.mjs";
const names=["verified-report.json","targeted-discovery.sqlite","fulltext.sqlite","translation-drafts.sqlite"];
const limit=24*1024*1024, magic=Buffer.from("AHA-RESEARCH-BACKUP-V1\n");
const sha=b=>createHash("sha256").update(b).digest("hex");
const blocked=reason=>({status:"blocked",reason,sourceRequests:0,modelCalls:0,publicationAllowed:false});
async function privatePath(path,dir=false){
 if(!isAbsolute(path??"")||await realpath(path)!==resolve(path))throw Error("canonical_path_required");
 const s=await lstat(path);
 if(!(dir?s.isDirectory():s.isFile())||s.uid!==process.getuid()||(s.mode&0o077)!==0||(!dir&&s.size>limit))throw Error("private_path_required");
 return s;
}
async function inspect(directory,imageId){
 for(const n of names)await privatePath(join(directory,n));
 const expectedReport=JSON.parse(await readFile(join(directory,names[0]),"utf8"));
 const archiveOptions={directory,expectedReport,translatorRef:"argos-en-nb-1.9:"+imageId,reviewRef:"persistent-private-translation-v50",operatorApproved:true};
 const p=await previewArchivedTranslation(archiveOptions);
 if(p.status!=="awaiting_archived_translation_approval")throw Error("archive_invalid");
 const d=await exportArchivedTranslationDrafts({archiveOptions,approvalDigest:p.approvalDigest,draftFilename:join(directory,names[3]),operatorApproved:true});
 if(d.status!=="drafts_awaiting_review"||!d.completed||d.completed!==d.total||d.total!==p.plan.blocks.length)throw Error("complete_drafts_required");
 return {sourceSha256:p.plan.sourceSha256,approvalDigest:p.approvalDigest,draftDigest:d.draftDigest,blockCount:d.total};
}
export async function encryptedResearchBackup({action,directory,backupFile,keyHex,imageId,operatorApproved=false}={}){
 if(operatorApproved!==true||typeof process.getuid!=="function"||!["save","restore"].includes(action)||!isAbsolute(directory??"")||!isAbsolute(backupFile??"")||! /^[a-f0-9]{64}$/.test(keyHex??"")||! /^sha256:[a-f0-9]{64}$/.test(imageId??""))return blocked("explicit_encrypted_backup_required");
 const key=Buffer.from(keyHex,"hex");
 let tmp=null,created=false;
 try{
  await privatePath(dirname(backupFile),true);
  if(action==="save"){
   await privatePath(directory,true);
   const expected=await inspect(directory,imageId);
   tmp=await mkdtemp(join(dirname(backupFile),".aha-snapshot-"));await chmod(tmp,0o700);
   await writeFile(join(tmp,names[0]),await readFile(join(directory,names[0])),{mode:0o600,flag:"wx"});
   for(const name of names.slice(1)){
    const db=new DatabaseSync(join(directory,name),{readOnly:true});
    try{await backup(db,join(tmp,name));}finally{db.close();}
    await chmod(join(tmp,name),0o600);
   }
   const actual=await inspect(tmp,imageId);
   if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error("snapshot_changed");
   let total=0;const files=[];
   for(const name of names){await privatePath(join(tmp,name));const bytes=await readFile(join(tmp,name));total+=bytes.length;if(total>limit)throw Error("snapshot_size");files.push({name,sha256:sha(bytes),data:bytes.toString("base64")});}
   const plain=Buffer.from(JSON.stringify({schema:"aha_private_research_backup_v1",imageId,...actual,files}));
   if(plain.length>limit)throw Error("snapshot_size");
   const iv=randomBytes(12),cipher=createCipheriv("aes-256-gcm",key,iv);cipher.setAAD(magic);
   const encrypted=Buffer.concat([cipher.update(plain),cipher.final()]);
   plain.fill(0);
   const out=Buffer.concat([magic,iv,cipher.getAuthTag(),encrypted]);
   if(out.length>limit)throw Error("snapshot_size");
   await writeFile(backupFile,out,{mode:0o600,flag:"wx"});
   return {status:"encrypted_backup_saved",backupSha256:sha(out),...actual,sourceRequests:0,modelCalls:0,publicationAllowed:false};
  }
  await privatePath(backupFile);await privatePath(dirname(directory),true);
  const out=await readFile(backupFile);if(out.length<magic.length+29||!out.subarray(0,magic.length).equals(magic))throw Error("backup_format");
  const iv=out.subarray(magic.length,magic.length+12),tag=out.subarray(magic.length+12,magic.length+28);
  const decipher=createDecipheriv("aes-256-gcm",key,iv);decipher.setAAD(magic);decipher.setAuthTag(tag);
  const plain=Buffer.concat([decipher.update(out.subarray(magic.length+28)),decipher.final()]);
  let payload;try{payload=JSON.parse(plain.toString("utf8"));}finally{plain.fill(0);}
  if(payload.schema!=="aha_private_research_backup_v1"||payload.imageId!==imageId||!Array.isArray(payload.files)||payload.files.length!==names.length||payload.files.some((f,i)=>f.name!==names[i]||typeof f.data!=="string"))throw Error("backup_manifest");
  await mkdir(directory,{mode:0o700});created=true;
  let total=0;
  for(const f of payload.files){const bytes=Buffer.from(f.data,"base64");total+=bytes.length;if(total>limit||sha(bytes)!==f.sha256)throw Error("backup_integrity");await writeFile(join(directory,f.name),bytes,{mode:0o600,flag:"wx"});}
  const actual=await inspect(directory,imageId);
  for(const [k,v] of Object.entries(actual))if(payload[k]!==v)throw Error("restored_archive_mismatch");
  created=false;
  return {status:"encrypted_backup_restored",backupSha256:sha(out),...actual,sourceRequests:0,modelCalls:0,publicationAllowed:false};
 }catch{return blocked("encrypted_backup_failed");}
 finally{key.fill(0);if(tmp)await rm(tmp,{recursive:true,force:true});if(created)await rm(directory,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 process.umask(0o077);
 const [action,directory,backupFile]=process.argv.slice(2);
 const result=await encryptedResearchBackup({action,directory,backupFile,keyHex:process.env.AHA_RESEARCH_BACKUP_KEY,imageId:process.env.AHA_ARGOS_IMAGE,operatorApproved:process.argv.length===5&&process.env.AHA_PRIVATE_BACKUP==="RUN_ENCRYPTED_BACKUP"});
 console.log(JSON.stringify(result));if(result.status==="blocked")process.exitCode=1;
}
