"use strict";
const {TextDecoder}=require("node:util");
const {createHash}=require("node:crypto");
const {blobHash,readSnapshot}=require("./knowledge-generator-target-preview.cjs");
const observed=require("../data/kunnskapsgenerator/target-observation.v20.json");
const ROOT="https://api.github.com/repos/"+observed.repository;
const folder=observed.files[0].path.split("/").slice(0,-1).join("/");
const sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
const MAX_RESPONSE=1024*1024,MAX_FILE=512*1024;
async function request(path,transport,token){
 const url=ROOT+path,signal=AbortSignal.timeout(15000);
 const headers={Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"};
 if(token)headers.Authorization="Bearer "+token;
 const r=await transport(url,{method:"GET",headers,signal,redirect:"error",credentials:"omit"});
 if(!r||r.status!==200||r.redirected||r.url!==url||!/^application\/json(?:;|$)/i.test(r.headers.get("content-type")||""))throw Error("GitHub read failed");
 if(!r.body||typeof r.body.getReader!=="function")throw Error("Missing GitHub response");
 const reader=r.body.getReader(),chunks=[];let size=0;
 try{while(true){signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;if(!(value instanceof Uint8Array))throw Error("Invalid response bytes");size+=value.byteLength;if(size>MAX_RESPONSE)throw Error("GitHub response too large");chunks.push(Buffer.from(value));}}
 catch(e){try{await reader.cancel();}catch{}throw e;}finally{reader.releaseLock();}
 return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));
}
function fileMeta(f,path){
 if(!f||f.type!=="file"||f.path!==path||!sha(f.sha)||!Number.isSafeInteger(f.size)||f.size<1||f.size>MAX_FILE)throw Error("Invalid target file metadata");
 return {path,blob:f.sha,size:f.size};
}
async function captureTarget({transport=globalThis.fetch,token=""}={}){
 if(typeof transport!=="function"||typeof token!=="string"||token.length>512||/[\r\n]/.test(token))throw Error("Invalid read configuration");
 const get=path=>request(path,transport,token);
 const head=async()=>{const v=await get("/git/ref/heads/main");if(v.ref!=="refs/heads/main"||v.object?.type!=="commit"||!sha(v.object.sha))throw Error("Invalid main reference");return v.object.sha;};
 const commit=await head();
 const listing=await get("/contents/"+folder+"?ref="+commit);
 if(!Array.isArray(listing)||listing.length>100)throw Error("Invalid target listing");
 const expected=new Set(observed.files.map(f=>f.path));
 const canonical=listing.filter(f=>typeof f?.name==="string"&&(/^[0-9]{2}-.+\.json$/.test(f.name)&&!f.name.endsWith("-brief.json")||f.name==="claims.json"));
 if(canonical.length!==expected.size||canonical.some(f=>!expected.has(f.path))||new Set(canonical.map(f=>f.path)).size!==expected.size)throw Error("Target corpus membership changed; reconcile scope");
 const files=[];
 for(const e of observed.files){
  const m=fileMeta(canonical.find(f=>f.path===e.path),e.path);
  const f=await get("/contents/"+e.path+"?ref="+commit),actual=fileMeta(f,e.path);
  if(actual.blob!==m.blob||actual.size!==m.size||f.encoding!=="base64"||typeof f.content!=="string"||f.content.length>MAX_RESPONSE)throw Error("Commit-bound file metadata mismatch");
  const encoded=f.content.replace(/\s/g,""),rawBytes=Buffer.from(encoded,"base64");
  if(rawBytes.toString("base64")!==encoded||rawBytes.length!==m.size)throw Error("Invalid target content encoding");
  const raw=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(rawBytes);
  if(blobHash(raw)!==m.blob)throw Error("Target bytes do not match Git blob");
  files.push({path:m.path,blob:m.blob,raw});
 }
 if(await head()!==commit)throw Error("Target main moved during capture; retry read-only acquisition");
 const snapshot={repository:observed.repository,chapterId:observed.chapterId,commit,files};
 readSnapshot(snapshot);
 const revisions=files.map((f,i)=>({path:f.path,blob:f.blob,previousBlob:observed.files[i].blob,changed:f.blob!==observed.files[i].blob,bytes:Buffer.byteLength(f.raw)}));
 const summary={version:21,mode:"github-read-only-target-capture",repository:observed.repository,commit,previousCommit:observed.commit,files:files.length,bytes:revisions.reduce((n,f)=>n+f.bytes,0),changedFiles:revisions.filter(f=>f.changed).length,revisions,snapshotDigest:createHash("sha256").update(JSON.stringify(snapshot)).digest("hex"),publicationAllowed:false,writeEnabled:false,productionEnabled:false};
 return {snapshot,summary};
}
module.exports={captureTarget,request};
if(require.main===module)captureTarget({token:process.env.GH_TOKEN||""}).then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error("Target capture stopped: "+e.message);process.exitCode=1;});
