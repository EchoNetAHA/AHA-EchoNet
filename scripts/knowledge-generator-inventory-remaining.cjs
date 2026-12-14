"use strict";
// Read-only source-snapshot adapters. No private runtime data, network or writes.
const defs=Object.freeze({
  "hg-stories": {
    "repository": "Paradispartiet/History-Go",
    "path": "data/stories/stories_manifest.json"
  },
  "hg-people": {
    "repository": "Paradispartiet/History-Go",
    "path": "data/people/manifest.json"
  },
  "hg-quiz": {
    "repository": "Paradispartiet/History-Go",
    "path": "data/quiz/manifest.json"
  },
  "hg-knowledge": {
    "repository": "Paradispartiet/History-Go",
    "path": "data/knowledge/knowledge_emne_review_queue.generated.json"
  },
  "hg-nature": {
    "repository": "Paradispartiet/History-Go",
    "path": "data/runtime/nature-all.json"
  },
  "hg-culture": {
    "repository": "Paradispartiet/History-Go",
    "path": "data/epoker/epoker_kunst.json"
  },
  "paradisavisa": {
    "repository": "Paradispartiet/Paradisavisa",
    "path": "Nyhetshjul.json"
  },
  "regjeringsbibliotek": {
    "repository": "Paradispartiet/Paradispartiet",
    "path": "docs/REGJERING-MAALEREGISTER-R091.json"
  },
  "innsiktsmotor": {
    "repository": "EchoNetAHA/AHA-EchoNet",
    "path": "tests/fixtures/semantic-insight-review-gold-v2.json"
  }
});
function inspectRemaining(id,e){
 const fail=m=>{throw Error(id+": "+m)},obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x),str=x=>typeof x==="string"&&x.trim().length>0,sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
 const spec=Object.hasOwn(defs,id)?defs[id]:null;
 if(!spec||!e||e.repository!==spec.repository||e.path!==spec.path||!sha(e.commit)||!sha(e.blob))fail("Invalid provenance");
 const d=e.data,provenance={repository:e.repository,path:e.path,commit:e.commit,blob:e.blob},findings=[],subjects=[];
 const array=(a,label)=>{if(!Array.isArray(a))fail("Invalid "+label);return a},rows=(a,label)=>{array(a,label);if(!a.every(obj))fail("Invalid "+label);return a},unique=a=>new Set(a).size;
 const paths=a=>{if(!a.every(p=>str(p)&&!p.includes("\\")&&!p.includes(":")&&!p.split("/").some(x=>!x||x==="."||x==="..")&&p.endsWith(".json")))fail("Invalid paths");return a};
 const flag=(key,kind,detail)=>findings.push({id:id+":"+key,kind,detail,disposition:"review-required",provenance});
 const uniqueIds=(a,k)=>{const ids=a.map(x=>x[k]);if(!ids.every(str)||unique(ids)!==ids.length)fail("Invalid or duplicate IDs");return ids};
 let metrics;
 if(id==="hg-stories"){
  if(!obj(d))fail("Invalid manifest");const a=rows(d.files,"stories"),p=paths(a.map(x=>x.path));if(!a.every(x=>str(x.category)))fail("Missing category");
  const missing=a.filter(x=>!str(x.entity_id)).length;
  metrics={manifestReferences:a.length,uniqueFilePaths:unique(p),referencesWithoutEntityId:missing,storyCount:null};
  if(missing)flag("entity-reference","manifest-reconciliation","Some references have no entity_id; determine whether batch references are intentional.");
 }else if(id==="hg-people"){
  if(!obj(d))fail("Invalid manifest");const a=paths(array(d.files,"files"));metrics={manifestReferences:a.length,uniqueFilePaths:unique(a),personCount:null};
  if(unique(a)!==a.length)flag("duplicate-path","manifest-reconciliation","Repeated paths require review; not duplicate persons.");
 }else if(id==="hg-quiz"){
  if(!obj(d))fail("Invalid manifest");const a=rows(d.sets,"sets"),p=paths(a.map(x=>x.file));if(!a.every(x=>str(x.targetId)))fail("Invalid targets");
  metrics={setReferences:a.length,uniqueTargetIds:unique(a.map(x=>x.targetId)),uniqueSetFilePaths:unique(p),standaloneFileReferences:paths(array(d.files,"files")).length,subjectPackageReferences:rows(d.subjectPackages,"packages").length,questionCount:null};
 }else if(id==="hg-knowledge"){
  if(!obj(d)||!str(d.schema)||d.version!==1)fail("Invalid review queue");const a=rows(d.items,"items");if(!a.every(x=>str(x.reason)&&str(x.file)))fail("Invalid review item");
  const reasons=[...new Set(a.map(x=>x.reason))].sort();metrics={reviewQueueItems:a.length,reasonCounts:Object.fromEntries(reasons.map(k=>[k,a.filter(x=>x.reason===k).length])),knowledgeUnitCount:null};
  if(a.length)flag("emne-review","existing-review-queue","Existing emne-link review queue must be reconciled; do not generate replacement knowledge.");
 }else if(id==="hg-nature"){
  if(!obj(d)||d.schema!=="history-go-runtime-shards-v1"||!obj(d.groups)||!Object.keys(d.groups).length)fail("Invalid shard manifest");
  const groups=Object.entries(d.groups).sort(([a],[b])=>a.localeCompare(b,"en")).map(([k,v])=>({id:k,shardFileReferences:paths(array(v,"shards")).length}));subjects.push(...groups);
  metrics={groups:groups.length,shardFileReferences:groups.reduce((n,x)=>n+x.shardFileReferences,0),speciesCount:null};
 }else if(id==="hg-culture"){
  if(!obj(d)||d.version!==1||d.domain!=="kunst")fail("Invalid epoch register");const a=rows(d.epoker,"epochs"),b=rows(d.parallel_epoker,"parallel epochs");uniqueIds([...a,...b],"id");
  metrics={artEpochs:a.length,parallelArtEpochs:b.length,scope:"art-epochs-only",culturalHeritageObjectCount:null};
 }else if(id==="paradisavisa"){
  const a=rows(d,"news index");if(!a.every(x=>str(x.url)&&str(x.title)&&str(x.date)))fail("Invalid news row");
  metrics={newsIndexReferences:a.length,uniqueArticleUrls:unique(a.map(x=>x.url)),totalArticleCount:null,approvedBackgroundKnowledgeCount:null};
 }else if(id==="regjeringsbibliotek"){
  if(!obj(d)||d.version!==1||d.status!=="measurement-plan-not-results")fail("Invalid measurement plan");const a=rows(d.rows,"rows"),s=rows(d.sourceCatalog,"sources");uniqueIds(a,"id");uniqueIds(s,"id");
  if(!a.every(x=>["actualWorkMinutes","actualActivity","allocatedCostNok"].every(k=>Object.hasOwn(x,k))))fail("Missing result fields");
  metrics={measurementPlanRows:a.length,sourceCatalogEntries:s.length,rowsWithUnfilledResultFields:a.filter(x=>["actualWorkMinutes","actualActivity","allocatedCostNok"].some(k=>x[k]===null)).length,scope:"R091-measurement-plan-only",verifiedResultCount:null};
  if(metrics.rowsWithUnfilledResultFields)flag("measurement-review","historical-plan-reconciliation","Historical measurement plan has null result fields; check newer completed work before scheduling measurements.");
 }else{
  if(!obj(d)||d.schema!=="aha_semantic_insight_review_gold_v2"||d.version!==2)fail("Invalid evaluation fixture");const a=rows(d.cases,"cases");uniqueIds(a,"gold_id");
  metrics={evaluationCases:a.length,scope:"semantic-review-gold-v2-only",approvedInsightCount:null};
 }
 return {surfaceId:id,status:"inventory-observed",provenance,metrics,subjects,findings,coverage:null,writeEnabled:false};
}
function summarizeFinal(registry,observations){
 if(!registry||registry.mode!=="inventory-only"||registry.policy?.writeEnabled!==false||!Array.isArray(registry.surfaces)||!Array.isArray(observations))throw Error("Invalid input");
 const ids=new Set(registry.surfaces.map(s=>s.id)),seen=new Set();
 if(ids.size!==registry.surfaces.length)throw Error("Duplicate surface");
 for(const o of observations){if(!o||!ids.has(o.surfaceId)||seen.has(o.surfaceId)||o.status!=="inventory-observed"||o.writeEnabled!==false||o.coverage!==null||!Array.isArray(o.findings)||!o.findings.every(f=>f.disposition==="review-required"))throw Error("Invalid observation");seen.add(o.surfaceId);}
 return {version:"2.2",mode:"read-only",registeredSurfaces:ids.size,observedSurfaces:seen.size,unobservedSurfaces:ids.size-seen.size,reviewFindings:observations.reduce((n,o)=>n+o.findings.length,0),productionJobs:0,writeEnabled:false,surfaces:registry.surfaces.map(s=>({surfaceId:s.id,status:seen.has(s.id)?"inventory-observed":"not-inspected",coverage:null}))};
}
module.exports={defs,inspectRemaining,summarizeFinal};
if(require.main===module){const registry=require("../data/kunnskapsgenerator/registry.v1.json");const snapshot=require("../data/kunnskapsgenerator/inventory.v2.2.json");console.log(JSON.stringify(summarizeFinal(registry,snapshot.observations),null,2));}
