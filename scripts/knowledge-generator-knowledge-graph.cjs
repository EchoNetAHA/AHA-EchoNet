"use strict";
const {createHash}=require("node:crypto");
const {TextDecoder}=require("node:util");
const {readCompletedResearch}=require("./knowledge-generator-research-continuation.cjs");
const {readRecursive}=require("./knowledge-generator-recursive-discovery.cjs");
const {discoverSources,scanReferences}=require("./knowledge-generator-source-discovery.cjs");
const {fetchCandidate}=require("./knowledge-generator-research-queue.cjs");
const {passages}=require("./knowledge-generator-source-review.cjs");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
function buildKnowledgeGraph(directory,acquisition=fetchCandidate){
 const first=readCompletedResearch(directory,acquisition),second=readRecursive(directory,acquisition);
 if(first.summary.reportDigest!==second.plan.firstLevelReportDigest)throw Error("Research snapshot changed");
 const nodes=new Map(),edges=new Map(),gaps=discoverSources(first.packet).gaps;
 const add=n=>{const previous=nodes.get(n.id);if(previous&&JSON.stringify(previous)!==JSON.stringify(n))throw Error("Graph node identity collision");nodes.set(n.id,n);};
 const link=(from,to,kind,evidence)=>{if(!nodes.has(from)||!nodes.has(to))throw Error("Dangling graph edge");const body={from,to,kind,evidence};edges.set(hash(body),{id:hash(body),...body});};
 const src=id=>"source:"+id,gap=id=>"gap:"+id;
 const originals=first.packet.sources.map(s=>({id:s.id,text:s.text,sha256:s.sha256,byteCount:s.byteCount,depth:0,gapIds:gaps.filter(g=>g.sourceIds.includes(s.id)).map(g=>g.id)}));
 const decode=r=>new TextDecoder("utf-8",{fatal:true}).decode(Buffer.from(r.bytesBase64,"base64"));
 const level1=first.rows.map(row=>({id:row.id,text:decode(row.receipt),sha256:row.receipt.sha256,byteCount:row.receipt.byteCount,depth:1,gapIds:first.plan.candidates.find(c=>c.id===row.id).gapIds}));
 const level2=second.rows.filter(r=>r.state==="retrieved").map(row=>({id:row.id,text:decode(row.receipt),sha256:row.receipt.sha256,byteCount:row.receipt.byteCount,depth:2,gapIds:second.plan.candidates.find(c=>c.id===row.id).gapIds}));
 const retrieved=[...originals,...level1,...level2];
 for(const s of retrieved)add({id:src(s.id),kind:"source",rfcId:s.id,depth:s.depth,status:"retrieved-not-factually-reviewed",sha256:s.sha256,byteCount:s.byteCount});
 for(const r of second.rows.filter(r=>r.state!=="retrieved"))add({id:src(r.id),kind:"source",rfcId:r.id,depth:2,status:r.state,sha256:null,byteCount:0});
 for(const p of first.packet.dossier.premises)add({id:"premise:"+p.id,kind:"premise",text:p.text,limitation:p.limitation,status:"pilot-baseline-not-independently-approved"});
 for(const g of gaps){
  add({id:gap(g.id),kind:"gap",question:g.question,status:"open"});
  const p=first.packet.dossier.premises.find(p=>"kg-v22:"+p.id===g.id);
  if(!p)throw Error("Unknown premise gap");
  link("premise:"+p.id,gap(g.id),"motivates-investigation",null);
  for(const id of p.sourceIds)link("premise:"+p.id,src(id),"baseline-source-attribution-not-independent-approval",null);
 }
 // Scan only depths 0 and 1. All explicit next-level references are represented,
 // including unselected references. Depth 2 originals are not recursively expanded.
 for(const s of [...originals,...level1]){
  for(const ref of scanReferences(s)){
   const id="rfc"+ref.number;
   if(!nodes.has(src(id)))add({id:src(id),kind:"source",rfcId:id,depth:s.depth+1,status:"reference-observed-not-selected",sha256:null,byteCount:0});
   link(src(s.id),src(id),"explicit-rfc-reference",{sourceSha256:s.sha256,lineNumbers:ref.lines,mentionCount:ref.count});
  }
 }
 for(const s of retrieved){
  for(const id of s.gapIds){
   const g=gaps.find(g=>g.id===id);if(!g)throw Error("Unknown research gap");
   link(src(s.id),gap(id),s.depth===0?"baseline-gap-source":"inherited-research-link-not-relevance",null);
   if(s.depth===0)continue;
   for(const e of passages(s.text,g.sourceIds)){
    const eid="excerpt:"+hash({sourceId:s.id,sourceSha256:s.sha256,gapId:id,excerptDigest:e.excerptDigest});
    add({id:eid,kind:"excerpt",sourceId:s.id,sourceSha256:s.sha256,gapId:id,startLine:e.startLine,endLine:e.endLine,quote:e.quote,excerptDigest:e.excerptDigest,status:"lexical-candidate-not-reviewed"});
    link(src(s.id),eid,"contains-exact-excerpt",{sourceSha256:s.sha256,startLine:e.startLine,endLine:e.endLine});
    link(eid,gap(id),"candidate-gap-excerpt-not-support",null);
    for(const word of e.signals){
     const cid="cue:"+word;add({id:cid,kind:"lexical-cue",label:word,status:"not-semantic-concept"});
     link(eid,cid,"contains-lexical-cue",null);
    }
   }
  }
 }
 const ns=[...nodes.values()].sort((a,b)=>a.id.localeCompare(b.id)),es=[...edges.values()].sort((a,b)=>a.id.localeCompare(b.id));
 const count=(kind)=>ns.filter(n=>n.kind===kind).length;
 const summary={nodes:ns.length,edges:es.length,retrievedSources:retrieved.length,sourceNodes:count("source"),pendingSources:ns.filter(n=>n.kind==="source"&&n.status==="pending").length,unselectedReferences:ns.filter(n=>n.kind==="source"&&n.status==="reference-observed-not-selected").length,failedSources:second.rows.filter(r=>r.state==="failed").length,reservedSources:second.rows.filter(r=>r.state==="reserved").length,premiseNodes:count("premise"),gapNodes:count("gap"),excerptNodes:count("excerpt"),lexicalCueNodes:count("lexical-cue"),referenceEdges:es.filter(e=>e.kind==="explicit-rfc-reference").length,sourceBytes:retrieved.reduce((n,s)=>n+s.byteCount,0)};
 const graph={version:34,mode:"read-only-evidence-graph",sourceMode:first.mode,firstLevelReportDigest:first.summary.reportDigest,secondLevelPlanDigest:second.plan.planDigest,summary,nodes:ns,edges:es,acceptedPremises:0,independentApprovals:0,modelCalls:0,publicationAllowed:false,productionEnabled:false};
 return {...graph,graphDigest:hash(graph)};
}
module.exports={buildKnowledgeGraph};
if(require.main===module){
 try{if(process.argv.length!==3)throw Error("Usage: node scripts/knowledge-generator-knowledge-graph.cjs ABSOLUTE_CYCLE_DIRECTORY");console.log(JSON.stringify(buildKnowledgeGraph(process.argv[2]),null,2));}
 catch(e){console.error("Knowledge graph stopped: "+e.message);process.exitCode=1;}
}
