import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import vm from "node:vm";
import {heatCase} from "../experiments/insight-reasoning/public-heat-case.mjs";
import {prepareHeatCase} from "../experiments/insight-reasoning/hosted-tankekraft-heat.mjs";
import {emptyHypothesisHistory,appendHypothesisRevision} from "../experiments/insight-reasoning/hypothesis-history.mjs";
import {runPersistentCognitiveCycle} from "../experiments/insight-reasoning/cognitive-worker.mjs";
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce heat exposure.",bridge:"The sources describe cooling and vulnerability.",limitation:"No local health outcome is measured.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare local cooling measures."};
async function fixture(t){
 const directory=await mkdtemp(join(tmpdir(),"aha-cognitive-"));t.after(()=>rm(directory,{recursive:true,force:true}));
 const deny=()=>{throw Error("legacy_side_effect")};
 const box={console,localStorage:{getItem:deny,setItem:deny},fetch:deny};box.window=box;vm.createContext(box);
 for(const name of ["ahaSemanticRetrieval.js","ahaInsightRelationClassifierV2.js","ahaInsightSaturationV2.js","ahaSemanticProjectionsV2.js","ahaKnowledgeGraphIntelligence.js"])vm.runInContext(await readFile(new URL("../js/"+name,import.meta.url),"utf8"),box);
 let snapshot={documents:structuredClone(heatCase.documents),graph:{nodes:[],edges:[]},completeSnapshot:true,completeGraph:true};
 const run=(options={})=>runPersistentCognitiveCycle({directory,readSnapshot:async()=>snapshot,apis:{retrieval:box.AHASemanticRetrieval,projection:box.AHASemanticProjectionsV2},graphApi:box.AHAKnowledgeGraphIntelligence,now:1,...options});
 return {directory,run,get snapshot(){return snapshot;},set snapshot(v){snapshot=v;}};
}
test("discovery survives restart and does not duplicate an existing task",async t=>{
 const f=await fixture(t),a=await f.run(),b=await f.run({now:2});
 assert.equal(a.added.associations,1);assert.equal(b.added.associations,0);assert.equal(b.tasks[0].id,a.tasks[0].id);assert.equal(b.revision,2);
 assert.equal(b.policy.model_calls,0);
 const raw=await readFile(join(f.directory,"cognitive.json"),"utf8");assert.ok(!raw.includes(heatCase.documents[0].text));
});
test("curation and research proposal persist across independent operations",async t=>{
 const f=await fixture(t),a=await f.run(),id=a.tasks[0].id;
 const b=await f.run({operation:"begin",taskId:id,expectedRevision:a.revision,now:2});assert.equal(b.status,"needs_premise_curation");
 const c=await f.run({operation:"register",taskId:id,expectedRevision:b.revision,now:3,question:heatCase.question,curation:heatCase.reference,proposal,editorialApproval:true});
 assert.equal(c.status,"registered");assert.equal(c.agenda.rows[0].state,"proposed");
 const d=await f.run({now:4});assert.equal(d.research[0].id,c.id);assert.equal(d.agenda.rows.length,1);
 const again=await f.run({operation:"register",taskId:id,expectedRevision:d.revision,now:5,question:heatCase.question,curation:heatCase.reference,proposal,editorialApproval:true});assert.equal(again.status,"already_registered");assert.equal(again.agenda.rows.length,1);
});
test("public permission revocation removes task and agenda from durable state",async t=>{
 const f=await fixture(t),a=await f.run(),id=a.tasks[0].id;
 const b=await f.run({operation:"begin",taskId:id,expectedRevision:a.revision,now:2});
 await f.run({operation:"register",taskId:id,expectedRevision:b.revision,now:3,question:heatCase.question,curation:heatCase.reference,proposal,editorialApproval:true});
 f.snapshot.documents[0].public_research_approved=false;
 const c=await f.run({now:4});assert.equal(c.state.associations.rows.length,0);assert.equal(c.agenda.rows.length,0);
 assert.ok(!(await readFile(join(f.directory,"cognitive.json"),"utf8")).includes(id));
});
test("stale editor revision and same-revision altered evidence are rejected",async t=>{
 const f=await fixture(t),a=await f.run();await f.run({now:2});
 await assert.rejects(()=>f.run({operation:"begin",taskId:a.tasks[0].id,expectedRevision:a.revision,now:3}),/revision_conflict/);
 f.snapshot.documents[0].text+=" Changed.";
 await assert.rejects(()=>f.run({now:3}),/source_revision_required/);
 f.snapshot.documents[0].revision="v2";
 const c=await f.run({now:3});assert.equal(c.state.associations.rows.find(r=>r.id===a.tasks[0].id).state,"stale");
});
test("exclusive lock prevents parallel cycles and partial snapshots are refused",async t=>{
 const f=await fixture(t);await writeFile(join(f.directory,"cognitive.lock"),"operator",{flag:"wx"});
 await assert.rejects(()=>f.run(),{code:"EEXIST"});await rm(join(f.directory,"cognitive.lock"));
 f.snapshot.completeSnapshot=false;await assert.rejects(()=>f.run(),/complete_public_snapshot_required/);
 f.snapshot.completeSnapshot=true;assert.equal((await f.run()).revision,1);
});
test("a changed snapshot during a cycle cannot overwrite the previous checkpoint",async t=>{
 const f=await fixture(t);await f.run();let reads=0;
 await assert.rejects(()=>f.run({now:2,readSnapshot:async()=>{const s=structuredClone(f.snapshot);if(++reads===2)s.documents[0].text+=" changed";return s;}}),/snapshot_changed_during_cycle/);
 assert.equal((await f.run({now:3})).revision,2);
});
test("corrupt checkpoint is not silently replaced",async t=>{
 const f=await fixture(t);await writeFile(join(f.directory,"cognitive.json"),"{broken");
 await assert.rejects(()=>f.run(),SyntaxError);assert.equal(await readFile(join(f.directory,"cognitive.json"),"utf8"),"{broken");
});

