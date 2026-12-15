"use strict";
const {createHash}=require("node:crypto");
const {readSnapshot,norm,score,flatten}=require("./knowledge-generator-target-preview.cjs");
const {captureTarget}=require("./knowledge-generator-target-snapshot.cjs");
const {buildRevisedDossier}=require("./knowledge-generator-revised-dossier.cjs");
const {buildProducts}=require("./knowledge-generator-revised-products.cjs");
const observed=require("../data/kunnskapsgenerator/target-observation.v20.json");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
function fields(p){
 const c=p.content;
 if(p.kind==="article")return [{field:"heading",text:c.heading},{field:"text",text:c.text}];
 if(p.kind==="terms")return [{field:"term",text:c.term},{field:"definition",text:c.definition}];
 if(p.kind==="quiz")return [{field:"question",text:c.question},{field:"explanation",text:c.explanation},{field:"correct-answer",text:c.options[c.answerIndex]}];
 throw Error("Unknown product kind");
}
function compareProducts(dossier,snapshot){
 // Rebuild the authored package from the source-bound dossier, not a caller-supplied package.
 const pack=buildProducts(dossier),s=readSnapshot(snapshot),corpus=[],previous=[];
 for(const f of s.files)flatten(f.parsed,"",corpus,f.path);
 const items=pack.products.map(p=>{
  const texts=fields(p),matches=[];
  for(const t of texts){
   const n=norm(t.text);
   if(!n)continue;
   for(const c of [...corpus,...previous]){
    const exact=n===norm(c.text),similarity=exact?1:score(t.text,c.text);
    if(exact||similarity>=0.5)matches.push({field:t.field,scope:c.file==="candidate-package"?"within-package":"existing-chapter",file:c.file,path:c.path,existingText:c.text,kind:exact?"normalized-exact":"lexical-overlap",similarity:Math.round(similarity*1000)/1000});
   }
  }
  matches.sort((a,b)=>b.similarity-a.similarity||a.file.localeCompare(b.file)||a.path.localeCompare(b.path)||a.field.localeCompare(b.field));
  const existing=matches.filter(m=>m.scope==="existing-chapter"),internal=matches.filter(m=>m.scope==="within-package");
  const classify=a=>a.some(m=>m.kind==="normalized-exact")?"normalized-exact-review":a.length?"lexical-overlap-review":"no-lexical-match-not-semantic-clearance";
  for(const t of texts)previous.push({file:"candidate-package",path:p.id+"/"+t.field,text:t.text});
  return {productId:p.id,kind:p.kind,content:p.content,provenance:p.provenance,existingChapterStatus:classify(existing),withinPackageStatus:classify(internal),existingMatches:existing.length,internalMatches:internal.length,existingMatchExamples:existing.slice(0,10),internalMatchExamples:internal.slice(0,10),editorialStatus:"awaiting-independent-review",semanticDuplicateReview:"not-performed",proposedPlacement:p.kind==="article"?"section-paragraph-review":p.kind==="terms"?"terminology-review":"self-check-review",publicationAllowed:false,writeEnabled:false};
 });
 const target={repository:s.repository,commit:s.commit,chapterId:observed.chapterId,sectionId:observed.sectionId,scope:observed.scope,files:s.files.map(f=>({path:f.path,blob:f.blob})),snapshotDigest:hash(snapshot)};
 const summary={products:items.length,corpusStrings:corpus.length,comparedFields:pack.products.reduce((n,p)=>n+fields(p).length,0),existingExactProducts:items.filter(i=>i.existingChapterStatus==="normalized-exact-review").length,existingOverlapProducts:items.filter(i=>i.existingChapterStatus==="lexical-overlap-review").length,existingNoMatchProducts:items.filter(i=>i.existingChapterStatus==="no-lexical-match-not-semantic-clearance").length,internalMatchProducts:items.filter(i=>i.internalMatches>0).length,existingMatches:items.reduce((n,i)=>n+i.existingMatches,0),internalMatches:items.reduce((n,i)=>n+i.internalMatches,0),semanticClearances:0};
 const result={version:41,mode:"read-only-revised-product-target-review",packageDigest:pack.packageDigest,dossierDigest:pack.dossierDigest,target,summary,items,method:"normalized-exact-or-token-jaccard-at-least-0.5; not semantic equivalence",canonicalPatch:null,independentApprovals:0,ownerApproval:false,modelCalls:0,publicationAllowed:false,writeEnabled:false,productionEnabled:false,blockers:["independent-factual-and-currency-review-required","semantic-duplicate-review-required","fresh-target-commit-check-required","target-owner-approval-and-ci-required"]};
 return {...result,reviewDigest:hash(result)};
}
async function runTargetReview(directory,token=""){
 const d=buildRevisedDossier(directory),capture=await captureTarget({token});
 const review=compareProducts(d,capture.snapshot);
 if(review.target.snapshotDigest!==capture.summary.snapshotDigest||review.target.commit!==capture.summary.commit)throw Error("Target capture binding mismatch");
 return {review,capture:capture.summary};
}
module.exports={compareProducts,runTargetReview};
if(require.main===module){
 if(process.argv.length!==3){console.error("Usage: node scripts/knowledge-generator-revised-target-review.cjs ABSOLUTE_CYCLE_DIRECTORY");process.exitCode=1;}
 else runTargetReview(process.argv[2],process.env.GH_TOKEN||"").then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error("Target review stopped: "+e.message);process.exitCode=1;});
}
