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

test("three-arm review preserves rejected raw output separately and requires all ratings",()=>{
 const trialRows=[{...rows[0],status:"blocked",research_trace:{pre_review:{status:"insight",claim:"Raw unsupported claim",evidence:[]}}},{...rows[1],research_trace:{pre_review:{status:"abstain",limitation:"No relation"}}}];
 const p=blindPack(trialRows,corpus,secret,{includePreReview:true});
 assert.equal(p.sheet[0].answers.length,3);
 const k=p.key[0];
 const rawLabel=["X","Y","Z"].find(l=>k[l]==="pre_review");
 const filteredLabel=["X","Y","Z"].find(l=>k[l]==="reasoning");
 assert.match(p.sheet[0].answers.find(a=>a.label===rawLabel).text,/Raw unsupported claim/);
 assert.doesNotMatch(p.sheet[0].answers.find(a=>a.label===filteredLabel).text,/Raw unsupported claim/);
 const ratings=p.key.flatMap(k=>["X","Y","Z"].map(l=>rating(k.id,l,false,k.id==="b")));
 assert.equal(score(p,ratings,labels).complete,true);
 assert.equal(score(p,ratings.slice(0,-1),labels).complete,false);
 assert.equal(score(p,ratings,labels).totals.pre_review.scored,2);
});

test("four-arm review requires a valid legacy result and every rating",()=>{
 const trialRows=rows.map(r=>({...r,research_trace:{pre_review:{status:"abstain",limitation:"No relation"}},legacy_v2:{status:"abstained"}}));
 const p=blindPack(trialRows,corpus,secret,{includePreReview:true,includeLegacy:true});
 assert.equal(p.sheet[0].answers.length,4);
 const ratings=p.key.flatMap(k=>["X","Y","Z","W"].map(l=>rating(k.id,l,false,k.id==="b")));
 assert.equal(score(p,ratings,labels).complete,true);
 assert.equal(score(p,ratings,labels).totals.legacy_v2.scored,2);
 assert.equal(score(p,ratings.slice(0,-1),labels).complete,false);
 const missing=blindPack(rows,corpus,secret,{includeLegacy:true});
 assert.deepEqual(missing.errors,["a","b"]);
 assert.equal(score(missing,[],labels).complete,false);
});

test("informed refusal counts as useful while silence does not",()=>{
 const trial=[rows[0],{...rows[1],reason:"No source supports the proposed connection."}];
 const p=blindPack(trial,corpus,secret);
 const k=p.key.find(k=>k.id==="b");
 const a=["X","Y"].find(l=>k[l]==="reasoning");
 const b=["X","Y"].find(l=>k[l]==="baseline");
 assert.match(p.sheet.find(s=>s.id==="b").answers.find(x=>x.label===a).text,/No source supports/);
 const r=score(p,[rating("b",a,false,true),rating("b",b,true,true)],labels);
 assert.equal(r.totals.reasoning.negativeAbstained,1);
 assert.equal(r.totals.reasoning.negativeUsefulRefusal,0);
 assert.equal(r.totals.baseline.negativeUsefulRefusal,1);
});