test("continuation resumes curation and then promotes hypothesis review without duplicate parent",async t=>{
 const f=await fixture(t),a=await f.run(),id=a.tasks[0].id;
 assert.equal(a.continuation[0].kind,"open_source_pair");
 const b=await f.run({operation:"begin",taskId:id,expectedRevision:a.revision,now:2});
 const c=await f.run({now:3});
 assert.equal(c.continuation[0].kind,"resume_curation");
 assert.equal(c.continuation[0].id,id);
 const d=await f.run({operation:"register",taskId:id,expectedRevision:c.revision,now:4,question:heatCase.question,curation:heatCase.reference,proposal,editorialApproval:true});
 const e=await f.run({now:5});
 assert.equal(e.continuation.length,1);assert.equal(e.continuation[0].kind,"review_hypothesis");assert.equal(e.continuation[0].id,d.id);
});

const organizedInsight=(id,text,doc)=>({id,revision:"1",approved_for_local_analysis:true,public_research_approved:true,organization_source_refs:[{id:doc.id,revision:doc.revision,url:doc.url}],source_event_id:"source_"+id,source_text_hash:"a".repeat(64),semantic_concepts:["heat","cooling"],candidate:{insight:text,type:"principle",causal_status:"not_causal",evidence:[{quote:"Synthetic first evidence for "+id+".",role:"supports"},{quote:"Synthetic second evidence for "+id+".",role:"supports"}]},gate_decision:{eligible_for_insight_review:true,blocking_reasons:[],metrics:{quality_score:0.86}}});
function organize(f){
 f.snapshot.completeOrganization=true;
 f.snapshot.subscriptions={schema:"aha_living_collections_v1",subscriptions:[{concept:"heat",created_at:1}]};
 f.snapshot.insights=[organizedInsight("i1","Heat adaptation includes multiple kinds of cooling.",f.snapshot.documents[0]),organizedInsight("i2","Cooling interventions must account for vulnerability to heat.",f.snapshot.documents[1])];
}
test("existing projections and living collections update across cognitive restarts",async t=>{
 const f=await fixture(t);organize(f);
 const a=await f.run(),b=await f.run({now:2});
 assert.equal(a.organization.collections[0].documents.length,2);
 assert.ok(a.organization.previews.lists.length);assert.ok(a.organization.previews.paths.length);
 assert.equal(a.organization.collection_changes.added,1);assert.equal(b.organization.collection_changes.unchanged,1);
 assert.ok(Object.values(b.organization.changes.changes).every(x=>!x.added.length&&!x.changed.length&&!x.withdrawn.length));
 f.snapshot.documents.push({...f.snapshot.documents[0],id:"c",url:"https://example.org/c",revision:"1",text:"Synthetic additional heat material."});
 const c=await f.run({now:3});
 assert.equal(c.organization.collections[0].documents.length,3);assert.equal(c.organization.collection_changes.changed,1);
 const raw=await readFile(join(f.directory,"cognitive.json"),"utf8");
 assert.ok(!raw.includes(f.snapshot.insights[0].candidate.insight));assert.ok(!raw.includes(f.snapshot.documents[2].text));
 assert.equal(c.organization.policy.lists_write,false);
});
test("revocation removes source-dependent insights and stale memberships from current view",async t=>{
 const f=await fixture(t);organize(f);await f.run();
 f.snapshot.documents[0].public_research_approved=false;
 const b=await f.run({now:2});
 assert.equal(b.organization.collections[0].documents.length,1);
 assert.ok(b.organization.collections[0].insights.every(i=>!i.member_ids.includes("i1")));
 assert.equal(b.organization.collection_changes.changed,1);
});
test("unavailable organization snapshot does not report deletion",async t=>{
 const f=await fixture(t);organize(f);await f.run();
 f.snapshot.completeOrganization=false;
 const b=await f.run({now:2});assert.equal(b.organization,null);
 f.snapshot.completeOrganization=true;
 const c=await f.run({now:3});assert.equal(c.organization.collection_changes.unchanged,1);
});
test("changed insight without revision and changed subscription during cycle fail closed",async t=>{
 const f=await fixture(t);organize(f);await f.run();
 f.snapshot.insights[0].candidate.insight+=" Edited.";
 await assert.rejects(()=>f.run({now:2}),/source_revision_required/);
 f.snapshot.insights[0].revision="2";
 let reads=0;await assert.rejects(()=>f.run({now:3,readSnapshot:async()=>{const s=structuredClone(f.snapshot);if(++reads===2)s.subscriptions.subscriptions=[];return s;}}),/snapshot_changed_during_cycle/);
});


