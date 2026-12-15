import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {loadFrozenDevelopment,preflightHoldout} from "../experiments/insight-reasoning/evaluation-preflight.mjs";
const root=new URL("../experiments/insight-reasoning/",import.meta.url);
async function fixture(){
 const development=await loadFrozenDevelopment();
 const corpus=Array.from({length:40},(_,i)=>({id:"H"+String(i+1).padStart(2,"0"),public_sources:true,question:"Synthetic test question "+i,sources:["A","B"].map(id=>({id,url:"https://example.invalid/source/"+i+"/"+id,text:"Synthetic fixture excerpt "+i+" "+id,section:"Fixture",verified_on:"2026-12-14"}))}));
 const labels=corpus.map((c,i)=>({id:c.id,expected:i<20?"insight":"abstain",basis:"Synthetic rubric, not real evaluation"}));
 const attestation={schema:"aha_external_holdout_attestation_v1",independentSelection:true,noPromptTuning:true,originalSourcesReviewed:true,publicSourcesOnly:true,evaluatorReference:"Synthetic fixture only"};
 return {development,corpus,labels,attestation};
}
test("freeze validates all actual development blobs",async()=>{
 const d=await loadFrozenDevelopment();assert.equal(d.cases.length,86);assert.equal(d.labels.length,86);
 await assert.rejects(()=>loadFrozenDevelopment({read:async name=>{const b=await readFile(new URL(name,root));return name==="calibration-public.json"?Buffer.concat([b,Buffer.from(" ")]):b;}}),/development_blob_changed/);
});
test("synthetic balanced holdout produces aggregate receipt only",async()=>{
 const f=await fixture(),r=preflightHoldout(f);
 assert.equal(r.holdoutPairs,40);assert.equal(r.uniqueHoldoutSourceUrls,80);assert.equal(r.independence,"declared_not_verified");assert.equal(r.semanticQuality,"not_evaluated");assert.equal(r.publicationAllowed,false);assert.equal(r.modelCalls,0);
 assert.ok(!JSON.stringify(r).includes("Synthetic"));
 const changed=structuredClone(f);changed.labels[0].basis+=" amended";assert.notEqual(preflightHoldout(changed).holdoutRubricSha256,r.holdoutRubricSha256);
});
test("reject reused source URL despite query or fragment changes",async()=>{
 const f=await fixture();const u=new URL(f.development.cases[0].sources[0].url);u.searchParams.set("tracking","test");u.hash="other";f.corpus[0].sources[0].url=u.href;
 assert.throws(()=>preflightHoldout(f),/source_url_overlap/);
});
test("reject reused source text, question or holdout URL",async()=>{
 const f=await fixture();let x=structuredClone(f);x.corpus[0].sources[0].text=f.development.cases[0].sources[0].text.toUpperCase();assert.throws(()=>preflightHoldout(x),/source_text_overlap/);
 x=structuredClone(f);x.corpus[0].question=f.development.cases[0].question;assert.throws(()=>preflightHoldout(x),/question_overlap/);
 x=structuredClone(f);x.corpus[1].sources[0].url=x.corpus[0].sources[0].url;assert.throws(()=>preflightHoldout(x),/source_url_overlap/);
});
test("reject missing declaration, incomplete or unbalanced holdout and provenance",async()=>{
 const f=await fixture();assert.throws(()=>preflightHoldout({...f,corpus:f.corpus.slice(1)}),/forty_holdout_cases_required/);assert.throws(()=>preflightHoldout({...f,attestation:{}}),/external_evaluator_attestation_required/);
 const x=structuredClone(f);x.labels[0].expected="abstain";assert.throws(()=>preflightHoldout(x),/balanced_holdout_required/);
 delete f.corpus[0].sources[0].section;assert.throws(()=>preflightHoldout(f),/holdout_provenance_required/);
});
