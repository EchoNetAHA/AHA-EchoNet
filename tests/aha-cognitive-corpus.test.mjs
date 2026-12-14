import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {validateCase} from "../experiments/insight-reasoning/core.mjs";
const read=async name=>JSON.parse(await readFile(new URL("../experiments/insight-reasoning/"+name,import.meta.url),"utf8"));
test("V13 development corpus has valid unique cases and paired contrast controls",async()=>{
 const [corpus,rubric,calibration,transfer]=await Promise.all(["development-v13-public.json","development-v13-rubric.json","calibration-public.json","development-transfer-public.json"].map(read));
 assert.equal(corpus.length,12);assert.equal(rubric.length,12);
 const ids=[...calibration,...transfer,...corpus].map(c=>c.id);assert.equal(new Set(ids).size,34);
 assert.deepEqual(corpus.map(c=>c.id),rubric.map(r=>r.id));
 assert.equal(rubric.filter(r=>r.expected==="insight").length,6);
 assert.equal(rubric.filter(r=>r.expected==="abstain").length,6);
 const pairs=new Set();
 for(let i=0;i<corpus.length;i+=2){
  const a=corpus[i],b=corpus[i+1];
  assert.deepEqual(a.sources,b.sources);assert.notEqual(a.question,b.question);
  assert.equal(a.domain,b.domain);assert.equal(rubric[i].expected,"insight");assert.equal(rubric[i+1].expected,"abstain");
  assert.ok(a.sources.every(s=>s.url.startsWith("https://")&&s.verified_on==="2026-12-14"&&s.section));
  pairs.add(a.sources.map(s=>s.url).sort().join("|"));
 }
 assert.equal(pairs.size,6);
 for(const c of corpus){assert.equal(c.public_sources,true);assert.ok(c.source_representation.includes("parafrase"));validateCase(c);}
});

test("V14 adds twelve development cases without reusing earlier case IDs or source pairs",async()=>{
 const [c,r,p,d,v]=await Promise.all(["development-v14-public.json","development-v14-rubric.json","calibration-public.json","development-transfer-public.json","development-v13-public.json"].map(read));
 assert.equal(c.length,12);assert.equal(r.length,12);
 const all=[...p,...d,...v,...c];assert.equal(all.length,46);assert.equal(new Set(all.map(x=>x.id)).size,46);
 assert.deepEqual(c.map(x=>x.id),r.map(x=>x.id));
 const key=x=>x.sources.map(s=>s.url).sort().join("|");
 const old=new Set([...p,...d,...v].map(key)),seen=new Set();
 for(let i=0;i<c.length;i+=2){
  const a=c[i],b=c[i+1];assert.deepEqual(a.sources,b.sources);
  assert.equal(a.domain,b.domain);assert.notEqual(a.question,b.question);
  assert.equal(r[i].expected,"insight");assert.equal(r[i+1].expected,"abstain");
  assert.ok(r[i].basis&&r[i+1].basis);assert.ok(!old.has(key(a)));assert.ok(!seen.has(key(a)));seen.add(key(a));
  for(const x of [a,b]){validateCase(x);assert.equal(x.public_sources,true);assert.ok(x.source_representation.includes("parafrase"));assert.ok(x.sources.every(s=>s.url.startsWith("https://")&&s.verified_on==="2026-12-14"&&s.section));}
 }
 assert.equal(seen.size,6);
});

test("V15 freezes the development question bank at sixty and counts distinct URL pairs",async()=>{
 const names=["calibration-public.json","development-transfer-public.json","development-v13-public.json","development-v14-public.json","development-v15-public.json"];
 const parts=await Promise.all(names.map(read)),all=parts.flat(),c=parts.at(-1),r=await read("development-v15-rubric.json");
 const key=x=>x.sources.map(s=>s.url).sort().join("|");
 assert.equal(all.length,60);assert.equal(new Set(all.map(x=>x.id)).size,60);
 assert.equal(new Set(all.map(key)).size,34);
 assert.equal(c.length,14);assert.equal(r.length,14);assert.deepEqual(c.map(x=>x.id),r.map(x=>x.id));
 const previous=new Set(parts.slice(0,-1).flat().map(key)),seen=new Set();
 for(let i=0;i<c.length;i+=2){
  const a=c[i],b=c[i+1];assert.deepEqual(a.sources,b.sources);assert.notEqual(a.question,b.question);
  assert.equal(r[i].expected,"insight");assert.equal(r[i+1].expected,"abstain");
  assert.ok(!previous.has(key(a))&&!seen.has(key(a)));seen.add(key(a));
  for(const x of [a,b]){validateCase(x);assert.equal(x.public_sources,true);assert.ok(x.source_representation.includes("parafrase"));assert.ok(x.sources.every(s=>s.url.startsWith("https://")&&s.verified_on==="2026-12-14"&&s.section));}
 }
 assert.equal(seen.size,7);
});

