import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
import {createHash} from "node:crypto";
import {searchAtlas,quizResult} from "../js/ahaDikotomiatlas.mjs";
for(const [base,minimum] of [["akademi/skrivekunst/",168],["knowledge/dikotomiatlas/original/",54]]){
 const root=new URL("../"+base,import.meta.url);
 const manifest=JSON.parse(readFileSync(new URL("AHA_IMPORT_MANIFEST.json",root),"utf8"));
 assert.equal(manifest.files.length,minimum);
 const paths=new Set();
 for(const f of manifest.files){
  assert.ok(!paths.has(f.path));paths.add(f.path);
  assert.ok(!f.path.startsWith("/")&&!f.path.split("/").includes(".."));
  const path=new URL(f.path,root),data=readFileSync(path);
  assert.equal(data.length,f.bytes,f.path);
  assert.equal(createHash("sha1").update(Buffer.from("blob "+data.length+"\0")).update(data).digest("hex"),f.sha,f.path);
  assert.ok(statSync(path).isFile());
 }
}
const d=JSON.parse(readFileSync(new URL("../knowledge/dikotomiatlas/original/data/leksikon/sprak/dikotomiatlas/preview.json",import.meta.url),"utf8"));
assert.ok(d.articles.length>0);assert.equal(d.candidates.length,3302);
assert.equal(searchAtlas(d,{view:"candidates",limit:30}).total,d.candidates.length);
assert.equal(searchAtlas(d,{view:"candidates",query:"zzzz_no_such_pair_zzzz"}).total,0);
assert.equal(searchAtlas(d,{view:"candidates",page:1}).page,1);
const q=d.quiz.questions;assert.ok(q.length>0);assert.equal(quizResult(q,q.map(x=>x.correct_index)).correct,q.length);
console.log("Verified source blobs and atlas functions");
