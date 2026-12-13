import {readFile} from "node:fs/promises";
import OpenAI from "openai";
import {runComparison,validateCase} from "./core.mjs";

if(process.env.AHA_PUBLIC_RESEARCH_OPT_IN!=="yes" || !process.env.OPENAI_API_KEY || !process.env.AHA_RESEARCH_MODEL || process.argv.length!==3) {
 console.error("Requires explicit public-source opt-in, OPENAI_API_KEY, AHA_RESEARCH_MODEL and one case JSON path.");
 process.exit(2);
}
const corpus=JSON.parse(await readFile(process.argv[2],"utf8"));
if(!Array.isArray(corpus)||corpus.length<1||corpus.length>100||
 corpus.some(c=>!c||typeof c.id!=="string"||!c.id.trim()||c.public_sources!==true||
 !Array.isArray(c.sources)||c.sources.some(s=>typeof s.url!=="string"||!s.url.startsWith("https://")))) {
 throw new Error("Provide 1–100 explicitly public cases with source URLs.");
}
if(new Set(corpus.map(c=>c.id)).size!==corpus.length) throw new Error("duplicate_case_id");
for(const c of corpus) validateCase(c);
const client=new OpenAI({maxRetries:0,timeout:60000});
for(const c of corpus){
 try {
  const result=await runComparison({client,model:process.env.AHA_RESEARCH_MODEL,input:c,includeResearchTrace:true});
  // Stdout is sensitive even for public source material. No automatic artifact upload.
  console.log(JSON.stringify({id:c.id,model:process.env.AHA_RESEARCH_MODEL,...result}));
 }catch {
  console.log(JSON.stringify({id:c.id,status:"experiment_error"}));
  process.exitCode=1;
 }
}
