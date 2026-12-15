import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {normalizeSourcePlan,collectPublicSource} from "./public-source-collector.mjs";
const id="epa-adapting-heat",html="<html><body>Frozen test fixture.</body></html>";
async function opts(t){const archiveDirectory=await mkdtemp(join(tmpdir(),"aha-source-"));t.after(()=>rm(archiveDirectory,{recursive:true,force:true}));return {id,archiveDirectory,networkApproved:true};}
test("fixed source plan rejects duplicate, unknown and overbudget source IDs",()=>{
 assert.deepEqual(normalizeSourcePlan([id],1),[id]);for(const ids of [[id,id],["__proto__"],["https://example.org/"]])assert.throws(()=>normalizeSourcePlan(ids,2),/unapproved_source_plan/);
 assert.throws(()=>normalizeSourcePlan([id],0),/unapproved_source_plan/);
});
test("raw bytes archived with content hash, repeated bytes use same archive",async t=>{
 const o=await opts(t),fetcher=async()=>new Response(html,{status:200,headers:{"content-type":"text/html"}});
 const a=await collectPublicSource({...o,fetcher}),b=await collectPublicSource({...o,fetcher});
 assert.equal(a.sha256,createHash("sha256").update(html).digest("hex"));assert.equal(a.archive_ref,b.archive_ref);
 assert.equal(await readFile(join(o.archiveDirectory,a.archive_ref),"utf8"),html);assert.equal(a.claim_status,"not_reviewed");
});
test("network opt-in required and redirects or unsupported responses rejected",async t=>{
 const o=await opts(t);
 await assert.rejects(()=>collectPublicSource({...o,networkApproved:false,fetcher:()=>{throw Error("unexpected");}}),/explicit_source_retrieval/);
 for(const response of [new Response("no",{status:301}),new Response("no",{status:200,headers:{"content-type":"application/pdf"}})])await assert.rejects(()=>collectPublicSource({...o,fetcher:async()=>response}),/source_response_rejected/);
});
test("declared and actual oversized response are rejected",async t=>{
 const o=await opts(t);
 for(const response of [new Response(html,{headers:{"content-type":"text/html","content-length":"999999"}}),new Response("x".repeat(512001),{headers:{"content-type":"text/html"}})])await assert.rejects(()=>collectPublicSource({...o,fetcher:async()=>response}),/source_size_limit/);
});

import {discoverCatalogSources,publicSourceEntry} from "./public-source-collector.mjs";
test("catalog discovery ranks only approved local sources and excludes original basis",()=>{
 const rows=discoverCatalogSources({question:"heat cooling older adults",excludedUrls:[publicSourceEntry("cdc-heat-older-adults").url]});
 assert.equal(rows.length,2);assert.ok(rows.every(x=>x.status==="candidate-awaiting-editorial-review"));
 assert.equal(discoverCatalogSources({question:"medieval manuscripts"}).length,0);
 assert.equal(publicSourceEntry("__proto__"),null);
 assert.throws(()=>normalizeSourcePlan(["epa-adapting-heat","cdc-heat-older-adults"],1),/unapproved_source_plan/);
 assert.deepEqual(normalizeSourcePlan(["epa-adapting-heat","cdc-heat-older-adults"],2),["cdc-heat-older-adults","epa-adapting-heat"]);
});
