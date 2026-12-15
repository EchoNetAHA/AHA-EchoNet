// Same-assistant editorial recheck, not an automatic or independent approval.
import {createHash} from "node:crypto";
import {readFile,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {buildArchivedCandidates} from "./archived-source-candidates.mjs";
import {archivedHeatReview} from "./archived-heat-review.mjs";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {prepareCatalog} from "./catalog-proposal.mjs";
const hash=s=>createHash("sha256").update(s).digest("hex");
const fail=s=>{throw Error(s)};
export function appendReviewedArchive({packet,inbox,registry,validateRegistry,base,review=archivedHeatReview}){
 if(review?.source_revision!==packet.source.sha256||review.review_method!=="same_assistant_archive_recheck")fail("review_revision_mismatch");
 const rebuilt=buildArchivedCandidates(packet,{registry,validateRegistry});
 if(JSON.stringify(rebuilt)!==JSON.stringify(inbox))fail("candidate_inbox_drift");
 const decisions=[...review.selected.filter(x=>x.candidate_id).map(x=>x.candidate_id),...review.excluded.map(x=>x.candidate_id)];
 if(new Set(decisions).size!==decisions.length||decisions.length!==inbox.candidates.length||inbox.candidates.some(c=>!decisions.includes(c.id)))fail("incomplete_candidate_review");
 if(!base?.sources||base.sources.length!==2||base.sources.some(s=>s.id==="C"||s.url===packet.source.url))fail("invalid_base_catalog");
 const input=structuredClone(base),evidence=[];
 input.sources.push({id:"C",url:packet.source.url,text:packet.blocks.map(b=>b.text).join("\n")});
 for(const [i,r] of review.selected.entries()){
  const b=packet.blocks[r.block_index-1];
  if(!b||b.text_sha256!==r.block_sha256||hash(b.text)!==r.block_sha256||!Number.isSafeInteger(r.offset)||!Number.isSafeInteger(r.length)||r.offset<0||r.length<12||r.offset+r.length>b.text.length)fail("review_anchor_mismatch");
  const quote=b.text.slice(r.offset,r.offset+r.length);
  if(r.candidate_id&&!inbox.candidates.some(c=>c.id===r.candidate_id&&c.quote===quote&&c.block_id===b.id))fail("review_candidate_mismatch");
  const id="archive_"+(i+1),scope=r.scope,strength=r.strength;
  input.premises.push({id,statement:r.statement,scope,strength});
  input.assessments.push({premise_id:id,source_id:"C",relation:"supports",reason:r.reason,quotes:[quote],scope,strength});
  input.steps.push({id,kind:"premise",premise_id:id,source_ids:["C"],scope,strength});
  evidence.push({premise_id:id,source_revision:review.source_revision,block_sha256:b.text_sha256,locator:{...b.locator,offset:r.offset,length:r.length},selection:r.candidate_id?"ranked_candidate":"editorial_recovery",review_status:"same_assistant_not_independent"});
 }
 const checked=prepareCatalog(input);
 if(checked.unavailable.length||evidence.some(e=>!checked.usable.some(u=>u.id===e.premise_id)))fail("extended_catalog_blocked");
 return {schema:"aha_archive_premise_return_v1",input,evidence,usable:checked.usable,counts:{reviewed_ranked:decisions.length,added_premises:evidence.length,recovered_missed:evidence.filter(e=>e.selection==="editorial_recovery").length,source_documents:3,declared_origin_groups:2,independently_approved:0},policy:{canonical_write:false,publication_allowed:false,model_calls:0,independent_review:"not_performed"}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [blocks,candidates,output,root]=process.argv.slice(2);
 const {createRequire}=await import("node:module"),{resolve}=await import("node:path");
 const require=createRequire(import.meta.url),registry=JSON.parse(await readFile(resolve(root,"data/kunnskapsgenerator/registry.v1.json"),"utf8"));
 const {validateRegistry}=require(resolve(root,"scripts/knowledge-generator-registry.cjs"));
 const {catalog}=await prepareHeatCase();
 const report=appendReviewedArchive({packet:JSON.parse(await readFile(blocks,"utf8")),inbox:JSON.parse(await readFile(candidates,"utf8")),registry,validateRegistry,base:catalog.input});
 await writeFile(output,JSON.stringify(report,null,2)+"\n");
 console.log("AHA_ARCHIVE_PREMISE_RETURN "+JSON.stringify({counts:report.counts,evidence:report.evidence,policy:report.policy}));
}
