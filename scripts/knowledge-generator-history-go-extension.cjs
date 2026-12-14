"use strict";
const {createHash}=require("node:crypto");
const {mkdirSync,writeFileSync,readFileSync}=require("node:fs");
const {join,isAbsolute}=require("node:path");
const {runPreflight}=require("./knowledge-generator-history-go-preflight.cjs");
const {buildRevisedDossier}=require("./knowledge-generator-revised-dossier.cjs");
const {buildProducts}=require("./knowledge-generator-revised-products.cjs");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function validateExtension(x){
 const {extensionDigest,...body}=x;
 if(x.version!==44||x.mode!=="isolated-fagverk-extension-review-only"||extensionDigest!==hash(body)||x.runtimeAllowed!==false||x.canonicalImportAllowed!==false||x.publicationAllowed!==false||x.productionEnabled!==false||x.writeEnabled!==false||x.independentApprovals!==0)throw Error("Invalid extension envelope");
 if(!sha(x.preflightDigest)||!sha(x.packageDigest)||!sha(x.dossierDigest)||!x.base?.files?.length||!x.base?.validators?.length||!Array.isArray(x.products)||!Array.isArray(x.evidence)||!Array.isArray(x.sources))throw Error("Missing extension bindings");
 const ids=new Set(x.products.map(p=>p.id)),ev=new Map(x.evidence.map(e=>[e.proposalId,e])),src=new Map(x.sources.map(s=>[s.id,s]));
 if(ids.size!==x.products.length||ev.size!==x.evidence.length||src.size!==x.sources.length||x.products.length!==x.summary.products||ev.size!==x.summary.claims||src.size!==x.summary.sources)throw Error("Extension membership mismatch");
 for(const e of x.evidence){
  if(typeof e.premiseId!=="string"||!e.premiseId||e.relation!=="qualifies"||!src.has(e.sourceId)||src.get(e.sourceId).sha256!==e.sourceSha256||e.status!=="proposed-not-active"||e.modelEligible!==false||!sha(e.itemDigest)||!sha(e.evidence?.digest)||!sha(e.evidence?.context?.digest))throw Error("Evidence source binding mismatch");
 }
 for(const p of x.products){
  if(p.reviewStatus!=="awaiting-independent-review"||!["proposed-extension","held-for-reconciliation"].includes(p.disposition)||p.runtimeAllowed!==false||!Array.isArray(p.content.proposalIds)||!p.content.proposalIds.length||!Array.isArray(p.provenance)||p.provenance.length!==p.content.proposalIds.length)throw Error("Invalid extension product");
  for(const [i,id] of p.content.proposalIds.entries()){
   const e=ev.get(id),v=p.provenance[i];
   if(!e||v.proposalId!==id||v.itemDigest!==e.itemDigest||v.sourceSha256!==e.sourceSha256||v.sourceId!==e.sourceId||v.anchorDigest!==e.evidence.digest||v.contextDigest!==e.evidence.context.digest)throw Error("Product evidence binding mismatch");
  }
 }
 const q=x.products.filter(p=>p.kind==="quiz");
 if(q.some(p=>p.content.options?.length!==4||!Number.isInteger(p.content.answerIndex)||p.content.answerIndex<0||p.content.answerIndex>3)||q.reduce((n,p)=>n+p.content.options.length,0)!==x.summary.quizOptions)throw Error("Quiz preservation mismatch");
 if(x.summary.canonicalWrites!==0||x.summary.existingRecordsRemoved!==0||x.summary.proposedProducts!==x.products.filter(p=>p.disposition==="proposed-extension").length||x.summary.heldProducts!==x.products.filter(p=>p.disposition==="held-for-reconciliation").length)throw Error("Extension accounting mismatch");
 return x;
}
function buildExtension(preflight,dossier){
 const {preflightDigest,...body}=preflight;
 if(preflight.version!==43||preflightDigest!==hash(body)||preflight.canonicalPatch!==null||preflight.canonicalImportAllowed!==false||preflight.publicationAllowed!==false||preflight.writeEnabled!==false||!preflight.observedContractMatches)throw Error("Current observed target contract required");
 const p=preflight.reviewPackage,pack=buildProducts(dossier);
 if(p.dossierDigest!==pack.dossierDigest||p.packageDigest!==pack.packageDigest||!same(p.target,preflight.target))throw Error("Extension preflight/dossier binding mismatch");
 const proposed=[...p.placements.paragraphs,...p.placements.concepts,...p.placements.selfCheck],held=p.held;
 const membership=[...proposed,...held].map(x=>x.productId);
 if(membership.length!==pack.products.length||new Set(membership).size!==membership.length||pack.products.some(x=>!membership.includes(x.id)))throw Error("Incomplete extension membership");
 const products=pack.products.map(x=>{
  const candidate=proposed.find(y=>y.productId===x.id),deferred=held.find(y=>y.productId===x.id);
  if(candidate&&!same(candidate.provenance,x.provenance))throw Error("Preflight provenance mismatch");
  return {id:x.id,kind:x.kind,content:x.content,provenance:x.provenance,disposition:candidate?"proposed-extension":"held-for-reconciliation",reason:deferred?.reason||null,reviewStatus:"awaiting-independent-review",runtimeAllowed:false};
 });
 const evidence=dossier.groups.flatMap(g=>g.proposals.map(e=>({premiseId:g.premiseId,proposalId:e.id,itemDigest:e.itemDigest,text:e.text,relation:e.relation,limitation:e.limitation,sourceId:e.sourceId,sourceSha256:e.sourceSha256,section:e.section,evidence:e.evidence,currencyStatus:e.currencyStatus||"not-fully-reviewed",status:"proposed-not-active",modelEligible:false})));
 const extension={version:44,mode:"isolated-fagverk-extension-review-only",extensionId:"vitenskap-digital-evidence-001",title:pack.title,base:{repository:p.target.repository,chapterId:p.target.chapterId,sectionId:p.target.sectionId,commit:p.target.commit,snapshotDigest:p.target.snapshotDigest,files:p.target.files,validators:preflight.validators},preflightDigest,importDigest:p.importDigest,dossierDigest:pack.dossierDigest,packageDigest:pack.packageDigest,products,evidence,sources:dossier.sources,limitations:pack.limitations,baselinePolicy:"keep-existing-module-and-validator-bytes-unchanged",summary:{products:products.length,proposedProducts:proposed.length,heldProducts:held.length,articleSections:products.filter(p=>p.kind==="article").length,terms:products.filter(p=>p.kind==="terms").length,quiz:products.filter(p=>p.kind==="quiz").length,quizOptions:products.filter(p=>p.kind==="quiz").reduce((n,p)=>n+p.content.options.length,0),claims:evidence.length,sources:dossier.sources.length,canonicalWrites:0,existingRecordsRemoved:0},releaseRequirements:preflight.remainingChecks,independentApprovals:0,runtimeAllowed:false,canonicalImportAllowed:false,publicationAllowed:false,writeEnabled:false,productionEnabled:false};
 return validateExtension({...extension,extensionDigest:hash(extension)});
}
function stageExtension(extension,directory){
 validateExtension(extension);
 if(typeof directory!=="string"||!isAbsolute(directory))throw Error("Absolute review staging directory required");
 mkdirSync(directory,{recursive:true,mode:0o700});
 const filename=join(directory,extension.extensionId+"-"+extension.extensionDigest+".json");
 const bytes=JSON.stringify(extension,null,2)+"\n";
 try{writeFileSync(filename,bytes,{flag:"wx",mode:0o600});}
 catch(e){if(e.code!=="EEXIST"||readFileSync(filename,"utf8")!==bytes)throw Error("Existing extension differs; no overwrite");}
 return {filename,extensionDigest:extension.extensionDigest,products:extension.summary.products,canonicalWrites:0};
}
async function runExtension(directory,stageDirectory,token=""){
 const {preflight}=await runPreflight(directory,token),dossier=buildRevisedDossier(directory);
 const extension=buildExtension(preflight,dossier),staged=stageExtension(extension,stageDirectory);
 return {extension,staged};
}
module.exports={validateExtension,buildExtension,stageExtension,runExtension};
if(require.main===module){
 if(process.argv.length!==4){console.error("Usage: node scripts/knowledge-generator-history-go-extension.cjs ABSOLUTE_CYCLE_DIRECTORY ABSOLUTE_REVIEW_STAGING_DIRECTORY");process.exitCode=1;}
 else runExtension(process.argv[2],process.argv[3],process.env.GH_TOKEN||"").then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error("Extension stopped: "+e.message);process.exitCode=1;});
}
