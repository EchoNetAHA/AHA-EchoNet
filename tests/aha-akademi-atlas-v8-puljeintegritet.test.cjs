const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const dir="knowledge/dikotomiatlas/updates/2026-12-12-v8/";
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const manifest=read(dir+"UPDATE_MANIFEST.json");
const preview=read(dir+"data/leksikon/sprak/dikotomiatlas/preview.json");
const prior=read("knowledge/dikotomiatlas/updates/2026-12-12-v7/data/leksikon/sprak/dikotomiatlas/preview.json");
const expected=[90,91,92,93,94].map(n=>dir+"docs/sprakleksikon/dikotomier-"+(n===90?"filosofi":"sosiologi")+"-pulje-"+n+".json");
assert.deepEqual(manifest.files.map(x=>x.path).filter(p=>p.includes("/docs/")).sort(),expected.sort());
const articleMap=new Map(preview.articles.map(x=>[x.id,x])),questionMap=new Map(preview.quiz.questions.map(x=>[x.id,x]));
const oldArticles=new Set(prior.articles.map(x=>x.id)),oldQuestions=new Set(prior.quiz.questions.map(x=>x.id));
const newArticles=new Set(),newQuestions=new Set(),allAnswers=[0,0,0];
for(const entry of manifest.files){
 const bytes=fs.readFileSync(entry.path);
 assert.equal(bytes.length,entry.bytes,entry.path);
 assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+bytes.length+"\0")).update(bytes).digest("hex"),entry.sha,entry.path);
 if(!expected.includes(entry.path))continue;
 const pulse=read(entry.path);
 assert.equal(pulse.status,"editorial_draft");
 assert.equal(pulse.articles.length,12);assert.equal(pulse.quiz.questions.length,12);
 for(const article of pulse.articles){
  assert.ok(!oldArticles.has(article.id)&&!newArticles.has(article.id),article.id);newArticles.add(article.id);
  assert.deepEqual(articleMap.get(article.id),article,article.id);
  assert.ok(article.external_sources?.length,article.id);
 }
 const distribution=[0,0,0];
 for(const q of pulse.quiz.questions){
  assert.ok(!oldQuestions.has(q.id)&&!newQuestions.has(q.id),q.id);newQuestions.add(q.id);
  assert.deepEqual(questionMap.get(q.id),q,q.id);
  assert.equal(q.options.length,3);assert.equal(new Set(q.options).size,3);
  assert.ok(Number.isInteger(q.correct_index)&&q.correct_index>=0&&q.correct_index<3);
  assert.ok(typeof q.explanation==="string"&&q.explanation.trim());
  distribution[q.correct_index]++;allAnswers[q.correct_index]++;
 }
 assert.deepEqual(distribution,[4,4,4]);
}
assert.equal(newArticles.size,60);assert.equal(newQuestions.size,60);
assert.deepEqual(new Set(preview.articles.filter(x=>!oldArticles.has(x.id)).map(x=>x.id)),newArticles);
assert.deepEqual(new Set(preview.quiz.questions.filter(x=>!oldQuestions.has(x.id)).map(x=>x.id)),newQuestions);
assert.deepEqual(allAnswers,[20,20,20]);
console.log("V8 pulse crosswalk: 60 exact articles, 60 exact questions, 6 exact blobs, balanced answers, editorial status preserved.");
