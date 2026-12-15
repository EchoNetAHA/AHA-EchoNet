import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {buildArchivedCandidates} from "./archived-source-candidates.mjs";
const hash=x=>createHash("sha256").update(x).digest("hex");
const text="Cities can reduce heat exposure by creating shaded public spaces. This is a synthetic test fixture, not source evidence.";
const packet={schema:"aha_archived_source_blocks_v1",semantic_status:"not_reviewed",publication_allowed:false,source:{id:"epa-adapting-heat",url:"https://www.epa.gov/heatislands/adapting-heat",sha256:"a".repeat(64)},extraction:"test",blocks:[{id:"epa-adapting-heat:1",locator:{heading:"Test",block_index:1},text,text_sha256:hash(text)}]};
const registry={mode:"inventory-only",policy:{writeEnabled:false},surfaces:[{id:"innsiktsmotor",products:["premisser"],writeEnabled:false,ownerRepository:"EchoNetAHA/AHA-EchoNet",publicationGate:"owner-review-and-required-ci"}]};
const options={registry,validateRegistry:()=>true};
test("exact normalized quote and offset, no approved claim",()=>{
 const r=buildArchivedCandidates(packet,options);assert.equal(r.counts.candidates,1);
 const c=r.candidates[0];assert.equal(text.slice(c.locator.offset,c.locator.offset+c.locator.length),c.quote);
 assert.equal(c.claim,null);assert.equal(c.scope,null);assert.equal(r.counts.approved,0);assert.equal(r.policy.model_calls,0);
});
test("changed block or wrong source refused",()=>{
 assert.throws(()=>buildArchivedCandidates({...packet,blocks:[{...packet.blocks[0],text:text+" Changed."}]},options),/invalid_source_block/);
 assert.throws(()=>buildArchivedCandidates({...packet,source:{...packet.source,url:"https://example.org/"}},options),/invalid_archived_packet/);
});
test("deterministic identity and no forced candidates on unrelated question",()=>{
 assert.deepEqual(buildArchivedCandidates(packet,options),buildArchivedCandidates(packet,options));
 assert.equal(buildArchivedCandidates(packet,{...options,question:"Medieval manuscripts"}).counts.candidates,0);
});
test("unsafe registry and invalid limit refused",()=>{
 assert.throws(()=>buildArchivedCandidates(packet,{...options,validateRegistry:()=>false}),/invalid_registry/);
 assert.throws(()=>buildArchivedCandidates(packet,{...options,limit:13}),/invalid_candidate_options/);
});

test("second catalog publisher uses same candidate contract",()=>{
 const p={...packet,source:{...packet.source,id:"cdc-heat-older-adults",url:"https://www.cdc.gov/heat-health/risk-factors/heat-and-older-adults-aged-65.html"},blocks:[{...packet.blocks[0],id:"cdc-heat-older-adults:1"}]};
 assert.equal(buildArchivedCandidates(p,options).counts.candidates,1);
 assert.throws(()=>buildArchivedCandidates({...p,source:{...p.source,url:packet.source.url}},options),/invalid_archived_packet/);
});
