// Explicit local export; no endpoint, network, or storage of private archive.
import {validateResearchSnapshot} from "../../js/ahaResearchSnapshotContract.mjs";
import {readV32LivingResearch} from "./generator-v32-living-research.mjs";
export async function exportV32ResearchSnapshot({directory,readCurrent,subscriptions,conceptBindings,exportApproved=false,now=Date.now(),workStatus,networkHistory,expectedHistoryHead}={}){
 if(exportApproved!==true)throw Error("explicit_research_export_approval_required");
 const view=await readV32LivingResearch({directory,readCurrent,subscriptions,conceptBindings});
 if(workStatus!==undefined&&(expectedHistoryHead===undefined||view.historyHead!==expectedHistoryHead))throw Error("research_export_history_changed");
 const snapshot=validateResearchSnapshot({schema:"aha_research_view_export_v1",exportedAt:now,live:false,publicationAllowed:false,...(workStatus===undefined?{}:{workStatus}),...(networkHistory===undefined?{}:{networkHistory}),collections:view.collections.map(c=>({concept:c.concept,documents:c.documents,questions:c.research.questions}))});
 if(Buffer.byteLength(JSON.stringify(snapshot),'utf8')>2_000_000)throw Error('research_export_size');
 return snapshot;
}
