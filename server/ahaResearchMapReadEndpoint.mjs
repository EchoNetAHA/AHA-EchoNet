// Disabled without explicit operator and private file configuration.
// Node 20-compatible: the request handler never opens research SQLite files.
import {open} from "node:fs/promises";
import {isAbsolute} from "node:path";
import {parseResearchMapExport} from "../experiments/insight-reasoning/research-map-export-contract.mjs";
import {createAhaSimulationVerifier} from "./ahaBildefabrikkenAuth.mjs";
export function createPrivateResearchReadHandler({filename,publicKey,operatorId,fetchImpl=globalThis.fetch,parseExport,kind="research_map"}={}){
 let verify=null;
 try{if(isAbsolute(filename??"")&&typeof parseExport==="function")verify=createAhaSimulationVerifier({publicKey,operatorId,fetchImpl});}catch{}
 return async(req,res)=>{
  res.set("Cache-Control","private, no-store");res.set("X-Content-Type-Options","nosniff");
  if(!verify)return res.status(503).json({error:kind+"_not_configured"});
  const token=/^Bearer ([^\s]+)$/.exec(req.headers.authorization??"")?.[1];
  if(!await verify(token))return res.status(401).json({error:"unauthorized"});
  let file;
  try{
   file=await open(filename,"r");
   const info=await file.stat();if(!info.isFile()||info.size>2000000)throw Error("invalid_file");
   const buffer=Buffer.alloc(2000001);let offset=0;
   while(offset<buffer.length){const {bytesRead}=await file.read(buffer,offset,buffer.length-offset,offset);if(!bytesRead)break;offset+=bytesRead;}
   if(offset>2000000||offset!==info.size)throw Error("invalid_size");
   const map=parseExport(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(buffer.subarray(0,offset))));
   return res.status(200).json(map);
  }catch{return res.status(503).json({error:kind+"_unavailable"});}
  finally{await file?.close().catch(()=>{});}
 };
}

export function createResearchMapReadHandler(options){return createPrivateResearchReadHandler({...options,parseExport:parseResearchMapExport,kind:"research_map"});}
