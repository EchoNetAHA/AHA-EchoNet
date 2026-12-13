const assert=require("node:assert/strict"),fs=require("node:fs");
const path="knowledge/dikotomiatlas/updates/2026-12-13-v17/data/leksikon/sprak/dikotomiatlas/preview.json";
const data=JSON.parse(fs.readFileSync(path,"utf8"));
assert.equal(data.articles.length,1434);assert.equal(data.quiz.questions.length,1299);
console.log("V17 archived snapshot counts verified.");
