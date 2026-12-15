// Explicitly opted-in hosted compatibility experiment. Four curated public
// development cases; one request per case; no automatic retry or production changes.
import {readFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {proposeInsight,prepareCatalog} from "./catalog-proposal.mjs";
import {parseAuditReply} from "./hosted-answer-audit.mjs";
const MODEL="gpt-4.1-mini-2025-04-14";
const endpoint="https://aha-agent-7a3y.onrender.com/api/aha-agent/chat";
export async function runCatalogCase(input,{fetcher=fetch,researchContext}={}){
 const trace=[];
 const client={responses:{create:async request=>{
  if(trace.length)throw Error("catalog_request_limit");
  const row={stage:"catalog_proposal",status:"reserved"};trace.push(row);
  if(request.text.format.name!=="aha_catalog_proposal")throw Error("unexpected_catalog_stage");
  const message=request.input[0].content+"\n\nSvar med ett gyldig JSON-objekt etter denne strukturen:\n"+JSON.stringify(request.text.format.schema)+"\n\nKildedata:\n"+request.input[1].content;
  const res=await fetcher(endpoint,{method:"POST",headers:{"Content-Type":"application/json",Origin:"https://paradispartiet.github.io"},body:JSON.stringify({message,ai_state:{},similar_insights:[],memory_context:null,profile:{}}),signal:AbortSignal.timeout(90000),redirect:"error"});
  row.http=res.status;
  const data=await res.json();
  if(!res.ok||data?.ok!==true)throw Error("catalog_provider_failed");
  row.model=data.model;row.reply=typeof data.reply==="string"?data.reply.slice(0,24000):null;row.status="received";
  if(data.model!==MODEL)throw Error("catalog_model_mismatch");
  return {status:"completed",output_text:JSON.stringify(parseAuditReply(data.reply))};
 }}};
 try{
  const result=await proposeInsight({input,model:MODEL,client,researchContext});
  return {id:input.id,status:"completed",result,trace};
 }catch(e){return {id:input.id,status:"experiment_error",error:String(e.message).slice(0,160),trace};}
}
export async function main(){
 if(process.env.AHA_HOSTED_RESEARCH_OPT_IN!=="yes")throw Error("explicit_opt_in_required");
 const cases=JSON.parse(await readFile(new URL("./catalog-development-four.json",import.meta.url),"utf8"));
 if(cases.length!==4||new Set(cases.map(c=>c.id)).size!==4||cases.some(c=>!c.public_sources||!["D03","D06","P11","P16"].includes(c.id)))throw Error("unexpected_catalog_cases");
 for(const input of cases){
  if(new Set(prepareCatalog(input).usable.flatMap(r=>r.source_urls)).size<2)throw Error("invalid_curated_catalog");
 }
 for(const input of cases){
  const outcome=await runCatalogCase(input);
  console.log("AHA_CATALOG_PROPOSAL_RESULT "+JSON.stringify(outcome));
  if(outcome.status!=="completed")process.exitCode=1;
  if(outcome.error&&/catalog_(provider_failed|model_mismatch|request_limit)/u.test(outcome.error))break;
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main();
