const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const {buildAtlas,serializeAtlas}=require("../scripts/build-aha-atlas-pulse.cjs");
const candidatePath="knowledge/dikotomiatlas/aha-production/phase-125d-integration-candidate.json";
const pulse=JSON.parse(fs.readFileSync(candidatePath,"utf8"));
const baseBytes=fs.readFileSync(pulse.base_path);
assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+baseBytes.length+"\0")).update(baseBytes).digest("hex"),pulse.base_blob);
const base=JSON.parse(baseBytes),next=buildAtlas(base,pulse);
assert.equal(pulse.activation,"not_activated");
assert.equal(next.articles.length,1514);assert.equal(next.quiz.questions.length,1379);
assert.deepEqual(next.articles.slice(0,base.articles.length),base.articles);
assert.deepEqual(next.quiz.questions.slice(0,base.quiz.questions.length),base.quiz.questions);
for(const k of ["candidates","multi","patterns","research","source_blobs","summary","subject_labels"])assert.deepEqual(next[k],base[k],k);
assert.deepEqual(next.articles.slice(-80),pulse.articles);assert.deepEqual(next.quiz.questions.slice(-80),pulse.questions);
const a=new Map(next.articles.map(x=>[x.id,x])),q=new Map(next.quiz.questions.map(x=>[x.id,x]));
assert.equal(a.size,1514);assert.equal(q.size,1379);
const norm=s=>s.normalize("NFKC").toLowerCase().trim().replace(/\s+/g," ");
assert.equal(new Set(next.quiz.questions.map(x=>norm(x.prompt))).size,1379);
const groups=pulse.semantic_overlay.groups,alias=new Map();
for(const g of groups){assert.ok(g.member_ids.includes(g.canonical_id));for(const id of g.member_ids){assert.ok(a.has(id));assert.ok(!alias.has(id));alias.set(id,g.canonical_id);}}
assert.equal(new Set(next.articles.map(x=>alias.get(x.id)??x.id)).size,1512);
assert.equal(alias.get("meta:kvalitet_vs_tempo"),"conflict:tempo_vs_kvalitet");
assert.equal(alias.get("general:forsteordens_andreordens_konstruksjon"),"general:foersteordens_andreordens_konstruksjoner_schutz");
for(const x of pulse.semantic_overlay.related){assert.ok(a.has(x.from)&&a.has(x.to));assert.notEqual(alias.get(x.from)??x.from,alias.get(x.to)??x.to);}
assert.equal(pulse.source_provenance.question_id_migration.length,78);
assert.equal(pulse.source_provenance.question_id_migration.filter(x=>x.collision).length,12);
for(const m of pulse.source_provenance.question_id_migration){assert.ok(q.has(m.target_id));if(m.collision)assert.ok(q.has(m.original_id));}
assert.deepEqual([0,1,2].map(i=>next.quiz.questions.filter(q=>q.correct_index===i).length),[460,460,459]);
assert.equal(serializeAtlas(next),serializeAtlas(buildAtlas(base,pulse)));
assert.throws(()=>buildAtlas(next,pulse),/Duplicate ID/);
assert.equal(pulse.base_path,"knowledge/dikotomiatlas/updates/2026-12-13-v17/data/leksikon/sprak/dikotomiatlas/preview.json");
console.log("125D: 1514 records, 1379 questions, 1512 provisional axes; original candidate and historical V17 preserved.");

assert.equal(fs.readFileSync("knowledge/dikotomiatlas/updates/2026-12-13-v18-candidate/data/leksikon/sprak/dikotomiatlas/preview.json","utf8"),serializeAtlas(next),"Materialized candidate must equal deterministic builder output");
