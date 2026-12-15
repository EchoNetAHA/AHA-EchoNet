// Single public-development pilot, no private user context or paid model calls.
// Uses actual cognitive queue, portfolio, discovery, cycle, scheduler and export.
import {readFile,mkdir} from "node:fs/promises";
import {createRequire} from "node:module";
import {isAbsolute,join} from "node:path";
import {pathToFileURL} from "node:url";
import {DatabaseSync} from "node:sqlite";
import {exportDiscoveryCheckpoint} from "../server/ahaResearchDiscoveryCheckpoint.js";
import {prepareHeatCase} from "../experiments/insight-reasoning/hosted-tankekraft-heat.mjs";
import {heatCase} from "../experiments/insight-reasoning/public-heat-case.mjs";
import {emptyResearchAgenda,enqueueResearch,changeResearch} from "../experiments/insight-reasoning/research-agenda.mjs";
import {previewCognitiveResearchQueue,planCognitiveResearchPortfolio} from "../server/ahaResearchCognitiveHandoff.js";
import {previewResearchSourceDiscovery} from "../server/ahaResearchSourceDiscovery.js";
import {previewResearchCycle} from "../server/ahaResearchCycleRunner.js";
import {previewResearchSchedule,tickResearchSchedule,exportResearchOperation} from "../server/ahaResearchSchedule.js";
const require=createRequire(import.meta.url);
const {validateRegistry}=require("../scripts/knowledge-generator-registry.cjs");
const query="urban heat vegetation cooling older adults exposure";
const fail=reason=>{throw Error(reason);};
export async function publicPilotContext(){
 const registry=JSON.parse(await readFile(new URL("../data/kunnskapsgenerator/registry.v1.json",import.meta.url),"utf8"));
 const c={...(await prepareHeatCase()).context,curation:heatCase.reference,proposal:{stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce older residents' exposure.",bridge:"The two sources describe cooling and vulnerability.",limitation:"No measured local health outcome.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare exposure and health outcomes for different cooling measures."}};
 const a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 if(a.status!=="registered")fail("agenda_not_registered");
 const b=changeResearch({agenda:a.agenda,documents:c.documents,id:a.id,to:"queued",now:4});
 if(b.status!=="updated")fail("agenda_not_queued");
 const q={agenda:b.agenda,documents:c.documents,registry,validateRegistry,selections:[{id:a.id,targets:[{surface_id:"innsiktsmotor",product:"premisser"}],sourceBudget:4}],asOf:"2026-12-15",editorialApproval:true};
 const initial=previewCognitiveResearchQueue(q);
 if(initial.status!=="awaiting_resource_assessment")fail("queue_not_ready");
 const {gapId,requestDigest}=initial.bindings[0],refs={gapId,requestDigest};
 // Explicit pilot planning estimates, not measured monetary cost or science.
 const resources={cost:1,time:1,effort:1},units={cost:"request-budget-units",time:"estimated-minutes",effort:"planning-points"};
 const c2={...q,assessments:[{...refs,consequence:3,knowledgeValue:3,sourceReadiness:2,resources,evidenceRef:"public-heat-pilot-estimate",reviewerRef:"public-pilot-configuration"}],investigations:[{id:"public-heat-crossref",covers:[refs],resources,evidenceRef:"public-heat-pilot-option",reviewerRef:"public-pilot-configuration"}],budgets:resources,units};
 const p=planCognitiveResearchPortfolio(c2);
 if(p.status!=="awaiting_execution_review"||p.portfolio.plan.selected.length!==1)fail("portfolio_not_ready");
 return {context:c2,researchId:p.bindings[0].researchId,optionId:p.portfolio.plan.selected[0].id,query,limit:4,queryReviewRef:"public-heat-pilot-fixed-query-v1",publicQueryApproved:true};
}
export async function runPublicResearchPilot({directory,fetcher,now=Date.now(),approved=false}={}){
 if(approved!==true||!isAbsolute(directory??"")||typeof fetcher!=="function")fail("explicit_pilot_approval_required");
 await mkdir(directory,{recursive:true,mode:0o700});
 const d=previewResearchSourceDiscovery(await publicPilotContext());
 if(d.status!=="awaiting_discovery_approval")fail("discovery_not_ready");
 const discoveryFilename=join(directory,"discovery.sqlite"),cycleFilename=join(directory,"cycle.sqlite"),filename=join(directory,"schedule.sqlite");
 const plan={jobs:[{kind:"discovery",approvalDigest:d.preview.approvalDigest,executionReviewRef:"public-heat-pilot-one-request",filename:discoveryFilename}],maxRequests:1,reviewRef:"public-heat-pilot-budget-v1",editorialApproval:true};
 const p=previewResearchCycle(plan);
 if(p.status!=="awaiting_cycle_approval")fail("cycle_not_ready");
 const schedule={cycleFilename,plan,cycleApprovalDigest:p.approvalDigest,intervalMinutes:30,maxJobs:1,reviewRef:"public-heat-pilot-schedule-v1",editorialApproval:true};
 const s=previewResearchSchedule(schedule);
 if(s.status!=="awaiting_schedule_approval")fail("schedule_not_ready");
 let calls=0;
 const args={filename,schedule,approvalDigest:s.approvalDigest,operatorApproved:true,networkApproved:true,now,readCurrent:async()=>publicPilotContext(),fetcher:async(url,opts)=>{
  if(++calls>1)fail("pilot_request_cap");
  return fetcher(url,opts);
 }};
 const result=await tickResearchSchedule(args),operation=exportResearchOperation(args);
 if(result.status!=="finished"||operation.schema!=="aha_research_operation_v1")return {status:"pilot_not_completed",scheduleStatus:result.status,sourceRequests:calls,modelCalls:0,publicationAllowed:false,operation:operation.schema?operation:null};
 const db=new DatabaseSync(discoveryFilename,{readOnly:true});
 try{
  const row=db.prepare("SELECT state,result FROM aha_discovery_v1 WHERE digest=?").get(d.preview.approvalDigest);
  if(row?.state!=="completed")fail("metadata_not_archived");
  const candidates=JSON.parse(row.result);
  const checkpoint=exportDiscoveryCheckpoint({context:await publicPilotContext(),filename:discoveryFilename,editorialApproval:true});
  if(checkpoint.schema!=="aha_discovery_checkpoint_v1")fail("checkpoint_unavailable");
  if(!Array.isArray(candidates)||candidates.length>4)fail("metadata_invalid");
  return {status:candidates.length?"metadata_candidates_ready":"no_candidates_returned",sourceRequests:calls,modelCalls:0,publicationAllowed:false,verifiedObservations:0,resolvedGaps:0,candidateCount:candidates.length,candidateDois:candidates.map(c=>c.doi),checkpoint,operation};
 }finally{db.close();}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.env.AHA_PUBLIC_RESEARCH_PILOT!=="RUN_ONE_PUBLIC_CROSSREF_REQUEST"||process.argv.length!==3)fail("explicit_pilot_approval_required");
 try{
  const r=await runPublicResearchPilot({directory:process.argv[2],fetcher:globalThis.fetch,approved:true});
  console.log(JSON.stringify(r));
  if(r.status!=="metadata_candidates_ready")process.exitCode=1;
 }catch{console.log(JSON.stringify({status:"pilot_failed",publicationAllowed:false}));process.exitCode=1;}
}
