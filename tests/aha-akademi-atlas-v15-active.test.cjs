const assert=require("node:assert/strict"),fs=require("node:fs");
const path="knowledge/dikotomiatlas/updates/2026-12-13-v15/data/leksikon/sprak/dikotomiatlas/preview.json";
const js=fs.readFileSync("js/ahaDikotomiatlas.mjs","utf8");
assert.ok(js.includes(`new URL("../${path}",import.meta.url)`),"V15 active snapshot");
const data=JSON.parse(fs.readFileSync(path,"utf8"));
assert.equal(data.articles.length,1410);assert.equal(data.quiz.questions.length,1275);
console.log("V15 active pointer and counts verified.");
