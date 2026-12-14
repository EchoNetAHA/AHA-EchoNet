"use strict";
const {createHash}=require("node:crypto");
const {buildKnowledgeGraph}=require("./knowledge-generator-knowledge-graph.cjs");
const {fetchCandidate}=require("./knowledge-generator-research-queue.cjs");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const cmp=(a,b)=>a.localeCompare(b);
function analyzeResearch(directory,acquisition=fetchCandidate){
 const graph=buildKnowledgeGraph(directory,acquisition),nodes=new Map(graph.nodes.map(n=>[n.id,n]));
 const refs=graph.edges.filter(e=>e.kind==="explicit-rfc-reference"),out=new Map(),incoming=new Map();
 for(const e of refs){
  if(!out.has(e.from))out.set(e.from,[]);
  if(!incoming.has(e.to))incoming.set(e.to,[]);
  out.get(e.from).push(e);incoming.get(e.to).push(e);
 }
 for(const list of out.values())list.sort((a,b)=>cmp(a.to,b.to));
 const retrieved=n=>n?.kind==="source"&&n.status==="retrieved-not-factually-reviewed";
 const gaps=graph.nodes.filter(n=>n.kind==="gap"),paths=[],profiles=[],tasks=[];
 // BFS preserves a shortest actual directed reference path, never a semantic entailment.
 for(const g of gaps){
  const roots=graph.edges.filter(e=>e.to===g.id&&e.kind==="baseline-gap-source").map(e=>e.from).sort(cmp);
  const visited=new Map(),queue=[];
  for(const root of roots){visited.set(root,{nodes:[root],edgeIds:[]});queue.push(root);}
  for(let i=0;i<queue.length;i++){
   const u=queue[i],p=visited.get(u);if(p.edgeIds.length>=2)continue;
   for(const e of out.get(u)||[]){
    if(visited.has(e.to))continue;
    visited.set(e.to,{nodes:[...p.nodes,e.to],edgeIds:[...p.edgeIds,e.id]});queue.push(e.to);
   }
  }
  const sources=[...visited].map(([id,p])=>({sourceId:id,status:nodes.get(id).status,depth:p.edgeIds.length,path:p}));
  const excerpts=graph.nodes.filter(n=>n.kind==="excerpt"&&"gap:"+n.gapId===g.id);
  const excerptSources=[...new Set(excerpts.map(n=>"source:"+n.sourceId))].sort(cmp);
  const cueCounts=new Map();
  const excerptIds=new Set(excerpts.map(e=>e.id));
  for(const e of graph.edges.filter(e=>e.kind==="contains-lexical-cue"&&excerptIds.has(e.from))){
   if(!cueCounts.has(e.to))cueCounts.set(e.to,new Set());
   cueCounts.get(e.to).add(nodes.get(e.from).sourceId);
  }
  const lexicalCues=[...cueCounts].map(([id,s])=>({id,label:nodes.get(id).label,distinctDocuments:s.size,sourceIds:[...s].sort(cmp)})).sort((a,b)=>b.distinctDocuments-a.distinctDocuments||cmp(a.id,b.id));
  for(const s of sources)if(s.depth>0)paths.push({gapId:g.id,sourceId:s.sourceId,relation:"explicit-reference-path-not-evidence-of-support",...s.path});
  profiles.push({gapId:g.id,question:g.question,rootSourceIds:roots,reachableDocuments:sources.filter(s=>retrieved(nodes.get(s.sourceId))).length,reachableUnretrieved:sources.filter(s=>!retrieved(nodes.get(s.sourceId))).length,excerptCount:excerpts.length,excerptSourceIds:excerptSources,lexicalCues,independentSourceCount:null,semanticReview:"not-performed",status:"open"});
  for(const id of excerptSources){
   const source=nodes.get(id),es=excerpts.filter(n=>"source:"+n.sourceId===id);
   const related=visited.get(id)||null;
   const task={kind:"review-source-excerpts",gapId:g.id,sourceId:id,sourceSha256:source.sha256,excerptIds:es.map(e=>e.id),referencePath:related,question:"Vurder om utdragene støtter, avgrenser, motsier eller er irrelevante for premisset. Kontroller kildeaktualitet og begrensninger.",prioritySignals:{excerptCount:es.length,gapReachability:related!==null},status:"proposed-review",productionAllowed:false};
   tasks.push({...task,id:"kg-v35:"+hash(task)});
  }
 }
 const sourceProfiles=graph.nodes.filter(n=>n.kind==="source").map(n=>{
  const linked=profiles.filter(p=>paths.some(x=>x.gapId===p.gapId&&x.sourceId===n.id)||p.rootSourceIds.includes(n.id)).map(p=>p.gapId);
  return {sourceId:n.id,status:n.status,depth:n.depth,referenceIn:(incoming.get(n.id)||[]).length,referenceOut:(out.get(n.id)||[]).length,reachableGapIds:linked,sha256:n.sha256,documentIndependence:"not-established"};
 });
 const frontier=sourceProfiles.filter(s=>["pending","reference-observed-not-selected"].includes(s.status)).sort((a,b)=>Number(b.status==="pending")-Number(a.status==="pending")||b.reachableGapIds.length-a.reachableGapIds.length||b.referenceIn-a.referenceIn||cmp(a.sourceId,b.sourceId));
 const prioritized=tasks.sort((a,b)=>Number(b.prioritySignals.gapReachability)-Number(a.prioritySignals.gapReachability)||b.prioritySignals.excerptCount-a.prioritySignals.excerptCount||cmp(a.id,b.id));
 const result={version:35,mode:"read-only-graph-analysis",graphDigest:graph.graphDigest,sourceMode:graph.sourceMode,summary:{openGaps:profiles.length,referencePaths:paths.length,sourceProfiles:sourceProfiles.length,reviewTasks:tasks.length,frontier:frontier.length,actualSources:graph.summary.retrievedSources,excerptNodes:graph.summary.excerptNodes},gapProfiles:profiles,referencePaths:paths,sourceProfiles,reviewTasks:prioritized,frontier,ranking:"lexical-coverage-and-reference-count-only-not-factual-confidence",independentApprovals:0,modelCalls:0,publicationAllowed:false,productionEnabled:false};
 return {...result,analysisDigest:hash(result)};
}
function buildGraphInsightBridge(directory,acquisition=fetchCandidate){
 const a=analyzeResearch(directory,acquisition);
 const items=a.reviewTasks.map(t=>({id:t.id,kind:"public-research-review",question:t.question,gapId:t.gapId,sourceIds:[t.sourceId.slice(7)],sourceSha256:t.sourceSha256,excerptIds:t.excerptIds,referencePath:t.referencePath,status:"proposed-review",productionAllowed:false,runtimeAllowed:false,trainingAllowed:false}));
 const bridge={version:35,mode:"editorial-qa-only",gapOrigin:"knowledge-generator-graph-analysis-not-live-insight",graphDigest:a.graphDigest,analysisDigest:a.analysisDigest,sourceMode:a.sourceMode,gaps:a.gapProfiles.map(g=>({id:g.gapId,kind:"source-relevance-and-independence-unestablished",question:g.question,documentCount:g.reachableDocuments,independentSourceCount:null,status:"proposed-review",productionAllowed:false})),reviewItems:items,researchFrontier:a.frontier.slice(0,12),approvedInsights:0,productionJobs:0,writeEnabled:false,runtimeAllowed:false,trainingAllowed:false,publicationAllowed:false};
 return {...bridge,bridgeDigest:hash(bridge)};
}
module.exports={analyzeResearch,buildGraphInsightBridge};
if(require.main===module){
 try{if(process.argv.length!==3)throw Error("Usage: node scripts/knowledge-generator-graph-analysis.cjs ABSOLUTE_CYCLE_DIRECTORY");const directory=process.argv[2];const analysis=analyzeResearch(directory),bridge=buildGraphInsightBridge(directory);if(bridge.analysisDigest!==analysis.analysisDigest)throw Error("Graph changed during analysis");console.log(JSON.stringify({analysis,bridge},null,2));}
 catch(e){console.error("Graph analysis stopped: "+e.message);process.exitCode=1;}
}
