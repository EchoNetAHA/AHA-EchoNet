import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {prepareCatalog} from "./catalog-proposal.mjs";
import {runCatalogCase} from "./hosted-catalog-proposal.mjs";
const cases=JSON.parse(await readFile(new URL("./catalog-development-four.json",import.meta.url),"utf8"));
test("all four curated development cases have validated evidence from both source URLs",()=>{
 assert.equal(cases.length,4);
 for(const c of cases){const r=prepareCatalog(c);assert.equal(r.unavailable.length,0);assert.equal(new Set(r.usable.flatMap(s=>s.source_urls)).size,2);}
});
test("hosted proposal preserves source catalog and uses only one request",async()=>{
 const input=cases[0],requests=[];
 const proposal={stance:"hypothesis",basis_ids:input.steps.map(s=>s.id),claim:"Mål bevaring og videreføring separat.",bridge:"Ulike verneobjekter krever ulike mål.",limitation:"Ingen konkrete prosjektdata.",alternative:"Vern kan samordnes.",next_check:"Undersøk lokal praksis."};
 const r=await runCatalogCase(input,{fetcher:async(url,opts)=>{requests.push(JSON.parse(opts.body));return {ok:true,status:200,json:async()=>({ok:true,model:"gpt-4.1-mini-2025-04-14",reply:JSON.stringify(proposal)})};}});
 assert.equal(r.status,"completed");assert.equal(r.result.status,"proposal");assert.equal(r.result.calls,1);assert.equal(requests.length,1);assert.equal(requests[0].memory_context,null);
 assert.equal(r.result.verification.semantic_conclusion,"not_verified");
});
test("hosted model mismatch is reported as experiment error, not a proposal",async()=>{
 const r=await runCatalogCase(cases[0],{fetcher:async()=>({ok:true,status:200,json:async()=>({ok:true,model:"other",reply:"{}"})})});
 assert.equal(r.status,"experiment_error");assert.equal(r.error,"catalog_model_mismatch");assert.equal(r.trace.length,1);
});
