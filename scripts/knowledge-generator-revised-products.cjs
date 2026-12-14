"use strict";
const {createHash}=require("node:crypto");
const {buildRevisedDossier}=require("./knowledge-generator-revised-dossier.cjs");
const authored=require("../data/kunnskapsgenerator/revised-editorial-draft.v40.json");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const valid=(x,n)=>typeof x==="string"&&x.trim().length>0&&x.length<=n;
const keys=(o,ks)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k));
const bounded=(a,min,max)=>Array.isArray(a)&&a.length>=min&&a.length<=max;
const normalized=s=>s.trim().toLowerCase().replace(/\s+/g," ");
function buildProducts(dossier,draft=authored){
 const {dossierDigest,...body}=dossier;
 if(dossier.version!==39||dossier.mode!=="revised-dossier-review-candidate"||dossierDigest!==hash(body)||dossier.modelEligible!==false||dossier.publicationAllowed!==false||dossier.acceptedRevisions!==0||!Array.isArray(dossier.groups)||!Array.isArray(dossier.sources))throw Error("Bound review-only dossier required");
 const proposals=dossier.groups.flatMap(g=>g.proposals),ids=new Map(proposals.map(p=>[p.id,p]));
 if(!proposals.length||ids.size!==proposals.length||proposals.some(p=>p.status!=="proposed-not-active"||p.modelEligible!==false||!dossier.sources.some(s=>s.id===p.sourceId&&s.sha256===p.sourceSha256&&s.proposalIds.includes(p.id))))throw Error("Invalid proposal registry");
 const refs=a=>bounded(a,1,3)&&new Set(a).size===a.length&&a.every(id=>ids.has(id));
 if(!keys(draft,["version","origin","title","article","terms","quiz","limitations"])||draft.version!==40||draft.origin!=="assistant-authored-editorial-draft"||!valid(draft.title,160)||!bounded(draft.article,1,12)||!bounded(draft.terms,1,20)||!bounded(draft.quiz,1,20)||!bounded(draft.limitations,1,8)||!draft.limitations.every(s=>valid(s,800)))throw Error("Invalid editorial draft");
 for(const a of draft.article)if(!keys(a,["heading","text","proposalIds"])||!valid(a.heading,120)||!valid(a.text,2400)||!refs(a.proposalIds))throw Error("Invalid article item");
 for(const t of draft.terms)if(!keys(t,["term","definition","proposalIds"])||!valid(t.term,100)||!valid(t.definition,1000)||!refs(t.proposalIds))throw Error("Invalid term");
 for(const q of draft.quiz)if(!keys(q,["question","options","answerIndex","explanation","proposalIds"])||!valid(q.question,400)||!bounded(q.options,4,4)||!q.options.every(s=>valid(s,250))||new Set(q.options.map(normalized)).size!==4||!Number.isInteger(q.answerIndex)||q.answerIndex<0||q.answerIndex>3||!valid(q.explanation,800)||!refs(q.proposalIds))throw Error("Invalid quiz");
 for(const [items,key] of [[draft.article,"heading"],[draft.terms,"term"],[draft.quiz,"question"]])if(new Set(items.map(x=>normalized(x[key]))).size!==items.length)throw Error("Duplicate product");
 const used=new Set(draft.article.flatMap(a=>a.proposalIds));
 if(proposals.some(p=>!used.has(p.id)))throw Error("Article must cover every proposal");
 const provenance=id=>{const p=ids.get(id);return {proposalId:id,itemDigest:p.itemDigest,sourceId:p.sourceId,sourceSha256:p.sourceSha256,section:p.section,anchorDigest:p.evidence.digest,contextDigest:p.evidence.context.digest,limitation:p.limitation};};
 const products=[];
 for(const kind of ["article","terms","quiz"]){
  for(const content of draft[kind]){
   const item={kind,content,provenance:content.proposalIds.map(provenance),status:"awaiting-independent-review",publicationAllowed:false,writeEnabled:false};
   products.push({...item,id:"kg-v40:"+hash(item)});
  }
 }
 const result={version:40,mode:"review-only-editorial-product-package",origin:draft.origin,dossierDigest,title:draft.title,limitations:draft.limitations,products,summary:{articleSections:draft.article.length,terms:draft.terms.length,quiz:draft.quiz.length,products:products.length,coveredProposals:used.size,sourceVersions:new Set(products.flatMap(p=>p.provenance.map(r=>r.sourceId))).size,modelGeneratedProducts:0,independentlyApprovedProducts:0},independentReview:"not-reviewed",targetDuplicateCheck:"not-performed",modelCalls:0,publicationAllowed:false,writeEnabled:false,productionEnabled:false};
 return {...result,packageDigest:hash(result)};
}
module.exports={buildProducts};
if(require.main===module){
 try{if(process.argv.length!==3)throw Error("Usage: node scripts/knowledge-generator-revised-products.cjs ABSOLUTE_CYCLE_DIRECTORY");console.log(JSON.stringify(buildProducts(buildRevisedDossier(process.argv[2])),null,2));}
 catch(e){console.error("Revised products stopped: "+e.message);process.exitCode=1;}
}
