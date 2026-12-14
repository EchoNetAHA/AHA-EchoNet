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
QUOTE_A: én til tre utdrags-IDer fra A, eksempel A1, A2; ikke skriv sitatet
PREMISE_A: hva de valgte utdragene samlet støtter
QUOTE_B: én til tre utdrags-IDer fra B, eksempel B1, B2; ikke skriv sitatet
PREMISE_B: hva de valgte utdragene samlet støtter
RATIONALE: kort etterprøvbar begrunnelse
LIMITATION: konkret begrensning eller grunn til å avstå
NEXT_CHECK: neste undersøkelse
Ved abstain: EPISTEMIC skal være none og CLAIM skal være tomt. Angi begrunnelse i RATIONALE og LIMITATION, velg relevante utdrag fra begge kilder hvis de forklarer hvorfor konklusjonen ikke holder. NEXT_CHECK kan være tomt. Hvis du ikke velger utdrag, skal QUOTE_A, PREMISE_A, QUOTE_B, PREMISE_B, RATIONALE og NEXT_CHECK være tomme.`,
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
// Source excerpts remain literal substrings. IDs, not model-transcribed quotations,
 // are the bridge between semantic reasoning and deterministic evidence integrity.
export function sourceExcerpts(sources){
 const segmenter=new Intl.Segmenter("nb",{granularity:"sentence"});
 return sources.flatMap(source=>Array.from(segmenter.segment(source.text),part=>part.segment.trim())
  .filter(text=>text.length>=12&&text.length<=600)
  .map((text,i)=>({id:source.id+(i+1),source_id:source.id,text})));
}
const auditFields=["QUESTION_FIT","SCOPE_SUPPORTED","CONSISTENT","EVIDENCE_SUFFICIENT","USEFUL"];
shape.aha_repair=shape.aha_reasoning;
shape.aha_scope_review=`Svar med nøyaktig syv linjer, vanlig tekst uten markdown.\nVERDICT: accept eller reject\nQUESTION_FIT: yes eller no\nSCOPE_SUPPORTED: yes eller no\nCONSISTENT: yes eller no\nEVIDENCE_SUFFICIENT: yes eller no\nUSEFUL: yes eller no\nREASON: konkret faglig begrunnelse`;
export function parseHosted(name,raw,excerpts=[]){
 if(typeof raw!=="string"||!raw.trim())throw Error("hosted_empty_answer");
 if(name==="aha_baseline")return {answer:raw.trim()};
 if(name==="aha_review"){const f=fields(raw,["VERDICT","REASON"]);return {verdict:f.VERDICT,reason:f.REASON};}
 if(name==="aha_scope_review"){const f=fields(raw,["VERDICT",...auditFields,"REASON"]);return Object.fromEntries(Object.entries(f).map(([k,v])=>[k.toLowerCase(),v]));}
 if(!["aha_reasoning","aha_repair"].includes(name))throw Error("hosted_unknown_stage");
 const f=fields(raw,["STATUS","EPISTEMIC","CLAIM","QUOTE_A","PREMISE_A","QUOTE_B","PREMISE_B","RATIONALE","LIMITATION","NEXT_CHECK"]);
 const evidence=f.STATUS==="abstain"&&!f.QUOTE_A&&!f.PREMISE_A&&!f.QUOTE_B&&!f.PREMISE_B?[]:
 ["A","B"].flatMap(source_id=>{
  const ids=f["QUOTE_"+source_id].split(",").map(x=>x.trim());
  if(ids.length>3||new Set(ids).size!==ids.length)throw Error("hosted_excerpt_count_or_duplicate");
  return ids.map(id=>{
   const selected=excerpts.find(e=>e.id===id&&e.source_id===source_id);
   if(!selected)throw Error("hosted_unknown_source_excerpt");
   return {source_id,quote:selected.text,premise:f["PREMISE_"+source_id]};
  });
 });
 return {status:f.STATUS,epistemic:f.EPISTEMIC,claim:f.CLAIM,evidence,rationale:f.RATIONALE,limitation:f.LIMITATION,next_check:f.NEXT_CHECK};
}
export async function runHostedCase(input,{fetcher=fetch,scopeAudit=false}={}){
 const trace=[];
 const excerpts=sourceExcerpts(input.sources);
 async function send(route,body){
  if(trace.length>=(scopeAudit?5:4))throw Error("hosted_request_limit");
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
  if(!["aha_baseline","aha_reasoning","aha_review","aha_repair","aha_scope_review"].includes(name))throw Error("hosted_unknown_stage");
  const payload=JSON.parse(request.input[1].content);
  if(["aha_reasoning","aha_repair"].includes(name))payload.source_excerpts=excerpts;
  const response=await send("/chat",{message:request.input[0].content+"\n\n"+(shape[name]||"Svar i vanlig tekst.")+(["aha_reasoning","aha_repair"].includes(name)?"\nBruk source_excerpts-IDer som sitatreferanser; programmet setter inn ordrett tekst.":"")+"\n\nKildedata:\n"+JSON.stringify(payload),ai_state:{},similar_insights:[],memory_context:null,profile:{}});
  const last=trace.at(-1);last.stage=name;last.model=response.model;last.reply=typeof response.reply==="string"?response.reply.slice(0,12000):null;
  if(response.model!==MODEL)throw Error("hosted_model_mismatch");
  return {status:"completed",output_text:JSON.stringify(parseHosted(name,response.reply,excerpts))};
 }}};
 let result;
 try{result=await runComparison({client,model:MODEL,input,includeResearchTrace:true,scopeAudit});}
 catch(error){return {id:input.id,status:"experiment_error",error:String(error.message).slice(0,120),trace};}
 if(scopeAudit)return {id:input.id,status:"completed",variant:"scope-audit-v2",result,trace};
 try{
  const body=v2Input(input);
  body.context.cost_control.synthesis_validation_attempt_limit=1;
  // The deployed service rejected source_pair with invalid_text. Test its supported
  // single-document route separately; this is NOT a paired V2 benchmark.
  body.text=body.source_pair.note+"\n\n"+body.source_pair.article;
  delete body.source_pair;
  const old=await send("/semantic-document",body);
  const last=trace.at(-1);last.stage="deployed_single_document_synthesis";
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
  return {id:input.id,status:"completed",result,deployed_v2:{mode:"single_document_not_paired",validation_status:old.validation_status,candidates:old.synthesis.candidates,reported_calls:calls,same_model_confirmed:last.same_model_confirmed},trace};
 }catch(error){return {id:input.id,status:"partial",result,error:String(error.message).slice(0,120),trace};}
}
export async function main(){
 if(process.env.AHA_HOSTED_RESEARCH_OPT_IN!=="yes")throw Error("explicit_opt_in_required");
 const transfer=process.env.AHA_HOSTED_RESEARCH_BATCH==="transfer-six";
 const scopeAudit=transfer||process.env.AHA_HOSTED_RESEARCH_BATCH==="scope-audit-five";
 const ids=transfer?["D01","D02","D03","D04","D05","D06"]:scopeAudit?["P02","P04","P08","P10","P14"]:process.env.AHA_HOSTED_RESEARCH_BATCH==="remaining-ten"
  ?["P04","P06","P07","P08","P10","P11","P13","P14","P15","P16"]
  :["P01","P02","P03","P05","P09","P12"];
 const cases=JSON.parse(await readFile(new URL(transfer?"./development-transfer-public.json":"./calibration-public.json",import.meta.url),"utf8")).filter(c=>ids.includes(c.id));
 if(cases.length!==ids.length||new Set(cases.map(c=>c.id)).size!==ids.length||cases.some(c=>c.public_sources!==true))throw Error("unexpected_corpus");
 for(const c of cases){
  const outcome=await runHostedCase(c,{scopeAudit});
  console.log("AHA_HOSTED_RESEARCH_RESULT "+JSON.stringify(outcome));
  if(outcome.status!=="completed")process.exitCode=1;
  // A legacy-arm failure must not suppress the second new-engine case.
  if(outcome.status==="experiment_error"&&!/^hosted_(format_|unknown_source_excerpt|excerpt_count_or_duplicate|empty_answer)/u.test(outcome.error))break;
 }
}
if(process.argv[1]&&import.meta.url===new URL("file://"+process.argv[1]).href)await main();
