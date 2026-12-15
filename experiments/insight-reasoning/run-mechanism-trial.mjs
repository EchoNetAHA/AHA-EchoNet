// Opt-in six-case development trial, not a holdout benchmark.
// Direct mode requires a configured model and API key.
// Hosted mode requires a separate opt-in and uses the existing AHA gateway.
// Never fall back automatically between providers. At most 18 requests.
import {readFile} from "node:fs/promises";
import OpenAI from "openai";
import {runMechanismTrial} from "./mechanism-discovery.mjs";
import {parseAuditReply} from "./hosted-answer-audit.mjs";
const hostedModel="gpt-4.1-mini-2025-04-14";
const hostedEndpoint="https://aha-agent-7a3y.onrender.com/api/aha-agent/chat";
const mode=process.env.AHA_MECHANISM_PROVIDER??"direct";
if(process.env.AHA_PUBLIC_RESEARCH_OPT_IN!=="yes"||!["direct","hosted"].includes(mode))throw Error("explicit_public_research_opt_in_required");
if(mode==="direct"&&(!process.env.OPENAI_API_KEY||!process.env.AHA_RESEARCH_MODEL))throw Error("direct_model_configuration_required");
if(mode==="hosted"&&process.env.AHA_HOSTED_RESEARCH_OPT_IN!=="yes")throw Error("explicit_hosted_research_opt_in_required");
const cases=JSON.parse(await readFile(new URL("./development-transfer-public.json",import.meta.url),"utf8"));
const expected=["D01","D02","D03","D04","D05","D06"];
if(!Array.isArray(cases)||cases.length!==expected.length||cases.some((c,i)=>c.id!==expected[i]||c.public_sources!==true||typeof c.domain!=="string"))throw Error("unexpected_development_cases");
const diagnosticCase=process.env.AHA_MECHANISM_DIAGNOSTIC_CASE??"";
if(diagnosticCase&&(!["D01","D03-D05-D06","D05-D06"].includes(diagnosticCase)||mode!=="hosted"))throw Error("invalid_diagnostic_case");
const selected=diagnosticCase?cases.filter(c=>diagnosticCase.split("-").includes(c.id)):cases;
if(diagnosticCase&&selected.map(c=>c.id).join("-")!==diagnosticCase)throw Error("unexpected_diagnostic_sample");
const maximumCalls=selected.length*3;
const model=mode==="hosted"?hostedModel:process.env.AHA_RESEARCH_MODEL;
let providerCalls=0;
const hosted={responses:{create:async request=>{
 if(++providerCalls>maximumCalls)throw Error("hosted_call_budget");
 if(request.model!==hostedModel)throw Error("unexpected_requested_model");
 const format=request.text?.format;
 if(format&&!["aha_concept_discovery","aha_mechanism_discovery"].includes(format.name))throw Error("unexpected_hosted_stage");
 const message=request.input[0].content+(format?"\n\nSvar bare med ett gyldig JSON-objekt etter denne strukturen:\n"+JSON.stringify(format.schema):"")+"\n\nKildedata:\n"+request.input[1].content;
 const res=await fetch(hostedEndpoint,{method:"POST",headers:{"Content-Type":"application/json",Origin:"https://paradispartiet.github.io"},body:JSON.stringify({message,ai_state:{},similar_insights:[],memory_context:null,profile:{}}),signal:AbortSignal.timeout(90000),redirect:"error"});
 const data=await res.json();
 if(!res.ok||data?.ok!==true)throw Error("hosted_provider_failed");
 if(data.model!==hostedModel)throw Error("hosted_model_mismatch");
 if(typeof data.reply!=="string"||!data.reply.trim())throw Error("empty_hosted_reply");
 if(!format)return {status:"completed",output_text:data.reply};
 let parsed;try{parsed=parseAuditReply(data.reply);}catch{throw Error("invalid_hosted_json");}
 return {status:"completed",output_text:JSON.stringify(parsed)};
}}};
const client=mode==="direct"?new OpenAI({maxRetries:0,timeout:60000}):hosted;
let calls=0;
for(const input of selected){
 const result=await runMechanismTrial({client,model,input,optIn:true,anchorMode:"span_ids"});
 calls+=result.calls;
 console.log(JSON.stringify({id:input.id,development_only:true,anchor_mode:"span_ids",provider:mode,strict_schema_enforced_by_provider:mode==="direct",token_limit_enforced_by_client_request:mode==="direct",source_representation:input.source_representation,question:input.question,sources:input.sources,result}));
 if(result.status!=="paired_trial_ready"){
  console.error(JSON.stringify({id:input.id,status:result.status,reason:result.reason,calls:result.calls,diagnostic:result.diagnostic??null}));
  process.exitCode=1;
  // Isolate structural rejections; provider/runtime failures still stop the batch.
  if(!result.diagnostic||result.reason==="trial_incomplete")break;
 }
}
console.error(JSON.stringify({provider:mode,calls,maximum_calls:maximumCalls,diagnostic_case:diagnosticCase||null,independent_review_required:true,holdout:false}));
