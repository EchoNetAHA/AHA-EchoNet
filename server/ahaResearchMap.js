// Review-only graph projection, using the existing scholarly synthesis and
// knowledge-gap detector. Shared articles are links for investigation, not
// proof that hypotheses transfer across populations or disciplines.
import {createHash} from "node:crypto";
import {previewResearchSynthesis} from "./ahaResearchSynthesis.js";
import {detectResearchGaps,stageResearchGaps} from "./ahaResearchGapDetector.js";
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const str=(x,n)=>typeof x==="string"&&x.trim()===x&&x.length>0&&x.length<=n;
const unique=(a,n,len)=>Array.isArray(a)&&a.length>0&&a.length<=n&&a.every(x=>str(x,len))&&new Set(a).size===a.length;
const blocked=reason=>({status:"blocked",reason,graph:null,publicationAllowed:false,canonicalWrite:false});
function prepare({cases,asOf,editorialApproval=false}={}){
 if(editorialApproval!==true||!Array.isArray(cases)||!cases.length||cases.length>8)return blocked("explicit_map_review_required");
 const rows=[],seen=new Set();
 for(const c of cases){
  if(!unique(c?.domains,6,120)||!unique(c.products,8,160)||!str(c.domainReviewRef,160)||!str(c.followupQuestion,4000))return blocked("explicit_domain_and_followup_required");
  const s=previewResearchSynthesis(c.synthesisContext);
  if(s.status!=="synthesis_pending_independent_review")return blocked("current_synthesis_required");
  if(seen.has(s.claimId))return blocked("duplicate_research_scope");
  seen.add(s.claimId);rows.push({s,domains:[...c.domains].sort(),products:[...c.products].sort(),domainReviewRef:c.domainReviewRef,followupQuestion:c.followupQuestion});
 }
 rows.sort((a,b)=>a.s.claimId.localeCompare(b.s.claimId));
 const nodes=new Map(),edges=new Map(),items=[],articleCases=new Map();
 const add=(id,nodeType,label,extra={})=>{
  const body={id,nodeType,label,...extra};
  const value={...body,revision:hash(body),truth_status:"not_evaluated",suggestion_only:true};
  if(nodes.has(id)&&JSON.stringify(nodes.get(id))!==JSON.stringify(value))throw Error("node_identity_conflict");
  nodes.set(id,value);return id;
 };
 const link=(from,to,relationType,ref)=>{
  const body={from,to,relationType,sourceRef:ref,review_required:true};
  const id="research-edge:"+hash(body);edges.set(id,{id,...body});
 };
 for(const {s,domains,products,domainReviewRef,followupQuestion} of rows){
  add(s.claimId,"research_hypothesis",s.claim,{requestDigest:s.requestDigest,scope:s.scope,minimumStrength:s.minimumStrength,disposition:s.disposition,concepts:domains,sourceType:"reviewed-synthesis"});
  for(const domain of domains){
   const id="research-domain:"+hash(domain);add(id,"concept",domain,{concepts:[domain]});link(s.claimId,id,"editorial_domain_assignment",domainReviewRef);
  }
  for(const a of s.articles){
   add(a.articleId,"research_article",a.doi,{sourceType:"scholarly-publication"});
   link(a.articleId,s.claimId,a.status,s.synthesisDigest);
   const refs=articleCases.get(a.articleId)??[];refs.push({claimId:s.claimId,domains});articleCases.set(a.articleId,refs);
   for(const versionId of a.versionIds){add(versionId,"research_article_version",a.doi,{articleId:a.articleId});link(versionId,a.articleId,"version_of",versionId);}
   for(const v of a.reviews){
    const reviewId="research-review:"+v.reviewDigest;
    add(reviewId,"research_review",v.status,{reviewDigest:v.reviewDigest,coverage:v.coverage});link(reviewId,v.versionId,"reviews_version",v.reviewDigest);link(reviewId,s.claimId,"assessment_for_hypothesis",v.reviewDigest);
   }
  }
  for(const p of s.audit.pairs.filter(p=>["shared-lineage","shared-risk"].includes(p.status))){
   link(p.sources[0],p.sources[1],p.status,s.synthesisDigest);
  }
  // A declared open investigation is not a proof that external knowledge
  // is absent. Keep the question unresolved until independent review.
  const scope="research-scope:"+hash([s.scope,s.minimumStrength]);
  items.push({claim:s.claimId,scope,question:followupQuestion,products,rules:[{id:"synthesis-review",kind:"insight-review",policyRef:"aha:research-map-v1",observed:{snapshotRef:"sha256:"+s.synthesisDigest,state:"pending"}}]});
 }
 const sharedPublications=[];
 for(const [articleId,refs] of articleCases){
  for(let i=0;i<refs.length;i++)for(let j=i+1;j<refs.length;j++){
   const a=refs[i],b=refs[j];
   if(a.domains.every(d=>b.domains.includes(d))&&b.domains.every(d=>a.domains.includes(d)))continue;
   sharedPublications.push({articleId,claims:[a.claimId,b.claimId],domains:[a.domains,b.domains],status:"cross-domain-investigation-candidate",transferability:"not-evaluated"});
  }
 }
 const scan=detectResearchGaps(items,asOf);
 if(!scan)return blocked("invalid_gap_projection");
 for(const g of scan.gaps){add(g.id,"research_gap",g.question,{sourceType:"pending-review",status:"open-review-need"});link(g.id,g.claim,"followup_for",g.reasons[0].snapshotRef);}
 const graph={nodes:[...nodes.values()].sort((a,b)=>a.id.localeCompare(b.id)),edges:[...edges.values()].sort((a,b)=>a.id.localeCompare(b.id))};
 const terms={asOf,graph,sharedPublications,scan};
 return {status:"research_map_ready_for_review",...terms,mapDigest:hash(terms),counts:{hypotheses:rows.length,articles:articleCases.size,nodes:graph.nodes.length,edges:graph.edges.length,followups:scan.gaps.length,crossDomainCandidates:sharedPublications.length},publicationAllowed:false,canonicalWrite:false,graphWrite:false,verifiedObservations:0,resolvedGaps:0,items};
}
export function previewResearchMap(args){
 try{const {items,...view}=prepare(args);return view;}catch{return blocked("research_map_validation_failed");}
}
// Rebuild map against current archives, bind exact digest and explicit IDs.
// Existing register owns persistence. Staging may partially succeed on busy
// storage; return its exact results, never launch research or publish.
export async function stageResearchMapFollowups({register,readCurrent,approval,editorialApproval=false}={}){
 if(editorialApproval!==true||typeof readCurrent!=="function"||typeof register?.registerGap!=="function"||!str(approval?.mapDigest,64)||!unique(approval.gapIds,8,160))return blocked("explicit_followup_staging_required");
 try{
  const p=prepare(await readCurrent());
  if(p.status!=="research_map_ready_for_review"||p.mapDigest!==approval.mapDigest||approval.gapIds.some(id=>!p.scan.gaps.some(g=>g.id===id)))return blocked("map_approval_mismatch");
  const q=prepare(await readCurrent());
  if(q.status!==p.status||q.mapDigest!==p.mapDigest)return blocked("map_context_changed");
  const result=await stageResearchGaps(register,q.items,q.asOf,approval.gapIds);
  if(!result)return blocked("followup_staging_failed");
  return {status:"staging_report",...result,publicationAllowed:false,canonicalWrite:false,graphWrite:false,automaticExecution:false};
 }catch{return blocked("followup_staging_failed");}
}

// Minimal, inert browser projection; never exports archive bytes or approvals.
export function exportResearchMap(args){
 const p=previewResearchMap(args);
 if(p.status!=="research_map_ready_for_review")return p;
 return {schema:"aha_research_map_export_v1",mapDigest:p.mapDigest,publicationAllowed:false,graphWrite:false,nodes:p.graph.nodes.map(({id,nodeType,label,revision})=>({id,nodeType,label,revision})),edges:p.graph.edges.map(({id,from,to,relationType})=>({id,from,to,relationType}))};
}
