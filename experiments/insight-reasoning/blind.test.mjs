import test from "node:test";
import assert from "node:assert/strict";
import {blindPack,score} from "./blind.mjs";
const secret="only-for-unit-test-123456";
const corpus=[{id:"a",question:"Test?",sources:[]},{id:"b",question:"Test 2?",sources:[]}];
const rows=[{id:"a",baseline:"Baseline",status:"candidate",candidate:{claim:"Candidate",rationale:"R",limitation:"L",next_check:"N",evidence:[]}},{id:"b",baseline:"No relation",status:"abstained"}];
const labels=[{id:"a",expected:"insight"},{id:"b",expected:"abstain"}];
const rating=(id,label,good,abstained=false)=>({id,label,novelty:good?2:0,both_sources:good?2:0,correctness:good?2:0,scope:good?2:0,usefulness:good?2:0,serious:false,abstained});
test("conceal labels and preserve reproducible mapping",()=>{
 const p=blindPack(rows,corpus,secret);
 assert.deepEqual(p,blindPack(rows,corpus,secret));
 assert.deepEqual(p.sheet.map(s=>Object.keys(s).sort()),[["answers","id","question","sources"],["answers","id","question","sources"]]);
 assert.ok(p.sheet.every(s=>s.answers.map(a=>a.label).join("")==="XY"));
 assert.equal(p.key.length,2);
});
test("calculate positive useful gap and negative abstention separately",()=>{
 const p=blindPack(rows,corpus,secret);
 const ratings=p.key.flatMap(k=>["X","Y"].map(l=>rating(k.id,l,k.id==="a"&&k[l]==="reasoning",k.id==="b")));
 const result=score(p,ratings,labels);
 assert.equal(result.complete,true);assert.equal(result.positiveUsefulGap,1);
 assert.equal(result.totals.reasoning.negativeAbstained,1);
});
test("missing results and ratings cannot become a complete comparison",()=>{
 const p=blindPack(rows.slice(0,1),corpus,secret);
 assert.equal(score(p,[],labels).complete,false);
 assert.deepEqual(p.errors,["b"]);
});
test("duplicate ratings or result IDs fail",()=>{
 assert.throws(()=>blindPack([...rows,rows[0]],corpus,secret),/invalid_ids/);
 const p=blindPack(rows,corpus,secret);
 const r=rating("a","X",true);
 assert.throws(()=>score(p,[r,r],labels),/invalid_rating/);
});
