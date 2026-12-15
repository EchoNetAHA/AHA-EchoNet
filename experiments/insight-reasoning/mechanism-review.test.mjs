import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {packMechanismReview,scoreMechanismReview} from "./mechanism-review.mjs";
const corpus=[{id:"D01",public_sources:true,question:"Synthetic question",sources:[]}];
const rubric=[{id:"D01",expected:"insight"}];
const rows=[{id:"D01",question:corpus[0].question,sources:[],result:{id:"D01",status:"paired_trial_ready",calls:3,baseline:"Direct answer.",structured:{status:"no_mechanism_candidates",answer:"Structured answer.",unresolved:"Further evidence needed.",candidates:[]}}}];
const pack=(r=rows)=>packMechanismReview({rows:r,corpus,secret:randomBytes(32).toString("hex")});
test("review sheet uses neutral labels and keeps arm mapping separate",()=>{
 const p=pack();assert.deepEqual(p.sheet[0].answers.map(a=>a.label),["X","Y"]);assert.equal(p.sheet[0].key,undefined);assert.equal(p.key.length,1);
});
test("absent result is an incomplete trial, not a negative answer",()=>{
 const p=pack([]);assert.deepEqual(p.errors,["D01"]);assert.equal(scoreMechanismReview({pack:p,ratings:[],rubric}).complete,false);
});
test("changed source snapshot cannot enter the comparison",()=>{
 assert.throws(()=>pack([{...rows[0],sources:[{id:"A"}]}]),/trial_snapshot_mismatch/);
});
test("completed ratings score both arms but do not certify production",()=>{
 const p=pack();const ratings=["X","Y"].map(label=>({id:"D01",label,novelty:2,both_sources:2,correctness:2,scope:2,usefulness:2,serious:false,abstained:false}));
 const result=scoreMechanismReview({pack:p,ratings,rubric});assert.equal(result.complete,true);assert.equal(result.totals.baseline.scored,1);assert.equal(result.totals.reasoning.scored,1);assert.equal(result.holdout,false);
 assert.equal(scoreMechanismReview({pack:p,ratings:ratings.slice(0,1),rubric}).complete,false);
});
