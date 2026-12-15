"use strict";
const assert=require("node:assert/strict");
const {blobHash,readSnapshot}=require("../scripts/knowledge-generator-target-preview.cjs");
const {captureTarget}=require("../scripts/knowledge-generator-target-snapshot.cjs");
const observed=require("../data/kunnskapsgenerator/target-observation.v20.json");
(async()=>{
 const commit="1".repeat(40),folder=observed.files[0].path.split("/").slice(0,-1).join("/");
 const items=observed.files.map((f,i)=>{
 const obj={chapter_id:observed.chapterId};
 if(i<3){delete obj.chapter_id;obj.sections=[{id:["vit1-grunnlag-","vit1-fordypning-","vit1-anvendelse-"][i]+"1",title:"Legacy section",paragraphs:["Existing text"],paragraphClaimIds:[["existing"]],keyPoints:[],keyPointClaimIds:[]}];obj.concepts=[];}
 if(i===6)Object.assign(obj,{schema:"history_go_fagverk_editorial_coverage_supplement_v1",sections:[{id:observed.sectionId,paragraphs:["Kunnskap og øvelse"],paragraphClaimIds:[["existing"]]}]});
 if(i===9)Object.assign(obj,{schema:"history_go_fagverk_claim_registry_v1",claims:[],sources:[]});
 const raw=JSON.stringify(obj)+"\n";
 return {path:f.path,name:f.path.split("/").pop(),type:"file",sha:blobHash(raw),size:Buffer.byteLength(raw),encoding:"base64",content:Buffer.from(raw).toString("base64")};
 });
 function fixture(mode="normal"){
 let calls=0,heads=0;
 const transport=async(url,opts)=>{
 calls++;assert.equal(opts.method,"GET");assert.equal(opts.redirect,"error");assert.equal(opts.credentials,"omit");
 assert.ok(url.startsWith("https://api.github.com/repos/"+observed.repository+"/"));
 let obj;
 if(url.endsWith("/git/ref/heads/main")){heads++;obj={ref:"refs/heads/main",object:{type:"commit",sha:mode==="moved"&&heads===2?"2".repeat(40):commit}};}
 else if(url.endsWith("/contents/"+folder+"?ref="+commit)){obj=items.map(({content,encoding,...m})=>m);if(mode==="extra")obj.push({name:"10-new.json",path:folder+"/10-new.json",type:"file"});}
 else {assert.ok(url.endsWith("?ref="+commit));const f=items.find(i=>url.endsWith("/contents/"+i.path+"?ref="+commit));assert.ok(f);obj={...f};if(mode==="corrupt")obj.content=Buffer.from("bad").toString("base64");if(mode==="metadata")obj.sha="3".repeat(40);}
 const r=new Response(JSON.stringify(obj),{headers:{"content-type":"application/json"},status:mode==="http"?403:200});Object.defineProperty(r,"url",{value:url});return r;
 };
 return {transport,calls:()=>calls};
 }
 const a=fixture(),result=await captureTarget({transport:a.transport});
 assert.equal(a.calls(),13);assert.equal(result.summary.files,10);assert.equal(result.summary.changedFiles,10);assert.equal(result.summary.commit,commit);
 assert.equal(result.summary.bytes,items.reduce((n,f)=>n+f.size,0));assert.equal(result.summary.writeEnabled,false);assert.equal(result.summary.publicationAllowed,false);
 assert.equal(readSnapshot(result.snapshot).files.length,10);assert.deepEqual(await captureTarget({transport:fixture().transport}),result);
 await assert.rejects(()=>captureTarget({transport:fixture("moved").transport}),/main moved/);
 await assert.rejects(()=>captureTarget({transport:fixture("extra").transport}),/membership changed/);
 await assert.rejects(()=>captureTarget({transport:fixture("corrupt").transport}),/encoding|blob/);
 await assert.rejects(()=>captureTarget({transport:fixture("metadata").transport}),/metadata mismatch/);
 await assert.rejects(()=>captureTarget({transport:fixture("http").transport}),/GitHub read failed/);
 console.log("Knowledge generator V21: pinned read-only snapshot, byte integrity, scope and revision guards passed (mock GitHub)");
})().catch(e=>{console.error(e);process.exitCode=1;});
