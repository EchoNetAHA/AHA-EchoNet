const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const manifest=read("knowledge/dikotomiatlas/updates/2026-12-12-v5/UPDATE_MANIFEST.json");
assert.equal(manifest.source.commit,"c86d535bc18208881fa414bdd3b916e7c5df8343");assert.equal(manifest.files.length,9);assert.equal(new Set(manifest.files.map(x=>x.path)).size,9);
for(const x of manifest.files){const b=fs.readFileSync(x.path);assert.equal(b.length,x.bytes,x.path);assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex"),x.sha,x.path);}
const old=read("knowledge/dikotomiatlas/updates/2026-12-12/data/leksikon/sprak/dikotomiatlas/preview.json"),next=read("knowledge/dikotomiatlas/updates/2026-12-12-v5/data/leksikon/sprak/dikotomiatlas/preview.json");
function preserve(before,after){const m=new Map(after.map(x=>[x.id,x]));assert.equal(m.size,after.length);for(const x of before){assert.ok(m.has(x.id),"missing "+x.id);assert.deepEqual(m.get(x.id),x,"changed "+x.id);}}
for(const k of ["articles","candidates","multi","patterns"])preserve(old[k]||[],next[k]||[]);
preserve(old.quiz.questions,next.quiz.questions);assert.equal(next.articles.length,1050);assert.equal(next.quiz.questions.length,915);assert.equal(next.candidates.length,3302);assert.equal(next.multi.length,4);assert.equal(next.patterns.length,12);assert.equal([...next.candidates,...next.multi].reduce((s,x)=>s+x.occurrences,0),14330);
assert.ok(fs.readFileSync("js/ahaDikotomiatlas.mjs","utf8").includes("knowledge/dikotomiatlas/updates/2026-12-12-v5/data/leksikon/sprak/dikotomiatlas/preview.json"));
console.log("Atlas V5: 9 exact source blobs; all prior records unchanged; 96 new articles and questions.");
