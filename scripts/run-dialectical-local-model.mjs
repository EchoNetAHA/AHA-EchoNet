// Fixed synthetic CPU benchmark. No HTTP model endpoint, API key or user data.
import {spawnSync} from "node:child_process";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {runLocalSyntheticDialecticalBenchmark} from "../server/ahaDialecticalModelPilotV1.js";
const script=fileURLToPath(new URL("../experiments/dialectical-local-model/infer.py",import.meta.url));
const registry=JSON.parse(readFileSync(new URL("../experiments/dialectical-local-model/models.json",import.meta.url),"utf8"));
const [modelDir,outDir,flag,modelKey,promptMode="baseline",...rest]=process.argv.slice(2);
const spec=Object.hasOwn(registry,modelKey)?registry[modelKey]:null;
if(!modelDir||!outDir||flag!=="--allow-local-synthetic"||!spec||!["baseline","staged","fieldwise"].includes(promptMode)||rest.length){
  console.error("Usage: node scripts/run-dialectical-local-model.mjs LOCAL_MODEL_DIR NEW_OUTPUT_DIR --allow-local-synthetic MODEL_KEY [baseline|staged|fieldwise]");
  process.exitCode=1;
}else{
  try{
    const dir=resolve(outDir);mkdirSync(dir,{mode:0o700});
    const diagnostics=[];
    const client={responses:{create:async request=>{
      const call=diagnostics.length+1;
      const result=spawnSync("python",[script,resolve(modelDir),modelKey,promptMode],{
        input:JSON.stringify(request),encoding:"utf8",timeout:promptMode==="fieldwise"?900000:promptMode==="staged"?600000:360000,maxBuffer:131072,
        env:{...process.env,HF_HUB_OFFLINE:"1",TRANSFORMERS_OFFLINE:"1",HF_HUB_DISABLE_TELEMETRY:"1",
          HF_TOKEN:"",HUGGING_FACE_HUB_TOKEN:"",OPENAI_API_KEY:""}
      });
      if(result.status!==0||result.error){
        diagnostics.push({call,status:"local_runtime_error"});
        console.log("LOCAL_MODEL_CASE",JSON.stringify(diagnostics.at(-1)));
        throw Error("Local runtime failed");
      }
      const response=JSON.parse(result.stdout);
      if(response.revision!==spec.revision||response.parameters!==spec.parameters||typeof response.output_text!=="string"||response.output_text.length>16000||
         !["completed","incomplete"].includes(response.status)||response.prompt_mode!==promptMode||!Number.isInteger(response.inference_calls)||response.inference_calls<1||response.inference_calls>(promptMode==="fieldwise"?9:promptMode==="staged"?2:1))throw Error("Invalid local response");
      if(promptMode==="fieldwise"){
        const plan=["relation","reason","uncertainty","incoming_quote","preserved","changed","alternative","contribution","open_question"],limits=[32,80,64,112,80,80,96,112,80];
        if(!Array.isArray(response.stages)||response.stages.length!==response.inference_calls||response.stages.some((s,i)=>s.stage!==plan[i]||!Number.isInteger(s.generated_tokens)||s.generated_tokens<0||s.generated_tokens>limits[i])||response.generated_tokens!==response.stages.reduce((n,s)=>n+s.generated_tokens,0)||response.generated_tokens>736)throw Error("Invalid fieldwise accounting");
      }
      diagnostics.push({call,status:response.status,generated_tokens:response.generated_tokens,
        prompt_tokens:response.prompt_tokens,generation_seconds:response.generation_seconds,parameters:response.parameters,
        output_text:response.output_text,prompt_mode:promptMode,inference_calls:response.inference_calls,
        protocol_status:response.protocol_status??null,stages:response.stages??null});
      const {output_text,stages,...summary}=diagnostics.at(-1);
      console.log("LOCAL_MODEL_CASE",JSON.stringify(summary));
      return {status:response.status,output_text:response.output_text};
    }}};
    const report=await runLocalSyntheticDialecticalBenchmark({client,model:spec.name,
      maxCalls:4,allowLocalSynthetic:true});
    const full={...report,model_revision:spec.revision,execution_mode:"local_cpu_subprocess",
      external_model_calls:0,model_execution_authenticated:false,prompt_mode:promptMode,
      local_inference_calls:diagnostics.reduce((n,d)=>n+(d.inference_calls??0),0)};
    writeFileSync(resolve(dir,"report.json"),JSON.stringify(full,null,2)+"\n",{flag:"wx",mode:0o600});
    writeFileSync(resolve(dir,"diagnostics.json"),JSON.stringify(diagnostics,null,2)+"\n",{flag:"wx",mode:0o600});
    const summary={prompt_mode:promptMode,local_inference_calls:full.local_inference_calls,attempted:full.model_requests_attempted,structurally_valid:full.structurally_valid,
      deferred:full.deferred,invalid_or_failed:full.invalid_or_failed,
      author_label_agreement:full.author_label_agreement,rows:full.rows.filter(r=>r.model_request_attempted).map(r=>({id:r.id,status:r.status,draft_status:r.draft?.status,relation:r.draft?.relation})),
      external_model_calls:0};
    console.log("LOCAL_MODEL_BENCHMARK",JSON.stringify(summary));
    // Failure to generate good JSON is an experimental result, not a CI failure.
    // Runtime failures, however, cannot be interpreted as model quality.
    if(diagnostics.length!==4||diagnostics.some(d=>d.status==="local_runtime_error"))process.exitCode=1;
  }catch{console.error("Local model experiment could not complete.");process.exitCode=1;}
}
