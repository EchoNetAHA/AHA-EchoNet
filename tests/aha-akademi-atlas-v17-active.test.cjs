const assert=require("node:assert/strict"),fs=require("node:fs");
const path="knowledge/dikotomiatlas/updates/2026-12-13-v17/data/leksikon/sprak/dikotomiatlas/preview.json";
const js=fs.readFileSync("js/ahaDikotomiatlas.mjs","utf8");
assert.ok(!js.includes(`new URL("../${path}",import.meta.url)`),"V17 preserved but inactive in proposed activation");
const data=JSON.parse(fs.readFileSync(path,"utf8"));
assert.equal(data.articles.length,1434);assert.equal(data.quiz.questions.length,1299);
console.log("V17 archive counts verified; proposed activation points elsewhere.");
