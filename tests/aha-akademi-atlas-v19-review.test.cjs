"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs");
const {buildV19,readPinned,blob,applyReviews}=require("../scripts/build-aha-atlas-v19-review.cjs");
const {serializeAtlas}=require("../scripts/build-aha-atlas-pulse.cjs");
const {review:m,base,pulse,next}=buildV19();
const c=m.counts;
assert.deepEqual([base.articles.length,base.quiz.questions.length],[c.base_articles,c.base_questions]);
assert.deepEqual([next.articles.length,next.quiz.questions.length],[c.combined_articles,c.combined_questions]);
assert.deepEqual(next.articles.slice(0,c.base_articles),base.articles);
assert.deepEqual(next.quiz.questions.slice(0,c.base_questions),base.quiz.questions);
for(const k of Object.keys(base).filter(k=>!["articles","quiz","editorial_summary"].includes(k)))assert.deepEqual(next[k],base[k],k);
assert.deepEqual(next.quiz.questions.map(q=>q.id),[...base.quiz.questions,...pulse.questions].map(q=>q.id));
assert.deepEqual(next.articles.map(a=>a.id),[...base.articles,...pulse.articles].map(a=>a.id));
const allA=new Set(next.articles.map(a=>a.id)),allQ=new Set(next.quiz.questions.map(q=>q.id));
assert.equal(allA.size,c.combined_articles);assert.equal(allQ.size,c.combined_questions);
const norm=s=>s.normalize("NFKC").toLowerCase().trim().replace(/\s+/g," ");
assert.equal(new Set(next.quiz.questions.map(q=>norm(q.prompt))).size,allQ.size);
assert.deepEqual([0,1,2].map(i=>next.quiz.questions.filter(q=>q.correct_index===i).length),c.answer_positions);
const newA=next.articles.slice(c.base_articles),newQ=next.quiz.questions.slice(c.base_questions);
assert.equal(newA.length,c.new_articles);assert.equal(newQ.length,c.new_questions);
const reviewed=new Set(m.article_reviews.map(a=>a.id));
assert.equal(reviewed.size,c.fresh_passage_review);
assert.equal(m.review_rounds.reduce((sum,r)=>sum+r.entries,0),reviewed.size);
for(const r of m.review_rounds)assert.equal(m.article_reviews.filter(e=>e.source_additions.every(s=>s.checked_on===r.date)).length,r.entries);
const isAbstract=s=>s.locator.includes("originalt publisert sammendrag");
assert.equal(m.article_reviews.filter(e=>e.source_additions.some(isAbstract)).length,c.published_abstract_included);
assert.equal(m.article_reviews.filter(e=>e.source_additions.every(isAbstract)).length,c.published_abstract_only);
assert.equal(c.fresh_passage_review,c.new_articles);
assert.equal(c.excerpt_only_remaining,0);
assert.equal(c.prior_passage_only,0);
assert.equal(newA.filter(a=>!a.external_sources.some(s=>s.evidence==="retrieved_page_passage")).length,c.excerpt_only_remaining);
assert.equal(newA.filter(a=>!reviewed.has(a.id)&&a.external_sources.some(s=>s.evidence==="retrieved_page_passage")).length,c.prior_passage_only);
for(let i=0;i<newA.length;i++){
 const before=pulse.articles[i],after=newA[i];
 const e=m.article_reviews.find(x=>x.id===before.id);
 if(!e)assert.deepEqual(after,before);
 else{
  assert.deepEqual(after.external_sources.slice(0,before.external_sources.length),before.external_sources);
  assert.deepEqual(after.external_sources.slice(before.external_sources.length),e.source_additions);
  for(const key of Object.keys(before))if(key!=="external_sources"&&!(key in (e.changes??{})))assert.deepEqual(after[key],before[key],before.id+" "+key);
 }
}
for(let i=0;i<newQ.length;i++){
 const before=pulse.questions[i],after=newQ[i],e=m.quiz_edits.find(x=>x.id===before.id);
 if(!e)assert.deepEqual(after,before);
 else for(const key of Object.keys(before))if(!(key in e.changes))assert.deepEqual(after[key],before[key]);
 assert.deepEqual(after.options,before.options);assert.equal(after.correct_index,before.correct_index);
}
readPinned(m.historical.phase_125b);readPinned(m.historical.phase_125c);
let archivedA=0,archivedQ=0,remapped=0;
const activeQ=new Set(base.quiz.questions.map(q=>q.id));
for(const s of m.source_archives){
 const source=JSON.parse(readPinned(s));
 assert.equal(source.articles.length,s.articles);assert.equal(source.questions.length,s.questions);
 archivedA+=s.articles;archivedQ+=s.questions;
 for(const a of source.articles){
  const original=pulse.articles.find(x=>x.id===a.id);assert.ok(original);
  assert.deepEqual({...original,editorial_source:a.editorial_source},a);
 }
 for(const q of source.questions){
  const map=pulse.source_provenance.question_id_migration.find(x=>x.source_blob===s.sha&&x.original_id===q.id);assert.ok(map);
  assert.equal(map.collision,activeQ.has(q.id));if(map.collision)remapped++;
  const original=pulse.questions.find(x=>x.id===map.target_id);assert.ok(original);
  assert.deepEqual({...original,id:q.id},q);assert.ok(allQ.has(map.target_id));
 }
}
assert.equal(archivedA,c.archive_articles);assert.equal(archivedQ,c.archive_articles);assert.equal(remapped,c.remapped_archive_questions);
const alias=new Map();
for(const g of pulse.semantic_overlay.groups){
 assert.ok(g.member_ids.includes(g.canonical_id));for(const id of g.member_ids){assert.ok(allA.has(id));assert.ok(!alias.has(id));alias.set(id,g.canonical_id);}
}
assert.equal(new Set(next.articles.map(a=>alias.get(a.id)??a.id)).size,c.provisional_axes);
for(const x of pulse.semantic_overlay.related){assert.ok(allA.has(x.from)&&allA.has(x.to));assert.notEqual(alias.get(x.from)??x.from,alias.get(x.to)??x.to);}
const candidateBytes=Buffer.from(serializeAtlas(next));
assert.equal(blob(candidateBytes),m.candidate.blob,"deterministic V19 candidate hash");
assert.equal(require("node:crypto").createHash("sha256").update(candidateBytes).digest("hex"),m.candidate.sha256);
assert.deepEqual(readPinned(m.candidate),candidateBytes);
assert.throws(()=>applyReviews(next,pulse,m),/Duplicate ID/);
for(const mutate of [
 x=>{x.article_reviews[0].id="missing";},
 x=>{x.article_reviews[0].source_additions[0].evidence="retrieved_search_excerpt";},
 x=>{x.article_reviews[0].source_additions[0].checked_on="2026-12-18";},
 x=>{x.article_reviews[0].source_additions[0].checked_on="2026-12-15";},
 x=>{x.quiz_edits[0].changes.prompt.before="stale";},
 x=>{x.quiz_edits[0].changes.id={before:x.quiz_edits[0].id,after:"changed"};},
 x=>{x.article_reviews.push(x.article_reviews[0]);}
]){
 const bad=JSON.parse(JSON.stringify(m));mutate(bad);assert.throws(()=>applyReviews(base,pulse,bad));
}
const runtime=fs.readFileSync("js/ahaDikotomiatlas.mjs","utf8");
const release=JSON.parse(fs.readFileSync("knowledge/dikotomiatlas/updates/2026-12-20-v19/UPDATE_MANIFEST.json","utf8"));
assert.equal(release.revision,"V19");
assert.equal(release.status,"editorial_approved_for_activation");
assert.equal(release.editorial_approval.approved,true);
assert.equal(release.editorial_approval.candidate_blob,m.candidate.blob);
assert.equal(release.editorial_approval.candidate_sha256,m.candidate.sha256);
assert.equal(release.editorial_approval.review_blob,release.review.blob);
assert.deepEqual(release.candidate,m.candidate);
assert.deepEqual(release.baseline,m.base);
assert.deepEqual(release.protected,m.protected);
readPinned(release.review);
assert.equal(release.active.blob,m.candidate.blob);
assert.equal(release.active.sha256,m.candidate.sha256);
assert.deepEqual(readPinned(release.active),candidateBytes);
assert.deepEqual([release.counts.articles,release.counts.questions],[c.combined_articles,c.combined_questions]);
assert.deepEqual(release.counts.answer_positions,c.answer_positions);
assert.ok(runtime.includes('new URL("../'+release.active.path+'",import.meta.url)'));
assert.ok(!runtime.includes(m.base.path),"V18 must remain preserved but inactive");
assert.ok(!runtime.includes(m.candidate.path),"Historical candidate path is not the runtime target");
// Historical V18 verification independently preserves the pinned V17 original and editorial patch.
const v18=JSON.parse(fs.readFileSync("knowledge/dikotomiatlas/updates/2026-12-16-v18/UPDATE_MANIFEST.json","utf8"));
assert.deepEqual(m.protected,[v18.baseline,v18.patch,v18.candidate]);
console.log("V19 activation: exact candidate and review pinned, 1514 records, 1379 quiz questions, 80 passage reviews, V18 preserved; deployment remains a separate gate.");
