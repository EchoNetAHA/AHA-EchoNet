"use strict";
const {createHash}=require("node:crypto");
const {TextDecoder}=require("node:util");
const {readCompletedResearch}=require("./knowledge-generator-research-continuation.cjs");
const {readRecursive}=require("./knowledge-generator-recursive-discovery.cjs");
const {buildKnowledgeGraph}=require("./knowledge-generator-knowledge-graph.cjs");
const {discoverSources}=require("./knowledge-generator-source-discovery.cjs");
const {fetchCandidate}=require("./knowledge-generator-research-queue.cjs");
const manifest=require("../data/kunnskapsgenerator/editorial-findings.v36.json");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const norm=x=>x.replace(/\s+/g," ").trim();
function locateAnchor(text,anchor){
 if(typeof text!=="string"||typeof anchor!=="string"||anchor.length<20||anchor.length>200)throw Error("Invalid editorial anchor");
 const lines=text.split(/\r?\n/),matches=[];
 for(let i=0;i<lines.length;i++){
  if(!lines[i].trim())continue;
  for(let j=i;j<Math.min(i+5,lines.length);j++){
   const raw=lines.slice(i,j+1).join("\n");
   if(norm(raw).includes(anchor)){
    // Keep only minimal line ranges containing the exact whitespace-normalized anchor.
    if(j>i&&norm(lines.slice(i+1,j+1).join("\n")).includes(anchor))break;
    matches.push({startLine:i+1,endLine:j+1,raw,anchor});
    break;
   }
  }
 }
 if(matches.length!==1)throw Error("Editorial anchor missing or ambiguous");
 return matches[0];
}
function validateFinding(f,s,gaps){
 if(!f||!s||s.id!==f.sourceId||s.sha256!==f.sha256||!gaps.some(g=>g.id===f.gapId)||f.relation!=="qualifies"||typeof f.section!=="string"||typeof f.text!=="string"||!f.text.trim()||typeof f.limitation!=="string"||!f.limitation.trim())throw Error("Editorial finding source or scope mismatch: "+f?.id);
 const evidence=locateAnchor(s.text,f.anchor);
 const item={id:"kg-v36:"+f.id,gapId:f.gapId,sourceId:f.sourceId,sourceSha256:s.sha256,url:"https://www.rfc-editor.org/rfc/"+s.id+".txt",section:f.section,relation:f.relation,proposedPremise:f.text,limitation:f.limitation,evidence:{...evidence,digest:hash(evidence)},status:"assistant-editorial-proposal-awaiting-independent-review",currencyStatus:"not-fully-reviewed",independentSourceCount:null,publicationAllowed:false,modelEligible:false};
 return {...item,itemDigest:hash(item)};
}
function buildEditorialFindings(directory){
 const first=readCompletedResearch(directory),second=readRecursive(directory),graph=buildKnowledgeGraph(directory);
 if(first.mode!=="public-read-only-continuation"||first.summary.reportDigest!==second.plan.firstLevelReportDigest||graph.firstLevelReportDigest!==first.summary.reportDigest||graph.secondLevelPlanDigest!==second.plan.planDigest)throw Error("Verified public research required");
 const sources=new Map(first.packet.sources.map(s=>[s.id,s]));
 for(const row of [...first.rows,...second.rows].filter(r=>r.state==="retrieved")){
  const r=row.receipt;
  if(sources.has(r.id))throw Error("Duplicate editorial source");
  sources.set(r.id,{id:r.id,sha256:r.sha256,text:new TextDecoder("utf-8",{fatal:true}).decode(Buffer.from(r.bytesBase64,"base64"))});
 }
 if(manifest.version!==36||manifest.independentReview!==false||new Set(manifest.findings.map(f=>f.id)).size!==manifest.findings.length)throw Error("Invalid editorial manifest");
 const gaps=discoverSources(first.packet).gaps,items=manifest.findings.map(f=>validateFinding(f,sources.get(f.sourceId),gaps));
 const reviewedSourceIds=[...new Set(items.map(i=>i.sourceId))];
 const excerptNodes=graph.nodes.filter(n=>n.kind==="excerpt");
 // Targeted source passages are not blanket review of lexical snippets.
 const result={version:36,mode:"targeted-editorial-findings",graphDigest:graph.graphDigest,manifestDigest:hash(manifest),summary:{findings:items.length,reviewedDocuments:reviewedSourceIds.length,lexicalExcerpts:excerptNodes.length,individuallyReviewedLexicalExcerpts:0,independentlyApprovedPremises:0},items,remainingExcerptIds:excerptNodes.map(n=>n.id),acceptedNewPremises:0,modelCalls:0,publicationAllowed:false,productionEnabled:false};
 return {...result,findingsDigest:hash(result)};
}
module.exports={locateAnchor,validateFinding,buildEditorialFindings};
if(require.main===module){
 try{if(process.argv.length!==3)throw Error("Usage: node scripts/knowledge-generator-editorial-findings.cjs ABSOLUTE_CYCLE_DIRECTORY");console.log(JSON.stringify(buildEditorialFindings(process.argv[2]),null,2));}
 catch(e){console.error("Editorial findings stopped: "+e.message);process.exitCode=1;}
}
