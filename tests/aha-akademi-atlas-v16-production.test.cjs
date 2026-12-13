const assert=require("node:assert/strict"),fs=require("node:fs");
const {buildAtlas,serializeAtlas}=require("../scripts/build-aha-atlas-pulse.cjs");
const base="knowledge/dikotomiatlas/updates/2026-12-13-v15/data/leksikon/sprak/dikotomiatlas/preview.json",pulse="knowledge/dikotomiatlas/aha-production/pulje-116.json",out="knowledge/dikotomiatlas/updates/2026-12-13-v16/data/leksikon/sprak/dikotomiatlas/preview.json",read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const b=read(base),p=read(pulse),n=read(out);
assert.equal(p.origin,"AHA-EchoNet");assert.equal(p.batch,116);assert.equal(p.status,"editorial_draft");
assert.equal(p.articles.length,12);assert.equal(p.questions.length,12);
assert.equal(n.articles.length,1422);assert.equal(n.quiz.questions.length,1287);
assert.equal(fs.readFileSync(out,"utf8"),serializeAtlas(buildAtlas(b,p)));
assert.deepEqual(n.articles.slice(0,b.articles.length),b.articles);assert.deepEqual(n.quiz.questions.slice(0,b.quiz.questions.length),b.quiz.questions);
for(const k of ["candidates","multi","patterns","research","source_blobs","summary","subject_labels"])assert.deepEqual(n[k],b[k],k);
assert.deepEqual(n.articles.slice(-12),p.articles);assert.deepEqual(n.quiz.questions.slice(-12),p.questions);
assert.deepEqual([0,1,2].map(i=>p.questions.filter(q=>q.correct_index===i).length),[4,4,4]);
assert.equal(b.articles.length+b.quiz.questions.length+b.candidates.length+b.multi.length+b.patterns.length,6003);
const pair=a=>a.poles?.map(x=>x.toLocaleLowerCase("nb").trim()).sort().join("|");
const oldPairs=new Set(b.articles.map(pair));assert.ok(p.articles.every(a=>!oldPairs.has(pair(a))));
assert.equal(new Set(p.articles.map(pair)).size,12);
assert.equal(new Set(p.articles.flatMap(a=>a.external_sources.map(s=>s.url))).size,6);
for(const a of p.articles){assert.equal(a.editorial_source,pulse);assert.equal(a.example_origin,"constructed");assert.equal(a.status,"editorial_draft");assert.ok(a.nuance.trim());assert.ok(a.analysis_question.trim());}
console.log("AHA pulse 116: original AHA production, deterministic build, 6003 objects preserved, 12+12 additions.");
