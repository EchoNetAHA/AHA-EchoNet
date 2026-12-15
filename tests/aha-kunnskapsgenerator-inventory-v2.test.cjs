"use strict";
const {definitions,inspectInventory,summarizeInventory}=require("../scripts/knowledge-generator-inventory.cjs");
const registry=require("../data/kunnskapsgenerator/registry.v1.json");
const snapshot=require("../data/kunnskapsgenerator/inventory.v2.json");
const runTests=function runTests(){
 let n=0;const ok=v=>{if(!v)throw Error("Assertion "+(n+1));n++},reject=f=>{let r=false;try{f()}catch{r=true}ok(r)};
 const env=(id,data)=>({...definitions[id],commit:"a".repeat(40),blob:"b".repeat(40),data}),c={id:"c1",file:"data/fagverk/a/c1.json"};
 const f=subjects=>inspectInventory("fagverk",env("fagverk",{schema:"history_go_fagverk_registry_v1",subjects}));
 const a=f({a:{chapters:[c],editorialPlan:{targetChapterCount:2}},b:{chapters:[]},c:{chapters:[c],editorialPlan:{targetChapterRange:{minimum:1,maximum:2}}}});
 ok(a.metrics.registeredSubjects===3);ok(a.metrics.registeredChapters===2);ok(a.metrics.belowDeclaredMinimum===1);ok(a.metrics.withinDeclaredRange===1);ok(a.metrics.emptyRegistries===1);ok(a.findings.length===2);ok(a.findings.every(x=>x.disposition==="review-required"));ok(a.subjects[1].status==="target-unknown");ok(a.coverage===null&&!a.writeEnabled);
 reject(()=>f({a:{chapters:[c,c]}}));reject(()=>f({a:{chapters:null}}));reject(()=>f({a:{chapters:[],editorialPlan:{targetChapterCount:0}}}));reject(()=>inspectInventory("fagverk",{...env("fagverk",{}),commit:"main"}));reject(()=>inspectInventory("other",{}));
 const l=files=>inspectInventory("leksikon",env("leksikon",{version:1,files}));
 const b=l(["data/leksikon/a.json","leksikon/a.json"]);ok(b.metrics.registeredFiles===2&&b.metrics.articleCount===null);ok(b.metrics.atypicalPathCount===1&&b.findings.length===1);reject(()=>l(["data/leksikon/a.json","data/leksikon/a.json"]));reject(()=>l(["../a.json"]));
 const ai=inspectInventory("aha-ai",env("aha-ai",{schema:"aha_history_go_fagverk_runtime_active_v2",active_subjects:{a:{subject_id:"a",chapter_count:3,activation_status:"runtime_subject_active"}},legacy_seed:{subject_ids:["a"],overridden_subject_ids:["a"]},full_release_active:false}));ok(ai.metrics.runtimeActiveSubjects===1&&ai.metrics.registeredRuntimeChapters===3&&ai.metrics.legacyUnreplacedSubjects===0);
 const s=summarizeInventory(registry,[a,b,ai]);ok(s.observedSurfaces===3&&s.unobservedSurfaces===registry.surfaces.length-3);ok(s.productionJobs===0&&!s.writeEnabled);ok(s.surfaces.every(x=>x.coverage===null));reject(()=>summarizeInventory(registry,[a,a]));reject(()=>summarizeInventory(registry,[{...a,writeEnabled:true}]));ok(JSON.stringify(summarizeInventory(registry,snapshot.observations))===JSON.stringify(snapshot.summary));ok(snapshot.observations.every(x=>x.provenance.commit.length===40&&x.provenance.blob.length===40));return n;
};
console.log("Knowledge generator V2: "+runTests()+" checks passed");
