// Local return path from a journal-bound archive to an editorial premise draft.
// Re-extract from verified bytes; never trust an externally supplied block packet.
// No retrieval, model call, automatic approval, or canonical knowledge writes.
import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {createHash} from "node:crypto";
import {publicSourceEntry} from "./public-source-collector.mjs";
import {verifyCollectedResearch} from "./research-worker-journal.mjs";
import {buildPremiseRegister,checkAttribution} from "./premise-register.mjs";
const exec=promisify(execFile);
const hash=x=>createHash("sha256").update(x).digest("hex");
const str=(x,max=2000)=>typeof x==="string"&&x.trim().length>0&&x.length<=max;
const fields=["population","setting","outcome","period","condition"];
const strengths=["observation","association","causal","definition"];
const blocked=reason=>({status:"blocked",reason,model_calls:0,source_requests:0,canonical_write:false});
export async function reviewCollectedSource({archiveRoot,context,source_id,review,editorialApproval=false}={}){
 if(editorialApproval!==true)return blocked("explicit_editorial_review_required");
 if(!str(archiveRoot,4096)||!publicSourceEntry(source_id))return blocked("unsupported_review_source");
 try{
  const journalPath=join(archiveRoot,"research.json");
  const rawJournal=await readFile(journalPath,"utf8");
  if(rawJournal.length>2000000)return blocked("journal_size_limit");
  const verified=verifyCollectedResearch({snapshot:JSON.parse(rawJournal),context,source_id});
  if(verified.status!=="collected_research_current")return blocked(verified.reason);
  const q=verified.request;
  if(!review||review.question!==q.question||!str(review.reviewer_id,120)||!str(review.review_id,120)||!str(review.reason)||!str(review.statement)||!["supports","contradicts","not_addressed","uncertain"].includes(review.relation)||!strengths.includes(review.strength)||!review.scope||!fields.every(k=>review.scope[k]===null||str(review.scope[k],300)))return blocked("invalid_editorial_assessment");
  const script=fileURLToPath(new URL("./extract-archived-source.py",import.meta.url));
  const {stdout}=await exec("python3",[script,archiveRoot,"-",verified.journal_id,source_id],{timeout:15000,maxBuffer:2000000});
  if(await readFile(journalPath,"utf8")!==rawJournal)return blocked("journal_changed_during_review");
  const packet=JSON.parse(stdout);
  if(packet.source?.id!==source_id||packet.source.url!==publicSourceEntry(source_id).url||packet.source.sha256!==verified.receipt.sha256||packet.source.bytes!==verified.receipt.bytes||packet.source.retrieved_at!==verified.receipt.retrieved_at)return blocked("archive_receipt_mismatch");
  const positive=["supports","contradicts"].includes(review.relation);
  let block=null,quote=null;
  if(review.locator!==null){
   const loc=review.locator;
   block=packet.blocks.find(b=>b.id===loc?.block_id);
   if(!block||block.text_sha256!==loc.block_sha256||!Number.isSafeInteger(loc.offset)||loc.offset<0||!Number.isSafeInteger(loc.length)||loc.length<12||loc.length>1500||loc.offset+loc.length>block.text.length)return blocked("invalid_review_locator");
   quote=block.text.slice(loc.offset,loc.offset+loc.length);
   if(quote!==loc.quote||!str(quote,1500))return blocked("review_quote_mismatch");
  }else if(positive)return blocked("missing_review_evidence");
  // A source already in the original question is not new evidence.
  if(q.source_refs.some(r=>r.url===packet.source.url))return blocked("source_already_in_original_basis");
  const scope=Object.fromEntries(fields.map(k=>[k,review.scope[k]]));
  const source={id:"archive:"+source_id+":"+packet.source.sha256,url:packet.source.url,text:packet.blocks.map(b=>b.text).join("\n")};
  const id=hash(JSON.stringify([q.id,source.id,review.statement,scope,review.strength]));
  const premise={id,statement:review.statement,scope,strength:review.strength};
  const assessment={premise_id:id,source_id:source.id,relation:review.relation,reason:review.reason,quotes:quote?[quote]:[],scope,strength:positive?review.strength:null};
  // Reuse the existing attribution checker with the original current source
  // snapshots; only the collected source receives this editorial assessment.
  const originals=q.source_refs.map((ref,i)=>({id:"original:"+(i+1),url:ref.url,text:context.documents.find(d=>d.id===ref.record_id).text}));
  const register=buildPremiseRegister({sources:[...originals,source],premises:[premise],assessments:[assessment]});
  const attribution=checkAttribution({register,premise_id:id,source_ids:[source.id],scope,strength:review.strength});
  return {status:"editorial_assessment_ready_for_review",research_id:q.parent_research_id,request_id:q.id,question:q.question,hypothesis:q.hypothesis_to_test,source_revision:packet.source.sha256,review:{reviewer_id:review.reviewer_id,review_id:review.review_id,identity_verified:false},locator:block?{block_id:block.id,heading:block.locator.heading,offset:review.locator.offset,length:review.locator.length,block_sha256:block.text_sha256}:null,source,premise,assessment,attribution,explanation_status:"not_reassessed",requires_independent_review:true,automatic_binding:false,canonical_write:false,publication_allowed:false,model_calls:0,source_requests:0};
 }catch{return blocked("archive_or_review_validation_failed");}
}
