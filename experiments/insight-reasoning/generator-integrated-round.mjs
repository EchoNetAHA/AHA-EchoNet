// One bounded local operating round over the existing generator and cognitive stores.
import {createRequire} from "node:module";
import {createHash} from "node:crypto";
import {mkdir,stat,open,unlink} from "node:fs/promises";
import {isAbsolute,resolve,join} from "node:path";
import {snapshotFromV32} from "./generator-v32-bridge.mjs";
import {readV32LivingResearch} from "./generator-v32-living-research.mjs";
import {runV32ReviewHistory} from "./generator-v32-review-history.mjs";
import {writeOwnerResearchSnapshot} from "./generator-v32-owner-delivery.mjs";
import {recordResearchNetworkHistory} from "./network-history.mjs";
import {validateResearchWorkStatus,validateResearchSnapshot} from "../../js/ahaResearchSnapshotContract.mjs";
import {selectApprovedWork,summarizeWorkControl} from "./work-control.mjs";
import {adaptGeneratorGraphReview} from "../../server/ahaResearchGraphAdapter.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fail=r=>{throw Error(r);};
const seal=(x,k)=>{const {[k]:digest,...body}=x;return digest===hash(body);};
export async function runIntegratedResearchRound({directory,generatorRoot,cycleDirectory,readCurrent,delivery,clock=Date.now,testAcquisition,allowTestReport=false}={}){
 if(![directory,generatorRoot,cycleDirectory].every(p=>typeof p==="string"&&isAbsolute(p))||typeof readCurrent!=="function"||typeof clock!=="function"||testAcquisition!==undefined&&(typeof testAcquisition!=="function"||allowTestReport!==true))fail("integrated_round_configuration");
 if(delivery!==undefined&&(delivery?.deliveryApproved!==true||typeof delivery.file!=="string"||!isAbsolute(delivery.file)))fail("integrated_delivery_approval_required");
 const require=createRequire(import.meta.url);
 const get=name=>require(resolve(generatorRoot,"scripts/knowledge-generator-"+name+".cjs"));
 const {readResearchCheckpoint}=get("coordinated-cycle"),{planQueue}=get("research-queue"),{discoverSources}=get("source-discovery"),{continueResearch}=get("research-continuation"),{runRecursive}=get("recursive-discovery"),{buildKnowledgeGraph}=get("knowledge-graph"),{analyzeResearch,buildGraphInsightBridge}=get("graph-analysis");
 const injected=testAcquisition===undefined?{}:{acquisition:testAcquisition};
 await mkdir(directory,{recursive:true,mode:0o700});const s=await stat(directory);
 if(!s.isDirectory()||(s.mode&0o077)!==0)fail("integrated_private_state_required");
 const lockPath=join(directory,"integrated-research.lock"),lock=await open(lockPath,"wx",0o600);
 try{
  const first=await continueResearch({directory:cycleDirectory,maxRequests:0,...injected});
  const checkpoint=readResearchCheckpoint(cycleDirectory),plan=planQueue(checkpoint.packet),discovery=discoverSources(checkpoint.packet);
  if(first.checkpointDigest!==checkpoint.checkpointDigest||first.planDigest!==plan.planDigest)fail("integrated_checkpoint_changed");
  const local=await readCurrent();
  const context={...local,report:first,plan,discovery,allowTestReport};
  const approvedSnapshot=snapshotFromV32(context);
  // Revalidate both the generator report and caller's current approved inputs.
  // The registry validation function remains supplied by trusted host code.
  const identity=x=>hash([x.approvals,x.agenda,x.routing?.registry,x.routing?.targets,x.routing?.sourceBudget,x.subscriptions,x.conceptBindings,x.scientificPlanning,x.workControl,x.continuation,x.networkHistory]);
  const expected=identity(local);
  const stable=async()=>{
   const next=await readCurrent(),report=await continueResearch({directory:cycleDirectory,maxRequests:0,...injected});
   if(identity(next)!==expected||report.reportDigest!==first.reportDigest)fail("integrated_context_changed");
   return {...next,report,plan,discovery,allowTestReport};
  };
  let graph={status:"waiting_for_complete_first_level"};
  if(first.pending===0&&first.failed===0&&first.reserved===0&&first.retrieved===first.totalCandidates){
   const recursive=await runRecursive({directory:cycleDirectory,maxRequests:0,...injected});
   const g=buildKnowledgeGraph(cycleDirectory,testAcquisition),a=analyzeResearch(cycleDirectory,testAcquisition),b=buildGraphInsightBridge(cycleDirectory,testAcquisition);
   if(!seal(recursive,"reportDigest")||!seal(g,"graphDigest")||!seal(a,"analysisDigest")||!seal(b,"bridgeDigest")||g.firstLevelReportDigest!==first.reportDigest||g.secondLevelPlanDigest!==recursive.plan.planDigest||a.graphDigest!==g.graphDigest||b.graphDigest!==g.graphDigest||b.analysisDigest!==a.analysisDigest||g.acceptedPremises!==0||g.independentApprovals!==0||a.independentApprovals!==0||b.approvedInsights!==0||b.writeEnabled!==false||b.trainingAllowed!==false||b.runtimeAllowed!==false||[g,a,b].some(x=>x.publicationAllowed!==false))fail("integrated_graph_not_current");
   const at=clock();if(!Number.isSafeInteger(at)||at<0||at>8_640_000_000_000_000)fail("integrated_clock_invalid");
   const scientific=adaptGeneratorGraphReview({graph:g,analysis:a,bridge:b,asOf:new Date(at).toISOString().slice(0,10),planning:local.scientificPlanning});
   graph={status:"graph_review_inventory_ready",retrieved:recursive.retrieved,pending:recursive.pending,failed:recursive.failed,reserved:recursive.reserved,sourceNodes:g.summary.sourceNodes,referencePaths:a.summary.referencePaths,openGaps:a.summary.openGaps,reviewItems:b.reviewItems.length,scientificReviewQueue:{unassessed:scientific.queue.unassessed.length,assessed:scientific.queue.assessed.length,conflicted:scientific.queue.conflicted.length,stagedGaps:scientific.stagedGaps},independentApprovals:0,semanticStatus:"not_reviewed"};
   if(scientific.planning){const p=scientific.planning;graph.scientificPlanning={status:p.status,currentAssessments:p.currentAssessments,staleAssessments:p.staleAssessments,staleInvestigations:p.staleInvestigations,selected:p.selected.length,active:p.activeOptionIds.length,spent:p.ledger.spent,reserved:p.ledger.reserved,available:p.ledger.available,executionVerified:false};}
  }
  const history=await runV32ReviewHistory({directory,readCurrent:stable});
  const view=await readV32LivingResearch({directory,readCurrent:stable,subscriptions:local.subscriptions,conceptBindings:local.conceptBindings});
  if(history.head!==view.historyHead)fail("integrated_review_history_changed");
  await stable();
  const policy=local.workControl??{schema:"aha_work_control_v1",acquisitionMode:"ordinary",mappings:[]};
  const approvedWork=selectApprovedWork({...context,policy});
  const workControl=summarizeWorkControl({continuation:local.continuation,history,graph,firstLevel:first,policy,approvedWork});
  let delivered=false,networkHistory;
  const record=local.networkHistory;
  if(record!==undefined&&(record.recordingApproved!==true||typeof record.includeInOwnerSnapshot!=="boolean"))fail("network_history_invalid");
  const observedAt=delivery!==undefined||record!==undefined?clock():null;
  if(record!==undefined){
   const snapshot=validateResearchSnapshot({schema:"aha_research_view_export_v1",exportedAt:observedAt,live:false,publicationAllowed:false,collections:view.collections.map(c=>({concept:c.concept,documents:c.documents,questions:c.research.questions}))});
   networkHistory=await recordResearchNetworkHistory({directory,snapshot,checkpointDigest:first.checkpointDigest,mode:first.mode,recordingApproved:true,readCurrent:async()=>{
    const current=await runV32ReviewHistory({directory,readCurrent:stable});if(current.head!==history.head)fail("integrated_review_history_changed");await stable();
   }});
  }
  if(delivery!==undefined){
   if(first.mode!=="public-read-only-continuation")fail("integrated_test_delivery_forbidden");
   const now=observedAt;if(!Number.isSafeInteger(now)||now<0)fail("integrated_clock_invalid");
   const workStatus=buildResearchWorkStatus({first,graph,workControl,history,approvedSources:approvedSnapshot.documents.length,now});
   await writeOwnerResearchSnapshot({...delivery,directory,readCurrent:stable,subscriptions:local.subscriptions,conceptBindings:local.conceptBindings,now,workStatus,expectedHistoryHead:history.head,...(record?.includeInOwnerSnapshot?{networkHistory}:{})});
   delivered=true;
  }
  return {status:"integrated_round_completed",...(networkHistory?{networkHistory:{observations:networkHistory.observations.length,latest:networkHistory.observations.at(-1)}}:{}),workControl,mode:first.mode,firstLevel:{retrieved:first.retrieved,pending:first.pending,reserved:first.reserved,failed:first.failed},graph,currentReviews:history.currentReviews,queuedResearch:history.plan.unresolvedResearch,collections:view.collections.length,ownerSnapshotWritten:delivered,sourceFreshness:"not_assessed",sourceRequests:0,modelCalls:0,canonicalWrite:false,publicationAllowed:false};
 }finally{try{await lock.close();}finally{await unlink(lockPath);}}
}

export function buildResearchWorkStatus({first,graph,workControl,history,approvedSources,now}){
 return validateResearchWorkStatus({schema:"aha_research_work_view_v1",observedAt:now,mode:first.mode,acquisitionMode:workControl.acquisitionMode,localDiscovery:workControl.localDiscovery,approvedSources,firstLevel:first,continuation:workControl.continuation,work:{...workControl,currentReviews:history.currentReviews,queuedResearch:history.plan.unresolvedResearch},graph,automaticModelCalls:0,publicationAllowed:false},now);
}