test("organization outage preserves insight revision checks until authoritative recovery",async t=>{
 const f=await fixture(t);organize(f);await f.run();
 f.snapshot.completeOrganization=false;
 await f.run({now:2});await f.run({now:3});
 const raw=JSON.parse(await readFile(join(f.directory,"cognitive.json"),"utf8"));
 assert.equal(raw.fingerprints.filter(x=>x.kind==="insight").length,2);
 f.snapshot.completeOrganization=true;
 f.snapshot.insights[0].candidate.insight+=" Changed during outage.";
 await assert.rejects(()=>f.run({now:4}),/source_revision_required/);
 assert.equal(JSON.parse(await readFile(join(f.directory,"cognitive.json"),"utf8")).revision,3);
 f.snapshot.insights[0].revision="2";
 assert.equal((await f.run({now:5})).revision,4);
});
test("authoritative organization recovery replaces retained fingerprints after revocation",async t=>{
 const f=await fixture(t);organize(f);await f.run();
 f.snapshot.completeOrganization=false;await f.run({now:2});
 f.snapshot.documents[0].public_research_approved=false;
 f.snapshot.completeOrganization=true;
 const result=await f.run({now:3});
 assert.ok(result.organization.collections[0].insights.every(i=>!i.member_ids.includes("i1")));
 const raw=JSON.parse(await readFile(join(f.directory,"cognitive.json"),"utf8"));
 assert.deepEqual(raw.fingerprints.filter(x=>x.kind==="insight").map(x=>x.id),["i2"]);
});


