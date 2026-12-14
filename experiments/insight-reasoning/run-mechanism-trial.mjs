// Opt-in development trial, not a holdout benchmark. From repository root:
// AHA_PUBLIC_RESEARCH_OPT_IN=yes AHA_RESEARCH_MODEL=<model> node experiments/insight-reasoning/run-mechanism-trial.mjs
// OPENAI_API_KEY must already be provided securely in the environment.
// At most 18 requests, no retries, no writes to AHA. Keep output local.
import {readFile} from "node:fs/promises";
import OpenAI from "openai";
import {runMechanismTrial} from "./mechanism-discovery.mjs";
if(process.env.AHA_PUBLIC_RESEARCH_OPT_IN!=="yes"||!process.env.OPENAI_API_KEY||!process.env.AHA_RESEARCH_MODEL)throw Error("explicit_public_research_opt_in_and_model_required");
const cases=JSON.parse(await readFile(new URL("./development-transfer-public.json",import.meta.url),"utf8"));
const expected=["D01","D02","D03","D04","D05","D06"];
if(!Array.isArray(cases)||cases.length!==expected.length||cases.some((c,i)=>c.id!==expected[i]||c.public_sources!==true||typeof c.domain!=="string"))throw Error("unexpected_development_cases");
const client=new OpenAI({maxRetries:0,timeout:60000});
let calls=0;
for(const input of cases){
 const result=await runMechanismTrial({client,model:process.env.AHA_RESEARCH_MODEL,input,optIn:true});
 calls+=result.calls;
 // Separate trace from review text when preparing a blinded human evaluation.
 // This output is NOT itself blinded. Reviewers must not see the arm key.
 console.log(JSON.stringify({id:input.id,development_only:true,source_representation:input.source_representation,question:input.question,sources:input.sources,result}));
 if(result.status!=="paired_trial_ready"){process.exitCode=1;break;}
}
console.error(JSON.stringify({calls,maximum_calls:18,independent_review_required:true,holdout:false}));
