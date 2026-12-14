import test from "node:test";
import assert from "node:assert/strict";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {compareBasis,prepareFollowupComparison,runFollowupComparison} from "./hosted-heat-followup.mjs";
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce heat exposure among older residents.",bridge:"The sources describe cooling and vulnerability separately.",limitation:"No measured local health effect.",alternative:"Indoor cooling may address some exposure.",next_check:"Compare local exposure and health outcomes."};
test("structural comparison never claims semantic improvement",async()=>{
 const {catalog}=await prepareHeatCase(),base=catalog.input;
 const r=compareBasis(base,base,proposal,proposal);
 assert.equal(r.baseline_status,"proposal");assert.equal(r.updated_status,"proposal");assert.equal(r.new_basis_selected.length,0);
 assert.equal(r.semantic_improvement,"not_evaluated");assert.equal(r.independent_review,"not_performed");
});
test("fabricated basis does not count as improvement",async()=>{
 const {catalog}=await prepareHeatCase(),base=catalog.input;
 const r=compareBasis(base,base,proposal,{...proposal,basis_ids:["invented","premise_2"]});
 assert.equal(r.updated_status,"blocked");assert.equal(r.new_basis_selected.length,0);
});
test("missing or malformed extended catalog fails before model request",async()=>{
 await assert.rejects(()=>prepareFollowupComparison({},{}),/extended_catalog_shape/);
 let calls=0;
 await assert.rejects(()=>runFollowupComparison({extended:{},baseline:{},publicResearchOptIn:true,fetcher:()=>{calls++;}}),/extended_catalog_shape/);
 await assert.rejects(()=>runFollowupComparison({publicResearchOptIn:false,fetcher:()=>{calls++;}}),/explicit_opt_in_required/);
 assert.equal(calls,0);
});