// Deterministic legacy diagnostic adapter for state-machine regression tests.
function graphFixture(f){
 f.snapshot.graph={nodes:[{id:"g1",revision:"1",label:"Synthetic graph node",nodeType:"concept",approved_for_local_analysis:true,public_research_approved:true}],edges:[]};
 let observed=true;
 const graphApi={detectKnowledgeGaps:()=>({gaps:observed?[{gapType:"synthetic_gap",relatedNodeIds:["g1"],severity:"high"}]:[]}),suggestMissingLinks:()=>({suggestedLinks:[]})};
 return {run:options=>f.run({graphApi,...options}),hide:()=>{observed=false;},show:()=>{observed=true;}};
}
test("opened graph investigation survives restart and can be reopened without duplication",async t=>{
 const f=await fixture(t),g=graphFixture(f),a=await g.run();
 const task=a.tasks.find(x=>x.work_kind==="graph_investigation");
 assert.ok(task);
 const b=await g.run({operation:"begin",taskId:task.id,expectedRevision:a.revision,now:2});
 assert.equal(b.status,"needs_graph_investigation");
 const c=await g.run({now:3});
 assert.equal(c.continuation.filter(x=>x.id===task.id).length,1);
 assert.equal(c.continuation.find(x=>x.id===task.id).kind,"resume_graph_investigation");
 const d=await g.run({operation:"begin",taskId:task.id,expectedRevision:c.revision,now:4});
 assert.equal(d.status,"needs_graph_investigation");
 assert.equal(d.investigation.model_handoff_allowed,false);
 assert.equal(d.state.graph_tasks.find(x=>x.id===task.id).updated_at,2);
});
test("unobserved graph task is suspended and resumes only when its signal returns",async t=>{
 const f=await fixture(t),g=graphFixture(f),a=await g.run(),id=a.tasks.find(x=>x.work_kind==="graph_investigation").id;
 await g.run({operation:"begin",taskId:id,expectedRevision:a.revision,now:2});
 g.hide();const b=await g.run({now:3});
 assert.ok(!b.continuation.some(x=>x.id===id));
 assert.equal(b.state.graph_tasks.find(x=>x.id===id).state,"curating");
 const c=await g.run({operation:"begin",taskId:id,expectedRevision:b.revision,now:4});
 assert.equal(c.reason,"graph_signal_not_current");
 g.show();const d=await g.run({now:5});
 assert.equal(d.continuation.find(x=>x.id===id).kind,"resume_graph_investigation");
 f.snapshot.graph.nodes[0].revision="2";const e=await g.run({now:6});
 assert.ok(!e.continuation.some(x=>x.id===id));
 assert.equal(e.state.graph_tasks.find(x=>x.id===id).state,"stale");
});
test("revoked graph node cannot revive an opened investigation",async t=>{
 const f=await fixture(t),g=graphFixture(f),a=await g.run(),id=a.tasks.find(x=>x.work_kind==="graph_investigation").id;
 await g.run({operation:"begin",taskId:id,expectedRevision:a.revision,now:2});
 f.snapshot.graph.nodes[0].public_research_approved=false;
 const b=await g.run({now:3});
 assert.ok(!b.continuation.some(x=>x.id===id));
 assert.ok(!b.state.graph_tasks.some(x=>x.id===id));
});


test("research memory reflects a proposal immediately and survives restart",async t=>{
 const f=await fixture(t),a=await f.run(),id=a.tasks[0].id;
 assert.equal(a.research_memory.active_count,0);
 const b=await f.run({operation:"begin",taskId:id,expectedRevision:a.revision,now:2});
 const c=await f.run({operation:"register",taskId:id,expectedRevision:b.revision,now:3,question:heatCase.question,curation:heatCase.reference,proposal,editorialApproval:true});
 assert.equal(c.research_memory.counts.proposed,1);
 const d=await f.run({now:4});
 assert.deepEqual(d.research_memory,c.research_memory);
 assert.equal(d.research_memory.entries[0].assessment,"not_established_by_workflow");
 assert.equal(d.research_memory.entries[0].source_refs.length,2);
 const raw=JSON.parse(await readFile(join(f.directory,"cognitive.json"),"utf8"));
 assert.equal(Object.hasOwn(raw,"research_memory"),false);
});
test("explicit dismissal persists without implying disproof or duplicate parent work",async t=>{
 const f=await fixture(t),a=await f.run(),id=a.tasks[0].id;
 const b=await f.run({operation:"begin",taskId:id,expectedRevision:a.revision,now:2});
 const c=await f.run({operation:"register",taskId:id,expectedRevision:b.revision,now:3,question:heatCase.question,curation:heatCase.reference,proposal,editorialApproval:true});
 const args={operation:"dismiss_proposal",taskId:c.id,expectedRevision:c.revision,now:4};
 await assert.rejects(()=>f.run(args),/explicit_editorial_approval_required/);
 const d=await f.run({...args,editorialApproval:true});
 assert.equal(d.status,"proposal_dismissed");
 assert.equal(d.research_memory.counts.dismissed,1);
 assert.equal(d.research_memory.terminal_count,1);
 assert.equal(d.research_memory.entries[0].assessment,"not_established_by_workflow");
 const e=await f.run({now:5});
 assert.equal(e.research_memory.counts.dismissed,1);
 assert.ok(!e.continuation.some(x=>x.id===id||x.id===c.id));
 await assert.rejects(()=>f.run({...args,expectedRevision:e.revision,now:6,editorialApproval:true}),/current_proposal_required/);
});
test("research memory drops dependent proposals when current source approval is revoked",async t=>{
 const f=await fixture(t),a=await f.run(),id=a.tasks[0].id;
 const b=await f.run({operation:"begin",taskId:id,expectedRevision:a.revision,now:2});
 const c=await f.run({operation:"register",taskId:id,expectedRevision:b.revision,now:3,question:heatCase.question,curation:heatCase.reference,proposal,editorialApproval:true});
 await f.run({operation:"dismiss_proposal",taskId:c.id,expectedRevision:c.revision,now:4,editorialApproval:true});
 f.snapshot.documents[0].public_research_approved=false;
 const d=await f.run({now:5});
 assert.equal(d.research_memory.entries.length,0);
 assert.equal(d.research_memory.terminal_count,0);
 assert.equal(d.agenda.rows.length,0);
});


