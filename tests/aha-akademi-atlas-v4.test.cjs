const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const manifest=read("knowledge/dikotomiatlas/updates/2026-12-12/UPDATE_MANIFEST.json");assert.equal(manifest.files.length,24);
for(const x of manifest.files){const b=fs.readFileSync(x.path);assert.equal(b.length,x.bytes,x.path);assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex"),x.sha,x.path);}
const old=read("knowledge/dikotomiatlas/updates/2026-12-10/data/leksikon/sprak/dikotomiatlas/preview.json"),next=read("knowledge/dikotomiatlas/updates/2026-12-12/data/leksikon/sprak/dikotomiatlas/preview.json");
function check(before,after,exact=false){const m=new Map(after.map(x=>[x.id,x]));assert.equal(m.size,after.length);for(const x of before){assert.ok(m.has(x.id),"missing "+x.id);if(exact)assert.deepEqual(m.get(x.id),x,"changed "+x.id);}}
for(const k of ["articles","candidates","multi","patterns"])check(old[k]||[],next[k]||[],k==="articles");
check(old.quiz.questions,next.quiz.questions);
assert.equal(next.articles.length,954);assert.equal(next.quiz.questions.length,819);assert.equal(next.candidates.length,3302);assert.equal(next.multi.length,4);assert.equal([...next.candidates,...next.multi].reduce((s,x)=>s+x.occurrences,0),14330);
console.log("Atlas V4: 24 exact source blobs, previous IDs and articles preserved.");
