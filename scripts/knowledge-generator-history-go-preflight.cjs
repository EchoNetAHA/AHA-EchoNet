"use strict";
const {createHash}=require("node:crypto");
const {readSnapshot}=require("./knowledge-generator-target-preview.cjs");
const {captureTarget,request}=require("./knowledge-generator-target-snapshot.cjs");
const {importPreview}=require("./knowledge-generator-history-go-import-preview.cjs");
const {buildRevisedDossier}=require("./knowledge-generator-revised-dossier.cjs");
const contract=require("../data/kunnskapsgenerator/history-go-target-contract.v43.json");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
function assessCompatibility(plan,snapshot,validatorObservations){
 const s=readSnapshot(snapshot),{importDigest,...body}=plan;
 if(importDigest!==hash(body)||plan.version!==42||plan.canonicalPatch!==null||plan.publicationAllowed!==false||plan.writeEnabled!==false||plan.target.commit!==s.commit||plan.target.snapshotDigest!==hash(snapshot))throw Error("Bound V42 preview required");
 if(!Array.isArray(validatorObservations)||validatorObservations.length!==contract.validators.length)throw Error("Target validator observations required");
 const validators=contract.validators.map(v=>{
  const a=validatorObservations.find(x=>x.path===v.path);
  if(!a||a.commit!==s.commit||typeof a.blob!=="string"||! /^[a-f0-9]{40}$/.test(a.blob))throw Error("Invalid validator observation");
  return {...v,observedBlob:a.blob,unchanged:a.blob===v.blob};
 });
 const matched=validators.every(v=>v.unchanged);
 const counts={moduleParagraphsBefore:s.target.parsed.sections.reduce((n,x)=>n+x.paragraphs.length,0),moduleSelfChecksBefore:s.target.parsed.selfCheck.length};
 counts.moduleParagraphsAfter=counts.moduleParagraphsBefore+plan.placements.paragraphs.length;
 counts.moduleSelfChecksAfter=counts.moduleSelfChecksBefore+plan.placements.selfCheck.length;
 const checks=[];
 const add=(id,pass,actual,required)=>checks.push({id,status:matched?(pass?"pass":"blocked"):"requires-contract-reinspection",actual,required});
 add("digital-paragraph-count",counts.moduleParagraphsAfter===contract.rules.digitalModuleParagraphCount,counts.moduleParagraphsAfter,contract.rules.digitalModuleParagraphCount);
 add("digital-self-check-count",counts.moduleSelfChecksAfter===contract.rules.digitalModuleSelfCheckCount,counts.moduleSelfChecksAfter,contract.rules.digitalModuleSelfCheckCount);
 for(const x of [contract.rules.unit1MinimumParagraphLength,contract.rules.digitalModuleMinimumParagraphLength]){
  const short=plan.placements.paragraphs.filter(p=>p.paragraph.length<x).map(p=>({productId:p.productId,length:p.paragraph.length}));
  add("minimum-paragraph-length-"+x,!short.length,short,x);
 }
 const proposed=plan.registryProposals.claims.filter(x=>x.status!==contract.rules.canonicalClaimStatus);
 add("canonical-claim-status",!proposed.length,proposed.length+" unverified proposed claims",contract.rules.canonicalClaimStatus);
 const refs=new Set(plan.placements.paragraphs.flatMap(p=>p.claimIds)),orphans=plan.registryProposals.claims.filter(c=>!refs.has(c.id)).map(c=>c.id);
 add("new-claim-usage",!orphans.length,orphans,"no orphan proposed claims");
 const packageForReview={version:43,mode:"separate-nonruntime-editorial-review-package",target:plan.target,importDigest,dossierDigest:plan.dossierDigest,packageDigest:plan.packageDigest,placements:plan.placements,registryProposals:plan.registryProposals,quizSidecar:plan.quizSidecar,held:plan.held,reviewStatus:"pending",publicationAllowed:false,writeEnabled:false,productionEnabled:false};
 const result={version:43,mode:"read-only-target-contract-preflight",target:plan.target,contractDigest:hash(contract),validators,observedContractMatches:matched,counts,checks,summary:{products:plan.summary.products,preservedProducts:plan.summary.mappedProducts,heldProducts:plan.summary.heldProducts,blockedChecks:checks.filter(c=>c.status==="blocked").length,unresolvedChecks:checks.filter(c=>c.status==="requires-contract-reinspection").length,canonicalWrites:0},recommendation:"Preserve all items in a nonruntime review package; do not append to locked module until target owner approves an explicit extension contract and factual review is complete.",remainingChecks:["independent-factual-review","source-currency-and-errata-review","cross-chapter-semantic-originality","target-owner-approval","target-validator-extension-policy","regenerate-release-manifest-and-run-full-target-ci"],reviewPackage:packageForReview,canonicalImportAllowed:false,canonicalPatch:null,independentApprovals:0,modelCalls:0,publicationAllowed:false,writeEnabled:false,productionEnabled:false};
 return {...result,preflightDigest:hash(result)};
}
async function runPreflight(directory,token=""){
 const dossier=buildRevisedDossier(directory),{snapshot,summary}=await captureTarget({token}),plan=importPreview(dossier,snapshot);
 const observations=[];
 for(const v of contract.validators){
  const m=await request("/contents/"+v.path+"?ref="+snapshot.commit,globalThis.fetch,token);
  if(m.type!=="file"||m.path!==v.path||! /^[a-f0-9]{40}$/.test(m.sha))throw Error("Invalid target validator metadata");
  observations.push({path:v.path,commit:snapshot.commit,blob:m.sha});
 }
 const h=await request("/git/ref/heads/main",globalThis.fetch,token);
 if(h.object?.sha!==snapshot.commit)throw Error("Target main moved during preflight");
 return {preflight:assessCompatibility(plan,snapshot,observations),capture:summary};
}
module.exports={assessCompatibility,runPreflight};
if(require.main===module){
 if(process.argv.length!==3){console.error("Usage: node scripts/knowledge-generator-history-go-preflight.cjs ABSOLUTE_CYCLE_DIRECTORY");process.exitCode=1;}
 else runPreflight(process.argv[2],process.env.GH_TOKEN||"").then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error("Target preflight stopped: "+e.message);process.exitCode=1;});
}
