"use strict";
const assert=require("node:assert/strict"),{mkdtempSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path");
const {catalog,acquire}=require("../scripts/knowledge-generator-source-acquisition.cjs");
const {fetchCandidate}=require("../scripts/knowledge-generator-research-queue.cjs");
const {runCoordinatedCycle}=require("../scripts/knowledge-generator-coordinated-cycle.cjs");
const {continueResearch}=require("../scripts/knowledge-generator-research-continuation.cjs");
const {discoverNext,runRecursive}=require("../scripts/knowledge-generator-recursive-discovery.cjs");
const {buildKnowledgeGraph}=require("../scripts/knowledge-generator-knowledge-graph.cjs");
const {analyzeResearch,buildGraphInsightBridge}=require("../scripts/knowledge-generator-graph-analysis.cjs");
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
 const a=await runRecursive({directory,acquisition,maxRequests:0});
 const graph0=buildKnowledgeGraph(directory,acquisition);assert.equal(graph0.summary.retrievedSources,10);assert.equal(graph0.summary.pendingSources,4);assert.equal(a.pending,4);assert.equal(calls.length,8);
 const b=await runRecursive({directory,acquisition});assert.equal(b.retrieved,3);assert.equal(b.pending,1);
 const c=await runRecursive({directory,acquisition});assert.equal(c.retrieved,4);assert.equal(c.pending,0);assert.equal(new Set(calls).size,12);
 const graph=buildKnowledgeGraph(directory,acquisition);assert.equal(graph.summary.retrievedSources,14);assert.equal(graph.summary.pendingSources,0);assert.ok(graph.summary.referenceEdges>0);assert.ok(graph.summary.excerptNodes>0);assert.equal(graph.acceptedPremises,0);assert.deepEqual(buildKnowledgeGraph(directory,acquisition),graph);
 const analysis=analyzeResearch(directory,acquisition),bridge=buildGraphInsightBridge(directory,acquisition);
 assert.equal(analysis.summary.actualSources,14);assert.equal(analysis.summary.openGaps,2);assert.ok(analysis.summary.reviewTasks>0);assert.equal(analysis.independentApprovals,0);assert.deepEqual(analyzeResearch(directory,acquisition),analysis);
 assert.equal(bridge.analysisDigest,analysis.analysisDigest);assert.equal(bridge.approvedInsights,0);assert.equal(bridge.writeEnabled,false);assert.ok(bridge.gaps.every(g=>g.independentSourceCount===null));assert.ok(bridge.reviewItems.every(i=>i.runtimeAllowed===false&&i.trainingAllowed===false));
 const edgeById=new Map(graph.edges.map(e=>[e.id,e]));for(const path of analysis.referencePaths){assert.ok(path.edgeIds.length<=2);assert.equal(path.nodes.length,path.edgeIds.length+1);path.edgeIds.forEach((id,i)=>{const e=edgeById.get(id);assert.equal(e.from,path.nodes[i]);assert.equal(e.to,path.nodes[i+1]);assert.equal(e.kind,"explicit-rfc-reference");});}
 const ids=new Set(graph.nodes.map(n=>n.id));assert.equal(ids.size,graph.nodes.length);assert.ok(graph.edges.every(e=>ids.has(e.from)&&ids.has(e.to)));assert.ok(graph.edges.filter(e=>e.kind==="explicit-rfc-reference").every(e=>e.evidence.lineNumbers.length>0&&e.evidence.sourceSha256));
 const big={...p.candidates[0],depth:2};const long=await fetchCandidate(big,{transport:async url=>response(url,"Request for Comments: "+big.rfcNumber+"\n"+"a".repeat(300*1024))});assert.ok(long.byteCount>256*1024);
 await assert.rejects(()=>fetchCandidate({...big,depth:1},{transport:async url=>response(url,"Request for Comments: "+big.rfcNumber+"\n"+"a".repeat(300*1024))}),/Source too large/);
 await assert.rejects(()=>fetchCandidate(big,{transport:async url=>response(url,"Request for Comments: "+big.rfcNumber+"\n"+"a".repeat(513*1024))}),/Source too large/);
 assert.deepEqual(await runRecursive({directory,acquisition}),c);assert.equal(calls.length,12);assert.equal(c.publicationAllowed,false);
 await assert.rejects(()=>runRecursive({directory,acquisition,maxRequests:4}),/wave limit/);
 console.log("Knowledge generator V33: bounded depth, inherited gap provenance, known-source exclusion and durable replay passed (synthetic)");
 }finally{rmSync(directory,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
