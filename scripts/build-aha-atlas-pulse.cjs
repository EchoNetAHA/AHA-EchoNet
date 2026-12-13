#!/usr/bin/env node
"use strict";
const fs=require("node:fs"),assert=require("node:assert/strict");
function buildAtlas(base,pulse){
 assert.equal(base.schema,"sprakleksikon_dikotomiatlas_v1");
 assert.equal(pulse.status,"editorial_draft");
 const articles=pulse.articles,questions=pulse.quiz?.questions??pulse.questions;
 assert.ok(Array.isArray(articles)&&articles.length>0);
 assert.ok(Array.isArray(questions)&&questions.length>0);
 function append(old,add,validate){
  const ids=new Set(old.map(o=>o.id));
  assert.equal(ids.size,old.length,"Duplicate base IDs");
  for(const o of add){assert.ok(typeof o.id==="string"&&o.id.trim());assert.ok(!ids.has(o.id),"Duplicate ID: "+o.id);validate(o);ids.add(o.id);}
  return [...old,...add];
 }
 const nextArticles=append(base.articles,articles,a=>{assert.ok(a.poles?.length===2&&a.poles.every(s=>typeof s==="string"&&s.trim()));assert.ok(a.meaning?.trim());assert.ok(a.external_sources?.length);for(const s of a.external_sources){assert.equal(new URL(s.url).protocol,"https:");assert.ok(s.title?.trim());}});
 const nextQuestions=append(base.quiz.questions,questions,q=>{assert.ok(q.prompt?.trim());assert.equal(q.options.length,3);assert.equal(new Set(q.options).size,3);assert.ok(q.options.every(s=>typeof s==="string"&&s.trim()));assert.ok(Number.isInteger(q.correct_index)&&q.correct_index>=0&&q.correct_index<3);assert.ok(q.explanation?.trim());});
 return {...base,articles:nextArticles,quiz:{...base.quiz,questions:nextQuestions},editorial_summary:{...base.editorial_summary,articles:nextArticles.length,general:base.editorial_summary.general+articles.filter(a=>a.kind==="general").length,conflict:base.editorial_summary.conflict+articles.filter(a=>a.kind==="conflict").length,meta:base.editorial_summary.meta+articles.filter(a=>a.kind==="meta").length,quiz_questions:nextQuestions.length}};
}
function serializeAtlas(data){return JSON.stringify(data)+"\n";}
module.exports={buildAtlas,serializeAtlas};
if(require.main===module){const [base,pulse,out]=process.argv.slice(2);if(!base||!pulse||!out)throw Error("Usage: node scripts/build-aha-atlas-pulse.cjs BASE PULSE OUTPUT");if([base,pulse].some(p=>require("node:path").resolve(p)===require("node:path").resolve(out)))throw Error("Refusing to overwrite source");const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));const data=buildAtlas(read(base),read(pulse));fs.writeFileSync(out,serializeAtlas(data),{flag:"wx"});console.log(data.articles.length+" articles, "+data.quiz.questions.length+" questions");}
