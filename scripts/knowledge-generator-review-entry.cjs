"use strict";
const {createHash}=require("node:crypto");
const {TextDecoder}=require("node:util");
const {isAbsolute}=require("node:path");
const {openSync,fstatSync,readFileSync,closeSync}=require("node:fs");
const {acquire,catalog,inspectText,MAX_BYTES}=require("./knowledge-generator-source-acquisition.cjs");
const {prepare,prepareRequest,runRehearsal}=require("./knowledge-generator-model-rehearsal.cjs");
const dossier=require("../data/kunnskapsgenerator/model-dossier.v13.json");
const digest=x=>createHash("sha256").update(x).digest("hex");
const MAX_JSON=4*1024*1024;
function verifiedSource(spec,receipt,base64){
 if(typeof base64!=="string"||base64.length>Math.ceil(MAX_BYTES/3)*4)throw Error("Invalid review bytes");
 const raw=Buffer.from(base64,"base64");
 if(raw.toString("base64")!==base64||raw.length!==receipt.byteCount||digest(raw)!==receipt.sha256)throw Error("Source bytes do not match V16 receipt: "+spec.id);
 const text=new TextDecoder("utf-8",{fatal:true}).decode(raw);
 inspectText(spec,text);
 return {id:spec.id,sha256:receipt.sha256,byteCount:raw.length,bytesBase64:base64,text};
}
function packetFrom(report,sources){
 const p=prepare(report);
 if(!Array.isArray(sources)||sources.length!==catalog.length)throw Error("Two original texts required");
 const verified=catalog.map(spec=>{
  const entries=sources.filter(x=>x&&x.id===spec.id);
  if(entries.length!==1)throw Error("Missing or duplicate review source");
  const entry=entries[0],receipt=p.evidence.find(x=>x.id===spec.id);
  const v=verifiedSource(spec,receipt,entry.bytesBase64);
  if(Object.hasOwn(entry,"text")&&entry.text!==v.text)throw Error("Review display text mismatch");
  return v;
 });
 const reviewPacketDigest=digest(JSON.stringify({evidenceDigest:p.evidenceDigest,dossierDigest:p.dossierDigest,sources:verified.map(x=>({id:x.id,sha256:x.sha256,byteCount:x.byteCount}))}));
 return {version:18,stage:"awaiting-human-factual-and-cost-review",reviewPacketDigest,evidenceDigest:p.evidenceDigest,dossierDigest:p.dossierDigest,report,dossier,sources:verified,publicationAllowed:false,productionEnabled:false};
}
async function createReviewPacket(report,{acquisition=acquire}={}){
 const p=prepare(report),sources=[];
 for(const spec of catalog){
  const r=await acquisition(spec.id,{includeBytes:true});
  const receipt=p.evidence.find(x=>x.id===spec.id);
  if(!r||r.id!==spec.id||r.url!==spec.url||r.sha256!==receipt.sha256||r.byteCount!==receipt.byteCount)throw Error("Source changed since V16: "+spec.id);
  sources.push(verifiedSource(spec,receipt,r.bytesBase64));
 }
 return packetFrom(report,sources);
}
function validatePacket(packet){
 if(!packet||packet.version!==18||packet.stage!=="awaiting-human-factual-and-cost-review"||packet.publicationAllowed!==false||packet.productionEnabled!==false)throw Error("Invalid review packet");
 const p=packetFrom(packet.report,packet.sources);
 if(packet.reviewPacketDigest!==p.reviewPacketDigest||packet.evidenceDigest!==p.evidenceDigest||packet.dossierDigest!==p.dossierDigest||JSON.stringify(packet.dossier)!==JSON.stringify(p.dossier))throw Error("Review packet binding mismatch");
 return p;
}
function approvedConfig(packet,approval){
 const p=validatePacket(packet);
 if(!approval||approval.reviewPacketDigest!==p.reviewPacketDigest||approval.fullTextReview!=="reviewed-against-premises")throw Error("Full text review attestation required");
 const config={enabled:true,mode:"explicit-single-call",model:approval.model,budgetId:approval.budgetId,maxOutputTokens:2400};
 prepareRequest(p.report,config,approval);
 return {p,config};
}
async function executeApproved({packet,approval,filename,enabled,clientFactory}){
 if(enabled!==true||typeof filename!=="string"||!isAbsolute(filename)||typeof clientFactory!=="function")throw Error("Explicit paid execution and absolute persistent ledger path required");
 const {p,config}=approvedConfig(packet,approval);
 const client=clientFactory();
 return runRehearsal({filename,report:p.report,config,approval,client});
}
function readJson(path){
 const fd=openSync(path,"r");
 try{const stat=fstatSync(fd);if(!stat.isFile()||stat.size<1||stat.size>MAX_JSON)throw Error("Invalid JSON file size");return JSON.parse(readFileSync(fd,"utf8"));}finally{closeSync(fd);}
}
async function cli(args,env=process.env){
 if(args.length===2&&args[0]==="prepare")return createReviewPacket(readJson(args[1]));
 if(args.length===4&&args[0]==="check"){
  const {p,config}=approvedConfig(readJson(args[1]),readJson(args[2]));
  if(args[3]!=="--no-call")throw Error("Use check with --no-call");
  return {version:18,stage:"approval-shape-validated-no-call",reviewPacketDigest:p.reviewPacketDigest,model:config.model,budgetId:config.budgetId,modelCalls:0,publicationAllowed:false};
 }
 if(args.length===5&&args[0]==="execute"&&args[4]==="--execute-paid-once"){
  if(env.AHA_KG_ENABLE_PAID_MODEL!=="1"||typeof env.OPENAI_API_KEY!=="string"||!env.OPENAI_API_KEY.trim())throw Error("Paid model execution is not enabled");
  return executeApproved({packet:readJson(args[1]),approval:readJson(args[2]),filename:args[3],enabled:true,clientFactory:()=>{
   const {OpenAI}=require("openai");
   const client=new OpenAI({apiKey:env.OPENAI_API_KEY,baseURL:"https://api.openai.com/v1",maxRetries:0,timeout:30000});
   if(typeof client.responses?.create!=="function")throw Error("Responses client unavailable");
   return client;
  }});
 }
 throw Error("Usage: prepare REPORT | check PACKET APPROVAL --no-call | execute PACKET APPROVAL ABSOLUTE_LEDGER --execute-paid-once");
}
module.exports={createReviewPacket,validatePacket,approvedConfig,executeApproved,cli};
if(require.main===module)cli(process.argv.slice(2)).then(x=>console.log(JSON.stringify(x,null,2))).catch(()=>{console.error("Knowledge generator V18 stopped. Check input, approval and ledger; never retry an ambiguous paid call automatically.");process.exitCode=1;});
