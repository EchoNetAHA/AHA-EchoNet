const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const dir="knowledge/dikotomiatlas/updates/2026-12-13-v9/",read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const manifest=read(dir+"UPDATE_MANIFEST.json");
assert.equal(manifest.source.commit,"16719feb3ab825aa69eae2bdc90e62319b883627");
assert.equal(manifest.files.length,7);
const expected=[dir+"data/leksikon/sprak/dikotomiatlas/preview.json",...[95,96,97,98,99,100].map(n=>dir+"docs/sprakleksikon/dikotomier-sosiologi-pulje-"+n+".json")];
assert.deepEqual(manifest.files.map(x=>x.path).sort(),expected.sort());
for(const x of manifest.files){const b=fs.readFileSync(x.path);assert.equal(b.length,x.bytes,x.path);assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex"),x.sha,x.path);}
const old=read("knowledge/dikotomiatlas/updates/2026-12-12-v8/data/leksikon/sprak/dikotomiatlas/preview.json"),next=read(dir+"data/leksikon/sprak/dikotomiatlas/preview.json");
function preserve(before,after){const m=new Map(after.map(x=>[x.id,x]));assert.equal(m.size,after.length);for(const x of before)assert.deepEqual(m.get(x.id),x,x.id);}
for(const k of ["articles","candidates","multi","patterns"])preserve(old[k],next[k]);preserve(old.quiz.questions,next.quiz.questions);
assert.equal(next.articles.length,1230);assert.equal(next.quiz.questions.length,1095);
const oldA=new Set(old.articles.map(x=>x.id)),oldQ=new Set(old.quiz.questions.map(x=>x.id));
const newA=new Map(next.articles.filter(x=>!oldA.has(x.id)).map(x=>[x.id,x])),newQ=new Map(next.quiz.questions.filter(x=>!oldQ.has(x.id)).map(x=>[x.id,x]));
const seenA=new Set(),seenQ=new Set();
for(const path of expected.filter(p=>p.includes("/docs/"))){const pulse=read(path);assert.equal(pulse.status,"editorial_draft");assert.equal(pulse.articles.length,12);assert.equal(pulse.quiz.questions.length,12);const dist=[0,0,0];for(const a of pulse.articles){assert.ok(!seenA.has(a.id));seenA.add(a.id);assert.deepEqual(newA.get(a.id),a,a.id);assert.ok(a.external_sources?.length,a.id);}for(const q of pulse.quiz.questions){assert.ok(!seenQ.has(q.id));seenQ.add(q.id);assert.deepEqual(newQ.get(q.id),q,q.id);assert.equal(q.options.length,3);assert.equal(new Set(q.options).size,3);assert.ok(Number.isInteger(q.correct_index)&&q.correct_index>=0&&q.correct_index<3);assert.ok(q.explanation?.trim());dist[q.correct_index]++;}assert.deepEqual(dist,[4,4,4]);}
assert.equal(seenA.size,72);assert.equal(seenQ.size,72);assert.equal(newA.size,72);assert.equal(newQ.size,72);
console.log("Atlas V9 archive: 7 exact blobs, all prior records preserved, 72 exact articles and questions.");

assert.ok(fs.readFileSync("js/ahaDikotomiatlas.mjs","utf8").includes("knowledge/dikotomiatlas/updates/2026-12-13-v9/data/leksikon/sprak/dikotomiatlas/preview.json"),"V9 must be the active atlas on this candidate");
