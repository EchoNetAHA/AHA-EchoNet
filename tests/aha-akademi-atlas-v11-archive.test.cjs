const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const dir="knowledge/dikotomiatlas/updates/2026-12-13-v11/",read=p=>JSON.parse(fs.readFileSync(p,"utf8")),manifest=read(dir+"UPDATE_MANIFEST.json");
assert.equal(manifest.source.commit,"516f094a7e8c69fe5d2f59603a5d08b0df7fe91e");
const paths=[dir+"data/leksikon/sprak/dikotomiatlas/preview.json",...[106,107,108].map(n=>dir+"docs/sprakleksikon/dikotomier-sosiologi-pulje-"+n+".json")];
assert.deepEqual(manifest.files.map(x=>x.path).sort(),[...paths].sort());
for(const x of manifest.files){const b=fs.readFileSync(x.path);assert.equal(b.length,x.bytes);assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex"),x.sha);}
const old=read("knowledge/dikotomiatlas/updates/2026-12-13-v10-final/data/leksikon/sprak/dikotomiatlas/preview.json"),next=read(paths[0]);
let preserved=0;
for(const [a,b] of [...["articles","candidates","multi","patterns"].map(k=>[old[k],next[k]]),[old.quiz.questions,next.quiz.questions]]){const m=new Map(b.map(o=>[o.id,o]));assert.equal(m.size,b.length);for(const o of a){assert.deepEqual(m.get(o.id),o,o.id);preserved++;}}
assert.equal(preserved,5763);assert.equal(next.articles.length,1326);assert.equal(next.quiz.questions.length,1191);
const diff=(a,b)=>{const ids=new Set(a.map(o=>o.id));return new Map(b.filter(o=>!ids.has(o.id)).map(o=>[o.id,o]));};
const A=diff(old.articles,next.articles),Q=diff(old.quiz.questions,next.quiz.questions);assert.equal(A.size,36);assert.equal(Q.size,36);
for(const path of paths.slice(1)){const pulse=read(path);assert.equal(pulse.status,"editorial_draft");assert.equal(pulse.articles.length,12);assert.equal(pulse.quiz.questions.length,12);const dist=[0,0,0];for(const x of pulse.articles){assert.deepEqual(A.get(x.id),x,x.id);assert.ok(x.external_sources?.length);A.delete(x.id);}for(const x of pulse.quiz.questions){assert.deepEqual(Q.get(x.id),x,x.id);assert.equal(x.options.length,3);assert.equal(new Set(x.options).size,3);assert.ok(x.explanation?.trim());assert.ok(Number.isInteger(x.correct_index)&&x.correct_index>=0&&x.correct_index<3);dist[x.correct_index]++;Q.delete(x.id);}assert.deepEqual(dist,[4,4,4]);}
assert.equal(A.size,0);assert.equal(Q.size,0);
console.log("V11 archive: 4 exact blobs, 5763 V10 objects preserved, 36 exact articles and questions.");
