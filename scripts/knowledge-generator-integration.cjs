"use strict";
function inspectTargets(samples){
 const fail=m=>{throw Error(m)},str=x=>typeof x==="string"&&x.trim().length>0,sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
 if(!Array.isArray(samples)||samples.length!==4)fail("Four source snapshots required");
 const byKind=new Map();
 for(const s of samples){if(!s||!str(s.kind)||byKind.has(s.kind)||!sha(s.commit)||!sha(s.blob)||!str(s.content)||!str(s.path)||!str(s.repository))fail("Invalid source snapshot");byKind.set(s.kind,s);}
 const take=(k,target,repo,path)=>{const s=byKind.get(k);if(!s||s.target!==target||s.repository!==repo||s.path!==path)fail("Unexpected source");return s;};
 const H="Paradispartiet/History-Go",A="EchoNetAHA/AHA-EchoNet";
 const ch=take("chapter-example","fagverk",H,"data/fagverk/by/byliv-offentlige-rom.json"),cl=take("claim-example","fagverk",H,"data/fagverk/by/byliv-offentlige-rom/claims.json"),ac=take("existing-teaching","akademi-skrivekunst",A,"akademi/skrivekunst/fag/journalistikk/undervisning.md"),ins=take("boundary-contract","innsiktsmotor",A,"docs/AHA_INSIGHT_ENGINE_SEMANTIC_CORE_V1.md");
 const c=JSON.parse(ch.content),r=JSON.parse(cl.content);
 if(c.schema!=="history_go_fagverk_chapter_v1"||r.schema!=="history_go_fagverk_claim_registry_v1"||c.chapter_id!==r.chapter_id||c.subject_id!==r.subject_id||!Array.isArray(c.learningObjectives)||!Array.isArray(c.moduleFiles)||!Array.isArray(r.claims)||!r.claims.length||!Array.isArray(r.sources)||!r.sources.length||!r.claims.every(x=>str(x.id)&&str(x.claim)&&Array.isArray(x.source_ids)&&x.source_ids.every(id=>r.sources.some(s=>s.id===id))))fail("Unexpected fagverk example");
 const anchor="## 4. Faktasjekk og kildebredde", overlap="Opplysninger må ikke anses bekreftet fordi flere medier gjengir samme opphavskilde.";
 const lines=ac.content.split(/\r?\n/),i=lines.indexOf(anchor),j=lines.findIndex((x,n)=>n>i&&x.startsWith("## ")),k=lines.findIndex((x,n)=>n>i&&(j<0||n<j)&&x.includes(overlap));
 if(i<0||k<0)fail("Teaching evidence not found");
 const boundary="Agentens svar kan brukes i utvikling og evaluering som et **QA-orakel**:";
 if(!ins.content.includes(boundary)||!ins.content.includes("Svaret skal ikke kopieres inn i chamberet"))fail("Insight boundary not established");
 const provenance=s=>({repository:s.repository,path:s.path,commit:s.commit,blob:s.blob});
 return {version:6,method:"selected-target-snapshots",exhaustive:false,observations:[
 {target:"fagverk",sources:[provenance(ch),provenance(cl)],observedSchema:c.schema,claimSchema:r.schema,exampleChapterId:c.chapter_id,exampleSubjectId:c.subject_id,chapterFields:Object.keys(c).sort(),claimFields:Object.keys(r.claims[0]).sort(),scope:"one-example-not-target-selection",duplicateStatus:"not-established",targetIdentityStatus:"unresolved"},
 {target:"akademi-skrivekunst",sources:[provenance(ac)],scope:"one-existing-course-file",anchor,anchorLine:i+1,overlapLine:k+1,overlapExcerpt:overlap,duplicateStatus:"related-existing-teaching-found",targetIdentityStatus:"proposed-existing-anchor"},
 {target:"innsiktsmotor",sources:[provenance(ins)],scope:"semantic-core-boundary-contract",boundaryExcerpt:boundary,duplicateStatus:"not-established",targetIdentityStatus:"qa-only-no-runtime"}
 ]};
}
function planIntegration(registry,candidates,quality,audit){
 const fail=m=>{throw Error(m)},str=x=>typeof x==="string"&&x.trim().length>0,sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
 if(!registry||registry.mode!=="inventory-only"||registry.policy?.writeEnabled!==false||!Array.isArray(registry.surfaces)||!candidates||candidates.version!==4||candidates.writeEnabled!==false||candidates.approvedCount!==0||!Array.isArray(candidates.candidates)||!quality||quality.version!==5||quality.pilotId!==candidates.pilotId||quality.writeEnabled!==false||quality.publicationAllowed!==0||quality.independentlyApproved!==0||!Array.isArray(quality.results)||!audit||audit.version!==6||audit.exhaustive!==false||!Array.isArray(audit.observations))fail("Unsafe inputs");
 const targets=new Map(registry.surfaces.map(s=>[s.id,s])),obs=new Map(),reviews=new Map(),ids=new Set(),plans=[];
 for(const o of audit.observations){if(!o||obs.has(o.target)||!targets.has(o.target)||!Array.isArray(o.sources)||!o.sources.length||!o.sources.every(s=>s.repository===targets.get(o.target).ownerRepository&&str(s.path)&&sha(s.commit)&&sha(s.blob)))fail("Invalid observation");obs.set(o.target,o);}
 for(const r of quality.results){if(!r||!str(r.candidateId)||reviews.has(r.candidateId)||r.publicationAllowed!==false||r.independentReviewStatus!=="not-reviewed"||r.structuralStatus!=="passed"||!Array.isArray(r.blockers)||!r.blockers.length)fail("Invalid quality result");reviews.set(r.candidateId,r);}
 for(const c of candidates.candidates){const o=obs.get(c.targetSurface),r=reviews.get(c.id);if(!o||!r||r.targetSurface!==c.targetSurface||ids.has(c.id)||c.status!=="editorial-candidate"||c.publicationAllowed!==false||c.writeEnabled!==false||!Array.isArray(c.content)||!c.content.length||!Array.isArray(c.sources))fail("Invalid candidate");ids.add(c.id);
 let strategy,preview;
 if(c.targetSurface==="fagverk"){
 if(o.observedSchema!=="history_go_fagverk_chapter_v1"||o.claimSchema!=="history_go_fagverk_claim_registry_v1"||o.targetIdentityStatus!=="unresolved"||o.scope!=="one-example-not-target-selection"||o.duplicateStatus!=="not-established")fail("Fagverk route unresolved");
 strategy="resolve-canonical-chapter-before-proposal";preview={title:c.title,proposedClaimRecords:c.content.map(x=>({candidateClaimId:x.id,claim:x.text,source_ids:x.support,classification:x.type,status:"unreviewed-candidate",limitation:x.limitation})),subject_id:null,chapter_id:null,primary_domain_id:null};
 }else if(c.targetSurface==="akademi-skrivekunst"){
 if(o.duplicateStatus!=="related-existing-teaching-found"||o.targetIdentityStatus!=="proposed-existing-anchor"||!str(o.anchor)||!str(o.overlapExcerpt)||!c.exercise||!Array.isArray(c.exercise.options)||c.exercise.options.length!==4||!Number.isInteger(c.exercise.answerIndex)||c.exercise.answerIndex<0||c.exercise.answerIndex>3)fail("Unsafe academy route");
 strategy="review-supplement-to-existing-teaching";preview={anchor:o.anchor,proposedTitle:c.title,exercise:{prompt:c.exercise.question,correct:c.exercise.options[c.exercise.answerIndex],distractors:c.exercise.options.filter((_,i)=>i!==c.exercise.answerIndex),explanation:c.exercise.explanation},claimIds:c.content.map(x=>x.id)};
 }else if(c.targetSurface==="innsiktsmotor"){
 if(o.targetIdentityStatus!=="qa-only-no-runtime"||o.scope!=="semantic-core-boundary-contract"||!str(o.boundaryExcerpt))fail("Insight runtime boundary");
 strategy="qa-reference-only";preview={title:c.title,referenceClaims:c.content.map(x=>({id:x.id,text:x.text,type:x.type,limitation:x.limitation})),expectedGuard:"Do not count reports as independent studies without origin evidence.",runtimeObject:null};
 }else fail("Unknown integration route");
 plans.push({candidateId:c.id,targetSurface:c.targetSurface,repository:targets.get(c.targetSurface).ownerRepository,strategy,observedSources:o.sources,duplicateStatus:o.duplicateStatus,preview,blockers:[...r.blockers,"target-owner-review-required","no-live-integration-adapter"],productionPatch:null,publicationAllowed:false,writeEnabled:false});
 }
 if(ids.size!==reviews.size||ids.size!==obs.size)fail("Incomplete plan");
 return {version:6,mode:"dry-run-only",pilotId:candidates.pilotId,observedTargets:obs.size,plans:plans,productionPatches:0,published:0,writeEnabled:false};
}
module.exports={inspectTargets,planIntegration};
if(require.main===module){console.log(JSON.stringify(planIntegration(require("../data/kunnskapsgenerator/registry.v1.json"),require("../data/kunnskapsgenerator/pilot-candidates.v4.json"),require("../data/kunnskapsgenerator/quality-report.v5.json"),require("../data/kunnskapsgenerator/target-audit.v6.json")),null,2));}
