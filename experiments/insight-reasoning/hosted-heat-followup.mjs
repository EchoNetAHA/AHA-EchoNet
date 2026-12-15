// One additional public model call, on newly acquired and reviewed evidence.
// Same question, prompt, model and hosted compatibility route as T01 baseline.
// Not a randomized or independent comparison. Never claim semantic improvement
// merely because additional evidence IDs are selected.
import {readFile,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {prepareCatalog,checkProposal,proposeInsight} from "./catalog-proposal.mjs";
import {archivedHeatReview} from "./archived-heat-review.mjs";
import {parseAuditReply} from "./hosted-answer-audit.mjs";
const MODEL="gpt-4.1-mini-2025-04-14";
const ENDPOINT="https://aha-agent-7a3y.onrender.com/api/aha-agent/chat";
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const fail=s=>{throw Error(s)};
const hash=s=>createHash("sha256").update(s).digest("hex");
export async function prepareFollowupComparison(extended,baseline){
 const {catalog}=await prepareHeatCase(),base=catalog.input;
 const input=extended?.input;
 if(extended?.schema!=="aha_archive_premise_return_v1"||extended.policy?.canonical_write!==false||extended.policy?.independent_review!=="not_performed"||!input||input.question!==base.question||input.sources?.length!==3||input.premises?.length!==4||input.assessments?.length!==4||input.steps?.length!==4||!equal(input.quantities,base.quantities))fail("extended_catalog_shape");
 for(const k of ["sources","premises","assessments","steps"])if(!equal(input[k].slice(0,2),base[k]))fail("original_basis_changed");
 const c=input.sources[2];
 if(c.id!=="C"||c.url!=="https://www.epa.gov/heatislands/adapting-heat"||typeof c.text!=="string"||c.text.length>256000||extended.evidence?.length!==2)fail("archive_source_mismatch");
 // Use only the reviewed excerpts in the request. The whole article remains
 // in the offline archive; the unchanged original two source texts stay intact.
 const quotes=[];
 for(const [i,row] of archivedHeatReview.selected.entries()){
  const id="archive_"+(i+1),e=extended.evidence[i],p=input.premises[2+i],a=input.assessments[2+i],step=input.steps[2+i];
  if(e.premise_id!==id||e.source_revision!==archivedHeatReview.source_revision||e.block_sha256!==row.block_sha256||e.locator?.block_index!==row.block_index||e.locator?.offset!==row.offset||e.locator?.length!==row.length||!equal(p,{id,statement:row.statement,scope:row.scope,strength:row.strength})||a.premise_id!==id||a.source_id!=="C"||a.relation!=="supports"||a.reason!==row.reason||!equal(a.scope,row.scope)||a.strength!==row.strength||!equal(step,{id,kind:"premise",premise_id:id,source_ids:["C"],scope:row.scope,strength:row.strength})||a.quotes?.length!==1)fail("review_mapping_changed");
  const quote=a.quotes[0],block=c.text.split("\n")[row.block_index-1];
  if(typeof block!=="string"||hash(block)!==row.block_sha256||quote!==block.slice(row.offset,row.offset+row.length))fail("reviewed_excerpt_changed");
  quotes.push(quote);
 }
 const narrowed={...input,sources:[...base.sources,{id:"C",url:c.url,text:quotes.join("\n")}]};
 const checked=prepareCatalog(narrowed);
 if(checked.usable.length!==4||checked.unavailable.length)fail("updated_catalog_blocked");
 if(baseline?.run_id!==49228040014||baseline.report?.trace?.[1]?.model!==MODEL)fail("baseline_mismatch");
 const original=baseline.report.proposal.research_proposal;
 if(checkProposal(base,original).status!=="proposal")fail("baseline_invalid");
 return {base,input:narrowed,original};
}
export function compareBasis(base,input,original,next){
 const before=checkProposal(base,original),after=checkProposal(input,next);
 const availableBefore=prepareCatalog(base).usable.map(r=>r.id),availableAfter=prepareCatalog(input).usable.map(r=>r.id);
 const newIds=availableAfter.filter(id=>!availableBefore.includes(id));
 return {baseline_status:before.status,updated_status:after.status,available_before:availableBefore,available_after:availableAfter,new_basis_selected:after.status==="proposal"?next.basis_ids.filter(id=>newIds.includes(id)):[],semantic_improvement:"not_evaluated",independent_review:"not_performed",novelty:"not_evaluated"};
}
export async function runFollowupComparison({extended,baseline,fetcher=fetch,publicResearchOptIn=false}){
 if(publicResearchOptIn!==true)fail("explicit_opt_in_required");
 const {base,input,original}=await prepareFollowupComparison(extended,baseline);
 const trace=[];
 const client={responses:{create:async r=>{
  if(trace.length||r.text.format.name!=="aha_catalog_proposal")fail("request_budget");
  const entry={status:"reserved"};trace.push(entry);
  const message=r.input[0].content+"\nReturn one JSON object matching this schema:\n"+JSON.stringify(r.text.format.schema)+"\nData:\n"+r.input[1].content;
  const res=await fetcher(ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",Origin:"https://paradispartiet.github.io"},body:JSON.stringify({message,ai_state:{},similar_insights:[],memory_context:null,profile:{}}),signal:AbortSignal.timeout(90000),redirect:"error"});
  entry.http=res.status;const body=await res.json();entry.model=body.model;
  if(!res.ok||body.ok!==true||body.model!==MODEL)fail("provider_or_model_mismatch");
  entry.status="received";return {status:"completed",output_text:JSON.stringify(parseAuditReply(body.reply))};
 }}};
 try{
  const proposal=await proposeInsight({input,model:MODEL,client});
  return {schema:"aha_heat_followup_comparison_v1",baseline_run:baseline.run_id,archive_source_revision:archivedHeatReview.source_revision,original,updated:proposal.research_proposal??null,comparison:compareBasis(base,input,original,proposal.research_proposal),trace,provider_storage_policy_verified:false,canonical_write:false};
 }catch(e){return {status:"experiment_error",error:e.message,trace};}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [file,out]=process.argv.slice(2);
 const extended=JSON.parse(await readFile(file,"utf8")),baseline=JSON.parse(await readFile(new URL("./results/hosted-tankekraft-heat.json",import.meta.url),"utf8"));
 const result=await runFollowupComparison({extended,baseline,publicResearchOptIn:process.env.AHA_HEAT_FOLLOWUP_OPT_IN==="yes"});
 await writeFile(out,JSON.stringify(result,null,2)+"\n");
 console.log("AHA_HEAT_FOLLOWUP "+JSON.stringify(result));if(result.status==="experiment_error")process.exitCode=1;
}
