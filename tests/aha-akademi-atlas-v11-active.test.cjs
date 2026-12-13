const assert=require("node:assert/strict"),fs=require("node:fs");
const path="knowledge/dikotomiatlas/updates/2026-12-13-v11/data/leksikon/sprak/dikotomiatlas/preview.json";
const js=fs.readFileSync("js/ahaDikotomiatlas.mjs","utf8");
assert.ok(js.includes(`new URL("../${path}",import.meta.url)`),"V11 active snapshot");
const data=JSON.parse(fs.readFileSync(path,"utf8"));
assert.equal(data.articles.length,1326);assert.equal(data.quiz.questions.length,1191);
console.log("V11 active pointer and counts verified.");
