"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {createReviewPacket}=require("../scripts/knowledge-generator-review-entry.cjs");
const {planQueue,fetchCandidate,runQueue}=require("../scripts/knowledge-generator-research-queue.cjs");
(async()=>{
 const dir=mkdtempSync(join(tmpdir(),"kg-v23-"));
 try{
 const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\nRFC 2119\n\n\n\n"+(s.id==="rfc8493"?"SHA hash integrity RFC 6234 and RFC 3174":"JSON canonicalization RFC 8259 and RFC 7493"));};
 const acquisition=(id,o)=>acquire(id,{...o,transport});
 const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquisition(s.id)});
 const packet=await createReviewPacket(report,{acquisition}),plan=planQueue(packet);
 assert.equal(plan.candidates.length,5);assert.equal(plan.candidates.at(-1).id,"rfc2119");
 assert.equal(new Set(plan.candidates.slice(0,2).flatMap(c=>c.gapIds)).size,2);
 assert.deepEqual(planQueue(packet),plan);
 let calls=0;
 const fetch=async c=>{calls++;return fetchCandidate(c,{transport:async(url,opts)=>{assert.equal(opts.method,"GET");assert.equal(opts.redirect,"error");return response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic RFC fixture only.");}})};
 const args={packet,filename:join(dir,"queue.sqlite"),acquisition:fetch};
 const a=await runQueue(args);assert.equal(a.retrieved,3);assert.equal(a.deferred,2);assert.equal(calls,3);
 assert.equal(a.publicationAllowed,false);assert.equal(a.modelCalls,0);assert.deepEqual(await runQueue(args),a);assert.equal(calls,3);
 await assert.rejects(()=>fetchCandidate({...plan.candidates[0],url:"https://example.com"}),/Invalid RFC candidate/);
 await assert.rejects(()=>fetchCandidate(plan.candidates[0],{transport:async(url)=>response(url,"wrong document")}),/identity marker/);
 let failCalls=0;
 const bad={...args,filename:join(dir,"failed.sqlite"),acquisition:async()=>{failCalls++;throw Error("synthetic failure")}};
 const b=await runQueue(bad);assert.equal(b.failed,3);assert.equal(failCalls,3);assert.deepEqual(await runQueue(bad),b);assert.equal(failCalls,3);
 const race={...args,filename:join(dir,"race.sqlite")};const old=calls;
 await Promise.all([runQueue(race),runQueue(race)]);assert.equal(calls-old,3);
 console.log("Knowledge generator V23: bounded priorities, real byte validation via mock transport, durable replay and concurrent reservation passed");
 }finally{rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
