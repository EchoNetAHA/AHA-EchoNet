#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto"),path=require("node:path");
const {buildAtlas,serializeAtlas}=require("./build-aha-atlas-pulse.cjs");
const reviewPath="knowledge/dikotomiatlas/aha-production/v19-reconciliation-review.json";
function blob(bytes){return crypto.createHash("sha1").update(Buffer.from("blob "+bytes.length+"\0")).update(bytes).digest("hex");}
function readPinned(entry,root=process.cwd()){
 const bytes=fs.readFileSync(path.join(root,entry.path));
 assert.equal(blob(bytes),entry.blob??entry.sha,entry.path+" blob mismatch");
 return bytes;
}
function applyReviews(base,pulse,review){
 assert.equal(review.status,"editorial_draft");assert.equal(review.activation,"not_activated");
 assert.equal(pulse.activation,"not_activated");
 const articleReviews=new Map(review.article_reviews.map(e=>[e.id,e]));
 const questionReviews=new Map(review.quiz_edits.map(e=>[e.id,e]));
 assert.equal(articleReviews.size,review.article_reviews.length);
 assert.equal(questionReviews.size,review.quiz_edits.length);
 function patch(record,e,fields){
  const out={...record};
  for(const [field,change] of Object.entries(e?.changes??{})){
   assert.ok(fields.includes(field),"Unexpected review field "+field);
   assert.deepEqual(record[field],change.before,"Stale review on "+record.id+" / "+field);
   assert.equal(typeof change.after,"string");assert.ok(change.after.trim());out[field]=change.after;
  }
  return out;
 }
 const articles=pulse.articles.map(a=>{
  const e=articleReviews.get(a.id);if(!e)return a;
  articleReviews.delete(a.id);
  assert.ok(e.source_additions.length);
  for(const s of e.source_additions){
   assert.equal(s.evidence,"retrieved_page_passage");assert.equal(new URL(s.url).protocol,"https:");
   assert.ok(s.locator&&s.claim&&/^\d{4}-\d{2}-\d{2}$/.test(s.checked_on)&&s.checked_on<=review.date);
   assert.ok(review.review_rounds.some(r=>r.date===s.checked_on),"Source review date missing from review rounds");
  }
  return {...patch(a,e,["meaning","nuance","analysis_question"]),external_sources:[...a.external_sources,...e.source_additions]};
 });
 const questions=pulse.questions.map(q=>{
  const e=questionReviews.get(q.id);if(!e)return q;
  questionReviews.delete(q.id);return patch(q,e,["prompt","explanation"]);
 });
 assert.equal(articleReviews.size,0,"Unknown article review ID");
 assert.equal(questionReviews.size,0,"Unknown question review ID");
 return buildAtlas(base,{...pulse,articles,questions});
}
function buildV19(root=process.cwd()){
 const review=JSON.parse(fs.readFileSync(path.join(root,reviewPath),"utf8"));
 const base=JSON.parse(readPinned(review.base,root)),pulse=JSON.parse(readPinned(review.historical,root));
 return {review,base,pulse,next:applyReviews(base,pulse,review)};
}
module.exports={reviewPath,readPinned,blob,buildV19,applyReviews};
if(require.main===module){
 const out=process.argv[2];if(!out)throw Error("Usage: node scripts/build-aha-atlas-v19-review.cjs NEW_OUTPUT");
 const {next}=buildV19();fs.writeFileSync(out,serializeAtlas(next),{flag:"wx"});
 console.log(next.articles.length+" articles, "+next.quiz.questions.length+" questions; not activated.");
}
