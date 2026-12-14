// Fixed public editorial source catalog for the first retrieval pilot.
// No user-supplied URLs, redirects, credentials, crawling or HTML execution.
import {createHash} from "node:crypto";
import {mkdir,open,readFile} from "node:fs/promises";
import {join} from "node:path";
const catalog=Object.freeze({
 "epa-adapting-heat":Object.freeze({url:"https://www.epa.gov/heatislands/adapting-heat",publisher:"US Environmental Protection Agency",originGroup:"US EPA",title:"Adapting to Heat"})
});
const MAX_BYTES=512000;
const fail=s=>{throw Error(s)};
export function normalizeSourcePlan(ids,budget){
 if(!Array.isArray(ids)||!ids.length||!Number.isSafeInteger(budget)||budget<1||budget>12||ids.length>budget||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=="string"||!Object.hasOwn(catalog,id)))fail("unapproved_source_plan");
 return [...ids].sort();
}
export function sourcePlanIdentity(ids,budget){return normalizeSourcePlan(ids,budget).map(id=>[id,catalog[id].url]);}
export async function collectPublicSource({id,archiveDirectory,fetcher=globalThis.fetch,networkApproved=false,timeoutMs=20000}={}){
 if(networkApproved!==true)fail("explicit_source_retrieval_approval_required");
 if(!Object.hasOwn(catalog,id)||typeof fetcher!=="function"||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>30000)fail("invalid_source_request");
 const entry=catalog[id];
 const response=await fetcher(entry.url,{method:"GET",redirect:"error",credentials:"omit",headers:{"Accept":"text/html","User-Agent":"AHA-public-editorial-research-pilot/1.0"},signal:AbortSignal.timeout(timeoutMs)});
 if(response.status!==200||response.redirected||response.url&&response.url!==entry.url||response.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="text/html"){
  await response.body?.cancel();fail("source_response_rejected");
 }
 const declared=response.headers.get("content-length");
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>MAX_BYTES)){await response.body?.cancel();fail("source_size_limit");}
 const reader=response.body?.getReader();if(!reader)fail("source_body_missing");
 let size=0;const chunks=[];
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BYTES){await reader.cancel();fail("source_size_limit");}chunks.push(Buffer.from(value));}
 }finally{reader.releaseLock();}
 if(!size)fail("source_body_empty");
 const bytes=Buffer.concat(chunks),sha256=createHash("sha256").update(bytes).digest("hex"),filename=sha256+".source";
 // Archive as inert bytes, never as executable HTML or public web assets.
 await mkdir(archiveDirectory,{recursive:true,mode:0o700});
 const path=join(archiveDirectory,filename);
 try{const file=await open(path,"wx",0o600);try{await file.writeFile(bytes);await file.sync();}finally{await file.close();}}
 catch(e){if(e.code!=="EEXIST")throw e;const old=await readFile(path);if(!old.equals(bytes))fail("source_archive_conflict");}
 return {source_id:id,...entry,sha256,bytes:size,archive_ref:filename,retrieved_at:new Date().toISOString(),content_type:"text/html",status:"raw_source_archived",claim_status:"not_reviewed",publication_allowed:false};
}
