"use strict";
const {createHash}=require("node:crypto");
const {readCompletedResearch}=require("./knowledge-generator-research-continuation.cjs");
const {buildEditorialFindings}=require("./knowledge-generator-editorial-findings.cjs");
const {buildCandidate}=require("./knowledge-generator-dossier-versions.cjs");
const {join}=require("node:path");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
function composeDossier(baseline,findings){
 const {candidateDigest,...candidate}=baseline;
 const {findingsDigest,...report}=findings;
 if(!sha(candidateDigest)||hash(candidate)!==candidateDigest||baseline.version!==27||baseline.modelEligible!==false||baseline.publicationAllowed!==false||baseline.acceptedRevisions!==0||!Array.isArray(baseline.activePremises)||!Array.isArray(baseline.premises)||baseline.premises.some(p=>p.action!=="awaiting-decision"||p.activeChanged!==false))throw Error("Unchanged review-only baseline required");
 if(!sha(findingsDigest)||hash(report)!==findingsDigest||findings.version!==36||findings.mode!=="targeted-editorial-findings"||findings.acceptedNewPremises!==0||findings.publicationAllowed!==false||findings.productionEnabled!==false||!Array.isArray(findings.items)||findings.summary.findings!==findings.items.length||new Set(findings.items.map(i=>i.id)).size!==findings.items.length)throw Error("Bound editorial findings required");
 const sourceVersions=new Map(),groups=baseline.activePremises.map(p=>({premiseId:p.id,baseline:p,proposals:[],decision:"awaiting-independent-factual-review",activeChanged:false}));
 for(const s of baseline.sourceVersions){
  if(sourceVersions.has(s.id)||!sha(s.sha256))throw Error("Baseline source version mismatch");
  sourceVersions.set(s.id,{id:s.id,sha256:s.sha256,baselineSource:true,proposalIds:[]});
 }
 for(const item of findings.items){
  const {itemDigest,...payload}=item;
  const g=groups.find(g=>"kg-v22:"+g.premiseId===item.gapId),e=item.evidence,c=e?.context;
  if(!g||!sha(itemDigest)||hash(payload)!==itemDigest||item.relation!=="qualifies"||item.status!=="assistant-editorial-proposal-awaiting-independent-review"||item.modelEligible!==false||item.publicationAllowed!==false||item.independentSourceCount!==null||!sha(item.sourceSha256)||typeof item.proposedPremise!=="string"||typeof item.limitation!=="string"||!e||!c)throw Error("Invalid bound proposal");
  const {digest:ed,context,...anchor}=e,{digest:cd,...contextBody}=c;
  if(hash(anchor)!==ed||hash(contextBody)!==cd||c.startLine>e.startLine||c.endLine<e.endLine||c.raw.split("\n").slice(e.startLine-c.startLine,e.endLine-c.startLine+1).join("\n")!==e.raw)throw Error("Proposal context binding mismatch");
  let s=sourceVersions.get(item.sourceId);
  if(s&&s.sha256!==item.sourceSha256)throw Error("Conflicting source versions");
  if(!s){s={id:item.sourceId,sha256:item.sourceSha256,baselineSource:false,proposalIds:[]};sourceVersions.set(s.id,s);}
  s.proposalIds.push(item.id);
  g.proposals.push({id:item.id,itemDigest,relation:item.relation,text:item.proposedPremise,limitation:item.limitation,sourceId:item.sourceId,sourceSha256:item.sourceSha256,section:item.section,evidence:item.evidence,currencyStatus:item.currencyStatus,independentSourceCount:null,status:"proposed-not-active",modelEligible:false});
 }
 const sources=[...sourceVersions.values()].sort((a,b)=>a.id.localeCompare(b.id));
 const d={version:39,mode:"revised-dossier-review-candidate",dossierId:baseline.dossierId,question:baseline.question,baselineCandidateDigest:candidateDigest,baselineDigest:baseline.baselineDigest,reviewPacketDigest:baseline.reviewPacketDigest,historyHead:baseline.historyHead,graphDigest:findings.graphDigest,findingsDigest,manifestDigest:findings.manifestDigest,activePremises:baseline.activePremises,groups,sources,summary:{baselinePremises:groups.length,proposedQualifications:findings.items.length,distinctSourceVersions:sources.length,newActivePremises:0,independentlyApprovedPremises:0,unreviewedLexicalExcerpts:findings.remainingExcerptIds.length},remainingExcerptIds:findings.remainingExcerptIds,reviewRequirements:["independent-semantic-review","source-currency-and-errata-review","explicit-premise-decision","separate-model-contract"],acceptedRevisions:0,independentApprovals:0,modelEligible:false,publicationAllowed:false,productionEnabled:false};
 return {...d,dossierDigest:hash(d)};
}
function buildRevisedDossier(directory){
 const p=readCompletedResearch(directory),findings=buildEditorialFindings(directory);
 const baseline=buildCandidate({packet:p.packet,queue:{version:23,mode:"live-rfc-source-inspection",plan:p.plan,selectedJobs:p.plan.maxRequestsPerLedger,retrieved:p.plan.maxRequestsPerLedger,failed:0,reserved:0,deferred:p.plan.candidates.length-p.plan.maxRequestsPerLedger,jobs:p.rows.slice(0,p.plan.maxRequestsPerLedger).map(r=>({id:r.id,priority:r.priority,state:r.state,receipt:r.receipt})),modelCalls:0,independentApprovals:0,publicationAllowed:false,productionEnabled:false},filename:join(directory,"history.sqlite")});
 return composeDossier(baseline,findings);
}
module.exports={composeDossier,buildRevisedDossier};
if(require.main===module){
 try{if(process.argv.length!==3)throw Error("Usage: node scripts/knowledge-generator-revised-dossier.cjs ABSOLUTE_CYCLE_DIRECTORY");console.log(JSON.stringify(buildRevisedDossier(process.argv[2]),null,2));}
 catch(e){console.error("Revised dossier stopped: "+e.message);process.exitCode=1;}
}
