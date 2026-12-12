const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
const manifest=read("knowledge/dikotomiatlas/updates/2026-12-10/UPDATE_MANIFEST.json");
assert.equal(manifest.files.length,20);
for(const x of manifest.files){const b=fs.readFileSync(x.path);assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex"),x.sha,x.path);}
const a=read("knowledge/dikotomiatlas/original/data/leksikon/sprak/dikotomiatlas/preview.json"),b=read("knowledge/dikotomiatlas/updates/2026-12-10/data/leksikon/sprak/dikotomiatlas/preview.json"),t=read("knowledge/klisjebibliotek/timeline.paradisavisa.json"),u=read("knowledge/klisjebibliotek/timeline.paradisavisa.v1000.json");
function preserve(before,after,label,exact=false){const map=new Map(after.map(x=>[x.id,x]));assert.equal(map.size,after.length,label+" unique IDs");for(const x of before){assert.ok(map.has(x.id),label+" missing "+x.id);if(exact)assert.deepEqual(map.get(x.id),x,label+" changed "+x.id);}}
for(const k of ["articles","candidates","multi","patterns"])preserve(a[k]||[],b[k]||[],k,k==="articles");
preserve(a.quiz.questions,b.quiz.questions,"quiz");
assert.equal(b.articles.length,702);assert.equal(b.quiz.questions.length,567);assert.equal(b.candidates.length,3302);assert.equal(b.multi.length,4);assert.equal([...b.candidates,...b.multi].reduce((s,x)=>s+x.occurrences,0),14330);
preserve(t.entries,u.entries,"timeline",true);preserve(t.journeys,u.journeys,"journeys");preserve(t.families,u.families,"families");
assert.equal(u.entries.length,1000);assert.equal(u.journeys.length,187);assert.equal(u.families.length,20);
const ids=new Set(u.entries.map(x=>x.id)),reg=new Set(read("knowledge/klisjebibliotek/nb.json").entries.map(x=>x.id));assert.ok(u.journeys.every(j=>j.steps.every(s=>ids.has(s.point_id))));assert.ok(u.entries.every(e=>reg.has(e.entry_id)),"Timeline reference missing from current AHA catalogue");
console.log("Academy source update: 20 exact source blobs; old IDs preserved; updated atlas and timeline checked.");
