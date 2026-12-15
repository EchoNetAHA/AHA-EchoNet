import assert from "node:assert/strict";
import fs from "node:fs";
import {atlasSemanticIndex,searchAtlas,relatedAtlasItems,quizResult} from "../js/ahaDikotomiatlas.mjs";
import {atlasPath} from "../scripts/verify-academy-pages-live.mjs";
const path="knowledge/dikotomiatlas/updates/2026-12-13-v18/data/leksikon/sprak/dikotomiatlas/preview.json";
const data=JSON.parse(fs.readFileSync(path,"utf8"));
const old=JSON.parse(fs.readFileSync(path.replace("-v18/","-v17/"),"utf8"));
const candidate=JSON.parse(fs.readFileSync(path.replace("-v18/","-v18-candidate/"),"utf8"));
const {semantic_overlay,...rest}=data;assert.deepEqual(rest,candidate);
assert.equal(atlasPath(fs.readFileSync("js/ahaDikotomiatlas.mjs","utf8")),path);
assert.equal(data.articles.length,1514);assert.equal(data.quiz.questions.length,1379);
assert.deepEqual(data.articles.slice(0,1434),old.articles);assert.deepEqual(data.quiz.questions.slice(0,1299),old.quiz.questions);
assert.equal(searchAtlas(data).total,1512);assert.equal(searchAtlas(old).total,1434);
const index=atlasSemanticIndex(data);assert.equal(index.groups.size,2);
for(const g of semantic_overlay.groups){
 const canonical=data.articles.find(x=>x.id===g.canonical_id);
 const alias=g.member_ids.find(id=>id!==g.canonical_id);
 assert.equal(searchAtlas(data,{itemId:alias}).items[0].id,alias);
 assert.ok(relatedAtlasItems(data,canonical).some(x=>x.id===alias));
 assert.ok(relatedAtlasItems(data,data.articles.find(x=>x.id===alias)).some(x=>x.id===g.canonical_id));
}
const sc=searchAtlas(data,{query:"førsteordenskonstruksjon"});assert.equal(sc.total,1);
assert.equal(sc.items[0].id,"general:foersteordens_andreordens_konstruksjoner_schutz");
assert.equal(searchAtlas(data,{query:"førsteordenskonstruksjon",subject:"filosofi"}).total,1);
assert.ok(searchAtlas(data,{query:"her teller antallet mer enn kvaliteten"}).items.some(x=>x.id==="conflict:tempo_vs_kvalitet"));
for(const link of semantic_overlay.related){
 const from=data.articles.find(x=>x.id===link.from),to=data.articles.find(x=>x.id===link.to);
 assert.ok(relatedAtlasItems(data,from).some(x=>x.id===to.id));
 assert.ok(relatedAtlasItems(data,to).some(x=>x.id===from.id));
}
for(const [view,key] of [["candidates","candidates"],["patterns","patterns"],["multi","multi"]])assert.equal(searchAtlas(data,{view}).total,data[key].length);
assert.equal(quizResult(data.quiz.questions,data.quiz.questions.map(x=>x.correct_index)).correct,1379);
assert.ok(searchAtlas(data,{query:"indikator som styringsmål"}).items.some(x=>x.second_example));
assert.throws(()=>atlasSemanticIndex({...data,semantic_overlay:{groups:[{canonical_id:"missing",member_ids:["missing"]}]}}),/Ugyldig/);
console.log("V18 branch activation: group counts, aliases, historic context, exact data and live pointer verified.");
