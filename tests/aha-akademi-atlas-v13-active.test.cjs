const assert=require("node:assert/strict"),fs=require("node:fs");
const path="knowledge/dikotomiatlas/updates/2026-12-13-v13/data/leksikon/sprak/dikotomiatlas/preview.json";
const data=JSON.parse(fs.readFileSync(path,"utf8"));
assert.equal(data.articles.length,1386);assert.equal(data.quiz.questions.length,1251);
console.log("V13 archived snapshot counts verified.");
