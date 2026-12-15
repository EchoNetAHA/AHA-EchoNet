"use strict";
const assert=require("node:assert/strict"),{createHash}=require("node:crypto");
const {acquire,catalog,MAX_BYTES}=require("../scripts/knowledge-generator-source-acquisition.cjs");
(async()=>{
let n=0;const ok=x=>{assert.ok(x);n++;},reject=async(f,re)=>{await assert.rejects(f,re);n++;};
const s=catalog[0],text=s.title+"\n"+s.anchor,bytes=Buffer.from(text);
const mock=(body=text,overrides={})=>async(url,opts)=>{
 assert.equal(url,s.url);assert.equal(opts.redirect,"error");assert.equal(opts.credentials,"omit");
 const r=new Response(body,{status:200,headers:{"content-type":"text/plain"}});
 Object.defineProperty(r,"url",{value:s.url,configurable:true});
 for(const [k,v] of Object.entries(overrides))Object.defineProperty(r,k,{value:v});
 return r;
};
const r=await acquire(s.id,{transport:mock()});ok(r.sha256===createHash("sha256").update(bytes).digest("hex"));ok(r.byteCount===bytes.length);ok(r.excerpt===s.anchor);ok(r.publicationAllowed===false&&r.truthStatus==="not-reviewed");
await reject(()=>acquire("https://localhost",{transport:mock()}),/Unapproved/);
await reject(()=>acquire(s.id,{transport:mock(text,{url:"https://example.org"})}),/Unexpected response/);
await reject(()=>acquire(s.id,{transport:mock(text,{redirected:true})}),/Unexpected response/);
await reject(()=>acquire(s.id,{transport:mock(text,{status:404})}),/Unexpected response/);
await reject(()=>acquire(s.id,{transport:mock(text,{headers:new Headers({"content-type":"text/html"})})}),/media type/);
await reject(()=>acquire(s.id,{transport:mock(text,{headers:new Headers({"content-type":"text/plain","content-length":String(MAX_BYTES+1)})})}),/too large/);
await reject(()=>acquire(s.id,{transport:mock("x".repeat(MAX_BYTES+1))}),/too large/);
await reject(()=>acquire(s.id,{transport:mock("unrelated text")}),/anchor missing/);
await reject(()=>acquire(s.id,{transport:mock(Buffer.from([255,255]))}),/encoded data|encoding/i);
console.log("Knowledge generator V12: "+n+" source acquisition checks passed");
})().catch(e=>{console.error(e);process.exitCode=1;});
