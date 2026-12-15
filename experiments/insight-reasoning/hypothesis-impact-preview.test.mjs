import test from "node:test";
import assert from "node:assert/strict";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {emptyHypothesisHistory,appendHypothesisRevision} from "./hypothesis-history.mjs";
import {previewHypothesisImpact} from "./hypothesis-impact-preview.mjs";
const reference=process.env.AHA_RESEARCH_REVISION_ROOT;
const scope={population:"older adults",setting:"urban heat",outcome:"health outcomes",period:"heat waves",condition:"combined cooling"};
const proposal={stance:"interpretation",basis_ids:["premise_1","premise_2"],claim:"Combined cooling effectively protects older adults.",bridge:"Cooling and vulnerability are relevant.",limitation:"No measured combined effect.",alternative:"Other measures may help.",next_check:"Compare health outcomes."};
async function fixture(action="review"){
 const c=await prepareHeatCase();
 const common={input:c.catalog.input,documents:c.context.documents,sourceBindings:c.context.opened_sources.map(s=>({source_id:s.id,record_id:s.record_id,revision:s.revision})),editorialApproval:true,reviewer:"synthetic integration test",reason:"Test only.",now:1};
 const a=appendHypothesisRevision({...common,history:emptyHypothesisHistory("T01"),action:"draft",proposal});
 const review={claim:proposal.claim,kind:"causal_effect",reason:"Effectiveness asserted.",reviewer:common.reviewer,scope,outcome_bindings:[]};
 const challengeReview={claim:proposal.claim,reviewer:common.reviewer,assessments:[]};
 const b=appendHypothesisRevision({...common,history:a.history,expectedHead:a.entry.id,action,review,challengeReview,now:2});
 return {history:b.history,binding:{claim:"heat",version:"v1",scope:"heat-context",historyEntry:b.entry.id}};
}
async function ledger(action){
 const f=await fixture(action),{replayResearchKnowledge}=await import(pathToFileURL(resolve(reference,"server/ahaResearchKnowledgeRevision.js")).href);
 const event=(id,claim,statement,dependsOn)=>({id,claim,scope:"heat-context",action:"register",expected:null,statement,dependsOn,evidenceRef:"synthetic-test",reviewRef:"synthetic-test",reason:"Synthetic compatibility test; not approved knowledge."});
 return {...f,replayResearchKnowledge,events:[event("v1","heat",proposal.claim,[]),event("v2","atlas","Dependent atlas statement.",["v1"]),event("v3","course","Dependent course statement.",["v2"])],subscriptions:[{claim:"atlas",product:"atlas",item:"section-1"},{claim:"course",product:"fagverk",item:"chapter-1"}]};
}
test("actual existing ledger: insufficient evidence requests review, never withdraws automatically",{skip:!reference},async()=>{
 const c=await ledger(),before=JSON.stringify(c.events),r=previewHypothesisImpact(c);
 assert.equal(r.status,"review_required");assert.equal(r.reviewRequest.history_status,"not_established");assert.equal(r.notices.length,0);
 assert.equal(JSON.stringify(c.events),before);
 assert.throws(()=>previewHypothesisImpact({...c,editorialApproval:true,decision:{id:"d1",action:"withdraw",reviewRef:"editor",reason:"Test"}}),/decision_not_supported_by_history/);
});
test("actual existing ledger: explicit withdrawal previews transitive dependencies and notices only",{skip:!reference},async()=>{
 const c=await ledger("withdraw"),before=JSON.stringify(c.events),decision={id:"d1",action:"withdraw",reviewRef:"editor",reason:"Explicit synthetic withdrawal."};
 assert.throws(()=>previewHypothesisImpact({...c,decision}),/explicit_impact_decision_required/);
 const r=previewHypothesisImpact({...c,decision,editorialApproval:true});
 assert.equal(r.status,"impact_preview");assert.equal(r.policy.canonical_write,false);
 assert.deepEqual(r.notices.map(n=>[n.product,n.status]),[["atlas","stale"],["fagverk","stale"]]);
 assert.deepEqual(r.reopened.map(n=>n.claim),["heat","atlas","course"]);
 assert.equal(JSON.stringify(c.events),before);
 assert.equal(c.replayResearchKnowledge(c.events,c.subscriptions).heads.every(h=>h.status==="active"),true);
});
test("actual existing ledger: stale binding and invented product links are not accepted",{skip:!reference},async()=>{
 const c=await ledger("withdraw");
 assert.throws(()=>previewHypothesisImpact({...c,binding:{...c.binding,version:"missing"}}),/claim_binding_not_current/);
 assert.throws(()=>previewHypothesisImpact({...c,binding:{...c.binding,historyEntry:"wrong"}}),/explicit_claim_binding_required/);
});
