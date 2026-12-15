// Read-only review of actual V23 SQLite receipts. No automatic entailment.
import {DatabaseSync} from "node:sqlite";
import {isAbsolute} from "node:path";
import {createHash} from "node:crypto";
import {TextDecoder} from "node:util";
import worker from "../scripts/knowledge-generator-research-queue.cjs";
import {previewCognitiveAcquisition} from "./ahaResearchCognitiveAcquisition.js";
import {currentResearch} from "../experiments/insight-reasoning/research-agenda.mjs";
import {buildPremiseRegister,checkAttribution} from "../experiments/insight-reasoning/premise-register.mjs";
const fields=["population","setting","outcome","period","condition"];
const rank={observation:0,association:1,causal:2};
const str=(x,n=2000)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const blocked=reason=>({status:"blocked",reason,matrix:[],verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false});
const validScope=s=>s&&fields.every(k=>s[k]===null||str(s[k],250));
export async function reviewCognitiveReceipts({context,packet,workerRef,mappings,approval,filename,researchId,review,editorialApproval=false}={}){
 if(editorialApproval!==true||!str(approval?.reviewRef,160)||!str(review?.reviewerRef,160)||!isAbsolute(filename??""))return blocked("explicit_review_required");
 let db;
 try{
  const p=await previewCognitiveAcquisition({context,packet,workerRef,mappings});
  if(p.status!=="awaiting_execution_review")return blocked("current_acquisition_unavailable");
  const v=p.preview;
  if(approval.approvalDigest!==v.approvalDigest||approval.maxRequests!==v.maxRequests||JSON.stringify(approval.candidateIds)!==JSON.stringify(v.candidateIds))return blocked("acquisition_approval_mismatch");
  const binding=v.requestBindings.find(b=>b.researchId===researchId);
  const row=currentResearch(context).find(r=>r.id===researchId);
  if(!binding||!row||row.state!=="queued"||review.claim!==row.hypothesis_to_test||review.requestDigest!==binding.requestDigest||!validScope(review.scope)||!Object.hasOwn(rank,review.minimumStrength))return blocked("review_claim_or_scope_mismatch");
  if(row.evidence_requirement&&(!fields.every(k=>review.scope[k]===row.evidence_requirement.scope[k])||review.minimumStrength!==row.evidence_requirement.minimum_strength))return blocked("review_requirement_mismatch");
  const plan=worker.planQueue(packet),selected=plan.candidates.slice(0,3);
  db=new DatabaseSync(filename,{readOnly:true});
  db.exec("BEGIN");
  const meta=db.prepare("SELECT digest FROM kg_v23_meta WHERE id=1").get();
  if(meta?.digest!==plan.planDigest)return blocked("ledger_plan_mismatch");
  const rows=db.prepare("SELECT id,priority,state,receipt FROM kg_v23_jobs ORDER BY priority").all();
  if(JSON.stringify(rows.map(x=>[x.id,x.priority]))!==JSON.stringify(selected.map(x=>[x.id,x.priority])))return blocked("ledger_jobs_mismatch");
  const mapped=new Set(mappings.filter(m=>m.researchGapId===binding.gapId).map(m=>m.candidateId));
  const sources=[],receipts=new Map();
  for(const j of rows.filter(j=>mapped.has(j.id))){
   if(j.state!=="retrieved")continue;
   const receipt=worker.validateReceipt(selected.find(c=>c.id===j.id),JSON.parse(j.receipt));
   const text=new TextDecoder("utf-8",{fatal:true}).decode(Buffer.from(receipt.bytesBase64,"base64"));
   sources.push({id:j.id,url:receipt.url,text});
   receipts.set(j.id,receipt);
  }
  db.exec("COMMIT");
  if(sources.length<2)return blocked("insufficient_retrieved_sources_for_register");
  if(!Array.isArray(review.assessments)||review.assessments.length>sources.length)return blocked("invalid_assessments");
  const assessments=review.assessments.map(a=>{
   if(!receipts.has(a?.sourceId)||receipts.get(a.sourceId).sha256!==a.sha256||!str(a.reason)||!validScope(a.scope))throw Error("invalid_receipt_assessment");
   return {premise_id:"hypothesis",source_id:a.sourceId,relation:a.relation,reason:a.reason,quotes:a.quotes,scope:a.scope,strength:a.strength};
  });
  const register=buildPremiseRegister({sources,premises:[{id:"hypothesis",statement:review.claim,scope:review.scope,strength:review.minimumStrength}],assessments});
  const matrix=sources.map(s=>{
   const a=register.assessments.hypothesis[s.id],receipt=receipts.get(s.id);
   const common={sourceId:s.id,url:s.url,sha256:receipt.sha256,evidenceRef:"sha256:"+receipt.sha256,independence:"not-established"};
   if(!a)return {...common,status:"not_assessed"};
   if(a.relation==="not_addressed"||a.relation==="uncertain")return {...common,status:a.relation,reason:a.reason};
   // Same minimum strength in both directions: weaker contradictions do not
   // override stronger claims. Existing scope checker handles exact context.
   if(!Object.hasOwn(rank,a.strength)||rank[a.strength]<rank[review.minimumStrength])return {...common,status:"insufficient_strength",direction:a.relation,reason:a.reason};
   const check=checkAttribution({register,premise_id:"hypothesis",source_ids:[s.id],scope:review.scope,strength:review.minimumStrength});
   return {...common,status:check.status==="supported"?"curated_support":check.status==="contradicted"?"curated_counterevidence":"scope_unresolved",reason:a.reason,quotes:a.quotes};
  });
  const support=matrix.filter(x=>x.status==="curated_support").length,counter=matrix.filter(x=>x.status==="curated_counterevidence").length;
  const disposition=counter?(support?"contested":"counterevidence_requires_review"):support?"support_requires_review":"evidence_not_established";
  const record={researchId,gapId:binding.gapId,requestDigest:binding.requestDigest,acquisitionDigest:v.approvalDigest,claim:review.claim,scope:review.scope,minimumStrength:review.minimumStrength,reviewerRef:review.reviewerRef,matrix,disposition};
  return {status:"reviewed_pending_independent_decision",...record,reviewDigest:hash(record),counts:{retrieved:sources.length,mapped:mapped.size,support,counter,unassessed:matrix.filter(x=>x.status==="not_assessed").length},verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false};
 }catch{return blocked("receipt_or_review_validation_failed");}
 finally{if(db)db.close();}
}
