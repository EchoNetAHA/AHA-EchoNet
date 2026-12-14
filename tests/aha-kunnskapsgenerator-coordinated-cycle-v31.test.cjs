"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path"),{DatabaseSync}=require("node:sqlite"),{createHash}=require("node:crypto");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {fetchCandidate}=require("../scripts/knowledge-generator-research-queue.cjs");
const {blobHash}=require("../scripts/knowledge-generator-target-preview.cjs");
const {runCoordinatedCycle}=require("../scripts/knowledge-generator-coordinated-cycle.cjs");
const observed=require("../data/kunnskapsgenerator/target-observation.v20.json");
(async()=>{
 const directory=mkdtempSync(join(tmpdir(),"kg-v31-"));
 try{
 let originalCalls=0,reviewCalls=0,candidateCalls=0,targetCalls=0;
 const response=(url,body)=>{const r=new Response(body,{headers:{"content-type":"text/plain"}});Object.defineProperty(r,"url",{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+"\n"+s.anchor+"\n"+(s.id==="rfc8493"?"hash security RFC 1321 RFC 3174":"JSON serialization RFC 8259 RFC 7493"));};
 const sourceAcquisition=(id,o)=>{reviewCalls++;return acquire(id,{...o,transport});};
 const sourceReport=async()=>{
 originalCalls++;const report={version:16,mode:"fixed-catalog-live",stage:"source-receipts-ready-for-review",sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
 for(const s of catalog)report.sources.push({id:s.id,status:"done",attempts:1,receipt:await acquire(s.id,{transport})});return report;
 };
 const candidateAcquisition=c=>{candidateCalls++;return fetchCandidate(c,{transport:async url=>response(url,"Request for Comments: "+c.rfcNumber+"\nSynthetic JSON serialization and hash integrity security discussion.\nSynthetic fixture, not actual evidence.")});};
 const snapshot={repository:observed.repository,chapterId:observed.chapterId,commit:"1".repeat(40),files:observed.files.map((f,i)=>{
 const obj={chapter_id:observed.chapterId};
 if(i===6)Object.assign(obj,{schema:"history_go_fagverk_editorial_coverage_supplement_v1",sections:[{id:observed.sectionId,paragraphs:["Existing paragraph."],paragraphClaimIds:[["existing"]]}]});
 if(i===9)Object.assign(obj,{schema:"history_go_fagverk_claim_registry_v1",claims:[],sources:[]});
 const raw=JSON.stringify(obj);return {path:f.path,raw,blob:blobHash(raw)};
 })};
 const targetCapture=async()=>{targetCalls++;return {snapshot,summary:{commit:snapshot.commit,snapshotDigest:createHash("sha256").update(JSON.stringify(snapshot)).digest("hex"),publicationAllowed:false,writeEnabled:false}};};
 const args={directory,testDependencies:{sourceReport,sourceAcquisition,candidateAcquisition,targetCapture}};
 const a=await runCoordinatedCycle({...args,maxStages:3});assert.equal(a.completedStages,3);assert.equal(a.nextStage,"dossier");assert.equal(a.mode,"injected-test");assert.equal(a.newSources,3);
 const b=await runCoordinatedCycle(args);assert.equal(b.completedStages,7);assert.equal(b.status,"awaiting-factual-and-cost-approval");assert.equal(b.quality.evaluationItems,12);assert.equal(b.providerCalls,0);assert.equal(b.publicationAllowed,false);assert.deepEqual(b.checkpoints.slice(0,3),a.checkpoints);
 assert.deepEqual(await runCoordinatedCycle(args),b);assert.deepEqual([originalCalls,reviewCalls,candidateCalls,targetCalls],[1,2,3,1]);
 await assert.rejects(()=>runCoordinatedCycle({directory}),/Cycle mode mismatch/);
 const db=new DatabaseSync(join(directory,"orchestration.sqlite"));db.exec("UPDATE kg_v31_stages SET digest='tampered' WHERE seq=3");db.close();
 await assert.rejects(()=>runCoordinatedCycle(args),/checkpoint integrity mismatch/);
 console.log("Knowledge generator V31: seven-stage orchestration, interruption, replay without repeated acquisition and integrity checks passed (injected sources)");
 }finally{rmSync(directory,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
