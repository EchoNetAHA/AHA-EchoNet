// One bounded offline pass suitable for an operator-controlled scheduler.
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {pathToFileURL} from "node:url";
import {runPersistentCognitiveCycle} from "./cognitive-worker.mjs";
export async function runOfflineCognitiveDiscovery({directory,readSnapshot,now=Date.now()}){
 const deny=()=>{throw Error("legacy_side_effect")};
 const box={console,localStorage:{getItem:deny,setItem:deny},fetch:deny};box.window=box;vm.createContext(box);
 for(const name of ["ahaSemanticRetrieval.js","ahaInsightRelationClassifierV2.js","ahaInsightSaturationV2.js","ahaSemanticProjectionsV2.js","ahaKnowledgeGraphIntelligence.js"])vm.runInContext(await readFile(new URL("../../js/"+name,import.meta.url),"utf8"),box);
 return runPersistentCognitiveCycle({directory,readSnapshot,apis:{retrieval:box.AHASemanticRetrieval,projection:box.AHASemanticProjectionsV2},graphApi:box.AHAKnowledgeGraphIntelligence,now});
}
export function summarizeDiscovery(result){
 const continuation={};for(const row of result.continuation??[])continuation[row.kind]=(continuation[row.kind]??0)+1;
 return {status:result.status,revision:result.revision,added:result.added,pending:result.tasks.length,currentResearch:result.research.length,continuation,modelCalls:0,canonicalWrite:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [directory,snapshotFile]=process.argv.slice(2);
 if(!directory||!snapshotFile||process.argv.length!==4)throw Error("Usage: node run-cognitive-cycle.mjs <private-state-directory> <complete-snapshot.json>");
 const result=await runOfflineCognitiveDiscovery({directory,readSnapshot:async()=>JSON.parse(await readFile(snapshotFile,"utf8"))});
 console.log(JSON.stringify(summarizeDiscovery(result)));
}
