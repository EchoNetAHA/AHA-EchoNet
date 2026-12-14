"use strict";
// Pure read-only registry validation; no network, storage or product writes.
function validateRegistry(r){
 const fail=m=>{throw new Error(m)};
 if(!r||r.version!==1||r.mode!=="inventory-only")fail("Invalid registry mode/version");
 const p=r.policy;if(!p||p.sourceScope!=="public-or-explicitly-authorized-editorial"||p.writeEnabled!==false||p.networkEnabled!==false||p.privateDataEnabled!==false)fail("Unsafe policy");
 if(!Array.isArray(r.surfaces)||!r.surfaces.length)fail("Missing surfaces");
 const ids=new Set(),str=x=>typeof x==="string"&&x.trim().length>0;
 const uniqueList=x=>Array.isArray(x)&&x.length>0&&x.every(str)&&new Set(x).size===x.length;
 for(const s of r.surfaces){
  if(!s||!str(s.id)||!/^[a-z][a-z0-9-]*$/.test(s.id)||ids.has(s.id))fail("Invalid or duplicate surface ID");ids.add(s.id);
  if(!str(s.label)||!str(s.ownerRepository)||!/^[\w.-]+\/[\w.-]+$/.test(s.ownerRepository)||!str(s.goal)||!str(s.blocker))fail("Missing ownership or goal: "+s.id);
  if(!uniqueList(s.sourcePaths)||s.sourcePaths.some(x=>x.startsWith("/")||x.includes("\\")||x.includes(":")||x.split("/").some(seg=>!seg||seg==="."||seg==="..")))fail("Invalid paths: "+s.id);
  if(!uniqueList(s.products)||!uniqueList(s.sourceRequirements)||!["traceable-source","claim-evidence","revision"].every(x=>s.sourceRequirements.includes(x)))fail("Missing product/source contract: "+s.id);
  if(s.coverage!==null||s.inventoryCount!==null||s.adapter!==null||s.schemaStatus!=="unverified"||s.writeEnabled!==false||s.publicationGate!=="owner-review-and-required-ci")fail("Unverified state or unsafe activation: "+s.id);
 }
 return true;
}
function summarizeRegistry(r){
 validateRegistry(r);
 return {version:r.version,mode:r.mode,surfaceCount:r.surfaces.length,repositoryCount:new Set(r.surfaces.map(s=>s.ownerRepository)).size,knownCoverage:0,activeAdapters:0,writeEnabled:false,surfaces:r.surfaces.map(s=>({id:s.id,label:s.label,ownerRepository:s.ownerRepository,coverage:s.coverage,inventoryCount:s.inventoryCount,blocker:s.blocker}))};
}
module.exports={validateRegistry,summarizeRegistry};
if(require.main===module){const registry=require("../data/kunnskapsgenerator/registry.v1.json");console.log(JSON.stringify(summarizeRegistry(registry),null,2));}