test("V16 adds eight distinct pairs rather than repeated contrast questions",async()=>{
 const names=["calibration-public.json","development-transfer-public.json","development-v13-public.json","development-v14-public.json","development-v15-public.json","development-v16-public.json"];
 const parts=await Promise.all(names.map(read)),all=parts.flat(),c=parts.at(-1),r=await read("development-v16-rubric.json");
 const key=x=>x.sources.map(s=>s.url).sort().join("|");
 assert.equal(all.length,68);assert.equal(new Set(all.map(x=>x.id)).size,68);assert.equal(new Set(all.map(key)).size,42);
 assert.equal(c.length,8);assert.equal(r.length,8);assert.deepEqual(c.map(x=>x.id),r.map(x=>x.id));
 assert.equal(r.filter(x=>x.expected==="insight").length,4);assert.equal(r.filter(x=>x.expected==="abstain").length,4);
 const previous=new Set(parts.slice(0,-1).flat().map(key)),seen=new Set();
 for(const x of c){validateCase(x);assert.equal(x.public_sources,true);assert.ok(!previous.has(key(x))&&!seen.has(key(x)));seen.add(key(x));assert.ok(x.sources.every(s=>s.url.startsWith("https://")&&s.verified_on==="2026-12-14"&&s.section));}
});

test("V17 adds eight distinct public source pairs with separate balanced labels",async()=>{
 const parts=await Promise.all(["calibration-public.json","development-transfer-public.json","development-v13-public.json","development-v14-public.json","development-v15-public.json","development-v16-public.json","development-v17-public.json"].map(read)),all=parts.flat(),c=parts.at(-1),r=await read("development-v17-rubric.json");
 const key=x=>x.sources.map(s=>s.url).sort().join("|");
 assert.equal(all.length,76);assert.equal(new Set(all.map(x=>x.id)).size,76);assert.equal(new Set(all.map(key)).size,50);
 assert.equal(c.length,8);assert.deepEqual(c.map(x=>x.id),r.map(x=>x.id));assert.equal(r.filter(x=>x.expected==="insight").length,4);assert.equal(r.filter(x=>x.expected==="abstain").length,4);
 const prior=new Set(parts.slice(0,-1).flat().map(key)),seen=new Set();
 for(const x of c){validateCase(x);assert.equal(x.public_sources,true);assert.ok(!prior.has(key(x))&&!seen.has(key(x)));seen.add(key(x));assert.ok(x.sources.every(s=>s.url.startsWith("https://")&&s.verified_on==="2026-12-14"&&s.section));}
});

test("V18 completes sixty distinct development URL pairs with balanced new labels",async()=>{
 const names=["calibration-public.json","development-transfer-public.json","development-v13-public.json","development-v14-public.json","development-v15-public.json","development-v16-public.json","development-v17-public.json","development-v18-public.json"];
 const parts=await Promise.all(names.map(read)),all=parts.flat(),c=parts.at(-1),r=await read("development-v18-rubric.json");
 const key=x=>x.sources.map(s=>s.url).sort().join("|");
 assert.equal(all.length,86);assert.equal(new Set(all.map(x=>x.id)).size,86);assert.equal(new Set(all.map(key)).size,60);
 assert.equal(c.length,10);assert.deepEqual(c.map(x=>x.id),r.map(x=>x.id));assert.equal(r.filter(x=>x.expected==="insight").length,5);assert.equal(r.filter(x=>x.expected==="abstain").length,5);
 const prior=new Set(parts.slice(0,-1).flat().map(key)),seen=new Set();
 for(const x of c){validateCase(x);assert.equal(x.public_sources,true);assert.ok(!prior.has(key(x))&&!seen.has(key(x)));seen.add(key(x));assert.ok(x.sources.every(s=>s.url.startsWith("https://")&&s.verified_on==="2026-12-14"&&s.section&&s.verification_scope==="indexed_source_excerpt"));}
 const rubrics=await Promise.all(["calibration-rubric.json","development-transfer-rubric.json",...Array.from({length:6},(_,i)=>"development-v"+(13+i)+"-rubric.json")].map(read));
 const labels=rubrics.flat();assert.equal(labels.length,86);assert.deepEqual(all.map(x=>x.id).sort(),labels.map(x=>x.id).sort());
 assert.ok(labels.every(x=>["insight","abstain"].includes(x.expected)&&typeof x.basis==="string"&&x.basis.length>0));
});
