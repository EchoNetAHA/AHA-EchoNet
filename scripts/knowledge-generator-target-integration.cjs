"use strict";
function preparePreview(module,registry,p){
 const fail=m=>{throw Error(m)},copy=x=>JSON.parse(JSON.stringify(x)),sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
 if(p?.version!==15||p.mode!=="target-review-package"||p.ownerApproval!==false||p.independentReview!=="not-reviewed"||p.publicationAllowed!==false||p.target?.repository!=="Paradispartiet/History-Go"||!sha(p.target.commit)||!sha(p.target.module.blob)||!sha(p.target.claims.blob)||!sha(p.reviewedDraft?.blob))fail("Review gate");
 if(module?.schema!=="history_go_fagverk_editorial_coverage_supplement_v1"||registry?.schema!=="history_go_fagverk_claim_registry_v1"||module.chapter_id!==p.target.chapterId||registry.chapter_id!==p.target.chapterId||!Array.isArray(module.sections)||!Array.isArray(registry.sources)||!Array.isArray(registry.claims))fail("Target schema");
 const m=copy(module),r=copy(registry),s=m.sections.find(x=>x.id===p.target.sectionId);if(!s||m.sections.filter(x=>x.id===p.target.sectionId).length!==1)fail("Target section");
 const existing=new Set(r.sources.map(x=>x.id)),newIds=new Set(),claimIds=new Set(r.claims.map(x=>x.id)),addIds=new Set();
 for(const a of p.sourceAdditions){if(existing.has(a.id)||newIds.has(a.id)||r.sources.some(x=>x.url===a.url)||!a.url.startsWith("https://www.rfc-editor.org/rfc/"))fail("Source collision");newIds.add(a.id);}
 for(const a of p.claimAdditions){if(claimIds.has(a.id)||addIds.has(a.id)||a.status!=="pending-independent-review"||!a.source_ids.length||!a.source_ids.every(id=>newIds.has(id))||a.used_in.length!==1||a.used_in[0]!==s.id)fail("Claim collision or gate");addIds.add(a.id);}
 for(const [textKey,idKey] of [["paragraphs","paragraphClaimIds"],["keyPoints","keyPointClaimIds"]]){if(!Array.isArray(s[textKey])||!Array.isArray(s[idKey])||s[textKey].length!==s[idKey].length||p[textKey].length!==p[idKey].length||!p[idKey].every(x=>Array.isArray(x)&&x.length&&x.every(id=>addIds.has(id)))||p[textKey].some(x=>s[textKey].includes(x)))fail("Trace parity");s[textKey].push(...p[textKey]);s[idKey].push(...p[idKey]);}
 if(m.workedExamples.some(x=>x.id===p.workedExample.id)||p.selfCheck.some(x=>m.selfCheck.some(y=>y.question===x.question)))fail("Exercise collision");
 s.methodLimits.push(...p.methodLimits);m.workedExamples.push(copy(p.workedExample));m.selfCheck.push(...copy(p.selfCheck));r.sources.push(...copy(p.sourceAdditions));r.claims.push(...copy(p.claimAdditions));
 return {version:15,mode:"noncanonical-preview",target:p.target,counts:{sourcesBefore:registry.sources.length,sourcesAfter:r.sources.length,claimsBefore:registry.claims.length,claimsAfter:r.claims.length,addedParagraphs:p.paragraphs.length,addedKeyPoints:p.keyPoints.length,addedExamples:1,addedQuestions:p.selfCheck.length},module:m,claims:r,productionAllowed:false,writeEnabled:false,blockers:["independent-review-required","owner-approval-required","fresh-target-revision-check-required","target-required-ci-and-runtime-checks"]};
}
module.exports={preparePreview};
