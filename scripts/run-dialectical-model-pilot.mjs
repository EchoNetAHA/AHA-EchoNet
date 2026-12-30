// Deliberately not called from CI or server.js.
import { runSyntheticDialecticalPilot } from "../server/ahaDialecticalModelPilotV1.js";
import { writeFileSync } from "node:fs";
const [model,output,flag,...rest]=process.argv.slice(2);
if(!model||!output||flag!=="--allow-paid-synthetic"||rest.length||!process.env.OPENAI_API_KEY){
  console.error("Usage: OPENAI_API_KEY=... node scripts/run-dialectical-model-pilot.mjs MODEL NEW_OUTPUT_FILE --allow-paid-synthetic");
  process.exitCode=1;
}else{
  try{
    // Reserve output before making a potentially paid call.
    writeFileSync(output,"{}",{flag:"wx",mode:0o600});
    const {default:OpenAI}=await import("openai");
    const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY,maxRetries:0,timeout:60000});
    const result=await runSyntheticDialecticalPilot({client,model,allowPaidSynthetic:true});
    writeFileSync(output,JSON.stringify(result,null,2)+"\n",{mode:0o600});
    console.log(JSON.stringify({status:result.status,request_budget:result.request_budget,mode:result.mode}));
    if(result.status!=="structurally_validated")process.exitCode=1;
  }catch{console.error("Synthetic pilot could not complete.");process.exitCode=1;}
}
