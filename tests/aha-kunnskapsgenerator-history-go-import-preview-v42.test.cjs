"use strict";
const assert=require("node:assert/strict"),{createHash}=require("node:crypto");
const {importPreview}=require("../scripts/knowledge-generator-history-go-import-preview.cjs");
const {blobHash}=require("../scripts/knowledge-generator-target-preview.cjs");
const observed=require("../data/kunnskapsgenerator/target-observation.v20.json");
const manifest=require("../data/kunnskapsgenerator/editorial-findings.v36.json");
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const proposals=manifest.findings.map(f=>({id:"kg-v36:"+f.id,sourceId:f.sourceId,sourceSha256:f.sha256,section:f.section,itemDigest:"a".repeat(64),evidence:{startLine:2,endLine:2,digest:"b".repeat(64),context:{digest:"c".repeat(64)}},text:f.text,relation:f.relation,currencyStatus:"not-fully-reviewed",limitation:f.limitation,status:"proposed-not-active",modelEligible:false}));
const sources=[...new Set(proposals.map(p=>p.sourceId))].map(id=>({id,sha256:proposals.find(p=>p.sourceId===id).sourceSha256,proposalIds:proposals.filter(p=>p.sourceId===id).map(p=>p.id)}));
const body={version:39,mode:"revised-dossier-review-candidate",groups:[...new Set(manifest.findings.map(f=>f.gapId))].map(gapId=>({premiseId:gapId.slice("kg-v22:".length),proposals:proposals.filter(p=>manifest.findings.find(f=>"kg-v36:"+f.id===p.id).gapId===gapId)})),sources,acceptedRevisions:0,modelEligible:false,publicationAllowed:false};
const d={...body,dossierDigest:hash(body)};
const snapshot={repository:observed.repository,chapterId:observed.chapterId,commit:"1".repeat(40),files:observed.files.map((f,i)=>{
 const obj={chapter_id:observed.chapterId};
 if(i===2)obj.concepts=[{id:"old-concept",term:"Eksisterende begrep",definition:"Annen definisjon."}];
 if(i===6)Object.assign(obj,{schema:"history_go_fagverk_editorial_coverage_supplement_v1",sections:[{id:observed.sectionId,paragraphs:["Existing paragraph."],paragraphClaimIds:[["existing"]]}],selfCheck:[{question:"Existing question?",answer:"Existing answer."}]});
 if(i===9)Object.assign(obj,{schema:"history_go_fagverk_claim_registry_v1",claims:[{id:"existing",claim:"Existing claim"}],sources:[{id:"existing-source",url:"https://example.org"}]});
 const raw=JSON.stringify(obj);return {path:f.path,raw,blob:blobHash(raw)};
})};
const before=JSON.stringify(snapshot),p=importPreview(d,snapshot);
assert.equal(p.summary.products,17);assert.equal(p.summary.mappedProducts,17);assert.equal(p.summary.paragraphs,5);assert.equal(p.summary.concepts,6);assert.equal(p.summary.selfChecks,6);assert.equal(p.summary.preservedQuizOptions,24);assert.equal(p.summary.sourceProposals,4);assert.equal(p.summary.claimProposals,9);assert.equal(p.summary.existingRecordsRemoved,0);assert.equal(p.canonicalPatch,null);assert.equal(p.publicationAllowed,false);
assert.ok(p.registryProposals.claims.every(c=>c.status==="proposed-review-not-verified"));
assert.deepEqual(importPreview(d,snapshot),p);assert.equal(JSON.stringify(snapshot),before);
assert.ok(p.appendChecks.every(c=>c.previewCount===c.oldCount+c.added));
const tampered=structuredClone(snapshot);tampered.files[6].raw+=" ";assert.throws(()=>importPreview(d,tampered),/blob mismatch/);
const collision=structuredClone(snapshot),reg=JSON.parse(collision.files[9].raw);reg.sources.push({id:"vit1-kg-"+sources[0].id,url:"https://example.net"});collision.files[9].raw=JSON.stringify(reg);collision.files[9].blob=blobHash(collision.files[9].raw);assert.throws(()=>importPreview(d,collision),/explicit reconciliation/);
console.log("Knowledge generator V42: 17 mapped products, 24 retained options, nine proposed claims, append-only simulation and collision guards passed (synthetic)");

const {assessCompatibility}=require("../scripts/knowledge-generator-history-go-preflight.cjs");
const contract=require("../data/kunnskapsgenerator/history-go-target-contract.v43.json");
const observations=contract.validators.map(v=>({path:v.path,blob:v.blob,commit:snapshot.commit}));
const pre=assessCompatibility(p,snapshot,observations);
assert.equal(pre.observedContractMatches,true);assert.equal(pre.canonicalImportAllowed,false);assert.equal(pre.summary.preservedProducts,17);assert.ok(pre.summary.blockedChecks>=3);
assert.equal(pre.reviewPackage.quizSidecar.length,6);assert.equal(pre.checks.find(c=>c.id==="canonical-claim-status").status,"blocked");
assert.equal(pre.checks.find(c=>c.id==="new-claim-usage").status,"pass");
const changed=structuredClone(observations);changed[0].blob="f".repeat(40);const drift=assessCompatibility(p,snapshot,changed);assert.equal(drift.observedContractMatches,false);assert.equal(drift.summary.unresolvedChecks,pre.checks.length);assert.equal(drift.canonicalImportAllowed,false);
assert.throws(()=>assessCompatibility({...p,publicationAllowed:true},snapshot,observations),/Bound V42/);
console.log("V43: observed target constraints, validator drift and nonruntime review package passed (synthetic)");

const {buildExtension,validateExtension,stageExtension}=require("../scripts/knowledge-generator-history-go-extension.cjs");
const {mkdtempSync,readFileSync,writeFileSync,rmSync}=require("node:fs"),{tmpdir}=require("node:os"),{join}=require("node:path");
const extension=buildExtension(pre,d);
assert.equal(extension.summary.products,17);assert.equal(extension.summary.quizOptions,24);assert.equal(extension.summary.claims,9);assert.equal(extension.summary.sources,4);assert.equal(extension.runtimeAllowed,false);
assert.deepEqual(validateExtension(extension),extension);assert.deepEqual(buildExtension(pre,d),extension);
assert.throws(()=>buildExtension(drift,d),/Current observed target contract/);
const altered=structuredClone(extension);altered.products[0].content.text="Changed";assert.throws(()=>validateExtension(altered),/Invalid extension envelope/);
const staging=mkdtempSync(join(tmpdir(),"kg-v44-"));
try{const a=stageExtension(extension,staging);assert.deepEqual(stageExtension(extension,staging),a);assert.deepEqual(JSON.parse(readFileSync(a.filename,"utf8")),extension);writeFileSync(a.filename,"conflict");assert.throws(()=>stageExtension(extension,staging),/no overwrite/);}
finally{rmSync(staging,{recursive:true,force:true});}
console.log("V44: isolated complete extension, digest binding, idempotent staging and overwrite guard passed (synthetic)");
