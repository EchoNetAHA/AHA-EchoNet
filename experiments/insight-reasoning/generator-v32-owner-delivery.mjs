// Explicit owner-bound publication of a private read-only snapshot, not knowledge approval.
import {open,realpath,stat,rename,unlink} from "node:fs/promises";
import {dirname,basename,join,relative,sep,isAbsolute} from "node:path";
import {randomUUID} from "node:crypto";
import {exportV32ResearchSnapshot} from "./generator-v32-research-export.mjs";
export async function writeOwnerResearchSnapshot({file,ownerId,deliveryApproved=false,checkout=process.cwd(),...options}={}){
 if(deliveryApproved!==true||typeof file!=="string"||!isAbsolute(file)||typeof ownerId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ownerId))throw Error("owner_delivery_approval_required");
 const directory=await realpath(dirname(file)),root=await realpath(checkout),rel=relative(root,directory),s=await stat(directory);
 if(!s.isDirectory()||(s.mode&0o077)!==0||!rel||!rel.startsWith(".."+sep)&&rel!=="..")throw Error("owner_delivery_private_directory_required");
 const snapshot=await exportV32ResearchSnapshot({...options,exportApproved:true});
 const data=JSON.stringify({schema:"aha_owner_research_snapshot_v1",ownerId,snapshot});
 if(Buffer.byteLength(data)>2_000_000)throw Error("owner_delivery_size");
 const tmp=join(directory,".research-"+randomUUID()+".tmp"),h=await open(tmp,"wx",0o600);
 try{try{await h.writeFile(data);await h.sync();}finally{await h.close();}await rename(tmp,join(directory,basename(file)));}
 catch(e){await unlink(tmp).catch(()=>{});throw e;}
 return {status:"private_owner_snapshot_written",exportedAt:snapshot.exportedAt,collections:snapshot.collections.length,live:false,publicationAllowed:false};
}