async function historyFixture(f){
 const c=await prepareHeatCase();
 const input=c.catalog.input,documents=c.context.documents;
 const ctx={input,documents,sourceBindings:c.context.opened_sources.map(s=>({source_id:s.id,record_id:s.record_id,revision:s.revision})),editorialApproval:true,reviewer:"Synthetic editor",reason:"Synthetic initial review.",now:1};
 const p={...proposal,stance:"interpretation",claim:"Combined cooling effectively protects older adults."};
 const first=appendHypothesisRevision({...ctx,history:emptyHypothesisHistory("synthetic-history-case"),action:"draft",proposal:p});
 const review={claim:p.claim,kind:"causal_effect",reason:"Asserts effectiveness.",reviewer:"Synthetic editor",scope:{population:"older adults",setting:"urban heat",outcome:"health outcomes",period:"heat waves",condition:"combined cooling"},outcome_bindings:[]};
 const next=appendHypothesisRevision({...ctx,history:first.history,expectedHead:first.entry.id,action:"withdraw",review,challengeReview:{claim:p.claim,reviewer:"Synthetic editor",assessments:[]},reason:"Synthetic withdrawal reason.",now:2});
 f.snapshot.documents=structuredClone(documents);
 f.snapshot.completeHypothesisHistory=true;f.snapshot.hypothesisHistories=[next.history];
 return next.history;
}
test("research memory derives validated hypothesis chronology without duplicating archive",async t=>{
 const f=await fixture(t);await historyFixture(f);
 const a=await f.run(),b=await f.run({now:2});
 const m=a.research_memory.hypotheses;
 assert.equal(m.cases.length,1);assert.equal(m.cases[0].status,"withdrawn");
 assert.deepEqual(m.cases[0].revisions.map(x=>x.action),["draft","withdraw"]);
 assert.equal(m.cases[0].revisions[1].reason,"Synthetic withdrawal reason.");
 assert.equal(m.policy.claim_verified,false);assert.deepEqual(b.research_memory.hypotheses,m);
 const raw=await readFile(join(f.directory,"cognitive.json"),"utf8");
 assert.ok(!raw.includes("Synthetic withdrawal reason."));assert.ok(!raw.includes("synthetic-history-case"));
});
test("hypothesis lineage is withheld when source approval is revoked or source revision changes",async t=>{
 const f=await fixture(t);await historyFixture(f);await f.run();
 f.snapshot.documents[0].public_research_approved=false;
 const a=await f.run({now:2});assert.equal(a.research_memory.hypotheses.withheld,1);assert.deepEqual(a.research_memory.hypotheses.cases,[]);
 f.snapshot.documents[0].public_research_approved=true;f.snapshot.documents[0].revision="new";
 const b=await f.run({now:3});assert.equal(b.research_memory.hypotheses.withheld,1);
 f.snapshot.completeHypothesisHistory=false;const c=await f.run({now:4});
 assert.equal(c.research_memory.hypotheses.status,"unavailable");
});
test("tampered or concurrently changed history cannot commit cognitive cycle",async t=>{
 const f=await fixture(t);await historyFixture(f);await f.run();
 let reads=0;
 await assert.rejects(()=>f.run({now:2,readSnapshot:async()=>{const s=structuredClone(f.snapshot);if(++reads===2)s.hypothesisHistories=[];return s;}}),/snapshot_changed_during_cycle/);
 f.snapshot.hypothesisHistories[0].entries[0].reason="tampered";
 await assert.rejects(()=>f.run({now:3}),/revision_chain_mismatch/);
 assert.equal(JSON.parse(await readFile(join(f.directory,"cognitive.json"),"utf8")).revision,1);
});


