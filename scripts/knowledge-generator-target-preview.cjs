"use strict";
const {createHash}=require("node:crypto");
const {assessEvaluation}=require("./knowledge-generator-evaluation.cjs");
const observed=require("../data/kunnskapsgenerator/target-observation.v20.json");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
function blobHash(raw){const b=Buffer.from(raw,"utf8");return createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex");}
function readSnapshot(snapshot){
 if(snapshot?.repository!==observed.repository||snapshot.chapterId!==observed.chapterId||typeof snapshot.commit!=="string"||!/^[a-f0-9]{40}$/.test(snapshot.commit)||!Array.isArray(snapshot.files)||snapshot.files.length!==observed.files.length)throw Error("Invalid target snapshot");
 const files=observed.files.map((expected,index)=>{
  const matches=snapshot.files.filter(f=>f?.path===expected.path),f=matches[0];
  if(matches.length!==1||typeof f.raw!=="string"||Buffer.byteLength(f.raw)>512*1024||typeof f.blob!=="string"||! /^[a-f0-9]{40}$/.test(f.blob)||blobHash(f.raw)!==f.blob)throw Error("Target blob mismatch: "+expected.path);
  const parsed=JSON.parse(f.raw);
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw Error("Invalid target object");
  if(index<3&&!Object.hasOwn(parsed,"chapter_id")){
   const prefix=["vit1-grunnlag-","vit1-fordypning-","vit1-anvendelse-"][index];
   if(Object.hasOwn(parsed,"schema")||!Array.isArray(parsed.sections)||!parsed.sections.length||!Array.isArray(parsed.concepts)||new Set(parsed.sections.map(s=>s?.id)).size!==parsed.sections.length||!parsed.sections.every(s=>s&&typeof s.id==="string"&&s.id.startsWith(prefix)&&/^\d+$/.test(s.id.slice(prefix.length))&&typeof s.title==="string"&&Array.isArray(s.paragraphs)&&Array.isArray(s.paragraphClaimIds)&&s.paragraphs.length===s.paragraphClaimIds.length&&Array.isArray(s.keyPoints)&&Array.isArray(s.keyPointClaimIds)&&s.keyPoints.length===s.keyPointClaimIds.length))throw Error("Invalid legacy target module: "+expected.path);
  }else if(parsed.chapter_id!==observed.chapterId)throw Error("Target chapter mismatch: "+expected.path);
  return {path:f.path,blob:f.blob,parsed};
 });
 const target=files[6],registry=files[9];
 if(target.parsed.schema!=="history_go_fagverk_editorial_coverage_supplement_v1"||registry.parsed.schema!=="history_go_fagverk_claim_registry_v1"||!Array.isArray(target.parsed.sections)||!Array.isArray(registry.parsed.claims)||!Array.isArray(registry.parsed.sources))throw Error("Invalid target schema");
 const sections=target.parsed.sections.filter(s=>s.id===observed.sectionId);
 if(sections.length!==1||!Array.isArray(sections[0].paragraphs)||!Array.isArray(sections[0].paragraphClaimIds)||sections[0].paragraphs.length!==sections[0].paragraphClaimIds.length)throw Error("Invalid target section");
 return {repository:snapshot.repository,commit:snapshot.commit,files,target,registry};
}
const norm=s=>s.normalize("NFKC").toLocaleLowerCase("nb-NO").replace(/[^\p{L}\p{N}]+/gu," ").trim();
const tokens=s=>new Set(norm(s).split(" ").filter(t=>t.length>=3));
function score(a,b){const x=tokens(a),y=tokens(b);if(!x.size||!y.size)return 0;let common=0;for(const t of x)if(y.has(t))common++;return common/(x.size+y.size-common);}
function flatten(value,path,out,file){
 if(typeof value==="string"){if(norm(value).length>=8)out.push({file,path,text:value});return;}
 if(Array.isArray(value)){value.forEach((v,i)=>flatten(v,path+"/"+i,out,file));return;}
 if(value&&typeof value==="object")for(const [k,v] of Object.entries(value))flatten(v,path+"/"+k.replace(/~/g,"~0").replace(/\//g,"~1"),out,file);
}
function candidateText(item){
 if(item.key==="title"||item.key.startsWith("limitations:"))return [item.content];
 if(item.key.startsWith("article:"))return [item.content.heading,item.content.text];
 if(item.key.startsWith("terms:"))return [item.content.term,item.content.definition];
 if(item.key.startsWith("quiz:"))return [item.content.question,item.content.explanation,item.content.options[item.content.answerIndex]];
 throw Error("Unknown item category");
}
function buildTargetPreview(packet,result,review,snapshot){
 return previewAssessed(assessEvaluation(packet,result,review),snapshot);
}
function previewAssessed(assessed,snapshot){
 const s=readSnapshot(snapshot),corpus=[];
 for(const f of s.files)flatten(f.parsed,"",corpus,f.path);
 const seen=[];
 const items=assessed.items.map(i=>{
  const texts=candidateText(i),matches=[];
  for(const t of texts){
   const n=norm(t);if(!n)continue;
   for(const c of [...corpus,...seen]){
    const exact=n===norm(c.text),similarity=exact?1:score(t,c.text);
    if(exact||similarity>=0.5)matches.push({candidateText:t,file:c.file,path:c.path,existingText:c.text,kind:exact?"normalized-exact":"lexical-overlap",similarity:Math.round(similarity*1000)/1000});
   }
  }
  matches.sort((a,b)=>b.similarity-a.similarity||a.file.localeCompare(b.file)||a.path.localeCompare(b.path));
  const status=i.status!=="supported-for-draft"?"editorial-revision-required":matches.some(m=>m.kind==="normalized-exact")?"possible-duplicate":matches.length?"overlap-review-required":"no-lexical-match-not-semantic-clearance";
  for(const t of texts)seen.push({file:"candidate",path:i.key,text:t});
  return {key:i.key,itemDigest:i.itemDigest,content:i.content,premiseIds:i.premiseIds,sourceRefs:i.sources.map(x=>({id:x.id,url:x.url,sha256:x.sha256,locator:x.locator})),editorialStatus:i.status,duplicateStatus:status,matchCount:matches.length,matches:matches.slice(0,10),proposedPlacement:i.key.startsWith("article:")?"section-paragraph":i.key.startsWith("quiz:")?"self-check-review":i.key.startsWith("limitations:")?"method-limit-review":i.key.startsWith("terms:")?"terminology-review":"supplement-title-review",publicationAllowed:false};
 });
 const target={repository:s.repository,commit:s.commit,chapterId:observed.chapterId,sectionId:observed.sectionId,files:s.files.map(f=>({path:f.path,blob:f.blob})),scope:observed.scope};
 const summary={items:items.length,possibleDuplicates:items.filter(i=>i.duplicateStatus==="possible-duplicate").length,overlap:items.filter(i=>i.duplicateStatus==="overlap-review-required").length,editorialRevision:items.filter(i=>i.duplicateStatus==="editorial-revision-required").length,noLexicalMatch:items.filter(i=>i.duplicateStatus==="no-lexical-match-not-semantic-clearance").length,corpusStrings:corpus.length};
 return {version:20,mode:"target-specific-read-only-preview",previewDigest:hash({evaluationDigest:assessed.evaluationDigest,reviewDigest:hash(assessed),target,items}),evaluationDigest:assessed.evaluationDigest,reviewDigest:hash(assessed),target,summary,items,canonicalPatch:null,independentApprovals:0,ownerApproval:false,publicationAllowed:false,writeEnabled:false,productionEnabled:false,blockers:["trusted-target-commit-and-blob-binding-required","fresh-target-revision-check-required","semantic-duplicate-and-factual-review-required","target-schema-mapping-and-owner-approval-required","target-ci-required"]};
}
module.exports={blobHash,readSnapshot,buildTargetPreview,previewAssessed,norm,score,flatten};
