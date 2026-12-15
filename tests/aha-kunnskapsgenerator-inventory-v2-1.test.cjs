"use strict";
const {defs,inspectAdditional,summarizeExtended}=require("../scripts/knowledge-generator-inventory-extended.cjs");
const registry=require("../data/kunnskapsgenerator/registry.v1.json");
const snapshot=require("../data/kunnskapsgenerator/inventory.v2.1.json");
const runTests=function runTests(){
 let n=0;const ok=x=>{if(!x)throw Error("Assertion "+(n+1));n++},reject=f=>{let b=false;try{f()}catch{b=true}ok(b)};
 const scan=(id,data)=>inspectAdditional(id,{...defs[id],commit:"a".repeat(40),blob:"b".repeat(40),data});
 const f=scan("akademi-skrivekunst",{schema:"aha_pinned_import_v1",source:"owner/repo",commit:"a".repeat(40),status:"unreviewed-source-snapshot",files:[{path:"a.js",sha:"b".repeat(40),bytes:12}]});ok(f.metrics.importManifestFiles===1&&f.metrics.courseCount===null);ok(f.findings.length===1);
 const atlas=scan("atlas-dikotomi",{schema:"preview",status:"editorial_preview",articles:[{id:"a",status:"editorial_draft"}],quiz:{questions:[{id:"q"}]}});ok(atlas.metrics.registeredArticles===1&&atlas.metrics.registeredQuestions===1);ok(atlas.metrics.fullTextReviewCount===null&&atlas.findings.length===1);
 const verified={verification:"verified",url:"https://example.org"},s=scan("sprakbibliotek",{schema_version:1,language:"nb",entries:[{id:"a",headword:"a",status:"kandidat",sources:[verified],review_flags:[]}]});ok(s.metrics.candidateCount===1&&s.metrics.entriesWithRecordedVerifiedSource===1);ok(s.metrics.checkedMeaningStatusCount===0&&s.metrics.entriesWithRecordedVerifiedEtymologySource===0);
 const k=scan("klisjebibliotek",{schema_version:1,language:"nb",entries:[{id:"a",expression:"a",status:"utkast",variants:[],sources:[verified]},{id:"b",expression:"b",status:"utkast",variants:["c"],sources:[]}]});ok(k.metrics.draftCount===2&&k.metrics.entriesWithoutRecordedVerifiedSource===1);ok(k.metrics.variantOccurrences===1&&k.findings.length===2);
 const h=scan("hg-place",{files:["places/a.json","places/b.json"]});ok(h.metrics.registeredManifestFiles===2&&h.metrics.placeCount===null&&h.metrics.completedPlaceCards===null);
 const p=scan("nyhetsstats",[{id:"x",name:"Atlas",entries:[{}]}]);ok(p.metrics.registeredAtlases===1&&p.metrics.registeredEntryOccurrences===1&&p.metrics.approvedKnowledgeCount===null);
 reject(()=>scan("hg-place",{files:["../a.json"]}));reject(()=>scan("hg-place",{files:["places/a.json","places/a.json"]}));reject(()=>scan("nyhetsstats",[{id:"x",name:"a",entries:[]},{id:"x",name:"b",entries:[]}]));reject(()=>scan("sprakbibliotek",{schema_version:1,language:"nb",entries:[{id:"a",status:"kandidat"}]}));reject(()=>inspectAdditional("other",{}));reject(()=>inspectAdditional("hg-place",{...defs["hg-place"],commit:"main",blob:"a".repeat(40),data:{files:[]}}));
 const summary=summarizeExtended(registry,[f,atlas,s,k,h,p]);ok(summary.observedSurfaces===6&&summary.unobservedSurfaces===12);ok(summary.productionJobs===0&&!summary.writeEnabled);ok(summary.surfaces.every(x=>x.coverage===null));reject(()=>summarizeExtended(registry,[f,f]));reject(()=>summarizeExtended(registry,[{...s,writeEnabled:true}]));
 ok(snapshot.summary.observedSurfaces===9);ok(snapshot.observations.length===9);ok(JSON.stringify(summarizeExtended(registry,snapshot.observations))===JSON.stringify(snapshot.summary));ok(snapshot.observations.every(o=>o.findings.every(f=>f.disposition==="review-required")));ok(snapshot.observations.every(o=>o.coverage===null&&!o.writeEnabled));return n;
};
console.log("Knowledge generator V2.1: "+runTests()+" checks passed");
