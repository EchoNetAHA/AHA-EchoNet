"use strict";
// Pure inventory adapters, no network or target writes.
const definitions=Object.freeze({
  "fagverk": {
    "repository": "Paradispartiet/History-Go",
    "path": "data/fagverk/fagverk_registry.json"
  },
  "leksikon": {
    "repository": "Paradispartiet/History-Go",
    "path": "data/leksikon/manifest.json"
  },
  "aha-ai": {
    "repository": "EchoNetAHA/AHA-EchoNet",
    "path": "data/integrations/history-go-fagverk-release.runtime-active.json"
  }
});
function inspectInventory(id,e){
 const fail=m=>{throw Error(id+": "+m)}, obj=x=>x&&typeof x==="object"&&!Array.isArray(x), str=x=>typeof x==="string"&&x.trim().length>0, int=x=>Number.isSafeInteger(x)&&x>=0;
 const spec=Object.hasOwn(definitions,id)?definitions[id]:null;
 if(!spec||!e||e.repository!==spec.repository||e.path!==spec.path||typeof e.commit!=="string"||typeof e.blob!=="string"||!/^[a-f0-9]{40}$/.test(e.commit)||!/^[a-f0-9]{40}$/.test(e.blob))fail("Invalid provenance");
 const d=e.data, provenance={repository:e.repository,path:e.path,commit:e.commit,blob:e.blob},findings=[],subjects=[];
 const flag=(key,kind,detail)=>findings.push({id:id+":"+key,kind,detail,disposition:"review-required",provenance});
 let metrics;
 if(id==="fagverk"){
  if(!obj(d)||d.schema!=="history_go_fagverk_registry_v1"||!obj(d.subjects)||!Object.keys(d.subjects).length)fail("Invalid registry");
  for(const [key,s] of Object.entries(d.subjects).sort(([a],[b])=>a.localeCompare(b,"en"))){
   if(!obj(s)||!Array.isArray(s.chapters)||!s.chapters.every(c=>obj(c)&&str(c.id)&&str(c.file))||new Set(s.chapters.map(c=>c.id)).size!==s.chapters.length)fail("Malformed chapter list "+key);
   const p=s.editorialPlan??{};if(!obj(p))fail("Invalid plan");
   let target=null;
   if(Object.hasOwn(p,"targetChapterCount")){if(!int(p.targetChapterCount)||p.targetChapterCount===0)fail("Invalid target");target={minimum:p.targetChapterCount,maximum:p.targetChapterCount};}
   if(Object.hasOwn(p,"targetChapterRange")){const r=p.targetChapterRange;if(target||!obj(r)||!int(r.minimum)||r.minimum===0||!int(r.maximum)||r.maximum<r.minimum)fail("Invalid range");target={minimum:r.minimum,maximum:r.maximum};}
   const n=s.chapters.length,status=!target?"target-unknown":n<target.minimum?"below-declared-minimum":n>target.maximum?"above-declared-range":"within-declared-range";
   subjects.push({id:key,registeredChapters:n,target,status,qualityStatus:"not-assessed"});
   if(n===0)flag("empty:"+key,"registry-reconciliation",key+": no registered chapters; reconcile existing content before production.");
   if(status==="below-declared-minimum")flag("target:"+key,"declared-registry-count-shortfall",key+": "+(target.minimum-n)+" below declared minimum; reconcile before production.");
   if(status==="above-declared-range")flag("range:"+key,"registry-reconciliation",key+": above declared range; check plan freshness.");
  }
  metrics={registeredSubjects:subjects.length,registeredChapters:subjects.reduce((n,s)=>n+s.registeredChapters,0),explicitChapterTargets:subjects.filter(s=>s.target!==null).length,withinDeclaredRange:subjects.filter(s=>s.status==="within-declared-range").length,belowDeclaredMinimum:subjects.filter(s=>s.status==="below-declared-minimum").length,emptyRegistries:subjects.filter(s=>s.registeredChapters===0).length};
 }else if(id==="leksikon"){
  if(!obj(d)||d.version!==1||!Array.isArray(d.files)||!d.files.every(p=>str(p)&&!p.includes("\\")&&!p.includes(":")&&!p.split("/").some(x=>!x||x==="."||x==="..")&&p.endsWith(".json")))fail("Invalid manifest");
  if(new Set(d.files).size!==d.files.length)fail("Duplicate manifest paths");
  const atypical=d.files.filter(p=>!p.startsWith("data/leksikon/")).sort();
  for(const p of atypical)flag("path:"+p,"manifest-path-reconciliation","Nonstandard manifest path: "+p+"; verify resolution without automatic changes.");
  metrics={registeredFiles:d.files.length,standardPathCount:d.files.length-atypical.length,atypicalPathCount:atypical.length,articleCount:null};
 }else{
  if(!obj(d)||d.schema!=="aha_history_go_fagverk_runtime_active_v2"||!obj(d.active_subjects)||!obj(d.legacy_seed)||!Array.isArray(d.legacy_seed.subject_ids)||!Array.isArray(d.legacy_seed.overridden_subject_ids)||!d.legacy_seed.subject_ids.every(str)||!d.legacy_seed.overridden_subject_ids.every(str)||typeof d.full_release_active!=="boolean")fail("Invalid runtime manifest");
  for(const [key,s] of Object.entries(d.active_subjects).sort(([a],[b])=>a.localeCompare(b,"en"))){if(!obj(s)||s.subject_id!==key||!int(s.chapter_count)||s.activation_status!=="runtime_subject_active")fail("Invalid active subject");subjects.push({id:key,registeredRuntimeChapters:s.chapter_count,qualityStatus:"not-assessed"});}
  metrics={runtimeActiveSubjects:subjects.length,registeredRuntimeChapters:subjects.reduce((n,s)=>n+s.registeredRuntimeChapters,0),legacyUnreplacedSubjects:d.legacy_seed.subject_ids.filter(x=>!d.legacy_seed.overridden_subject_ids.includes(x)).length,fullReleaseActive:d.full_release_active};
 }
 return {surfaceId:id,status:"inventory-observed",provenance,metrics,subjects,findings,coverage:null,writeEnabled:false};
}
function summarizeInventory(registry,observations){
 if(!registry||!Array.isArray(registry.surfaces)||registry.mode!=="inventory-only"||registry.policy?.writeEnabled!==false||!Array.isArray(observations))throw Error("Unsafe inputs");
 const ids=new Set(registry.surfaces.map(x=>x.id)),seen=new Set();
 for(const o of observations){if(!o||!ids.has(o.surfaceId)||seen.has(o.surfaceId)||o.status!=="inventory-observed"||o.writeEnabled!==false||o.coverage!==null||!Array.isArray(o.findings))throw Error("Invalid observation");seen.add(o.surfaceId);}
 return {version:2,mode:"read-only",registeredSurfaces:ids.size,observedSurfaces:seen.size,unobservedSurfaces:ids.size-seen.size,reviewFindings:observations.reduce((n,o)=>n+o.findings.length,0),productionJobs:0,writeEnabled:false,surfaces:registry.surfaces.map(s=>({surfaceId:s.id,status:seen.has(s.id)?"inventory-observed":"not-inspected",coverage:null}))};
}
module.exports={definitions,inspectInventory,summarizeInventory};
if(require.main===module){const registry=require("../data/kunnskapsgenerator/registry.v1.json");const snapshot=require("../data/kunnskapsgenerator/inventory.v2.json");console.log(JSON.stringify(summarizeInventory(registry,snapshot.observations),null,2));}
