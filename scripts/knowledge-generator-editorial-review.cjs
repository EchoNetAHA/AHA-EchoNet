"use strict";
function evaluateReview(original,corrected,review){
 const fail=m=>{throw Error(m)},str=x=>typeof x==="string"&&x.trim().length>0;
 if(original?.version!==13||original.independentReview!=="not-reviewed"||original.publicationAllowed!==false||original.writeEnabled!==false||review?.version!==14||review.independent!==false||review.method!=="same-assistant-source-and-target-review"||review.publicationAllowed!==false||review.target?.ownerApproval!==false||review.target.duplicateStatus!=="targeted-lexical-scan-not-semantic-clearance"||!Array.isArray(review.checks)||!Array.isArray(review.sources))fail("Unsafe review");
 const orig=original.content,items=new Map();
 for(const field of ["article","terms","quiz","limitations"]){
 if(!Array.isArray(orig[field])||!Array.isArray(corrected[field])||orig[field].length!==corrected[field].length)fail("Item count changed");
 for(let i=0;i<orig[field].length;i++)items.set(field+":"+i,{before:orig[field][i],after:corrected[field][i]});
 }
 if(orig.title!==corrected.title)fail("Title drift");
 const known=new Set(review.sources.map(x=>x.id)),seen=new Set();let revisions=0;
 for(const c of review.checks){const item=items.get(c.key);if(!item||seen.has(c.key)||!str(c.reason)||!["revised","retained","retained-proposal"].includes(c.status)||!Array.isArray(c.refs)||!c.refs.every(r=>Array.isArray(r)&&r.length===2&&known.has(r[0])&&str(r[1])))fail("Invalid review item");
 const changed=JSON.stringify(item.before)!==JSON.stringify(item.after);if(changed!==(c.status==="revised"))fail("Revision status mismatch");
 if(c.key.startsWith("article:")||c.key.startsWith("terms:")||c.key.startsWith("quiz:")){if(!c.refs.length||JSON.stringify(item.before.premiseIds)!==JSON.stringify(item.after.premiseIds))fail("Evidence mapping changed");}
 if(changed)revisions++;seen.add(c.key);}
 if(seen.size!==items.size)fail("Incomplete review");
 return {version:14,mode:"editorial-review-only",reviewedItems:seen.size,revisedItems:revisions,retainedItems:seen.size-revisions,independentApprovals:0,targetOwnerApprovals:0,publicationAllowed:false,writeEnabled:false,content:corrected};
}
module.exports={evaluateReview};