import {runReservedCognitiveReasoning} from "../experiments/insight-reasoning/reserved-cognitive-reasoning.mjs";
async function reservedFixture(t){
 const f=await fixture(t),a=await f.run(),taskId=a.tasks[0].id;
 const b=await f.run({operation:"begin",taskId,expectedRevision:a.revision,now:2});
 const args={directory:f.directory,readSnapshot:async()=>f.snapshot,taskId,question:heatCase.question,curation:heatCase.reference,expectedRevision:b.revision,now:3,executionOptIn:true,publicResearchOptIn:true};
 const response=()=>({ok:true,status:200,json:async()=>({ok:true,model:"gpt-4.1-mini-2025-04-14",reply:JSON.stringify(proposal)})});
 return {f,args,response};
}
test("reserved reasoning registers an unverified proposal in actual worker and refuses replay",async t=>{
 const {f,args,response}=await reservedFixture(t);let calls=0;
 const fetcher=async()=>{calls++;return response();};
 const denied=await runReservedCognitiveReasoning({...args,executionOptIn:false,fetcher});
 assert.equal(denied.requests,0);assert.equal(calls,0);
 const r=await runReservedCognitiveReasoning({...args,fetcher});
 assert.equal(r.status,"research_proposal_persisted",JSON.stringify(r));assert.equal(r.workerRevision,3);assert.equal(r.semanticConclusion,"not_verified");assert.equal(calls,1);
 const current=await f.run({now:4});assert.equal(current.agenda.rows.length,1);assert.equal(current.agenda.rows[0].state,"proposed");assert.equal(current.continuation[0].kind,"review_hypothesis");
 const replay=await runReservedCognitiveReasoning({...args,expectedRevision:current.revision,now:5,fetcher});
 assert.equal(replay.reason,"reasoning_attempt_already_reserved");assert.equal(calls,1);
 const raw=await readFile(join(f.directory,"reasoning-attempts",r.attemptId+".attempt.json"),"utf8");
 assert.ok(!raw.includes(heatCase.documents[0].text));assert.ok(!raw.includes(proposal.claim));
});
test("failed provider and interrupted reservation cannot trigger another request",async t=>{
 const {f,args}=await reservedFixture(t);let calls=0;
 const fetcher=async()=>{calls++;throw Error("synthetic provider interruption");};
 const a=await runReservedCognitiveReasoning({...args,fetcher});assert.equal(a.requests,1);assert.equal(a.status,"blocked");
 await rm(join(f.directory,"reasoning-attempts",a.attemptId+".result.json"));
 const b=await runReservedCognitiveReasoning({...args,fetcher});
 assert.equal(b.reason,"reasoning_attempt_already_reserved");assert.equal(calls,1);
 const current=await f.run({now:4});assert.equal(current.agenda.rows.length,0);
});
test("concurrent worker change during model request prevents durable proposal registration",async t=>{
 const {f,args,response}=await reservedFixture(t);let calls=0;
 const a=await runReservedCognitiveReasoning({...args,fetcher:async()=>{calls++;await f.run({now:3});return response();}});
 assert.equal(a.status,"blocked");assert.equal(a.requests,1);assert.equal(calls,1);
 const current=await f.run({now:4});assert.equal(current.agenda.rows.length,0);
 const b=await runReservedCognitiveReasoning({...args,expectedRevision:current.revision,now:5,fetcher:async()=>{assert.fail("no retry");}});
 assert.equal(b.reason,"reasoning_attempt_already_reserved");
});
test("simultaneous reasoning attempts for the same catalog invoke transport at most once",async t=>{
 const {args,response}=await reservedFixture(t);let calls=0,release,entered;
 const gate=new Promise(r=>release=r),started=new Promise(r=>entered=r);
 const fetcher=async()=>{calls++;entered();await gate;return response();};
 const first=runReservedCognitiveReasoning({...args,fetcher});
 await started;
 try{const b=await runReservedCognitiveReasoning({...args,fetcher});assert.equal(b.reason,"reasoning_attempt_already_reserved");assert.equal(calls,1);}
 finally{release();}
 assert.equal((await first).status,"research_proposal_persisted");assert.equal(calls,1);
});
