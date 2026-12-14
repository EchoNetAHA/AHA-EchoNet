"use strict";
const {execFileSync}=require("node:child_process");
const {createHash}=require("node:crypto");
function inspect(request,sources,absence){
 const fail=m=>{throw Error(m)},sha=x=>typeof x==="string"&&/^[a-f0-9]{40}$/.test(x);
 if(!request||request.version!==11||request.scope!=="public-editorial-read-only"||request.repository!=="Paradispartiet/History-Go"||!sha(request.commit)||request.id!=="kg-review:leksikon:path:leksikon/places/oslo/by/leksikon_vaalerenga.json"||request.manifest!=="data/leksikon/manifest.json"||request.loader!=="js/leksikon/leksikon_loader.js"||request.aggregate!=="data/runtime/leksikon-all.json"||request.shard!=="data/runtime/leksikon-all/part-006.json"||request.literal!=="leksikon/places/oslo/by/leksikon_vaalerenga.json"||request.canonical!=="data/"+request.literal||request.placeId!=="vaalerenga")fail("Invalid scoped request");
 const paths=[request.manifest,request.loader,request.aggregate,request.shard,request.canonical];
 if(!Array.isArray(sources)||sources.length!==paths.length||!absence||absence.path!==request.literal||absence.commit!==request.commit||absence.status!=="not-found-at-revision")fail("Incomplete evidence");
 const map=new Map();for(const s of sources){if(!s||!paths.includes(s.path)||map.has(s.path)||s.commit!==request.commit||!sha(s.blob)||typeof s.content!=="string")fail("Invalid source");map.set(s.path,s);}
 const get=p=>map.get(p).content,manifest=JSON.parse(get(request.manifest)),aggregate=JSON.parse(get(request.aggregate)),shard=JSON.parse(get(request.shard)),canonical=JSON.parse(get(request.canonical)),loader=get(request.loader);
 if(!Array.isArray(manifest.files)||manifest.files.filter(p=>p===request.literal).length!==1||manifest.files.includes(request.canonical)||aggregate.schema!=="history-go-runtime-shards-v1"||!Array.isArray(aggregate.files)||!aggregate.files.includes(request.shard)||!Array.isArray(shard)||!Array.isArray(canonical))fail("Evidence changed; re-review needed");
 const anchors=['const MANIFEST_URL = "data/leksikon/manifest.json";','return `${basePath()}${clean}`','fetch(urlFor(path),','const aggregate = await fetchJSON("data/runtime/leksikon-all.json")','if (aggregate?.schema === "history-go-runtime-shards-v1")','const manifest = await fetchJSON(MANIFEST_URL)','for (const file of files)','const data = await fetchJSON(file)','(byPlace[id] ||= []).push(row)'];
 if(!anchors.every(x=>loader.includes(x)))fail("Loader changed; re-review needed");
 const rows=shard.filter(x=>x?.place_id===request.placeId),articles=canonical.filter(x=>x?.place_id===request.placeId);
 if(!rows.length||articles.length!==1||articles[0].id!=="vaalerenga_hovedartikkel")fail("Place evidence changed");
 return {version:11,mode:"completed-read-only-investigation",requestId:request.id,repository:request.repository,commit:request.commit,observations:{manifestReference:request.literal,literalPathPresent:false,canonicalPath:request.canonical,canonicalArticleIds:articles.map(x=>x.id),runtimeShard:request.shard,runtimeRowsForPlace:rows.length,aggregateShardCount:aggregate.files.length,loaderAnchors:anchors.map(x=>({text:x,line:loader.slice(0,loader.indexOf(x)).split("\n").length}))},finding:"Manifestets reserveinnlasting bruker den avvikende stien direkte. Den finnes ikke ved den undersøkte revisjonen, mens data/-stien finnes. Aggregatets registrerte shard inneholder en Vålerenga-rad.",candidate:{type:"manifest-reference-correction",from:request.literal,to:request.canonical,status:"requires-owner-review",runtimeTestRequired:true,publicationAllowed:false},limitations:["Statisk kildeundersøkelse, ikke nettleser- eller produksjonstest.","Ingen full sammenligning av runtime-rad og hovedartikkel.","Ingen avstemming av samtidige PR-er i denne undersøkelsen."],evidence:sources.map(({path,commit,blob})=>({path,commit,blob})),absence,productionJobsStarted:0,writeEnabled:false};
}
function runLocal(repo,request){
 if(typeof repo!=="string"||!repo||!request||! /^[a-f0-9]{40}$/.test(request.commit))throw Error("Invalid local checkout");
 const git=(args)=>execFileSync("git",["-C",repo,...args],{maxBuffer:32*1024*1024,stdio:["ignore","pipe","pipe"]});
 const paths=[request.manifest,request.loader,request.aggregate,request.shard,request.canonical];
 if(paths.join("|")!=="data/leksikon/manifest.json|js/leksikon/leksikon_loader.js|data/runtime/leksikon-all.json|data/runtime/leksikon-all/part-006.json|data/leksikon/places/oslo/by/leksikon_vaalerenga.json"||request.literal!=="leksikon/places/oslo/by/leksikon_vaalerenga.json")throw Error("Unapproved path");
 const list=git(["ls-tree",request.commit,"--",request.literal]).toString("utf8");if(list.trim())throw Error("Literal path exists; re-review required");
 const sources=paths.map(path=>{const object=request.commit+":"+path,blob=git(["rev-parse","--verify",object]).toString("utf8").trim(),bytes=git(["show",object]);const computed=createHash("sha1").update("blob "+bytes.length+"\\0".replace("\\0","\0")).update(bytes).digest("hex");if(computed!==blob)throw Error("Blob integrity failed");return {path,commit:request.commit,blob,content:bytes.toString("utf8")};});
 return inspect(request,sources,{path:request.literal,commit:request.commit,status:"not-found-at-revision"});
}
module.exports={inspect,runLocal};
if(require.main===module){if(process.argv.length!==3)throw Error("Usage: node scripts/knowledge-generator-research-worker.cjs /path/to/History-Go");console.log(JSON.stringify(runLocal(process.argv[2],require("../data/kunnskapsgenerator/research-request.v11.json")),null,2));}
