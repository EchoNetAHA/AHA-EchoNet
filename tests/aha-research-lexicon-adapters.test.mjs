import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {adaptLexiconResearch} from "../server/ahaResearchLexiconAdapters.js";
import {detectResearchGaps} from "../server/ahaResearchGapDetector.js";
const f=JSON.parse(await readFile(new URL("./fixtures/aha-research-lexicon-snapshot.json",import.meta.url),"utf8"));
test("real sampled metadata preserves field-specific evidence",()=>{
 const a=adaptLexiconResearch(f.input);assert.deepEqual(a.stats,f.expected);
 for(const batch of a.batches)assert.ok(detectResearchGaps(batch,"2026-12-14"));
 assert.equal(a.stats.language.danglingLinks,0);
});
test("usage evidence does not establish meaning or origin",()=>{
 const input={...f.input,language:{schema_version:1,entries:[]},cliches:{schema_version:1,entries:[{id:"kl-00001",expression:"test",status:"utkast",origin:"hypothesis",sources:[{url:"https://example.org",verification:"verified",supports:"usage"}]}]}};
 const a=adaptLexiconResearch(input);assert.equal(a.stats.cliches.usageEvidence,1);assert.equal(a.stats.cliches.meaningEvidence,0);assert.equal(a.stats.cliches.originEvidence,0);
 const scan=detectResearchGaps(a.batches[0],"2026-12-14");assert.ok(scan.gaps[0].reasons.some(r=>r.ruleId==="origin-documentation"));
});
test("optional etymology is not mandatory; large queues are not truncated",()=>{
 const e={id:"sp-00001",headword:"test",status:"kildekontrollert",meaning:"meaning",sources:[{url:"https://example.org",verification:"verified",supports:"meaning"}],related_cliche_ids:[]};
 const base={sourceRef:f.input.sourceRef,language:{schema_version:1,entries:[e]},cliches:{schema_version:1,entries:[]}};
 assert.equal(adaptLexiconResearch(base).candidateCount,0);
 assert.equal(adaptLexiconResearch({...base,includeOptional:true}).candidateCount,1);
 const large={...base,language:{schema_version:1,entries:Array.from({length:1001},(_,i)=>({...e,id:"sp-"+String(i+1).padStart(5,"0"),status:"kandidat",meaning:null,sources:[]}))}};
 const a=adaptLexiconResearch(large);assert.deepEqual(a.batches.map(b=>b.length),[1000,1]);
 for(const batch of a.batches)assert.equal(detectResearchGaps(batch,"2026-12-14").gaps.length,batch.length);
});
