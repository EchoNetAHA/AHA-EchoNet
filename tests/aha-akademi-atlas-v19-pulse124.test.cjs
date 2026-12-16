"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const {buildAtlas,serializeAtlas}=require("../scripts/build-aha-atlas-pulse.cjs");
const m=JSON.parse(fs.readFileSync("knowledge/dikotomiatlas/updates/2026-12-16-v19/UPDATE_MANIFEST.json","utf8"));
const read=x=>{const bytes=fs.readFileSync(x.path);assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+bytes.length+"\0")).update(bytes).digest("hex"),x.blob);return bytes;};
assert.equal(m.status,"editorial_preview_not_active");
const base=JSON.parse(read(m.baseline)),pulse=JSON.parse(read(m.pulse)),bytes=read(m.candidate),candidate=JSON.parse(bytes);
assert.equal(pulse.batch,124);assert.equal(pulse.status,"editorial_draft");assert.equal(bytes.toString("utf8"),serializeAtlas(buildAtlas(base,pulse)));
assert.deepEqual(candidate.articles.slice(0,1434),base.articles);assert.deepEqual(candidate.quiz.questions.slice(0,1299),base.quiz.questions);
assert.equal(candidate.articles.length,1446);assert.equal(candidate.quiz.questions.length,1311);assert.equal(candidate.candidates.length,3302);
for(const k of Object.keys(base))if(!["articles","quiz","editorial_summary"].includes(k))assert.deepEqual(candidate[k],base[k]);
assert.deepEqual([0,1,2].map(i=>candidate.quiz.questions.filter(q=>q.correct_index===i).length),[437,437,437]);
const normalized=a=>a.poles.map(s=>s.normalize("NFC").toLowerCase().trim()).sort().join("|");
const seen=new Set(base.articles.filter(a=>Array.isArray(a.poles)).map(normalized));
for(const a of pulse.articles){const key=normalized(a);assert.ok(!seen.has(key),a.id);seen.add(key);assert.equal(a.example_origin,"constructed");assert.equal(a.status,"editorial_draft");assert.ok(a.relation_type&&a.analysis_question);assert.ok(a.subjects.every(s=>base.subject_labels[s]));assert.ok(a.external_sources.every(s=>s.evidence==="retrieved_page_passage"&&s.section&&s.accessed));}
assert.equal(new Set(candidate.articles.map(a=>a.id)).size,1446);assert.equal(new Set(candidate.quiz.questions.map(q=>q.id)).size,1311);
assert.ok(fs.readFileSync("js/ahaDikotomiatlas.mjs","utf8").includes(m.baseline.path));
console.log("V19 editorial candidate: 12 new articles, 12 new questions, exact V18 preservation; no runtime activation.");
