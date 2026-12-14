"use strict";
const {evaluateReview}=require("../scripts/knowledge-generator-editorial-review.cjs");
const {validateDraft}=require("../scripts/knowledge-generator-model-worker.cjs");
const original=require("../data/kunnskapsgenerator/model-reference-draft.v13.json"),dossier=require("../data/kunnskapsgenerator/model-dossier.v13.json"),review=require("../data/kunnskapsgenerator/editorial-review.v14.json"),result=require("../data/kunnskapsgenerator/reviewed-draft.v14.json"),corrected=result.content;
validateDraft(dossier,corrected);
function tests(){let n=0;const ok=x=>{if(!x)throw Error("Assertion "+(n+1));n++},clone=x=>JSON.parse(JSON.stringify(x)),reject=mut=>{const o=clone(original),c=clone(corrected),r=clone(review);mut(o,c,r);let b=false;try{evaluateReview(o,c,r)}catch{b=true}ok(b)};
 const x=evaluateReview(original,corrected,review);ok(x.reviewedItems===11);ok(x.revisedItems===3&&x.retainedItems===8);ok(!x.publicationAllowed&&x.independentApprovals===0);ok(JSON.stringify(x)===JSON.stringify(result));
 reject((o,c,r)=>r.independent=true);reject((o,c,r)=>r.checks.pop());reject((o,c,r)=>r.checks[0].status="retained");reject((o,c,r)=>r.checks[1].refs=[]);reject((o,c,r)=>r.checks[1].refs=[["unknown","§1"]]);reject((o,c)=>c.article[0].premiseIds=["unknown"]);reject((o,c)=>c.quiz.pop());reject((o,c,r)=>r.target.ownerApproval=true);reject((o,c,r)=>r.target.duplicateStatus="cleared");reject(o=>o.publicationAllowed=true);return n;}
console.log("Knowledge generator V14: "+tests()+" checks passed");
