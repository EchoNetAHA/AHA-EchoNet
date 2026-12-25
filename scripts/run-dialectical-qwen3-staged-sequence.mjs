// Fixed synthetic reference experiment; same canonical evaluator for both modes.
import {spawnSync} from "node:child_process";
import {mkdirSync,writeFileSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {runLocalSyntheticDialecticalSequence} from "../server/ahaDialecticalModelPilotV1.js";
import {PROTOCOL,stagedResponse} from "../experiments/dialectical-qwen3-reference/staged-sequence.mjs";
const script=fileURLToPath(new URL("../experiments/dialectical-qwen3-reference/reference.py",import.meta.url));
const [modelDir,outDir,flag,...rest]=process.argv.slice(2);
const mode="thinking";
const revision="70d244cc86ccca08cf5af4e1e306ecf908b1ad5e";
const limits={nonthinking:768,thinking:1536};
if(!modelDir||!outDir||flag!=="--allow-local-synthetic"||!Object.hasOwn(limits,mode)||rest.length)throw Error("Explicit fixed synthetic mode required");
const dir=resolve(outDir);mkdirSync(dir,{mode:0o700});
const diagnostics=[],assembled=[];let runtimeFailures=0,encounter=0;
async function invoke(stage,req){
  if(diagnostics.length>=6)throw Error("Local stage budget exhausted");
  try{
    const r=spawnSync("python",[script,"infer",resolve(modelDir),mode,"--sequence-"+stage],{input:JSON.stringify(req),
      encoding:"utf8",timeout:900000,maxBuffer:131072,env:{...process.env,OPENAI_API_KEY:"",
      HF_TOKEN:"",HUGGING_FACE_HUB_TOKEN:"",HF_HUB_OFFLINE:"1",TRANSFORMERS_OFFLINE:"1"}});
    if(r.status!==0||r.error)throw Error("Local runtime failed");
    const result=JSON.parse(r.stdout);
    if(result.revision!==revision||result.mode!==mode||typeof result.output_text!=="string"||
      result.output_text.length>16000||!["completed","incomplete"].includes(result.status)||
      !Number.isInteger(result.generated_tokens)||result.generated_tokens<0||result.generated_tokens>(stage==="decision"?1024:limits[mode])||
      !Number.isInteger(result.parameters)||result.parameters!==1720574976||
      !Number.isInteger(result.thinking_tokens)||result.thinking_tokens<0||
      !Number.isInteger(result.answer_tokens)||result.answer_tokens<0||
      result.thinking_tokens+result.answer_tokens>result.generated_tokens)throw Error("Invalid runtime accounting");
    diagnostics.push({call:diagnostics.length+1,encounter,stage,...result});
    const {output_text,...summary}=result;console.log("QWEN3_STAGED_CASE",JSON.stringify({encounter,stage,...summary}));
    return {status:result.status,output_text:result.output_text};
  }catch{runtimeFailures++;diagnostics.push({encounter,stage,status:"local_runtime_error"});throw Error("Local runtime failure");}
}
const client={responses:{create:async req=>{
  encounter++;const result=await stagedResponse(req,invoke);
  assembled.push({encounter,...result});return result;
}}};
const report=await runLocalSyntheticDialecticalSequence({client,model:"Qwen3-1.7B:"+mode,maxCalls:3,allowLocalSynthetic:true,retrievalMode:"lineage_anchor"});
const full={...report,model_revision:revision,prompt_mode:mode,external_model_calls:0,runtime_failures:runtimeFailures,instruction_variant:PROTOCOL,physical_model_calls:diagnostics.length,physical_model_call_budget:6};
const save=(name,data)=>writeFileSync(resolve(dir,name),JSON.stringify(data,null,2)+"\n",{flag:"wx",mode:0o600});
save("report.json",full);save("stage-diagnostics.json",diagnostics);save("assembled-responses.json",assembled);
save("sequence-review.json",{sequence_id:report.sequence_id,rows:report.rows,independent_review_required:true});
console.log("QWEN3_STAGED_SEQUENCE_REPORT",JSON.stringify({instruction_variant:PROTOCOL,physical_model_calls:diagnostics.length,retrieval_mode:report.retrieval_mode,anchor_fallbacks:report.anchor_fallbacks,attempted:report.model_requests_attempted,structurally_valid:report.structurally_valid,author_agreement:report.author_agreement,all_steps_structurally_valid:report.all_steps_structurally_valid,all_author_labels_agree:report.all_author_labels_agree,rows:report.rows.map(r=>({id:r.id,status:r.status,transition:r.transition,retrieval_basis:r.retrieval_basis})),external_model_calls:0,semantic_value_verified:false}));
if(runtimeFailures||assembled.length!==report.model_requests_attempted||diagnostics.length>6)process.exitCode=1;
