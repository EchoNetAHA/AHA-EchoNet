"use strict";
const {createHash}=require("node:crypto");
const {TextDecoder}=require("node:util");
const catalog=Object.freeze([
  {
    "id": "rfc8493",
    "url": "https://www.rfc-editor.org/rfc/rfc8493.txt",
    "title": "The BagIt File Packaging Format (V1.0)",
    "revision": "RFC 8493, October 2018",
    "locator": "§1.1, Purpose",
    "anchor": "not designed to be secure against active attacks."
  },
  {
    "id": "rfc8785",
    "url": "https://www.rfc-editor.org/rfc/rfc8785.txt",
    "title": "JSON Canonicalization Scheme (JCS)",
    "revision": "RFC 8785, June 2020",
    "locator": "Abstract",
    "anchor": "by using deterministic property sorting."
  }
].map(Object.freeze));
const MAX_BYTES=256*1024, TIMEOUT_MS=15000;
function inspectText(spec,text){
 if(typeof text!=="string"||!text.length||text.includes("\u0000"))throw Error("Invalid text");
 const normalized=text.replace(/\s+/g," ").trim();
 if(!normalized.includes(spec.title)||!normalized.includes(spec.anchor))throw Error("Source anchor missing");
 return {id:spec.id,url:spec.url,title:spec.title,revision:spec.revision,locator:spec.locator,excerpt:spec.anchor,status:"anchor-observed",truthStatus:"not-reviewed"};
}
async function acquire(id,{transport=globalThis.fetch,includeBytes=false}={}){
 const spec=catalog.find(x=>x.id===id);
 if(!spec||typeof transport!=="function"||typeof includeBytes!=="boolean")throw Error("Unapproved source");
 const signal=AbortSignal.timeout(TIMEOUT_MS);
 const response=await transport(spec.url,{method:"GET",redirect:"error",credentials:"omit",headers:{Accept:"text/plain"},signal});
 if(!response||response.status!==200||response.redirected||response.url!==spec.url)throw Error("Unexpected response");
 const type=response.headers.get("content-type")||"";
 if(!/^text\/plain(?:\s*;|$)/i.test(type))throw Error("Unexpected media type");
 const declared=response.headers.get("content-length");
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>MAX_BYTES))throw Error("Source too large");
 if(!response.body||typeof response.body.getReader!=="function")throw Error("No readable response");
 const reader=response.body.getReader(),chunks=[];let size=0;
 try{
  while(true){signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;
   if(!(value instanceof Uint8Array))throw Error("Invalid response chunk");
   size+=value.byteLength;if(size>MAX_BYTES)throw Error("Source too large");chunks.push(Buffer.from(value));
  }
 }catch(e){try{await reader.cancel();}catch{}throw e;}finally{reader.releaseLock();}
 const bytes=Buffer.concat(chunks),text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
 const evidence=inspectText(spec,text);
 return {...evidence,retrievalMode:"https-fixed-catalog",retrievedAt:new Date().toISOString(),byteCount:size,sha256:createHash("sha256").update(bytes).digest("hex"),hashScope:"decoded-http-response-body-bytes",sourceAuthenticity:"not-established-by-hash",publicationAllowed:false,...(includeBytes?{bytesBase64:bytes.toString("base64")}:{})};
}
module.exports={acquire,inspectText,catalog,MAX_BYTES};
if(require.main===module){if(process.argv.length!==3)throw Error("Usage: node scripts/knowledge-generator-source-acquisition.cjs rfc8493|rfc8785");acquire(process.argv[2]).then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error(e.message);process.exitCode=1;});}
