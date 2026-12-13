const assert=require("node:assert/strict"),fs=require("node:fs");
const path="knowledge/dikotomiatlas/updates/2026-12-13-v14/data/leksikon/sprak/dikotomiatlas/preview.json";
const js=fs.readFileSync("js/ahaDikotomiatlas.mjs","utf8");
assert.ok(js.includes(`new URL("../${path}",import.meta.url)`),"V14 active snapshot");
const data=JSON.parse(fs.readFileSync(path,"utf8"));
assert.equal(data.articles.length,1398);assert.equal(data.quiz.questions.length,1263);
console.log("V14 active pointer and counts verified.");
