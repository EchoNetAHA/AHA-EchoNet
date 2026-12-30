// Explicit synthetic-only evaluation; no CI or production invocation.
import { runSyntheticDialecticalBenchmark } from "../server/ahaDialecticalModelPilotV1.js";
import { writeFileSync } from "node:fs";
const [model,output,budget,flag,...rest]=process.argv.slice(2);
if(!model||!output||!/^(?:[1-9]|1[0-2])$/.test(budget||"")||flag!=="--allow-paid-synthetic"||rest.length||!process.env.OPENAI_API_KEY){
  console.error("Usage: node scripts/run-dialectical-quality-benchmark.mjs MODEL NEW_OUTPUT_FILE MAX_CALLS --allow-paid-synthetic (requires OPENAI_API_KEY)");
  process.exitCode=1;
}else{
  try{
    writeFileSync(output,"{}",{flag:"wx",mode:0o600});
    const {default:OpenAI}=await import("openai");
    const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY,maxRetries:0,timeout:60000});
    const report=await runSyntheticDialecticalBenchmark({client,model,maxCalls:Number(budget),allowPaidSynthetic:true});
    writeFileSync(output,JSON.stringify(report,null,2)+"\n");
    console.log(JSON.stringify({case_count:report.case_count,attempted:report.model_requests_attempted,valid:report.structurally_valid,deferred:report.deferred}));
    if(report.invalid_or_failed)process.exitCode=1;
  }catch{console.error("Synthetic benchmark failed.");process.exitCode=1;}
}
