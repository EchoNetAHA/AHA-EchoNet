"use strict";
const {inspect}=require("../scripts/knowledge-generator-research-worker.cjs");
const request=require("../data/kunnskapsgenerator/research-request.v11.json");
const absence={"path":"leksikon/places/oslo/by/leksikon_vaalerenga.json","commit":"ecd9eccf8d783525280a1a80a2f723967f7c61e5","status":"not-found-at-revision"};
// Synthetic minimal inputs exercise the validator, not actual Git blob identities.
const fixture=[
  {
    "path": "data/leksikon/manifest.json",
    "commit": "ecd9eccf8d783525280a1a80a2f723967f7c61e5",
    "blob": "d521cd3a51fe057252571777062b332c046cf506",
    "content": "{\"files\":[\"leksikon/places/oslo/by/leksikon_vaalerenga.json\"]}"
  },
  {
    "path": "js/leksikon/leksikon_loader.js",
    "commit": "ecd9eccf8d783525280a1a80a2f723967f7c61e5",
    "blob": "d155d5d8f87d46a03bb856fe46633f59f54e2f26",
    "content": "const MANIFEST_URL = \"data/leksikon/manifest.json\";\nreturn `${basePath()}${clean}`\nfetch(urlFor(path),\nconst aggregate = await fetchJSON(\"data/runtime/leksikon-all.json\")\nif (aggregate?.schema === \"history-go-runtime-shards-v1\")\nconst manifest = await fetchJSON(MANIFEST_URL)\nfor (const file of files)\nconst data = await fetchJSON(file)\n(byPlace[id] ||= []).push(row)"
  },
  {
    "path": "data/runtime/leksikon-all.json",
    "commit": "ecd9eccf8d783525280a1a80a2f723967f7c61e5",
    "blob": "5eb16fca5d1634b9e975d19dcd64499c71b944ae",
    "content": "{\"schema\":\"history-go-runtime-shards-v1\",\"files\":[\"data/runtime/leksikon-all/part-006.json\"]}"
  },
  {
    "path": "data/runtime/leksikon-all/part-006.json",
    "commit": "ecd9eccf8d783525280a1a80a2f723967f7c61e5",
    "blob": "94d4ee6ab89d3f769bd76b7b58269f46b6d52c39",
    "content": "[{\"place_id\":\"vaalerenga\"}]"
  },
  {
    "path": "data/leksikon/places/oslo/by/leksikon_vaalerenga.json",
    "commit": "ecd9eccf8d783525280a1a80a2f723967f7c61e5",
    "blob": "08e31ed5c4749e7a85b3b122d9600f0798ef46a6",
    "content": "[{\"place_id\":\"vaalerenga\",\"id\":\"vaalerenga_hovedartikkel\"}]"
  }
];
function tests(){let n=0;const ok=x=>{if(!x)throw Error("Assertion "+(n+1));n++},clone=x=>JSON.parse(JSON.stringify(x)),reject=mut=>{const r=clone(request),s=clone(fixture),a=clone(absence);mut(r,s,a);let b=false;try{inspect(r,s,a)}catch{b=true}ok(b)};
const x=inspect(request,fixture,absence);ok(x.observations.runtimeRowsForPlace===1);ok(x.candidate.to==="data/"+x.candidate.from);ok(!x.candidate.publicationAllowed&&!x.writeEnabled);ok(x.evidence.length===5);ok(x.observations.literalPathPresent===false);reject(r=>r.scope="private");reject(r=>r.canonical="../secret");reject((r,s)=>s.pop());reject((r,s)=>s[0].commit="0".repeat(40));reject((r,s)=>s[0].content=JSON.stringify({files:[r.canonical]}));reject((r,s)=>s[1].content="changed");reject((r,s)=>s[3].content="[]");reject((r,s,a)=>a.status="unknown");return n;}
console.log("Knowledge generator V11: "+tests()+" checks passed");
