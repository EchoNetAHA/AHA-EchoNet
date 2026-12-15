"use strict";
const {createHash}=require("node:crypto");
const {readSnapshot,norm}=require("./knowledge-generator-target-preview.cjs");
const {compareProducts}=require("./knowledge-generator-revised-target-review.cjs");
const {captureTarget}=require("./knowledge-generator-target-snapshot.cjs");
const {buildRevisedDossier}=require("./knowledge-generator-revised-dossier.cjs");
const observed=require("../data/kunnskapsgenerator/target-observation.v20.json");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const clone=x=>JSON.parse(JSON.stringify(x));
function importPreview(dossier,snapshot){
 const review=compareProducts(dossier,snapshot),s=readSnapshot(snapshot);
 const section=s.target.parsed.sections.find(x=>x.id===observed.sectionId),conceptModule=s.files[2],registry=s.registry.parsed;
 if(!Array.isArray(conceptModule.parsed.concepts)||!Array.isArray(s.target.parsed.selfCheck)||!Array.isArray(registry.claims)||!Array.isArray(registry.sources)||!section.paragraphClaimIds.every(x=>Array.isArray(x)&&x.every(id=>registry.claims.some(c=>c.id===id))))throw Error("Target import structure or existing claim linkage mismatch");
 const allConcepts=s.files.flatMap(f=>Array.isArray(f.parsed.concepts)?f.parsed.concepts:[]);
 if(!allConcepts.every(c=>typeof c.id==="string"&&typeof c.term==="string")||!registry.sources.every(x=>typeof x.id==="string"&&typeof x.url==="string")||!registry.claims.every(x=>typeof x.id==="string"))throw Error("Invalid existing target IDs");
 const sourceIds=new Set(registry.sources.map(x=>x.id)),claimIds=new Set(registry.claims.map(x=>x.id)),conceptIds=new Set(allConcepts.map(x=>x.id));
 const usedUrls=new Set(registry.sources.map(x=>x.url.replace(/\/$/,"")));
 const proposals=dossier.groups.flatMap(g=>g.proposals);
 const sourceRows=dossier.sources.map(x=>{
  const id="vit1-kg-"+x.id,url="https://www.rfc-editor.org/rfc/"+x.id+".txt";
  if(sourceIds.has(id)||usedUrls.has(url))throw Error("Existing source requires explicit reconciliation: "+x.id);
  sourceIds.add(id);usedUrls.add(url);
  return {id,label:x.id.toUpperCase().replace("RFC","RFC "),url,publisher:"RFC Editor",type:"technical-specification",source_location:"See bound proposal sections and line locators",sourceSha256:x.sha256,status:"proposed-review-not-canonical"};
 });
 const claimMap=new Map(),claims=proposals.map(p=>{
  const id="vit1-kg-"+p.id.replace(/^kg-v36:/,"");
  if(claimIds.has(id))throw Error("Claim ID collision");
  claimIds.add(id);claimMap.set(p.id,id);
  return {id,claim:p.text,source_ids:["vit1-kg-"+p.sourceId],classification:"proposed-technical-method-boundary",status:"proposed-review-not-verified",used_in:[section.id],proposalId:p.id,itemDigest:p.itemDigest,sourceSha256:p.sourceSha256,section:p.section,lines:[p.evidence.startLine,p.evidence.endLine],anchorDigest:p.evidence.digest,contextDigest:p.evidence.context.digest,limitation:p.limitation};
 });
 const paragraphs=[],concepts=[],selfCheck=[],held=[],sidecar=[];
 for(const item of review.items){
  if(item.existingMatches||item.internalMatches){held.push({productId:item.productId,reason:"lexical-match-requires-editorial-disposition"});continue;}
  const c=item.content,links=c.proposalIds.map(id=>claimMap.get(id));
  if(links.some(x=>!x))throw Error("Missing candidate claim");
  const common={productId:item.productId,claimIds:links,provenance:item.provenance,editorialStatus:"pending-independent-factual-and-semantic-review"};
  if(item.kind==="article")paragraphs.push({...common,heading:c.heading,paragraph:c.text});
  else if(item.kind==="terms"){
   const id="kg-"+item.productId.split(":")[1].slice(0,24);
   if(conceptIds.has(id)||allConcepts.some(x=>norm(x.term)===norm(c.term))){held.push({productId:item.productId,reason:"concept-id-or-term-collision"});continue;}
   conceptIds.add(id);concepts.push({...common,record:{id,term:c.term,definition:c.definition}});
  }else if(item.kind==="quiz"){
   if(s.target.parsed.selfCheck.some(x=>typeof x.question==="string"&&norm(x.question)===norm(c.question))){held.push({productId:item.productId,reason:"existing-question-collision"});continue;}
   selfCheck.push({...common,record:{question:c.question,answer:c.options[c.answerIndex]+" "+c.explanation}});
   sidecar.push({...common,options:c.options,answerIndex:c.answerIndex,explanation:c.explanation});
  }else throw Error("Unsupported candidate kind");
 }
 // A review artifact, not a canonical replacement: simulate append only on copies.
 const additions=[
  {path:s.target.path,blob:s.target.blob,locator:"sections/"+section.id+"/paragraphs",oldCount:section.paragraphs.length,rows:paragraphs.map(p=>p.paragraph)},
  {path:s.target.path,blob:s.target.blob,locator:"sections/"+section.id+"/paragraphClaimIds",oldCount:section.paragraphClaimIds.length,rows:paragraphs.map(p=>p.claimIds)},
  {path:conceptModule.path,blob:conceptModule.blob,locator:"concepts",oldCount:conceptModule.parsed.concepts.length,rows:concepts.map(p=>p.record)},
  {path:s.target.path,blob:s.target.blob,locator:"selfCheck",oldCount:s.target.parsed.selfCheck.length,rows:selfCheck.map(p=>p.record)}
 ];
 const originalArrays=[section.paragraphs,section.paragraphClaimIds,conceptModule.parsed.concepts,s.target.parsed.selfCheck];
 const appendChecks=additions.map((a,i)=>{
  const before=originalArrays[i],after=[...clone(before),...clone(a.rows)];
  if(JSON.stringify(after.slice(0,before.length))!==JSON.stringify(before))throw Error("Existing content not preserved");
  return {path:a.path,blob:a.blob,locator:a.locator,oldCount:a.oldCount,added:a.rows.length,previewCount:after.length,preservedPrefixDigest:hash(before),previewDigest:hash(after)};
 });
 const mapped=paragraphs.length+concepts.length+selfCheck.length;
 if(mapped+held.length!==review.items.length)throw Error("Product accounting mismatch");
 // All registry rows remain proposals; never emit verified claims or a canonical patch.
 const result={version:42,mode:"noncanonical-history-go-import-plan",target:review.target,reviewDigest:review.reviewDigest,packageDigest:review.packageDigest,dossierDigest:review.dossierDigest,placements:{paragraphs,concepts,selfCheck},registryProposals:{path:s.registry.path,blob:s.registry.blob,existingSources:registry.sources.length,existingClaims:registry.claims.length,sources:sourceRows,claims},quizSidecar:sidecar,held,appendChecks,summary:{products:review.items.length,mappedProducts:mapped,heldProducts:held.length,paragraphs:paragraphs.length,concepts:concepts.length,selfChecks:selfCheck.length,preservedQuizOptions:sidecar.reduce((n,q)=>n+q.options.length,0),sourceProposals:sourceRows.length,claimProposals:claims.length,existingRecordsRemoved:0,canonicalWrites:0,independentApprovals:0},editorialPlacementRationale:"Technical elaboration of the existing provenance section; concept definitions in application module; self-check is open-answer in target, preserve multiple-choice evidence separately.",blockers:["independent-factual-and-currency-review-required","semantic-duplication-review-required","explicit-target-owner-approval-required","target-claim-status-and-schema-validation-required","fresh-target-capture-and-target-ci-required"],canonicalPatch:null,publicationAllowed:false,writeEnabled:false,productionEnabled:false};
 return {...result,importDigest:hash(result)};
}
async function runImportPreview(directory,token=""){
 const dossier=buildRevisedDossier(directory),capture=await captureTarget({token}),plan=importPreview(dossier,capture.snapshot);
 if(plan.target.snapshotDigest!==capture.summary.snapshotDigest||plan.target.commit!==capture.summary.commit)throw Error("Target capture binding mismatch");
 return {plan,capture:capture.summary};
}
module.exports={importPreview,runImportPreview};
if(require.main===module){
 if(process.argv.length!==3){console.error("Usage: node scripts/knowledge-generator-history-go-import-preview.cjs ABSOLUTE_CYCLE_DIRECTORY");process.exitCode=1;}
 else runImportPreview(process.argv[2],process.env.GH_TOKEN||"").then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error("Import preview stopped: "+e.message);process.exitCode=1;});
}
