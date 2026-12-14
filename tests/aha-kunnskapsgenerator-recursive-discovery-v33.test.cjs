"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {fetchCandidate}=require("../scripts/knowledge-generator-research-queue.cjs");
const {runCoordinatedCycle}=require("../scripts/knowledge-generator-coordinated-cycle.cjs");
const {continueResearch}=require("../scripts/knowledge-generator-research-continuation.cjs");
const {discoverNext,runRecursive}=require("../scripts/knowledge-generator-recursive-discovery.cjs");
(async()=>{
 const directory=mkdtempSync(join(tmpdir(),"kg-v33-"));
 try{
 const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\n"+(s.id==="rfc8493"?"hash security RFC 1321 RFC 3174 RFC 6234 RFC 6920":"JSON serialization RFC 8259 RFC 7493 RFC 3629 RFC 7515"));};
 const sourceAcquisition=(id,o)=>acquire(id,{...o,transport});
 const sourceReport=async()=>{
 const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquire(s.id,{transport})});return report;
 };
 const calls=[];
 const acquisition=c=>{calls.push(c.id);return fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic hash integrity JSON reference RFC 8493 RFC 8259 RFC 6151 RFC 9998 RFC 9999 RFC 9000.\nSynthetic only.")});};
 await runCoordinatedCycle({directory,maxStages:3,testDependencies:{sourceReport,sourceAcquisition,candidateAcquisition:acquisition,targetCapture:async()=>{throw Error("not needed")}}});
 await continueResearch({directory,acquisition});
 assert.throws(()=>discoverNext(directory,acquisition),/Complete first-level/);
 await continueResearch({directory,acquisition});
 const p=discoverNext(directory,acquisition);
 assert.equal(p.depth,2);assert.equal(p.discoveredCandidates,4);assert.ok(p.knownLinks>0);assert.ok(p.candidates.every(c=>c.parents.length===8&&!p.knownSources.includes(c.id)));
 const a=await runRecursive({directory,acquisition,maxRequests:0});assert.equal(a.pending,4);assert.equal(calls.length,8);
 const b=await runRecursive({directory,acquisition});assert.equal(b.retrieved,3);assert.equal(b.pending,1);
 const c=await runRecursive({directory,acquisition});assert.equal(c.retrieved,4);assert.equal(c.pending,0);assert.equal(new Set(calls).size,12);
 assert.deepEqual(await runRecursive({directory,acquisition}),c);assert.equal(calls.length,12);assert.equal(c.publicationAllowed,false);
 await assert.rejects(()=>runRecursive({directory,acquisition,maxRequests:4}),/wave limit/);
 console.log("Knowledge generator V33: bounded depth, inherited gap provenance, known-source exclusion and durable replay passed (synthetic)");
 }finally{rmSync(directory,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
