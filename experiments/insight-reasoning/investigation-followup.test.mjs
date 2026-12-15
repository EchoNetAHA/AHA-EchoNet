import test from "node:test";
import assert from "node:assert/strict";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {heatCase} from "./public-heat-case.mjs";
import {prepareFollowup} from "./investigation-followup.mjs";
const draft={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Local cooling may reduce heat exposure among older residents.",bridge:"The sources describe cooling and vulnerability separately.",limitation:"No measured local health effect.",alternative:"Indoor cooling may be more accessible to some residents.",next_check:"Compare intervention-specific exposure and health outcomes among older residents."};
const context=async()=>({...((await prepareHeatCase()).context),curation:heatCase.reference});
test("follow-up keeps an explicit question, alternative and missing evidence separate from knowledge",async()=>{
 const r=prepareFollowup({...await context(),proposal:draft});
 assert.equal(r.status,"proposed_research");assert.equal(r.question,draft.next_check);assert.equal(r.known_limitation,draft.limitation);assert.equal(r.alternative_to_test,draft.alternative);
 assert.equal(r.source_refs.length,2);assert.equal(r.evidence_status,"not_collected");assert.equal(r.requires_editorial_review,true);assert.equal(r.canonical_write,false);
});
test("follow-up is blocked when the parent source is revised or revoked",async()=>{
 const c=await context();for(const patch of [{revision:"2"},{approved_for_local_analysis:false}])assert.equal(prepareFollowup({...c,documents:[c.documents[0],{...c.documents[1],...patch}],proposal:draft}).status,"blocked");
});
test("follow-up cannot use nonexistent premises or auto-confirm a model mapping",async()=>{
 const c=await context();assert.equal(prepareFollowup({...c,proposal:{...draft,basis_ids:["fake"]}}).status,"blocked");
 assert.equal(prepareFollowup({...c,curation:c.curation.map(x=>({...x,confirmed:false})),proposal:draft}).status,"blocked");
});
