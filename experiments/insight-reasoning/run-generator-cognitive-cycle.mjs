// Scheduled, cost-free bridge for an already acquired public Generator report.
// Only trusted local checkouts and operator-approved source hashes are allowed.
// Never reads or writes the general cognitive checkpoint.
import {readFile} from "node:fs/promises";
import {join,resolve} from "node:path";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {snapshotFromGeneratorReport} from "./generator-receipt-snapshot.mjs";
import {runOfflineCognitiveDiscovery,summarizeDiscovery} from "./run-cognitive-cycle.mjs";
export async function runGeneratorCognitiveCycle({directory,reportFile,approvalFile,generatorRoot,now=Date.now(),allowTestReport=false}){
 const require=createRequire(import.meta.url);
 const {catalog}=require(resolve(generatorRoot,"scripts/knowledge-generator-source-acquisition.cjs"));
 const {validReceipt}=require(resolve(generatorRoot,"scripts/knowledge-generator-cycle.cjs"));
 return runOfflineCognitiveDiscovery({directory:join(directory,"generator-v16"),now,readSnapshot:async()=>{
  const report=JSON.parse(await readFile(reportFile,"utf8")),approvedHashes=JSON.parse(await readFile(approvalFile,"utf8"));
  return snapshotFromGeneratorReport({report,catalog,validateReceipt:validReceipt,approvedHashes,allowTestReport});
 }});
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [directory,reportFile,approvalFile,generatorRoot]=process.argv.slice(2);
 if(!directory||!reportFile||!approvalFile||!generatorRoot||process.argv.length!==6)throw Error("Usage: node run-generator-cognitive-cycle.mjs <private-state-root> <report.json> <approved-hashes.json> <trusted-generator-checkout>");
 console.log(JSON.stringify(summarizeDiscovery(await runGeneratorCognitiveCycle({directory,reportFile,approvalFile,generatorRoot}))));
}
