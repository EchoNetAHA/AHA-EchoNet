const assert=require("node:assert/strict"),fs=require("node:fs");
const path="knowledge/dikotomiatlas/updates/2026-12-13-v16/data/leksikon/sprak/dikotomiatlas/preview.json";
const data=JSON.parse(fs.readFileSync(path,"utf8"));
assert.equal(data.articles.length,1422);assert.equal(data.quiz.questions.length,1287);
console.log("V16 archived snapshot counts verified.");
