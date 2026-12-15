// Explicit per-source review of exact archived article paragraphs.
import {createHash} from "node:crypto";
import {readOpenFullTextBlocks} from "./ahaResearchOpenFullText.js";
import {currentResearch} from "../experiments/insight-reasoning/research-agenda.mjs";
import {buildPremiseRegister,checkAttribution} from "../experiments/insight-reasoning/premise-register.mjs";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const fields=["population","setting","outcome","period","condition"];
const rank={observation:0,association:1,causal:2};
const str=(x,n=2000)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const validScope=s=>s&&fields.every(k=>s[k]===null||str(s[k],250));
const blocked=reason=>({status:"blocked",reason,matrix:[],verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false});
export function reviewOpenFullText({archiveContext,review,editorialApproval=false}={}){
 if(editorialApproval!==true||!str(review?.reviewerRef,160)||!validScope(review.scope)||!Object.hasOwn(rank,review.minimumStrength))return blocked("explicit_fulltext_review_required");
 try{
  const a=readOpenFullTextBlocks({...archiveContext,editorialApproval:true});
  if(a.status!=="archive_blocks_ready")return blocked(a.reason);
  const context=archiveContext.context.discoveryContext.context;
  const row=currentResearch(context).find(r=>r.id===a.researchId);
  if(!row||row.state!=="queued"||review.claim!==row.hypothesis_to_test||review.requestDigest!==a.requestDigest||review.archiveDigest!==a.archiveDigest||review.sourceSha256!==a.receipt.sha256)return blocked("review_snapshot_mismatch");
  if(row.evidence_requirement&&(!fields.every(k=>review.scope[k]===row.evidence_requirement.scope[k])||review.minimumStrength!==row.evidence_requirement.minimum_strength))return blocked("review_requirement_mismatch");
  const s=review.assessment;
  if(!s||!["supports","contradicts","not_addressed","uncertain"].includes(s.relation)||!str(s.reason)||!validScope(s.scope)||!(s.strength===null||Object.hasOwn(rank,s.strength))||!Array.isArray(s.locators)||s.locators.length>8)return blocked("invalid_assessment");
  const positive=["supports","contradicts"].includes(s.relation);
  if(positive&&!s.locators.length)return blocked("missing_evidence");
  const locators=s.locators.map(l=>{
   const b=a.blocks.find(b=>b.id===l?.blockId);
   if(!b||b.sha256!==l.blockSha256||!Number.isSafeInteger(l.offset)||l.offset<0||!Number.isSafeInteger(l.length)||l.length<12||l.length>1500||l.offset+l.length>b.text.length||b.text.slice(l.offset,l.offset+l.length)!==l.quote||!str(l.quote,1500))throw Error("unanchored_excerpt");
   return {blockId:b.id,blockSha256:b.sha256,section:b.section,offset:l.offset,length:l.length,quote:l.quote};
  });
  const source={id:"article:"+a.receipt.doi,url:a.receipt.url,text:a.blocks.map(b=>b.text).join("\n")};
  const originals=row.source_refs.map((ref,i)=>({id:"original:"+i,url:ref.url,text:context.documents.find(d=>d.id===ref.record_id).text}));
  const assessment={premise_id:"hypothesis",source_id:source.id,relation:s.relation,reason:s.reason,quotes:locators.map(l=>l.quote),scope:s.scope,strength:s.strength};
  const register=buildPremiseRegister({sources:[...originals,source],premises:[{id:"hypothesis",statement:review.claim,scope:review.scope,strength:review.minimumStrength}],assessments:[assessment]});
  let status=s.relation;
  if(positive){
   if(!Object.hasOwn(rank,s.strength)||rank[s.strength]<rank[review.minimumStrength])status="insufficient_strength";
   else{
    const check=checkAttribution({register,premise_id:"hypothesis",source_ids:[source.id],scope:review.scope,strength:review.minimumStrength});
    status=check.status==="supported"?"curated_support":check.status==="contradicted"?"curated_counterevidence":"scope_unresolved";
   }
  }
  const disposition=status==="curated_counterevidence"?"counterevidence_requires_review":status==="curated_support"?"support_requires_review":"evidence_not_established";
  const matrix=[{sourceId:source.id,doi:a.receipt.doi,pmcid:a.receipt.pmcid,license:a.receipt.license,sha256:a.receipt.sha256,status,reason:s.reason,locators,scope:s.scope,strength:s.strength,independence:"not-established",coverage:a.coverage}];
  const record={researchId:a.researchId,requestDigest:a.requestDigest,archiveDigest:a.archiveDigest,claim:review.claim,scope:review.scope,minimumStrength:review.minimumStrength,reviewerRef:review.reviewerRef,matrix,disposition};
  return {status:"reviewed_pending_independent_decision",...record,reviewDigest:hash(record),verifiedObservations:0,resolvedGaps:0,publicationAllowed:false,productionEnabled:false};
 }catch{return blocked("fulltext_review_validation_failed");}
}
