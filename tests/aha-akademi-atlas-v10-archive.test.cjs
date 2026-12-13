const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const dir="knowledge/dikotomiatlas/updates/2026-12-13-v10/",read=p=>JSON.parse(fs.readFileSync(p,"utf8")),manifest=read(dir+"UPDATE_MANIFEST.json");
assert.equal(manifest.source.commit,"dcde1f86d7c7ab1e0a1c1583674fdcaaf8f6800a");
const paths=[dir+"data/leksikon/sprak/dikotomiatlas/preview.json",dir+"docs/sprakleksikon/dikotomier-sosiologi-pulje-101.json"];
assert.deepEqual(manifest.files.map(x=>x.path).sort(),[...paths].sort());
for(const x of manifest.files){const b=fs.readFileSync(x.path);assert.equal(b.length,x.bytes);assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex"),x.sha);}
const old=read("knowledge/dikotomiatlas/updates/2026-12-13-v9/data/leksikon/sprak/dikotomiatlas/preview.json"),next=read(paths[0]),pulse=read(paths[1]);
for(const [a,b] of [...["articles","candidates","multi","patterns"].map(k=>[old[k],next[k]]),[old.quiz.questions,next.quiz.questions]]){const m=new Map(b.map(o=>[o.id,o]));assert.equal(m.size,b.length);for(const o of a)assert.deepEqual(m.get(o.id),o,o.id);}
assert.equal(next.articles.length,1242);assert.equal(next.quiz.questions.length,1107);assert.equal(pulse.status,"editorial_draft");
const diff=(a,b)=>{const ids=new Set(a.map(o=>o.id));return new Map(b.filter(o=>!ids.has(o.id)).map(o=>[o.id,o]));};
const A=diff(old.articles,next.articles),Q=diff(old.quiz.questions,next.quiz.questions);assert.equal(A.size,12);assert.equal(Q.size,12);assert.equal(pulse.articles.length,12);assert.equal(pulse.quiz.questions.length,12);const dist=[0,0,0];
for(const x of pulse.articles){assert.deepEqual(A.get(x.id),x,x.id);assert.ok(x.external_sources?.length);A.delete(x.id);}
for(const x of pulse.quiz.questions){assert.deepEqual(Q.get(x.id),x,x.id);assert.equal(x.options.length,3);assert.equal(new Set(x.options).size,3);assert.ok(x.explanation?.trim());assert.ok(Number.isInteger(x.correct_index)&&x.correct_index>=0&&x.correct_index<3);dist[x.correct_index]++;Q.delete(x.id);}
assert.equal(A.size,0);assert.equal(Q.size,0);assert.deepEqual(dist,[4,4,4]);
console.log("V10 archive: 2 exact blobs, prior objects preserved, 12 exact articles and questions.");
