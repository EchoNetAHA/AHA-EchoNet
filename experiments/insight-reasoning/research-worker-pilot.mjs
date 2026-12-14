// Runnable public pilot for a Node host, not a production daemon.
import {readFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {heatCase} from "./public-heat-case.mjs";
import {emptyResearchAgenda,enqueueResearch,changeResearch} from "./research-agenda.mjs";
import {openResearchJournal,runPreparationRound,runSourceCollectionRound} from "./research-worker-journal.mjs";
const live=process.env.AHA_RESEARCH_SOURCE_PILOT==="yes";
if(!live&&process.env.AHA_RESEARCH_WORKER_DRY_RUN!=="yes")throw Error("explicit_dry_run_required");
if(process.argv.length!==4)throw Error("usage: node research-worker-pilot.mjs journal-directory generator-registry-root");
const directory=resolve(process.argv[2]),root=resolve(process.argv[3]),require=createRequire(import.meta.url);
const registry=JSON.parse(await readFile(resolve(root,"data/kunnskapsgenerator/registry.v1.json"),"utf8"));
const {validateRegistry}=require(resolve(root,"scripts/knowledge-generator-registry.cjs"));
const {context}=await prepareHeatCase();
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce heat exposure for older residents.",bridge:"The sources describe cooling and vulnerability separately.",limitation:"No local health effect is measured.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare local exposure and health outcomes across cooling interventions."};
const a=enqueueResearch({...context,curation:heatCase.reference,proposal,agenda:emptyResearchAgenda(),now:3});
const b=changeResearch({agenda:a.agenda,documents:context.documents,id:a.id,to:"queued",now:4});
const request={agenda:b.agenda,documents:context.documents,id:a.id,targets:[{surface_id:"innsiktsmotor",product:"premisser"}],editorialApproval:true,registry,validateRegistry,...(live?{sourcePlan:["epa-adapting-heat"],sourceBudget:1}:{})};
const journal=await openResearchJournal(directory,{maxAttempts:4});
try{
 const admission=await journal.enqueue(request);
 const report=live?await runSourceCollectionRound(journal,[request],{archiveDirectory:resolve(directory,"raw-sources"),networkApproved:true,maxTasks:1}):await runPreparationRound(journal,[request]);
 console.log(JSON.stringify({mode:live?"public-source-pilot":"public-dry-run",admission,report,journal:await journal.snapshot()}));
 if(live&&report.held)process.exitCode=1;
}finally{await journal.close();}
