"use strict";
// Read-only inventory adapters; accepts explicitly supplied snapshots only.
const defs=Object.freeze({
  "akademi-skrivekunst": {
    "repository": "EchoNetAHA/AHA-EchoNet",
    "path": "akademi/skrivekunst/AHA_IMPORT_MANIFEST.json"
  },
  "atlas-dikotomi": {
    "repository": "EchoNetAHA/AHA-EchoNet",
    "path": "knowledge/dikotomiatlas/updates/2026-12-13-v17/data/leksikon/sprak/dikotomiatlas/preview.json"
  },
  "sprakbibliotek": {
    "repository": "EchoNetAHA/AHA-EchoNet",
    "path": "knowledge/sprakbibliotek/intake.nb.json"
  },
  "klisjebibliotek": {
    "repository": "EchoNetAHA/AHA-EchoNet",
    "path": "knowledge/klisjebibliotek/nb.json"
  },
  "hg-place": {
    "repository": "Paradispartiet/History-Go",
    "path": "data/places/manifest.json"
  },
  "nyhetsstats": {
    "repository": "Paradispartiet/Paradisavisa",
    "path": "kategoriatlas-data.json"
  }
});
function inspectAdditional(id,e){
 const fail=m=>{throw Error(id+": "+m)},obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x),str=x=>typeof x==="string"&&x.trim().length>0,sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
 const spec=Object.hasOwn(defs,id)?defs[id]:null;
 if(!spec||!e||e.repository!==spec.repository||e.path!==spec.path||!sha(e.commit)||!sha(e.blob))fail("Invalid provenance");
 const d=e.data,provenance={repository:e.repository,path:e.path,commit:e.commit,blob:e.blob},findings=[],subjects=[];
 const array=(a,label)=>{if(!Array.isArray(a))fail("Invalid "+label);return a};
 const unique=(a,label)=>{if(!a.every(str)||new Set(a).size!==a.length)fail("Invalid or duplicate "+label);return a};
 const rows=(a,label)=>{array(a,label);if(!a.every(obj))fail("Invalid "+label);unique(a.map(x=>x.id),label+" IDs");return a};
 const path=x=>str(x)&&!x.includes("\\")&&!x.includes(":")&&!x.split("/").some(y=>!y||y==="."||y==="..");
 const flag=(key,kind,detail)=>findings.push({id:id+":"+key,kind,detail,disposition:"review-required",provenance});
 const statusCounts=a=>Object.fromEntries([...new Set(a.map(x=>x.status))].sort().map(k=>[k,a.filter(x=>x.status===k).length]));
 const verified=a=>a.some(s=>s.verification==="verified"&&str(s.url));
 let metrics;
 if(id==="akademi-skrivekunst"){
  if(!obj(d)||d.schema!=="aha_pinned_import_v1"||!sha(d.commit)||!str(d.source)||!str(d.status))fail("Invalid import manifest");
  const a=array(d.files,"files");if(!a.every(x=>obj(x)&&path(x.path)&&sha(x.sha)&&Number.isSafeInteger(x.bytes)&&x.bytes>=0))fail("Invalid imported file");unique(a.map(x=>x.path),"file paths");
  metrics={importManifestFiles:a.length,importStatus:d.status,importSource:d.source,importSourceCommit:d.commit,courseCount:null,learningObjectiveCoverage:null};
  if(d.status==="unreviewed-source-snapshot")flag("import-review","import-snapshot-review","Import manifest is explicitly unreviewed. Reconcile against current course content and course standard before planning.");
 }else if(id==="atlas-dikotomi"){
  if(!obj(d)||!str(d.schema)||!str(d.status)||!obj(d.quiz))fail("Invalid atlas");
  const a=rows(d.articles,"articles"),q=rows(d.quiz.questions,"questions");
  if(!a.every(x=>str(x.status)))fail("Missing editorial status");
  metrics={registeredArticles:a.length,registeredQuestions:q.length,articleStatusCounts:statusCounts(a),previewStatus:d.status,fullTextReviewCount:null};
  if(a.some(x=>x.status==="editorial_draft"))flag("editorial-review","editorial-status-review","Draft articles require full-text and source review before production approval.");
 }else if(id==="sprakbibliotek"||id==="klisjebibliotek"){
  if(!obj(d)||d.schema_version!==1||d.language!=="nb")fail("Invalid language register");
  const a=rows(d.entries,"entries");
  if(!a.every(x=>str(x.status)&&Array.isArray(x.sources)&&x.sources.every(obj)))fail("Invalid status or sources");
  const withSource=a.filter(x=>verified(x.sources)).length;
  metrics={registeredEntries:a.length,statusCounts:statusCounts(a),entriesWithRecordedVerifiedSource:withSource,entriesWithoutRecordedVerifiedSource:a.length-withSource,independentReviewCount:null};
  if(id==="sprakbibliotek"){
   if(!a.every(x=>str(x.headword)&&Array.isArray(x.review_flags)))fail("Invalid lexical entry");
   metrics.candidateCount=a.filter(x=>x.status==="kandidat").length;
   metrics.checkedMeaningStatusCount=a.filter(x=>x.status==="kildekontrollert").length;
   metrics.entriesWithRecordedVerifiedEtymologySource=a.filter(x=>Array.isArray(x.lexical?.etymology_sources)&&verified(x.lexical.etymology_sources)).length;
   if(metrics.candidateCount)flag("candidates","candidate-review","Registered lexical candidates require review; source availability does not establish definition or etymology.");
  }else{
   if(!a.every(x=>str(x.expression)&&Array.isArray(x.variants)))fail("Invalid expression");
   metrics.variantOccurrences=a.reduce((n,x)=>n+x.variants.length,0);
   metrics.draftCount=a.filter(x=>x.status==="utkast").length;
   if(metrics.entriesWithoutRecordedVerifiedSource)flag("source-review","source-status-review","Some entries have no source marked verified; review before proposing new content.");
   if(metrics.draftCount)flag("draft-review","editorial-status-review","Draft status is preserved independently of recorded source verification.");
  }
 }else if(id==="hg-place"){
  if(!obj(d))fail("Invalid place manifest");
  const a=unique(array(d.files,"files"),"manifest files");
  if(!a.every(x=>path(x)&&x.endsWith(".json")))fail("Invalid manifest path");
  metrics={registeredManifestFiles:a.length,placeCount:null,completedPlaceCards:null};
 }else{
  const a=rows(d,"category atlases");if(!a.every(x=>str(x.name)&&Array.isArray(x.entries)))fail("Invalid category atlas");
  for(const x of [...a].sort((a,b)=>a.id.localeCompare(b.id,"en")))subjects.push({id:x.id,registeredEntries:x.entries.length,qualityStatus:"not-assessed"});
  metrics={registeredAtlases:a.length,registeredEntryOccurrences:subjects.reduce((n,s)=>n+s.registeredEntries,0),approvedKnowledgeCount:null};
 }
 return {surfaceId:id,status:"inventory-observed",provenance,metrics,subjects,findings,coverage:null,writeEnabled:false};
}
function summarizeExtended(registry,observations){
 if(!registry||registry.mode!=="inventory-only"||registry.policy?.writeEnabled!==false||!Array.isArray(registry.surfaces)||!Array.isArray(observations))throw Error("Invalid registry or observations");
 const ids=new Set(registry.surfaces.map(s=>s.id)),seen=new Set();
 for(const o of observations){if(!o||!ids.has(o.surfaceId)||seen.has(o.surfaceId)||o.status!=="inventory-observed"||o.writeEnabled!==false||o.coverage!==null||!Array.isArray(o.findings))throw Error("Invalid observation");seen.add(o.surfaceId);}
 return {version:"2.1",mode:"read-only",registeredSurfaces:ids.size,observedSurfaces:seen.size,unobservedSurfaces:ids.size-seen.size,reviewFindings:observations.reduce((n,o)=>n+o.findings.length,0),productionJobs:0,writeEnabled:false,surfaces:registry.surfaces.map(s=>({surfaceId:s.id,status:seen.has(s.id)?"inventory-observed":"not-inspected",coverage:null}))};
}
module.exports={defs,inspectAdditional,summarizeExtended};
if(require.main===module){const registry=require("../data/kunnskapsgenerator/registry.v1.json");const snapshot=require("../data/kunnskapsgenerator/inventory.v2.1.json");console.log(JSON.stringify(summarizeExtended(registry,snapshot.observations),null,2));}
