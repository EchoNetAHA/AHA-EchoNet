import test from "node:test";
import assert from "node:assert/strict";
import {verify,timelinePath,atlasPath} from "../scripts/verify-academy-pages-live.mjs";
const source='load("knowledge/klisjebibliotek/timeline.paradisavisa.v42.json")';
const atlas='fetch(new URL("../knowledge/dikotomiatlas/updates/2026-12-13-v10-final/data/leksikon/sprak/dikotomiatlas/preview.json",import.meta.url))';
const read=async(path,encoding)=>{const s=path==="js/ahaKlisjeverkstedPage.js"?source:path==="js/ahaDikotomiatlas.mjs"?atlas:path;return encoding?s:Buffer.from(s)};
const fake=async(url)=>{assert.equal(url.origin,"https://echonetaha.github.io");return new Response(await read(url.pathname.replace("/AHA-EchoNet/","")))};
test("live proof checks pages, scripts and active source snapshot",async()=>{const r=await verify({read,fetcher:fake,revision:"test"});assert.equal(r.files.length,10);assert.ok(r.files.some(x=>x.path===atlasPath(atlas)));assert.ok(r.files.some(x=>x.path.endsWith("v42.json")));assert.ok(r.files.every(x=>x.sha256.length===64));});
test("wrong deployment fails closed",async()=>{await assert.rejects(verify({read,fetcher:async()=>new Response("wrong")}),/deployed content differs/);});
test("HTTP failure fails closed",async()=>{await assert.rejects(verify({read,fetcher:async()=>new Response("",{status:404})}),/HTTP 404/);});
test("invalid source pointer fails closed",()=>assert.throws(()=>timelinePath('load("https://example.org/data.json")'),/Missing versioned/));

test("invalid atlas pointer fails closed",()=>assert.throws(()=>atlasPath('fetch("https://example.org/preview.json")'),/Missing versioned active atlas/));
test("atlas payload mismatch fails closed",async()=>{await assert.rejects(verify({read,fetcher:async url=>url.pathname.endsWith("/preview.json")?new Response("wrong"):fake(url)}),/preview.json: deployed content differs/);});
