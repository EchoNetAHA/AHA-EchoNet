"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto"),os=require("node:os"),path=require("node:path"),{spawnSync}=require("node:child_process");
const {applyCandidate}=require("../scripts/apply-atlas-v17-editorial-candidate.cjs");
const patchPath="docs/atlas-v17-editorial-candidate-patch.json",patch=JSON.parse(fs.readFileSync(patchPath,"utf8")),bytes=fs.readFileSync(patch.baseline.path),base=JSON.parse(bytes),clone=x=>JSON.parse(JSON.stringify(x));
const blob=crypto.createHash("sha1").update(Buffer.from("blob "+bytes.length+"\0")).update(bytes).digest("hex");
assert.equal(blob,"043579aa48a1e59629d6b8b42fdcc9a8fad33e82");assert.equal(blob,patch.baseline.blob);
assert.equal(patch.status,"draft_not_approved_for_activation");
const before=clone(base),result=applyCandidate(base,patch);
assert.deepEqual(base,before,"input mutation");
assert.deepEqual(result,applyCandidate(base,patch),"deterministic");
assert.equal(result.articles.length,1434);assert.equal(result.quiz.questions.length,1299);
assert.deepEqual(result.articles.map(a=>a.id),base.articles.map(a=>a.id));assert.deepEqual(result.quiz.questions.map(q=>q.id),base.quiz.questions.map(q=>q.id));
assert.deepEqual(result.candidates,base.candidates);assert.equal(result.candidates.length,3302);
for(const k of Object.keys(base))if(k!=="articles"&&k!=="quiz")assert.deepEqual(result[k],base[k],k);
const articleEdits=new Map(patch.article_edits.map(e=>[e.id,e]));const quizEdits=new Map(patch.quiz_edits.map(e=>[e.id,e]));
assert.equal(articleEdits.size,37);assert.equal(quizEdits.size,3);
for(let i=0;i<base.articles.length;i++){const orig=base.articles[i],expected={...orig,...articleEdits.get(orig.id)?.after};assert.deepEqual(result.articles[i],expected,orig.id);}
for(let i=0;i<base.quiz.questions.length;i++){const orig=base.quiz.questions[i];assert.deepEqual(result.quiz.questions[i],quizEdits.get(orig.id)?.after??orig,orig.id);}
assert.deepEqual(result.quiz.questions.find(q=>q.id==="soc117-q07"),base.quiz.questions.find(q=>q.id==="soc117-q07"));
assert.deepEqual([0,1,2].map(i=>result.quiz.questions.filter(q=>q.correct_index===i).length),[433,433,433]);
assert.equal(result.articles.filter(a=>!a.external_sources?.length&&!a.source_refs?.length&&!a.provenance).length,0);
assert.equal(result.articles.filter(a=>!a.relation_type||!a.analysis_question).length,0);
for(const e of patch.article_edits)for(const s of e.after.external_sources??[]){assert.equal(new URL(s.url).protocol,"https:");assert.ok(s.title.trim());}
const negatives=[
 ["stale",p=>p.article_edits[0].before.meaning.value="tampered"],
 ["duplicate",p=>p.article_edits.push(p.article_edits[0])],
 ["source",p=>p.article_edits[0].after.external_sources[0].url="http://example.org"],
 ["protected quiz",p=>p.quiz_edits[0].id="soc117-q07"],
 ["dangling",p=>p.article_edits.find(e=>e.after.related_article_ids).after.related_article_ids=["missing"]],
 ["answer",p=>p.quiz_edits[0].after.correct_index=0],
 ["forbidden",p=>{p.article_edits[0].before.id={present:true,value:p.article_edits[0].id};p.article_edits[0].after.id="changed";}]
];
for(const [label,mut] of negatives){const p=clone(patch);mut(p);assert.throws(()=>applyCandidate(base,p),undefined,label);}
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"atlas-v17-review-"));
try{
 const script="scripts/apply-atlas-v17-editorial-candidate.cjs",out=path.join(dir,"candidate.json"),bad=path.join(dir,"bad.json");
 const run=(b,o)=>spawnSync(process.execPath,[script,b,patchPath,o],{encoding:"utf8"});
 const good=run(patch.baseline.path,out);assert.equal(good.status,0,good.stderr);assert.deepEqual(JSON.parse(fs.readFileSync(out,"utf8")),result);
 assert.notEqual(run(patch.baseline.path,out).status,0,"existing output must be rejected");
 fs.writeFileSync(bad,JSON.stringify({...base,status:"tampered"}));assert.notEqual(run(bad,path.join(dir,"reject.json")).status,0,"baseline hash must be rejected");
 assert.equal(fs.existsSync(path.join(dir,"reject.json")),false);
 assert.notEqual(run(patch.baseline.path,patch.baseline.path).status,0,"source overwrite must be rejected");
 assert.deepEqual(fs.readFileSync(patch.baseline.path),bytes);
}finally{fs.rmSync(dir,{recursive:true,force:true});}
const runtime=fs.readFileSync("js/ahaDikotomiatlas.mjs","utf8");
const activation=JSON.parse(fs.readFileSync("knowledge/dikotomiatlas/updates/2026-12-20-v19/UPDATE_MANIFEST.json","utf8"));
assert.equal(activation.protected[0].blob,blob);
const patchBytes=fs.readFileSync(patchPath);
assert.equal(activation.protected[1].blob,crypto.createHash("sha1").update(Buffer.from("blob "+patchBytes.length+"\0")).update(patchBytes).digest("hex"));
assert.ok(runtime.includes('new URL("../'+activation.active.path+'",import.meta.url)'),"V19 activation pointer");
assert.ok(!runtime.includes("knowledge/dikotomiatlas/updates/2026-12-16-v18/data/leksikon/sprak/dikotomiatlas/preview.json"),"V18 archived");
assert.ok(!runtime.includes("editorial-candidate-patch"),"draft must not enter runtime");
console.log("V17 editorial candidate: 37 article edits, 3 quiz edits, all IDs preserved, 7 malformed patches and 3 unsafe CLI operations rejected; V17 preserved.");
