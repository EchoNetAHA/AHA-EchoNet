// One bounded offline pass suitable for an operator-controlled scheduler.
// Input must be an authoritative, complete public-editorial snapshot.
// No provider calls, no network, no automatic installation or activation.
import {readFile} from "node:fs/promises";
import vm from "node:vm";
import {runPersistentCognitiveCycle} from "./cognitive-worker.mjs";
const [directory,snapshotFile]=process.argv.slice(2);
if(!directory||!snapshotFile||process.argv.length!==4)throw Error("Usage: node run-cognitive-cycle.mjs <private-state-directory> <complete-snapshot.json>");
const deny=()=>{throw Error("legacy_side_effect")};
const box={console,localStorage:{getItem:deny,setItem:deny},fetch:deny};box.window=box;vm.createContext(box);
for(const name of ["ahaSemanticRetrieval.js","ahaInsightRelationClassifierV2.js","ahaInsightSaturationV2.js","ahaSemanticProjectionsV2.js","ahaKnowledgeGraphIntelligence.js"])vm.runInContext(await readFile(new URL("../../js/"+name,import.meta.url),"utf8"),box);
const result=await runPersistentCognitiveCycle({directory,readSnapshot:async()=>JSON.parse(await readFile(snapshotFile,"utf8")),apis:{retrieval:box.AHASemanticRetrieval,projection:box.AHASemanticProjectionsV2},graphApi:box.AHAKnowledgeGraphIntelligence,now:Date.now()});
console.log(JSON.stringify({status:result.status,revision:result.revision,added:result.added,pending:result.tasks.length,currentResearch:result.research.length,modelCalls:0,canonicalWrite:false}));
