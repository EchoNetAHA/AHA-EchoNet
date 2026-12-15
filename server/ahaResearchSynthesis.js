// Evidence synthesis, not a meta-analysis or an automatic truth decision.
// Every historical library assessment must be revalidated from its archive.
import {createHash} from "node:crypto";
import {reviewOpenFullText} from "./ahaResearchFullTextReview.js";
import {searchResearchLibrary} from "./ahaResearchLibrary.js";
import {auditResearchSources} from "./ahaResearchSourceLineage.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const str=(x,n)=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=n;
const fields=["population","setting","outcome","period","condition"];
const blocked=reason=>({status:"blocked",reason,verifiedObservations:0,resolvedGaps:0,publicationAllowed:false});
export function previewResearchSynthesis({filename,receiptContexts,lineageRecords,reviewRef,editorialApproval=false}={}){
 if(editorialApproval!==true||!str(reviewRef,160)||!Array.isArray(receiptContexts)||receiptContexts.length<2||receiptContexts.length>16||receiptContexts.some(c=>c?.kind!=="open-fulltext"))return blocked("explicit_synthesis_review_required");
 try{
  const reviews=receiptContexts.map(c=>reviewOpenFullText(c));
  if(reviews.some(r=>r.status!=="reviewed_pending_independent_decision"))return blocked("current_article_reviews_required");
  if(new Set(reviews.map(r=>r.reviewDigest)).size!==reviews.length)return blocked("duplicate_review");
  const first=reviews[0],claimId="synthesis:"+hash([first.requestDigest,first.claim,fields.map(k=>first.scope[k]),first.minimumStrength]);
  if(reviews.some(r=>r.researchId!==first.researchId||r.requestDigest!==first.requestDigest||r.claim!==first.claim||r.minimumStrength!==first.minimumStrength||!fields.every(k=>r.scope[k]===first.scope[k])))return blocked("incomparable_research_context");
  const groups=new Map();
  for(const r of reviews){
   const m=r.matrix[0],articleId="article:"+hash(m.doi),versionId="article-version:"+hash([m.doi,m.sha256]);
   const historical=searchResearchLibrary({filename,doi:m.doi,requestDigest:r.requestDigest,localReadApproved:true,limit:100});
   if(historical.status!=="historical_review_matches"||!historical.matches.some(x=>x.article.versionId===versionId&&x.evidence.reviewDigest===r.reviewDigest))return blocked("review_not_in_library");
   const row=groups.get(articleId)??{articleId,doi:m.doi,versions:new Set(),reviews:[]};
   row.versions.add(versionId);row.reviews.push({reviewDigest:r.reviewDigest,versionId,reviewerRef:r.reviewerRef,status:m.status,sha256:m.sha256,coverage:m.coverage});groups.set(articleId,row);
  }
  const articles=[...groups.values()].map(a=>{
   const support=a.reviews.some(r=>r.status==="curated_support"),counter=a.reviews.some(r=>r.status==="curated_counterevidence");
   return {articleId:a.articleId,doi:a.doi,versionIds:[...a.versions].sort(),reviews:a.reviews.sort((a,b)=>a.reviewDigest.localeCompare(b.reviewDigest)),status:a.versions.size>1?"version_conflict":support&&counter?"editorial_disagreement":support?"curated_support":counter?"curated_counterevidence":"evidence_not_established"};
  }).sort((a,b)=>a.articleId.localeCompare(b.articleId));
  const comparable=articles.filter(a=>["curated_support","curated_counterevidence"].includes(a.status));
  // Unknown is the default; an explicit provenance record is not proof.
  const unknown=articles.map(a=>({claim:claimId,id:a.articleId,kind:"unknown",parents:[],risks:[],lineageComplete:false,risksComplete:false,evidence:"review:"+a.reviews[0].reviewDigest}));
  const records=lineageRecords===undefined?unknown:lineageRecords;
  const audit=auditResearchSources(claimId,records,articles.map(a=>a.articleId));
  if(!audit)return blocked("invalid_claim_scoped_lineage");
  const directionAudit=direction=>{
   const selected=comparable.filter(a=>a.status===direction).map(a=>a.articleId);
   return selected.length?auditResearchSources(claimId,records,selected):null;
  };
  const support=directionAudit("curated_support"),counter=directionAudit("curated_counterevidence");
  if(comparable.some(a=>a.status==="curated_support")&&!support||comparable.some(a=>a.status==="curated_counterevidence")&&!counter)return blocked("invalid_directional_lineage");
  const disagreements=articles.filter(a=>["editorial_disagreement","version_conflict"].includes(a.status)).length;
  const disposition=disagreements?"article_review_conflict_requires_review":support&&counter?"contested":counter?"counterevidence_requires_review":support?"support_requires_review":"evidence_not_established";
  const record={claimId,researchId:first.researchId,requestDigest:first.requestDigest,claim:first.claim,scope:first.scope,minimumStrength:first.minimumStrength,reviewRef,articles,audit,support,counter,disposition};
  return {status:"synthesis_pending_independent_review",...record,synthesisDigest:hash(record),counts:{reviews:reviews.length,articles:articles.length,support:support?.sourceCount??0,counter:counter?.sourceCount??0,disagreements},statisticalIndependence:"not-established",verifiedObservations:0,resolvedGaps:0,publicationAllowed:false};
 }catch{return blocked("synthesis_validation_failed");}
}
