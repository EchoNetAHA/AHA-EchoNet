// Hosted compatibility experiment on frozen baseline answers.
// One HTTP request per case; never regenerates baseline, never changes production.
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {auditExistingAnswer} from "./answer-audit.mjs";
import {auditSegmentedAnswer} from "./segment-audit.mjs";
const MODEL="gpt-4.1-mini-2025-04-14";
const endpoint="https://aha-agent-7a3y.onrender.com/api/aha-agent/chat";
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url),"utf8"));
export function parseAuditReply(raw){
 if(typeof raw!=="string"||!raw.trim())throw Error("empty_audit_reply");
 const t=raw.trim();
 // Only allow a complete JSON object, optionally in a single JSON code fence.
 const match=t.match(/^\x60\x60\x60(?:json)?\s*([\s\S]*?)\s*\x60\x60\x60$/u);
 return JSON.parse(match?match[1]:t);
}
export async function runFrozenAnswer({input,answer,fetcher=fetch,segmented=false}){
 const trace=[];
 const client={responses:{create:async request=>{
  if(trace.length)throw Error("audit_request_limit");
  const row={stage:segmented?"segment_audit":"answer_audit",status:"reserved"};trace.push(row);
  const format=request.text.format;
  if(format.name!==(segmented?"aha_segment_audit":"aha_answer_audit"))throw Error("unexpected_audit_stage");
  const message=request.input[0].content+"\n\nSvar bare med ett gyldig JSON-objekt etter denne strukturen. "+(segmented?"Returner hver answer_id nøyaktig én gang. Bruk bare oppgitte utdrags-IDer. Begrunn hver enhet med én kort setning.":"Ikke endre answer_span eller utdrags-IDene.")+"\n"+JSON.stringify(format.schema)+"\n\nKildedata og svar:\n"+request.input[1].content;
  const res=await fetcher(endpoint,{method:"POST",headers:{"Content-Type":"application/json",Origin:"https://paradispartiet.github.io"},body:JSON.stringify({message,ai_state:{},similar_insights:[],memory_context:null,profile:{}}),signal:AbortSignal.timeout(90000),redirect:"error"});
  row.http=res.status;
  const data=await res.json();
  if(!res.ok||data?.ok!==true)throw Error("audit_provider_failed");
  row.model=data.model;row.reply=typeof data.reply==="string"?data.reply.slice(0,24000):null;row.status="received";
  if(data.model!==MODEL)throw Error("audit_model_mismatch");
  return {status:"completed",output_text:JSON.stringify(parseAuditReply(data.reply))};
 }}};
 try{
  const result=await (segmented?auditSegmentedAnswer:auditExistingAnswer)({client,model:MODEL,input,answer});
  return {id:input.id,status:"completed",variant:segmented?"segment-audit-v1":"answer-audit-v1",result,trace};
 }catch(e){return {id:input.id,status:"experiment_error",error:String(e.message).slice(0,160),trace};}
}
export async function main(){
 if(process.env.AHA_HOSTED_RESEARCH_OPT_IN!=="yes")throw Error("explicit_opt_in_required");
 const segmented=process.env.AHA_HOSTED_RESEARCH_BATCH==="segment-audit-six";
 const corpus=await read("./calibration-public.json");
 const archives=await Promise.all([read("./results/hosted-calibration-six.json"),read("./results/hosted-calibration-remaining-ten.json")]);
 // Balanced diagnostic sample, including earlier missed synthesis, bad scope,
 // incorrect numerical claim and a useful negative answer. Not hidden holdout.
 const ids=["P01","P02","P04","P08","P09","P13"];
 const work=ids.map(id=>{
  const input=corpus.find(x=>x.id===id);
  const archive=archives.find(a=>a.rows.some(r=>r.id===id));
  const row=archive?.rows.find(r=>r.id===id);
  if(!input?.public_sources||archive?.model!==MODEL||row?.status!=="completed"||typeof row.result?.baseline!=="string")throw Error("invalid_frozen_case");
  return {input,answer:row.result.baseline,source_run:archive.run_id};
 });
 for(const {input,answer,source_run} of work){
  const outcome=await runFrozenAnswer({input,answer,segmented});
  console.log((segmented?"AHA_SEGMENT_AUDIT_RESULT ":"AHA_ANSWER_AUDIT_RESULT ")+JSON.stringify({...outcome,source_run}));
  if(outcome.status!=="completed")process.exitCode=1;
  // Stop on provider/configuration failures; format failures remain isolated.
  if(outcome.error&&/audit_(provider_failed|model_mismatch|request_limit)/u.test(outcome.error))break;
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
