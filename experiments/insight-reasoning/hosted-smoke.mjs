// Compatibility smoke via the already configured AHA service.
// This is NOT the exact direct Responses API experiment or pinned V2 checkout.
import {readFile} from "node:fs/promises";
import {runComparison} from "./core.mjs";
import {v2Input} from "./legacy-v2.mjs";
const base="https://aha-agent-7a3y.onrender.com/api/aha-agent";
// Actual model ID observed in the first live response, not the configured alias.
const MODEL="gpt-4.1-mini-2025-04-14";
const headers={"Content-Type":"application/json",Origin:"https://paradispartiet.github.io"};
const shape={
 aha_reasoning:`Svar med nøyaktig disse ti linjene, som vanlig tekst, ikke JSON, ikke markdown.
STATUS: insight eller abstain
EPISTEMIC: inference, hypothesis eller none
CLAIM: slutningen
QUOTE_A: ordrett sitat fra A
PREMISE_A: hva sitatet støtter
QUOTE_B: ordrett sitat fra B
PREMISE_B: hva sitatet støtter
RATIONALE: kort etterprøvbar begrunnelse
LIMITATION: konkret begrensning eller grunn til å avstå
NEXT_CHECK: neste undersøkelse
Ved abstain: behold etikettene, la alle felt unntatt STATUS, EPISTEMIC og LIMITATION være tomme.`,
 aha_review:`Svar med nøyaktig to linjer, vanlig tekst uten markdown.
VERDICT: accept eller reject
REASON: faglig begrunnelse`
};
function fields(raw,keys){
 const lines=raw.trim().split(/\r?\n/u).filter(x=>x.trim());
 if(lines.length!==keys.length)throw Error("hosted_format_line_count");
 return Object.fromEntries(keys.map((key,i)=>{
  if(!lines[i].startsWith(key+":"))throw Error("hosted_format_label");
  return [key,lines[i].slice(key.length+1).trim()];
 }));
}
export function parseHosted(name,raw){
 if(typeof raw!=="string"||!raw.trim())throw Error("hosted_empty_answer");
 if(name==="aha_baseline")return {answer:raw.trim()};
 if(name==="aha_review"){const f=fields(raw,["VERDICT","REASON"]);return {verdict:f.VERDICT,reason:f.REASON};}
 if(name!=="aha_reasoning")throw Error("hosted_unknown_stage");
 const f=fields(raw,["STATUS","EPISTEMIC","CLAIM","QUOTE_A","PREMISE_A","QUOTE_B","PREMISE_B","RATIONALE","LIMITATION","NEXT_CHECK"]);
 const evidence=f.STATUS==="abstain"&&!f.QUOTE_A&&!f.PREMISE_A&&!f.QUOTE_B&&!f.PREMISE_B?[]:
 [{source_id:"A",quote:f.QUOTE_A,premise:f.PREMISE_A},{source_id:"B",quote:f.QUOTE_B,premise:f.PREMISE_B}];
 return {status:f.STATUS,epistemic:f.EPISTEMIC,claim:f.CLAIM,evidence,rationale:f.RATIONALE,limitation:f.LIMITATION,next_check:f.NEXT_CHECK};
}
export async function runHostedCase(input,{fetcher=fetch}={}){
 const trace=[];
 async function send(route,body){
  if(trace.length>=4)throw Error("hosted_request_limit");
  const row={route,status:"reserved"};trace.push(row);
  const res=await fetcher(base+route,{method:"POST",headers,body:JSON.stringify(body),signal:AbortSignal.timeout(90000),redirect:"error"});
  row.http=res.status;
  const data=await res.json();
  if(!res.ok||data?.ok!==true){row.status="failed";row.error=String(data?.error||"http_error").slice(0,120);throw Error("hosted_provider_failed");}
  row.status="received";
  return data;
 }
 const client={responses:{create:async request=>{
  const name=request.text.format.name;
  if(!["aha_baseline","aha_reasoning","aha_review"].includes(name))throw Error("hosted_unknown_stage");
  const payload=JSON.parse(request.input[1].content);
  const response=await send("/chat",{message:request.input[0].content+"\n\n"+(shape[name]||"Svar i vanlig tekst.")+"\n\nKildedata:\n"+JSON.stringify(payload),ai_state:{},similar_insights:[],memory_context:null,profile:{}});
  const last=trace.at(-1);last.stage=name;last.model=response.model;last.reply=typeof response.reply==="string"?response.reply.slice(0,12000):null;
  if(response.model!==MODEL)throw Error("hosted_model_mismatch");
  return {status:"completed",output_text:JSON.stringify(parseHosted(name,response.reply))};
 }}};
 let result;
 try{result=await runComparison({client,model:MODEL,input,includeResearchTrace:true});}
 catch(error){return {id:input.id,status:"experiment_error",error:String(error.message).slice(0,120),trace};}
 try{
  const body=v2Input(input);
  body.context.cost_control.synthesis_validation_attempt_limit=1;
  const old=await send("/semantic-document",body);
  const last=trace.at(-1);last.stage="deployed_synthesis";
  const calls=old.cost_control?.model_call_count;
  if(!Number.isInteger(calls)||calls<0||calls>1||old.policy?.persistent_write!==false||old.policy?.canonical_write!==false||
    !["passed","blocked"].includes(old.validation_status)||!Array.isArray(old.synthesis?.candidates))throw Error("hosted_v2_contract_or_budget");
  last.reported_calls=calls;
  last.runtime=old.runtime??null;
  last.model=old.model??null;
  // Only claim same-model comparison when the deployed endpoint confirms the ID.
  last.same_model_confirmed=calls>0&&last.model===MODEL;
  last.validation_status=old.validation_status;
  last.candidates=old.synthesis.candidates;
  return {id:input.id,status:"completed",result,deployed_v2:{validation_status:old.validation_status,candidates:old.synthesis.candidates,reported_calls:calls,same_model_confirmed:last.same_model_confirmed},trace};
 }catch(error){return {id:input.id,status:"partial",result,error:String(error.message).slice(0,120),trace};}
}
export async function main(){
 if(process.env.AHA_HOSTED_RESEARCH_OPT_IN!=="yes")throw Error("explicit_opt_in_required");
 const cases=JSON.parse(await readFile(new URL("./calibration-public.json",import.meta.url),"utf8")).filter(c=>["P01","P05"].includes(c.id));
 if(cases.length!==2||new Set(cases.map(c=>c.id)).size!==2||cases.some(c=>c.public_sources!==true))throw Error("unexpected_corpus");
 for(const c of cases){
  const outcome=await runHostedCase(c);
  console.log("AHA_HOSTED_RESEARCH_RESULT "+JSON.stringify(outcome));
  if(outcome.status!=="completed"){process.exitCode=1;break;}
 }
}
if(process.argv[1]&&import.meta.url===new URL("file://"+process.argv[1]).href)await main();
