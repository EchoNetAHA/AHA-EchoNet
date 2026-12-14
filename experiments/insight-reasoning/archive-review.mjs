// Offline adapter from archived, actual hosted runs to the existing blinded rubric.
// Machine status and human answer disposition are deliberately separate.
import {readFile,writeFile} from "node:fs/promises";
import {randomBytes} from "node:crypto";
import {pathToFileURL} from "node:url";
import {blindPack} from "./blind.mjs";

export function prepareArchivedReview(report,corpus,secret){
 if(!report||!Number.isInteger(report.run_id)||!Array.isArray(report.rows)||!report.rows.length||
    typeof report.revision!=="string"||!report.model)throw Error("invalid_archive");
 if(!Array.isArray(corpus)||new Set(corpus.map(c=>c.id)).size!==corpus.length)throw Error("invalid_corpus");
 const ids=new Set(report.rows.map(r=>r.id));
 if(ids.size!==report.rows.length)throw Error("duplicate_archived_case");
 const selected=corpus.filter(c=>ids.has(c.id));
 if(selected.length!==ids.size||selected.some(c=>c.public_sources!==true))throw Error("missing_public_case");
 const normalized=report.rows.map(row=>{
  if(row.status!=="completed"||!row.result)return {id:row.id,status:"experiment_error"};
  const chats=(row.trace??[]).filter(t=>t.route==="/chat");
  if(!chats.length||chats.some(t=>t.model!==report.model||t.status!=="received"))throw Error("unconfirmed_model_identity");
  return {...row.result,id:row.id};
 });
 const {sheet,key,errors}=blindPack(normalized,selected,secret);
 // The reviewer must classify what the ANSWER actually says, not what the engine
 // called it. No model identifier, verdict, internal review or arm key is shown.
 return {sheet:sheet.map(c=>({...c,instructions:"Vurder faktisk svarinnhold. Merk abstained=true når svaret faglig avviser den foreslåtte slutningen, uavhengig av om det er formulert som en negativ påstand. Tom blokkering er ikke en nyttig begrunnet avvisning. Vurder bare det utdragene dokumenterer; ikke anta at utdragene gjengir hele originalen."})),
  coordinator:{key,errors,run_id:report.run_id,revision:report.revision,model:report.model,scope:report.scope,
   machine_status:normalized.map(r=>({id:r.id,status:r.status}))}};
}
export async function main(args=process.argv.slice(2)){
 if(args.length!==4||new Set(args).size!==4)throw Error("usage: node archive-review.mjs report.json corpus.json reviewer.json coordinator.json");
 const [archivePath,corpusPath,sheetPath,keyPath]=args;
 const read=async p=>JSON.parse(await readFile(p,"utf8"));
 const {sheet,coordinator}=prepareArchivedReview(await read(archivePath),await read(corpusPath),randomBytes(32).toString("hex"));
 const write=async(p,data)=>writeFile(p,JSON.stringify(data,null,2)+"\n",{flag:"wx",mode:0o600});
 await write(keyPath,coordinator);await write(sheetPath,sheet);
 console.log("Separate reviewer and coordinator files created. No provider calls.");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
