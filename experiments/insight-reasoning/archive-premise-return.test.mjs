import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {buildArchivedCandidates} from "./archived-source-candidates.mjs";
import {appendReviewedArchive} from "./archive-premise-return.mjs";
const hash=s=>createHash("sha256").update(s).digest("hex");
const text="Cities can reduce heat exposure by planning shaded public spaces.";
const packet={schema:"aha_archived_source_blocks_v1",semantic_status:"not_reviewed",publication_allowed:false,source:{id:"epa-adapting-heat",url:"https://www.epa.gov/heatislands/adapting-heat",sha256:"a".repeat(64)},extraction:"synthetic-test",blocks:[{id:"epa-adapting-heat:1",locator:{heading:"Test",block_index:1},text,text_sha256:hash(text)}]};
const registry={mode:"inventory-only",policy:{writeEnabled:false},surfaces:[{id:"innsiktsmotor",products:["premisser"],writeEnabled:false,ownerRepository:"EchoNetAHA/AHA-EchoNet",publicationGate:"owner-review-and-required-ci"}]};
const validateRegistry=()=>true,inbox=buildArchivedCandidates(packet,{registry,validateRegistry});
const scope={population:"cities",setting:"planning",outcome:"heat exposure",period:"general",condition:"shaded spaces"};
const review={source_revision:packet.source.sha256,review_method:"same_assistant_archive_recheck",selected:[{block_index:1,block_sha256:hash(text),offset:0,length:text.length,candidate_id:inbox.candidates[0].id,statement:"Synthetic test statement.",reason:"Explicit synthetic text.",scope,strength:"recommendation"}],excluded:[]};
async function context(){return {packet,inbox,registry,validateRegistry,base:(await prepareHeatCase()).catalog.input,review};}
test("reviewed excerpts extend real catalog without independent approval",async()=>{
 const r=appendReviewedArchive(await context());
 assert.equal(r.counts.added_premises,1);assert.equal(r.input.sources.length,3);assert.equal(r.counts.independently_approved,0);
 assert.equal(r.counts.declared_origin_groups,2);assert.equal(r.policy.canonical_write,false);
 assert.ok(r.usable.some(p=>p.id==="archive_1"));
});
test("rejects edited inbox, wrong revision and absent review decisions",async()=>{
 const c=await context();
 assert.throws(()=>appendReviewedArchive({...c,inbox:{...inbox,candidates:[]}}),/candidate_inbox_drift/);
 assert.throws(()=>appendReviewedArchive({...c,review:{...review,source_revision:"b".repeat(64)}}),/review_revision_mismatch/);
 assert.throws(()=>appendReviewedArchive({...c,review:{...review,selected:[]}}),/incomplete_candidate_review/);
});
test("source anchor must be exact and complete",async()=>{
 const c=await context();
 for(const patch of [{block_sha256:"b".repeat(64)},{length:text.length-1}])
 assert.throws(()=>appendReviewedArchive({...c,review:{...review,selected:[{...review.selected[0],...patch}]}}),/review_anchor_mismatch|review_candidate_mismatch/);
});
