"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path"),{DatabaseSync}=require("node:sqlite");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {fetchCandidate}=require("../scripts/knowledge-generator-research-queue.cjs");
const {runCoordinatedCycle,readResearchCheckpoint}=require("../scripts/knowledge-generator-coordinated-cycle.cjs");
const {continueResearch}=require("../scripts/knowledge-generator-research-continuation.cjs");
(async()=>{
 const directory=mkdtempSync(join(tmpdir(),"kg-v32-"));
 try{
 const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\n"+(s.id==="rfc8493"?"hash security RFC 1321 RFC 3174 RFC 6234 RFC 6920":"JSON serialization RFC 8259 RFC 7493 RFC 3629 RFC 7515"));};
 const sourceAcquisition=(id,o)=>acquire(id,{...o,transport});
 const sourceReport=async()=>{
 const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquire(s.id,{transport})});return report;
 };
 const called=[];
 const acquisition=c=>{called.push(c.id);return fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic JSON serialization and hash integrity security discussion.\nSynthetic fixture, not actual evidence.")});};
 const args={directory,acquisition};
 await runCoordinatedCycle({directory,maxStages:3,testDependencies:{sourceReport,sourceAcquisition,candidateAcquisition:acquisition,targetCapture:async()=>{throw Error("not needed")}}});
 const original=readResearchCheckpoint(directory),ids=original.queue.jobs.map(j=>j.id);
 const a=await continueResearch({...args,maxRequests:0});assert.equal(a.initialRetrieved,3);assert.equal(a.pending,5);assert.equal(called.length,3);
 const b=await continueResearch(args);assert.equal(b.retrieved,6);assert.equal(b.pending,2);assert.equal(b.continuationRetrieved,3);
 assert.deepEqual(b.documents.slice(0,3),a.documents);assert.equal(called.length,6);
 const c=await continueResearch(args);assert.equal(c.retrieved,8);assert.equal(c.pending,0);assert.equal(called.length,8);assert.equal(new Set(called).size,8);
 assert.ok(ids.every(id=>called.filter(x=>x===id).length===1));
 assert.equal(c.acceptedNewPremises,0);assert.equal(c.publicationAllowed,false);assert.ok(c.items.every(i=>i.status==="awaiting-semantic-review"));
 assert.deepEqual(await continueResearch(args),c);assert.equal(called.length,8);
 assert.deepEqual(readResearchCheckpoint(directory),original);
 await assert.rejects(()=>continueResearch({directory}),/mode mismatch/);
 await assert.rejects(()=>continueResearch({...args,maxRequests:4}),/Wave limit/);
 const db=new DatabaseSync(join(directory,"continuation.sqlite"));db.exec("UPDATE kg_v32_jobs SET receipt_digest='tampered' WHERE priority=1");db.close();
 await assert.rejects(()=>continueResearch(args),/receipt digest mismatch/);
 console.log("Knowledge generator V32: checkpoint reuse, bounded waves, complete source coverage, replay and receipt integrity passed (injected sources)");
 }finally{rmSync(directory,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
