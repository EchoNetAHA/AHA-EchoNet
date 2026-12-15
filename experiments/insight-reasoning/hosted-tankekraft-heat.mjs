import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {pathToFileURL} from "node:url";
import {heatCase} from "./public-heat-case.mjs";
import {discoverWork,emptyWorkRegister,beginWork} from "./tankekraft-work-register.mjs";
import {extractPremiseCandidates,proposePremiseMappings} from "./premise-discovery.mjs";
import {prepareInvestigationCatalog} from "./investigation-catalog.mjs";
import {proposeInsight} from "./catalog-proposal.mjs";
import {parseAuditReply} from "./hosted-answer-audit.mjs";
const MODEL="gpt-4.1-mini-2025-04-14";
const ENDPOINT="https://aha-agent-7a3y.onrender.com/api/aha-agent/chat";
export async function prepareHeatCase(){
 const deny=()=>{throw Error("legacy_side_effect")};
 const box={console,localStorage:{getItem:deny,setItem:deny},fetch:deny};box.window=box;vm.createContext(box);
 for(const name of ["ahaSemanticRetrieval.js","ahaInsightRelationClassifierV2.js","ahaInsightSaturationV2.js","ahaSemanticProjectionsV2.js","ahaKnowledgeGraphIntelligence.js"])vm.runInContext(await readFile(new URL("../../js/"+name,import.meta.url),"utf8"),box);
 const {documents,question,reference}=heatCase,graph={nodes:[],edges:[]},graphApi=box.AHAKnowledgeGraphIntelligence;
 const work=discoverWork({state:emptyWorkRegister(),documents,graph,graphApi,apis:{retrieval:box.AHASemanticRetrieval,projection:box.AHASemanticProjectionsV2},now:1});
 const task=work.state.associations.rows[0];
 if(work.added.associations!==1||!task)throw Error("association_not_discovered");
 const opened=beginWork({state:work.state,id:task.id,documents,graph,graphApi,now:2});
 if(opened.status!=="needs_premise_curation")throw Error("handoff_blocked");
 const context={state:opened.state,task_id:task.id,documents,opened_sources:opened.handoff.sources,question};
 const extracted=extractPremiseCandidates(context);
 const catalog=prepareInvestigationCatalog({...context,curation:reference});
 if(catalog.status!=="ready_for_proposal"||extracted.candidates.length!==2)throw Error("reference_catalog_unavailable");
 return {context,catalog,extracted,association:{score:task.score,threshold:0.22,source_ids:task.refs.map(r=>r.id)}};
}
export async function runHeatCase({fetcher=fetch}={}){
 const prepared=await prepareHeatCase(),trace=[];
 const client={responses:{create:async r=>{
  const stage=r.text.format.name;
  if(trace.length>=2||stage!==["aha_premise_candidates","aha_catalog_proposal"][trace.length])throw Error("request_budget");
  const entry={stage,status:"reserved"};trace.push(entry);
  const message=r.input[0].content+"\nReturn one JSON object matching this schema:\n"+JSON.stringify(r.text.format.schema)+"\nData:\n"+r.input[1].content;
  const res=await fetcher(ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",Origin:"https://paradispartiet.github.io"},body:JSON.stringify({message,ai_state:{},similar_insights:[],memory_context:null,profile:{}}),signal:AbortSignal.timeout(90000),redirect:"error"});
  entry.http=res.status;const body=await res.json();entry.model=body.model;
  if(!res.ok||body.ok!==true||body.model!==MODEL)throw Error("provider_or_model_mismatch");
  entry.status="received";return {status:"completed",output_text:JSON.stringify(parseAuditReply(body.reply))};
 }}};
 try{
  const mappings=await proposePremiseMappings({...prepared.context,client,model:MODEL,publicResearchOptIn:true});
  // Reference arm is independent: never promote or auto-confirm mappings.
  const proposal=await proposeInsight({input:prepared.catalog.input,client,model:MODEL});
  return {id:heatCase.id,association:prepared.association,extracted:prepared.extracted,mappings,reference_basis:prepared.catalog.usable,proposal,trace,model_mappings_auto_approved:0,independent_review:"not_performed",provider_storage_policy_verified:false};
 }catch(e){return {id:heatCase.id,association:prepared.association,status:"experiment_error",error:e.message,trace};}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.env.AHA_PUBLIC_HEAT_RESEARCH_OPT_IN!=="yes")throw Error("explicit_opt_in_required");
 const report=await runHeatCase();console.log("AHA_TANK_E2E_RESULT "+JSON.stringify(report));if(report.status==="experiment_error")process.exitCode=1;
}
