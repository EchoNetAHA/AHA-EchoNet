import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { snapshotFromV32, runV32Discovery } from '../experiments/insight-reasoning/generator-v32-bridge.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const seal=(object,key)=>({...object,[key]:hash(object)});
function fixture(){
  const docs=[1321,3174,6234,6920].map((n,i)=>({id:'rfc'+n,url:'https://www.rfc-editor.org/rfc/rfc'+n+'.txt',sha256:hash('fixture '+n),byteCount:300,origin:i<3?'v31-checkpoint':'continuation',currency:'not-assessed',independence:'not-established'}));
  const jobs=docs.map((d,i)=>({id:d.id,priority:i+1,state:'retrieved',origin:d.origin,sha256:d.sha256,byteCount:d.byteCount}));
  jobs.push({id:'rfc8259',priority:5,state:'pending',origin:'continuation',sha256:null,byteCount:0});
  const items=docs.map((d,i)=>seal({sourceId:d.id,sourceSha256:d.sha256,gapId:'fixture-gap',question:'Synthetic question',originalSourceIds:['rfc8493'],excerpts:[seal({startLine:10,endLine:12,quote:'Synthetic excerpt '+i+' about hashing, signatures and data integrity.',signals:['hashing','integrity']},'excerptDigest')],status:'awaiting-semantic-review'},'itemDigest'));
  const report=seal({version:32,mode:'injected-test',checkpointDigest:hash('checkpoint'),planDigest:hash('plan'),binding:hash('binding'),totalCandidates:5,initialRetrieved:3,retrieved:4,continuationRetrieved:1,pending:1,reserved:0,failed:0,documents:docs,items,jobs,reviewedItems:0,acceptedNewPremises:0,modelCalls:0,publicationAllowed:false,productionEnabled:false},'reportDigest');
  const approvals={schema:'aha_v32_discovery_approval_v1',checkpointDigest:report.checkpointDigest,planDigest:report.planDigest,allowPublicResearchDiscovery:true,entries:items.slice(0,2).map(i=>({sourceId:i.sourceId,sourceSha256:i.sourceSha256,itemDigest:i.itemDigest,excerptDigests:i.excerpts.map(e=>e.excerptDigest)}))};
  return {report,approvals,allowTestReport:true};
}
function reseal(r){const {reportDigest,...body}=r;return seal(body,'reportDigest');}
test('only explicitly selected V32 excerpts enter isolated discovery, not accepted knowledge',()=>{
 const f=fixture(),s=snapshotFromV32(f);assert.equal(s.documents.length,2);assert.equal(s.completeSnapshot,true);assert.deepEqual(s.graph,{nodes:[],edges:[]});
 for(const d of s.documents){assert.equal(d.provenance.truth_status,'not_reviewed');assert.equal(d.provenance.currency,'not_assessed');assert.ok(d.approved_for_local_analysis);assert.ok(d.revision.startsWith(d.provenance.source_sha256));}
 assert.ok(!s.documents.some(d=>d.id==='kg-v32:rfc6920'));
 assert.throws(()=>snapshotFromV32({...f,allowTestReport:false}),/v32_read_only_report_required/);
});
test('report, item, excerpt and byte identity checks reject mutation',()=>{
 let f=fixture();f.report.documents[0].byteCount++;assert.throws(()=>snapshotFromV32(f),/v32_report_integrity/);
 f=fixture();f.report.documents[0].byteCount++;f.report=reseal(f.report);assert.throws(()=>snapshotFromV32(f),/v32_document_invalid/);
 f=fixture();f.report.items[0].excerpts[0].quote+=' altered';f.report=reseal(f.report);assert.throws(()=>snapshotFromV32(f),/v32_item_invalid/);
 f=fixture();f.report.items[0].excerpts[0].quote+=' altered';const {itemDigest,...body}=f.report.items[0];f.report.items[0]=seal(body,'itemDigest');f.report=reseal(f.report);assert.throws(()=>snapshotFromV32(f),/v32_excerpt_invalid/);
});
test('approval is bound to exact checkpoint, source and excerpt; explicit revocation works',()=>{
 const f=fixture();assert.throws(()=>snapshotFromV32({...f,approvals:{...f.approvals,planDigest:hash('other')}}),/v32_explicit_approval_required/);
 const bad=structuredClone(f.approvals);bad.entries[0].sourceSha256=hash('wrong');assert.throws(()=>snapshotFromV32({...f,approvals:bad}),/v32_approved_item_not_current/);
 const bad2=structuredClone(f.approvals);bad2.entries[0].excerptDigests=[hash('wrong')];assert.throws(()=>snapshotFromV32({...f,approvals:bad2}),/v32_approved_excerpt_not_current/);
 const revoked=snapshotFromV32({...f,approvals:{...f.approvals,entries:[]}});assert.deepEqual(revoked.documents,[]);
});
test('later retrieval wave leaves old approvals valid, without approving new documents',()=>{
 const f=fixture(),before=snapshotFromV32(f);const job=f.report.jobs.at(-1);job.state='retrieved';job.sha256=hash('new');job.byteCount=300;
 f.report.documents.push({id:job.id,url:'https://www.rfc-editor.org/rfc/'+job.id+'.txt',sha256:job.sha256,byteCount:job.byteCount,origin:'continuation',currency:'not-assessed',independence:'not-established'});f.report.retrieved++;f.report.continuationRetrieved++;f.report.pending--;f.report=reseal(f.report);
 assert.deepEqual(snapshotFromV32(f),before);
});
test('bridge uses separate checkpoint lane and reports bounded aggregate counts',async()=>{
 const f=fixture();let n=0;
 const result=await runV32Discovery({directory:'/tmp/aha-bridge-test',readReport:async()=>f.report,readApprovals:async()=>f.approvals,allowTestReport:true,now:4,runDiscovery:async({directory,readSnapshot,now})=>{assert.ok(directory.endsWith('/generator-v32/'+f.report.checkpointDigest));assert.equal(now,4);const a=await readSnapshot(),b=await readSnapshot();n+=2;assert.deepEqual(a,b);return {revision:2,added:{associations:1,graph:0},tasks:[{}]};}});
 assert.equal(n,2);assert.equal(result.approvedSources,2);assert.equal(result.acquiredSources,4);assert.equal(result.pendingSources,1);assert.equal(result.freshness,'not_assessed');assert.equal(result.modelCalls,0);assert.equal(result.publicationAllowed,false);
});
test('changed report or approval during round prevents worker completion',async()=>{
 const f=fixture();let reads=0;
 await assert.rejects(()=>runV32Discovery({directory:'/tmp/aha-bridge-test',readReport:async()=>f.report,readApprovals:async()=>++reads===1?f.approvals:{...f.approvals,entries:[]},allowTestReport:true,runDiscovery:async({readSnapshot})=>{await readSnapshot();assert.fail('must not continue');}}),/v32_input_changed_during_round/);
});
test('one contiguous excerpt per approved document and explicit consent for a new wave',async()=>{
 const f=fixture(),a=structuredClone(f.approvals);a.entries[0].excerptDigests.push(hash('second excerpt'));
 assert.throws(()=>snapshotFromV32({...f,approvals:a}),/v32_approved_item_not_current/);
 const {runGeneratorV32Bridge}=await import('../experiments/insight-reasoning/generator-v32-bridge.mjs');
 await assert.rejects(()=>runGeneratorV32Bridge({directory:'/tmp/a',approvalFile:'/tmp/b',generatorRoot:'/tmp/c',cycleDirectory:'/tmp/d',maxRequests:3}),/v32_bridge_configuration/);
});

// Real module integration with synthetic HTTP; no live I/O.
test('actual V31/V32 SQLite ledger supplies approved excerpts to actual persistent worker',{skip:!process.env.AHA_GENERATOR_ROOT},async t=>{
 const {createRequire}=await import('node:module');const {resolve,join}=await import('node:path');
 const {mkdtemp,rm,readFile}=await import('node:fs/promises');const {tmpdir}=await import('node:os');
 const require=createRequire(import.meta.url),root=resolve(process.env.AHA_GENERATOR_ROOT);
 const {catalog,acquire}=require(join(root,'scripts/knowledge-generator-source-acquisition.cjs'));
 const {fetchCandidate}=require(join(root,'scripts/knowledge-generator-research-queue.cjs'));
 const {runCoordinatedCycle}=require(join(root,'scripts/knowledge-generator-coordinated-cycle.cjs'));
 const {continueResearch}=require(join(root,'scripts/knowledge-generator-research-continuation.cjs'));
 const {runOfflineCognitiveDiscovery}=await import('../experiments/insight-reasoning/run-cognitive-cycle.mjs');
 const dir=await mkdtemp(join(tmpdir(),'aha-v32-bridge-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const cycle=join(dir,'cycle'),state=join(dir,'state');
 const response=(url,body)=>{const r=new Response(body,{headers:{'content-type':'text/plain'}});Object.defineProperty(r,'url',{value:url});return r;};
 const transport=async url=>{const s=catalog.find(x=>x.url===url);return response(url,s.title+'\n'+s.anchor+'\n'+(s.id==='rfc8493'?'hash security RFC 1321 RFC 3174 RFC 6234 RFC 6920':'JSON serialization RFC 8259 RFC 7493 RFC 3629 RFC 7515'));};
 const sourceAcquisition=(id,o)=>acquire(id,{...o,transport});
 const sourceReport=async()=>{
  const report={version:16,mode:'fixed-catalog-live',stage:'source-receipts-ready-for-review',sourceJobs:2,completedSources:2,newModelCalls:0,publicationAllowed:false,productionEnabled:false,sources:[]};
  for(const s of catalog)report.sources.push({id:s.id,status:'done',attempts:1,receipt:await acquire(s.id,{transport})});return report;
 };
 let requests=0;
 const acquisition=c=>{requests++;return fetchCandidate(c,{transport:async url=>response(url,'Request for Comments: '+c.rfcNumber+'\nSynthetic JSON serialization and hash integrity security discussion. RFC 6151 RFC 9000.\nSynthetic fixture, not actual evidence.')});};
 await runCoordinatedCycle({directory:cycle,maxStages:3,testDependencies:{sourceReport,sourceAcquisition,candidateAcquisition:acquisition,targetCapture:async()=>{throw Error('not needed');}}});
 const readReport=()=>continueResearch({directory:cycle,maxRequests:0,acquisition});
 const first=await readReport();assert.equal(first.retrieved,3);assert.equal(requests,3);
 const entry=item=>({sourceId:item.sourceId,sourceSha256:item.sourceSha256,itemDigest:item.itemDigest,excerptDigests:[item.excerpts[0].excerptDigest]});
 const selected=[];for(const i of first.items){if(i.excerpts.length&&!selected.some(s=>s.sourceId===i.sourceId))selected.push(entry(i));if(selected.length===2)break;}
 assert.equal(selected.length,2);
 const approvals={schema:'aha_v32_discovery_approval_v1',checkpointDigest:first.checkpointDigest,planDigest:first.planDigest,allowPublicResearchDiscovery:true,entries:selected};
 const args={directory:state,readReport,readApprovals:async()=>approvals,runDiscovery:runOfflineCognitiveDiscovery,allowTestReport:true};
 const a=await runV32Discovery({...args,now:1});assert.equal(a.revision,1);assert.equal(a.approvedSources,2);
 const second=await continueResearch({directory:cycle,maxRequests:3,acquisition});assert.equal(second.retrieved,6);assert.equal(requests,6);
 const b=await runV32Discovery({...args,now:2});assert.equal(b.revision,2);assert.equal(b.approvedSources,2);assert.equal(b.acquiredSources,6);
 const next=second.items.find(i=>i.excerpts.length&&!first.documents.some(d=>d.id===i.sourceId));assert.ok(next);approvals.entries.push(entry(next));
 const c=await runV32Discovery({...args,now:3});assert.equal(c.revision,3);assert.equal(c.approvedSources,3);assert.equal(c.modelCalls,0);
 const checkpoint=JSON.parse(await readFile(join(state,'generator-v32',first.checkpointDigest,'cognitive.json'),'utf8'));
 assert.equal(checkpoint.revision,3);assert.equal(checkpoint.fingerprints.filter(x=>x.kind==='document').length,3);
 // Feed the actual current V32 report and a mapped research request back to
 // the same SQLite ledger; deliberately choose the last pending candidate.
 const {readResearchCheckpoint}=require(join(root,'scripts/knowledge-generator-coordinated-cycle.cjs'));
 const {planQueue}=require(join(root,'scripts/knowledge-generator-research-queue.cjs'));
 const plan=planQueue(readResearchCheckpoint(cycle).packet),before=await readReport();
 const pending=before.jobs.filter(j=>j.state==='pending');assert.equal(pending.length,2);
 const selectedId=pending.at(-1).id;
 const {discoverSources}=require(join(root,'scripts/knowledge-generator-source-discovery.cjs'));
 const discovery=discoverSources(readResearchCheckpoint(cycle).packet);
 const matchingInput=mappedFeedback({report:before,approvals,plan,candidateId:selectedId,question:'Can RFC '+selectedId.slice(3)+' clarify hash integrity?'});
 const match=suggestV32Matches({...matchingInput,discovery,researchId:matchingInput.mapping.researchId,allowTestReport:true});
 const portfolio=planV32Priorities({...matchingInput,discovery,reviewBudget:0,acquisitionBudget:1,allowTestReport:true});
 assert.equal(portfolio.acquisitions.length,1);assert.equal(portfolio.acquisitions[0].sourceId,selectedId);
 assert.equal(portfolio.acquisitions[0].links[0].mappingDraft.editorialApproval,false);assert.equal(requests,6);
 assert.equal(match.suggestions[0].sourceId,selectedId);assert.equal(match.suggestions[0].signals.explicitRfcReference,true);assert.equal(match.suggestions[0].mappingDraft.editorialApproval,false);
 assert.equal(requests,6);
 assert.throws(()=>planV32Feedback({...matchingInput,mapping:match.suggestions[0].mappingDraft,allowTestReport:true}),/feedback_mapping_required/);
 const authorized=planV32Feedback({...matchingInput,mapping:{...match.suggestions[0].mappingDraft,editorialApproval:true},allowTestReport:true});assert.deepEqual(authorized.pending,[selectedId]);
 const feedback=mappedFeedback({report:before,approvals,plan,candidateId:selectedId});
 const policy={schema:'aha_work_control_v1',acquisitionMode:'approved_targeted_only',mappings:[feedback.mapping]};
 const input=async()=>({...feedback,report:await readReport()});
 const selection=selectApprovedWork({...await input(),policy,allowTestReport:true});
 assert.equal(selection.selected.sourceId,selectedId);assert.equal(selection.pendingSources,1);assert.equal(requests,6);
 const targeted=args=>continueResearch({directory:cycle,acquisition,...args});
 await assert.rejects(()=>targeted({maxRequests:1,candidateIds:[selectedId],expectedPlanDigest:'wrong'}),/Continuation plan changed/);
 await assert.rejects(()=>targeted({maxRequests:1,candidateIds:['rfc99999'],expectedPlanDigest:plan.planDigest,expectedCheckpointDigest:before.checkpointDigest}),/Invalid targeted continuation selection/);
 await assert.rejects(()=>targeted({maxRequests:1,candidateIds:[selectedId],expectedPlanDigest:plan.planDigest,expectedCheckpointDigest:'wrong'}),/Continuation checkpoint changed/);
 const opts={readInputs:input,continueTargeted:targeted,maxRequests:3,publicAcquisitionOptIn:true,allowTestReport:true};
 const result=await runV32Feedback(opts);assert.equal(result.retrieved,1);assert.equal(result.wavesInvoked,1);assert.equal(result.status,'feedback_awaiting_evidence_review');assert.equal(result.publicationAllowed,false);
 const after=await readReport();assert.equal(requests,7);assert.equal(after.jobs.find(j=>j.id===selectedId).state,'retrieved');assert.equal(after.jobs.find(j=>j.id===pending[0].id).state,'pending');
 const replay=await runV32Feedback(opts);assert.equal(replay.wavesInvoked,0);assert.equal(requests,7);
 assert.equal(selectApprovedWork({...await input(),policy,allowTestReport:true}).selected,null);
 // A retrieved candidate now becomes a review action, not another acquisition.
 const adaptiveInput={...matchingInput,discovery,report:after,allowTestReport:true,reviewBudget:1,acquisitionBudget:1};
 const reviewedCandidate=planV32AdaptiveResearch(adaptiveInput);
 assert.equal(reviewedCandidate.portfolio.reviews[0].sourceId,selectedId);
 assert.equal(reviewedCandidate.portfolio.acquisitions.length,0);
 const observation=linkReview(adaptiveInput,selectedId,'contradicts');
 const replanned=planV32AdaptiveResearch({...adaptiveInput,reviews:[observation]});
 assert.equal(replanned.currentReviewedLinks,1);assert.equal(replanned.editorialSynthesis[0].action,'reassess_hypothesis');
 assert.ok(!replanned.portfolio.reviews.some(r=>r.sourceId===selectedId));
 assert.equal(replanned.unresolvedResearch,1);assert.equal(requests,7);
 const saved=await runV32ReviewHistory({directory:dir,readCurrent:async()=>adaptiveInput,decision:{expectedHead:null,action:'assess',review:observation,editorialApproval:true,editorReference:observation.reviewerReference,reason:'Synthetic contrary observation',now:4}});
 const reopened=await runV32ReviewHistory({directory:dir,readCurrent:async()=>adaptiveInput});
 assert.equal(reopened.head,saved.entryId);assert.equal(reopened.plan.editorialSynthesis[0].action,'reassess_hypothesis');assert.equal(requests,7);
 const {subscriptions,conceptBindings}=livingBindings(adaptiveInput);
 const living=await readV32LivingResearch({directory:dir,readCurrent:async()=>adaptiveInput,subscriptions,conceptBindings});
 assert.equal(living.collections[0].research.questions.length,1);
 assert.equal(living.collections[0].research.researchTrail[0].disposition,'contradicts');
 assert.equal(living.historyHead,saved.entryId);assert.equal(requests,7);



 const {runIntegratedResearchRound}=await import('../experiments/insight-reasoning/generator-integrated-round.mjs');
 const local={...adaptiveInput,subscriptions,conceptBindings};
 const integrated={directory:dir,generatorRoot:root,cycleDirectory:cycle,readCurrent:async()=>local,testAcquisition:acquisition,allowTestReport:true};
 const waiting=await runIntegratedResearchRound(integrated);
 assert.equal(waiting.graph.status,'waiting_for_complete_first_level');assert.equal(waiting.currentReviews,1);assert.equal(requests,7);
 // Unchanged ordinary queue semantics continue the other job.
 await continueResearch({directory:cycle,maxRequests:1,acquisition});assert.equal(requests,8);
 const ready=await runIntegratedResearchRound(integrated);
 assert.equal(ready.graph.status,'graph_review_inventory_ready');assert.equal(ready.graph.pending,2);
 assert.equal(ready.graph.independentApprovals,0);assert.ok(ready.graph.reviewItems>0);
 assert.equal(ready.graph.scientificReviewQueue.unassessed,ready.graph.reviewItems);assert.equal(ready.graph.scientificReviewQueue.assessed,0);assert.equal(ready.graph.scientificReviewQueue.stagedGaps,0);
 const {buildResearchWorkStatus}=await import('../experiments/insight-reasoning/generator-integrated-round.mjs');
 const currentReport=await readReport(),currentContext={...local,report:currentReport};
 const actualHistory=await runV32ReviewHistory({directory:dir,readCurrent:async()=>currentContext});
 const workStatus=buildResearchWorkStatus({first:currentReport,graph:ready.graph,workControl:ready.workControl,history:actualHistory,approvedSources:approvals.entries.length,now:5});
 assert.equal(workStatus.firstLevel.retrieved,8);assert.equal(workStatus.graph.pending,2);assert.equal(workStatus.work.hypothesisReassessments,1);
 assert.equal(workStatus.mode,'injected-test');assert.equal(workStatus.localDiscovery,'not_reported');
 const exportArgs={directory:dir,readCurrent:async()=>currentContext,subscriptions,conceptBindings,now:5,exportApproved:true,workStatus,expectedHistoryHead:actualHistory.head};
 const exported=await exportV32ResearchSnapshot(exportArgs);
 assert.deepEqual(exported.workStatus,workStatus);assert.deepEqual(validateResearchSnapshot(exported),exported);
 const {projectResearchFocus}=await import('../js/ahaResearchSnapshotFocus.mjs');
 const collection=exported.collections[0],beforeFocus=JSON.stringify(collection);
 const focus=projectResearchFocus(collection);
 assert.equal(focus.question.id,collection.questions[0].id);
 assert.equal(focus.parents.length,2);assert.equal(focus.trail[0].disposition,'contradicts');
 assert.equal(focus.parents.some(d=>d.id==='kg-v32:'+focus.trail[0].sourceId),false);
 for(const d of focus.parents)assert.equal(projectResearchFocus(collection,{sourceId:d.id}).question.id,focus.question.id);
 assert.equal(JSON.stringify(collection),beforeFocus);
 const {compareResearchSnapshots}=await import('../js/ahaResearchSnapshotRevisions.mjs');
 const priorExport={...exported,exportedAt:4};delete priorExport.workStatus;
 const sameNetwork=compareResearchSnapshots(priorExport,exported);
 assert.equal(sameNetwork.connections.changed,0);assert.equal(sameNetwork.totals.reviewEventsAdded,0);assert.equal(sameNetwork.totals.reviewStatusChanges,0);


 assert.ok(!JSON.stringify(exported.workStatus).includes(observation.reviewerReference));
 await assert.rejects(()=>exportV32ResearchSnapshot({...exportArgs,expectedHistoryHead:hash('obsolete')}),/research_export_history_changed/);
 assert.throws(()=>validateResearchSnapshot({...exported,workStatus:{...workStatus,observedAt:6}}),/invalid_research_snapshot/);
 assert.throws(()=>validateResearchSnapshot({...exported,workStatus:{...workStatus,approvedSources:9}}),/invalid_research_snapshot/);
 assert.equal(requests,8);

 const {buildKnowledgeGraph}=require(join(root,'scripts/knowledge-generator-knowledge-graph.cjs'));
 const {analyzeResearch,buildGraphInsightBridge}=require(join(root,'scripts/knowledge-generator-graph-analysis.cjs'));
 const {adaptGeneratorGraphReview}=await import('../server/ahaResearchGraphAdapter.js');
 const graph=buildKnowledgeGraph(cycle,acquisition),analysis=analyzeResearch(cycle,acquisition),bridge=buildGraphInsightBridge(cycle,acquisition);
 const reviewInput={graph,analysis,bridge,asOf:'2026-12-14'};
 const scientific=adaptGeneratorGraphReview(reviewInput);assert.equal(scientific.queue.unassessed.length,bridge.reviewItems.length);
 assert.equal(scientific.stagedGaps,0);assert.equal(scientific.approvedObservations,0);assert.equal(scientific.sourceRequests,0);
 assert.deepEqual(adaptGeneratorGraphReview(reviewInput),scientific);assert.equal(requests,8);
 const note=scientific.notes[0],resources={cost:2,time:3,effort:1},budgets={cost:10,time:10,effort:10};
 const assessment={gapId:note.gapId,reviewBindingDigest:note.reviewBindingDigest,consequence:4,knowledgeValue:3,sourceReadiness:2,resources,evidenceRef:'synthetic-evidence',reviewerRef:'synthetic-editor'};
 const option={id:'review-one',targets:[{gapId:note.gapId,assessmentDigest:hash(assessment)}],resources,evidenceRef:'synthetic-plan',reviewerRef:'synthetic-editor'};
 const planning={schema:'aha_scientific_graph_planning_v1',editorialPlanningApproved:true,assessments:[assessment],investigations:[option],budgets,units:{cost:'units',time:'minutes',effort:'points'},events:[],previousSelectedIds:[]};
 const assessed=adaptGeneratorGraphReview({...reviewInput,planning});
 assert.equal(assessed.queue.assessed.length,1);assert.equal(assessed.planning.selected[0].id,option.id);
 assert.equal(assessed.planning.executionVerified,false);assert.equal(assessed.approvedObservations,0);assert.equal(assessed.stagedGaps,0);
 const changed=adaptGeneratorGraphReview({...reviewInput,planning:{...planning,assessments:[{...assessment,consequence:3}]}});
 assert.equal(changed.planning.currentAssessments,1);assert.equal(changed.planning.staleInvestigations,1);assert.deepEqual(changed.planning.selected,[]);
 const obsolete=adaptGeneratorGraphReview({...reviewInput,planning:{...planning,assessments:[{...assessment,reviewBindingDigest:hash('obsolete')}] }});
 assert.equal(obsolete.planning.staleAssessments,1);assert.equal(obsolete.queue.assessed.length,0);assert.deepEqual(obsolete.planning.selected,[]);
 const start={id:'event-start',action:'start',runId:'run-one',reviewRef:'operator-review',option:{id:option.id,covers:[note.gapId],resources,evidenceRef:option.evidenceRef,reviewerRef:option.reviewerRef}};
 const active=adaptGeneratorGraphReview({...reviewInput,planning:{...planning,events:[start],previousSelectedIds:[option.id]}});
 assert.deepEqual(active.planning.ledger.reserved,resources);assert.deepEqual(active.planning.activeOptionIds,[option.id]);assert.deepEqual(active.planning.selected,[]);
 const retained=adaptGeneratorGraphReview({...reviewInput,planning:{...planning,assessments:[],events:[start]}});
 assert.deepEqual(retained.planning.ledger.reserved,resources);assert.equal(retained.planning.staleInvestigations,1);
 const end={id:'event-end',action:'complete',runId:'run-one',reviewRef:'operator-review',consumed:{cost:1,time:2,effort:1},outcomeRef:'synthetic-outcome'};
 const done=adaptGeneratorGraphReview({...reviewInput,planning:{...planning,events:[start,end]}});
 assert.deepEqual(done.planning.ledger.spent,end.consumed);assert.deepEqual(done.planning.selected,[]);assert.equal(done.approvedObservations,0);
 assert.throws(()=>adaptGeneratorGraphReview({...reviewInput,planning:{...planning,events:[end]}}),/invalid_public_graph_review_inventory/);
 assert.throws(()=>adaptGeneratorGraphReview({...reviewInput,planning:{...planning,editorialPlanningApproved:false}}),/invalid_public_graph_review_inventory/);
 const plannedRound=await runIntegratedResearchRound({...integrated,readCurrent:async()=>({...local,scientificPlanning:planning})});
 assert.equal(plannedRound.graph.scientificPlanning.selected,1);assert.equal(plannedRound.graph.scientificReviewQueue.assessed,1);
 assert.equal(plannedRound.graph.scientificPlanning.executionVerified,false);assert.equal(requests,8);
 const stale=structuredClone(bridge);stale.reviewItems[0].sourceSha256=hash('changed');
 assert.throws(()=>adaptGeneratorGraphReview({...reviewInput,bridge:stale}),/invalid_public_graph_review_inventory/);
 const {bridgeDigest,...badBody}=stale;
 assert.throws(()=>adaptGeneratorGraphReview({...reviewInput,bridge:seal(badBody,'bridgeDigest')}),/invalid_public_graph_review_inventory/);

 assert.equal(ready.firstLevel.retrieved,8);assert.equal(ready.currentReviews,1);assert.equal(ready.collections,1);assert.equal(ready.ownerSnapshotWritten,false);
 assert.equal(ready.sourceRequests,0);assert.equal(requests,8);
 assert.deepEqual(await runIntegratedResearchRound(integrated),ready);
 let n=0;
 await assert.rejects(()=>runIntegratedResearchRound({...integrated,readCurrent:async()=>++n===1?local:{...local,approvals:{...local.approvals,entries:[]}}}),/integrated_context_changed/);
 await assert.rejects(()=>runIntegratedResearchRound({...integrated,delivery:{file:join(dir,'owner.json'),deliveryApproved:true,ownerId:'11111111-1111-4111-8111-111111111111'}}),/integrated_test_delivery_forbidden/);
 assert.equal(requests,8);
 // Scheduled host uses actual durable worker state, actual registry and both
 // actual SQLite ledgers. No generated or duplicated editable agenda.
 const {runResearchHost,readResearchHostHealth,preflightResearchHost}=await import('../experiments/insight-reasoning/research-host.mjs');
 const {readPersistentResearchAgenda}=await import('../experiments/insight-reasoning/cognitive-worker.mjs');
 const {writeFile,stat}=await import('node:fs/promises');
 const hostState=join(dir,'host-state'),configFile=join(dir,'host-config.json');
 const config={schema:'aha_research_host_v1',stateDirectory:hostState,generatorRoot:root,cycleDirectory:cycle,maxSourceRequests:0,publicAcquisitionApproved:false,sourceBudget:1,approvals,subscriptions,conceptBindings};
 config.scientificPlanning=planning;
 config.networkHistory={recordingApproved:true,includeInOwnerSnapshot:false};
 const save=()=>writeFile(configFile,JSON.stringify(config),{mode:0o600});await save();
 let ticks=100;const hostArgs={configFile,testAcquisition:acquisition,allowTestReport:true,clock:()=>++ticks};
 const preflightArgs={...hostArgs,checkout:root};
 await assert.rejects(()=>preflightResearchHost(preflightArgs),/ENOENT/);
 const initial=await readResearchHostHealth({configFile,now:ticks});assert.equal(initial.health,'not_started');
 const preflight=await preflightResearchHost(preflightArgs);
 assert.equal(preflight.health,'test_only');assert.equal(preflight.workerInitialized,false);assert.equal(preflight.sources.retrieved,8);assert.equal(preflight.sources.approved,approvals.entries.length);assert.equal(preflight.sourceRequests,0);assert.equal(preflight.modelCalls,0);assert.equal(requests,8);
 await assert.rejects(()=>stat(join(hostState,'host-status.json')),/ENOENT/);
 const originalBindings=config.conceptBindings;
 config.conceptBindings=[{...originalBindings[0],editorialApproval:false}];await save();
 await assert.rejects(()=>preflightResearchHost(preflightArgs),/living_research_binding_invalid/);
 config.conceptBindings=originalBindings;await save();
 assert.equal(requests,8);
 const h1=await runResearchHost(hostArgs);assert.equal(h1.health,'test_only');assert.equal(h1.lastResult.workerRevision,1);assert.equal(h1.lastResult.acquisitionWavesInvoked,0);assert.equal(h1.lastResult.graph.pending,2);assert.equal(h1.lastResult.graph.scientificPlanning.selected,1);assert.equal(requests,8);
 assert.equal(h1.lastResult.networkHistory.observations,1);assert.equal(h1.lastResult.networkHistory.latest.baselineReset,true);
 const workerLane=join(hostState,'generator-v32',first.checkpointDigest),actualAgenda=await readPersistentResearchAgenda({directory:workerLane});
 const statusBefore=await readFile(join(hostState,'host-status.json'),'utf8');
 const readyForNext=await preflightResearchHost(preflightArgs);assert.equal(readyForNext.workerInitialized,true);assert.equal(readyForNext.hostStatus,'completed');assert.equal(readyForNext.historyEnabled,true);
 assert.equal(await readFile(join(hostState,'host-status.json'),'utf8'),statusBefore);assert.equal(requests,8);
 assert.equal(readyForNext.operatorReviewRequired,false);assert.equal(readyForNext.recursive.pending,2);
 const interrupted={...JSON.parse(statusBefore),status:'running',attempts:JSON.parse(statusBefore).attempts+1,startedAt:ticks,finishedAt:null,reason:null};
 await writeFile(join(hostState,'host-status.json'),JSON.stringify(interrupted));
 const held=await preflightResearchHost(preflightArgs);assert.equal(held.health,'operator_review_required');assert.equal(held.operatorReviewRequired,true);
 await writeFile(join(hostState,'host-status.json'),statusBefore);
 const workerLock=join(workerLane,'cognitive.lock');
 await writeFile(workerLock,'reserved',{mode:0o600});
 await assert.rejects(()=>preflightResearchHost(preflightArgs),/host_operator_lock_review_required/);
 await rm(workerLock);assert.equal(requests,8);

 assert.equal(actualAgenda.revision,1);assert.deepEqual(actualAgenda.agenda,JSON.parse(await readFile(join(workerLane,'cognitive.json'),'utf8')).agenda);
 config.maxSourceRequests=2;config.publicAcquisitionApproved=true;await save();
 await assert.rejects(()=>preflightResearchHost(preflightArgs),/host_network_opt_in_required/);
 const denied=await runResearchHost(hostArgs);assert.equal(denied.health,'blocked');assert.equal(denied.reason,'host_network_opt_in_required');assert.equal(requests,8);
 config.workControl={schema:'aha_work_control_v1',acquisitionMode:'approved_targeted_only',mappings:[]};await save();
 const restricted=await runResearchHost({...hostArgs,networkOptIn:true});
 assert.equal(restricted.health,'test_only');assert.equal(restricted.lastResult.workControl.acquisitionMode,'approved_targeted_only');
 assert.equal(restricted.lastResult.workControl.ordinaryPendingSources,2);assert.equal(restricted.lastResult.acquisitionWavesInvoked,0);assert.equal(requests,8);
 delete config.workControl;await save();
 const stopped=await runResearchHost({...hostArgs,networkOptIn:true,testAcquisition:async candidate=>{
  const receipt=await acquisition(candidate);config.maxSourceRequests=0;config.publicAcquisitionApproved=false;await save();return receipt;
 }});
 assert.equal(stopped.health,'blocked');assert.equal(stopped.reason,'host_input_changed');assert.equal(requests,9);
 config.maxSourceRequests=2;config.publicAcquisitionApproved=true;await save();
 const h2=await runResearchHost({...hostArgs,networkOptIn:true});assert.equal(h2.health,'test_only');assert.equal(h2.lastResult.workerRevision,3);assert.equal(h2.lastResult.acquisitionWavesInvoked,1);assert.equal(h2.lastResult.graph.retrieved,2);assert.equal(h2.lastResult.graph.pending,0);assert.equal(requests,10);
 const replayHost=await runResearchHost({...hostArgs,networkOptIn:true});assert.equal(replayHost.lastResult.workerRevision,4);assert.equal(replayHost.lastResult.acquisitionWavesInvoked,0);assert.equal(replayHost.completed,4);assert.equal(replayHost.blocked,2);assert.equal(requests,10);
 assert.equal(replayHost.lastResult.networkHistory.observations,4);assert.equal(replayHost.lastResult.networkHistory.latest.baselineReset,false);
 const recorded=JSON.parse(await readFile(join(hostState,'network-history','history.json'),'utf8'));assert.equal(recorded.observations.length,4);assert.equal(recorded.mode,'injected-test');
 assert.equal((await readResearchHostHealth({configFile,now:ticks+46*60_000})).health,'overdue');
 assert.equal((await stat(join(hostState,'host-status.json'))).mode&0o077,0);
 await writeFile(join(hostState,'research-host.lock'),'reserved',{mode:0o600});
 await assert.rejects(()=>preflightResearchHost({...preflightArgs,networkOptIn:true}),/host_operator_lock_review_required/);
 await assert.rejects(()=>runResearchHost({...hostArgs,networkOptIn:true}),/EEXIST/);
 assert.equal(requests,10);
});

 
import {planV32Feedback,runV32Feedback} from '../experiments/insight-reasoning/generator-v32-feedback.mjs';
import {prepareGeneratorRequest} from '../experiments/insight-reasoning/generator-research-handoff.mjs';
import {emptyResearchAgenda} from '../experiments/insight-reasoning/research-agenda.mjs';
function mappedFeedback({report,approvals,plan,candidateId,question='Which referenced public documents can qualify the hypothesis?'}){
 const documents=snapshotFromV32({report,approvals,allowTestReport:true}).documents;
 const source_refs=documents.slice(0,2).map(d=>({record_id:d.id,revision:d.revision,url:d.url})).sort((a,b)=>a.record_id.localeCompare(b.record_id));
 const researchId=JSON.stringify(['research_followup_v1',...source_refs.map(r=>[r.record_id,r.revision,r.url]),question.toLowerCase().replace(/\?$/u,'')]);
 const agenda=emptyResearchAgenda();
 agenda.rows.push({id:researchId,parent_task_id:'fixture-parent',source_refs,question,hypothesis_to_test:'Synthetic hypothesis',known_limitation:'Synthetic limitation',alternative_to_test:'Synthetic alternative',state:'queued',priority:1,created_at:1,updated_at:2});
 const routing={registry:{version:1,mode:'inventory-only',policy:{writeEnabled:false,networkEnabled:false,privateDataEnabled:false},surfaces:[{id:'innsiktsmotor',products:['premisser'],ownerRepository:'EchoNetAHA/AHA-EchoNet',sourceRequirements:['traceable-source'],publicationGate:'owner-review-and-required-ci',adapter:null,schemaStatus:'unverified',coverage:null,writeEnabled:false,blocker:'not activated'}]},validateRegistry:()=>true,targets:[{surface_id:'innsiktsmotor',product:'premisser'}],sourceBudget:1};
 const routed=prepareGeneratorRequest({...routing,agenda,documents,id:researchId,editorialApproval:true});assert.equal(routed.status,'ready_for_generator_review');
 const candidate=plan.candidates.find(c=>c.id===candidateId);assert.ok(candidate);
 const mapping={schema:'aha_v32_feedback_mapping_v1',editorialApproval:true,researchId,requestDigest:hash(routed.request),reason:'Synthetic editorial mapping, not evidence.',checkpointDigest:report.checkpointDigest,planDigest:plan.planDigest,gapId:candidate.gapIds[0],candidateIds:[candidate.id]};
 return {report,approvals,plan,agenda,routing,mapping};
}
function feedbackFixture(){
 const f=fixture(),plan=seal({version:23,mode:'bounded-rfc-research-queue',candidates:f.report.jobs.map(j=>({id:j.id,priority:j.priority,gapIds:['fixture-gap']})),publicationAllowed:false,productionEnabled:false},'planDigest');
 f.report.planDigest=plan.planDigest;f.report=reseal(f.report);f.approvals.planDigest=plan.planDigest;
 return mappedFeedback({...f,plan,candidateId:'rfc8259'});
}
test('feedback binds an approved current research request to one existing mapped gap and budget',()=>{
 const f=feedbackFixture(),a=planV32Feedback({...f,allowTestReport:true});
 assert.deepEqual(a.pending,['rfc8259']);assert.equal(a.publicationAllowed,false);
 assert.throws(()=>planV32Feedback({...f,mapping:{...f.mapping,gapId:'unknown'},allowTestReport:true}),/feedback_candidate_not_mapped_to_gap/);
 assert.throws(()=>planV32Feedback({...f,mapping:{...f.mapping,candidateIds:['rfc8259','rfc1321']},allowTestReport:true}),/feedback_request_changed_or_budget_exceeded/);
 assert.throws(()=>planV32Feedback({...f,mapping:{...f.mapping,editorialApproval:false},allowTestReport:true}),/feedback_mapping_required/);
 const agenda=structuredClone(f.agenda);agenda.rows[0].state='proposed';
 assert.throws(()=>planV32Feedback({...f,agenda,allowTestReport:true}),/feedback_research_not_current_or_approved/);
});
test('feedback rechecks permission and never starts a wave without explicit opt-in',async()=>{
 const f=feedbackFixture();let calls=0,reads=0;
 const args={readInputs:async()=>f,continueTargeted:async()=>{calls++;},allowTestReport:true,maxRequests:1};
 await assert.rejects(()=>runV32Feedback(args),/feedback_configuration_or_opt_in_required/);
 await assert.rejects(()=>runV32Feedback({...args,publicAcquisitionOptIn:true,readInputs:async()=>++reads===1?f:{...f,approvals:{...f.approvals,entries:[]}}}),/feedback_research_not_current_or_approved/);
 assert.equal(calls,0);
});
test('feedback detects revoked source after a wave without claiming evidence acceptance',async()=>{
 const f=feedbackFixture();let calls=0;
 await assert.rejects(()=>runV32Feedback({readInputs:async()=>f,continueTargeted:async args=>{calls++;assert.deepEqual(args.candidateIds,['rfc8259']);f.approvals.entries=[];},allowTestReport:true,maxRequests:3,publicAcquisitionOptIn:true}),/feedback_research_not_current_or_approved/);
 assert.equal(calls,1);
});


import {suggestV32Matches} from '../experiments/insight-reasoning/generator-v32-matching.mjs';
function matchingFixture(question='Hvordan kan hashverdier, integritet og kanonisering undersøkes?'){
 const f=fixture();
 const candidates=f.report.jobs.map(j=>({id:j.id,url:'https://www.rfc-editor.org/rfc/'+j.id+'.txt',gapIds:['fixture-gap']}));
 const discovery=seal({version:22,mode:'bounded-reference-discovery',reviewPacketDigest:hash('packet'),gaps:[{id:'fixture-gap',question:'Investigate hash integrity and signatures'}],candidates,modelCalls:0,publicationAllowed:false,productionEnabled:false,writeEnabled:false},'discoveryDigest');
 const plan=seal({version:23,mode:'bounded-rfc-research-queue',reviewPacketDigest:discovery.reviewPacketDigest,sourceDiscoveryDigest:discovery.discoveryDigest,candidates:candidates.map((c,i)=>({...c,priority:i+1,signals:[{words:i===4?['hash','integrity','canonicalization']:['signature']}]})),publicationAllowed:false,productionEnabled:false},'planDigest');
 f.report.planDigest=plan.planDigest;f.report=reseal(f.report);f.approvals.planDigest=plan.planDigest;
 const mapped=mappedFeedback({...f,plan,candidateId:'rfc8259',question});
 return {...mapped,discovery,researchId:mapped.mapping.researchId,allowTestReport:true};
}
test('matching supports bounded Norwegian/English terms, excludes parent sources and emits only unapproved drafts',()=>{
 const f=matchingFixture(),r=suggestV32Matches(f);
 assert.equal(r.status,'matching_suggestions_ready');assert.equal(r.suggestions.length,1);
 assert.equal(r.suggestions[0].sourceId,'rfc8259');assert.deepEqual(r.suggestions[0].signals.referenceTerms,['canonicalization','hash','integrity']);
 assert.equal(r.suggestions[0].action,'consider_targeted_retrieval');assert.equal(r.suggestions[0].mappingDraft.editorialApproval,false);
 assert.equal(r.networkRequests,0);assert.equal(r.modelCalls,0);
 assert.throws(()=>planV32Feedback({...f,mapping:r.suggestions[0].mappingDraft,allowTestReport:false}),/v32_read_only_report_required/);
 assert.throws(()=>planV32Feedback({...f,mapping:r.suggestions[0].mappingDraft,allowTestReport:true}),/feedback_mapping_required/);
});
test('direct RFC reference can locate a retrieved candidate and reuse its existing material',()=>{
 const f=matchingFixture('Can RFC 6920 clarify the issue?'),r=suggestV32Matches(f);
 assert.equal(r.suggestions[0].sourceId,'rfc6920');assert.equal(r.suggestions[0].action,'review_existing_receipt');assert.equal(r.suggestions[0].signals.explicitRfcReference,true);
 assert.equal(r.semanticRelevance,'not_assessed');
});
test('no shared signals yields no candidate rather than a forced recommendation',()=>{
 const f=matchingFixture('How does photosynthesis regulate chlorophyll?'),r=suggestV32Matches(f);
 assert.equal(r.status,'matching_no_supported_candidate');assert.deepEqual(r.suggestions,[]);
});
test('matching fails closed on unapproved or changed source and discovery plan',()=>{
 const f=matchingFixture();
 assert.throws(()=>suggestV32Matches({...f,approvals:{...f.approvals,entries:[]}}),/matching_current_queued_research_required/);
 const discovery=structuredClone(f.discovery);discovery.gaps[0].question='Changed';
 assert.throws(()=>suggestV32Matches({...f,discovery}),/matching_plan_mismatch/);
 const agenda=structuredClone(f.agenda);agenda.rows[0].state='proposed';
 assert.throws(()=>suggestV32Matches({...f,agenda}),/matching_current_queued_research_required/);
});


import {planV32Priorities} from '../experiments/insight-reasoning/generator-v32-priorities.mjs';
function portfolioFixture(){
 const f=matchingFixture('Can RFC 8259 clarify canonicalization?');
 const add=(question,priority)=>{
  const x=mappedFeedback({...f,candidateId:'rfc8259',question});
  const row=x.agenda.rows[0];row.priority=priority;f.agenda.rows.push(row);return row.id;
 };
 const shared=add('Can RFC 8259 explain JSON?',3);
 const review=add('Can RFC 6920 clarify the issue?',2);
 const unrelated=add('How does photosynthesis regulate chlorophyll?',1);
 return {f,shared,review,unrelated};
}
test('portfolio deduplicates sources across research and uses separate review and acquisition budgets',()=>{
 const {f,shared,review,unrelated}=portfolioFixture(),before=JSON.stringify(f.agenda);
 const r=planV32Priorities({...f,reviewBudget:1,acquisitionBudget:1});
 assert.equal(r.queuedResearch,4);assert.equal(r.matchedResearch,3);
 assert.equal(r.reviews.length,1);assert.equal(r.reviews[0].sourceId,'rfc6920');assert.equal(r.reviews[0].links[0].researchId,review);
 assert.equal(r.acquisitions.length,1);assert.equal(r.acquisitions[0].sourceId,'rfc8259');assert.equal(r.acquisitions[0].linkedResearch,2);
 assert.ok(r.acquisitions[0].links.some(l=>l.researchId===shared));
 assert.deepEqual(r.unmatchedResearch,[unrelated]);assert.equal(r.coverage.totalLinked,3);assert.equal(r.coverage.weightedAdditionalCoverage,4);
 assert.equal(r.networkRequests,0);assert.equal(r.informationGain,'not_estimated');assert.equal(r.publicationAllowed,false);
 assert.equal(JSON.stringify(f.agenda),before);assert.ok(r.acquisitions[0].links.every(l=>l.mappingDraft.editorialApproval===false));
 assert.deepEqual(planV32Priorities({...f,reviewBudget:1,acquisitionBudget:1}),r);
});
test('zero budgets preserve unmatched and deferred research without granting permissions',()=>{
 const {f}=portfolioFixture(),r=planV32Priorities({...f,reviewBudget:0,acquisitionBudget:0});
 assert.equal(r.reviews.length,0);assert.equal(r.acquisitions.length,0);assert.equal(r.coverage.totalLinked,0);assert.equal(r.notSelectedResearch.length,3);
 assert.throws(()=>planV32Priorities({...f,acquisitionBudget:4}),/priority_budget_invalid/);
});
test('portfolio fails closed on altered plan even with empty agenda; revoked sources are not current',()=>{
 const {f}=portfolioFixture(),discovery=structuredClone(f.discovery);discovery.gaps[0].question='Changed';
 assert.throws(()=>planV32Priorities({...f,discovery,agenda:emptyResearchAgenda()}),/matching_plan_mismatch/);
 const r=planV32Priorities({...f,approvals:{...f.approvals,entries:[]}});
 assert.equal(r.queuedResearch,0);assert.deepEqual(r.acquisitions,[]);
});


import {planV32AdaptiveResearch} from '../experiments/insight-reasoning/generator-v32-adaptive.mjs';
function linkReview(f,sourceId,disposition='unrelated'){
 const item=f.report.items.find(i=>i.sourceId===sourceId&&i.excerpts.length);
 assert.ok(item);
 const row=f.agenda.rows[0],documents=snapshotFromV32({report:f.report,approvals:f.approvals,allowTestReport:true}).documents;
 const routed=prepareGeneratorRequest({...f.routing,agenda:f.agenda,documents,id:row.id,editorialApproval:true});
 assert.equal(routed.status,'ready_for_generator_review');
 return {schema:'aha_v32_link_review_v1',editorialAssessment:true,reviewerReference:'synthetic-editor',researchId:row.id,requestDigest:hash(routed.request),checkpointDigest:f.report.checkpointDigest,planDigest:f.report.planDigest,sourceId,sourceSha256:item.sourceSha256,itemDigest:item.itemDigest,excerptDigests:[item.excerpts[0].excerptDigest],disposition,reason:'Synthetic assessment only',limitation:'No independent review',reviewedAt:3};
}
test('adaptive plan moves to an alternative source when a previously selected link is reviewed',()=>{
 const f=matchingFixture('Can RFC 6920 and RFC 8259 clarify integrity?');
 const a=planV32AdaptiveResearch(f);
 assert.equal(a.portfolio.reviews[0].sourceId,'rfc6920');
 const review=linkReview(f,'rfc6920'),b=planV32AdaptiveResearch({...f,reviews:[review]});
 assert.equal(b.currentReviewedLinks,1);assert.equal(b.reviewCounts.unrelated,1);
 assert.equal(b.portfolio.reviews.length,0);assert.equal(b.portfolio.acquisitions[0].sourceId,'rfc8259');
 assert.equal(b.unresolvedResearch,1);assert.equal(b.editorialSynthesis.length,0);
 assert.equal(b.networkRequests,0);assert.equal(b.publicationAllowed,false);
 assert.equal(f.agenda.rows[0].state,'queued');
});
test('contradictory and qualifying observations schedule synthesis but never establish truth',()=>{
 const f=matchingFixture('Can RFC 6920 clarify the issue?'),review=linkReview(f,'rfc6920','contradicts');
 const r=planV32AdaptiveResearch({...f,reviews:[review]});
 assert.equal(r.editorialSynthesis[0].action,'reassess_hypothesis');assert.equal(r.editorialSynthesis[0].conclusion,'not_established');assert.equal(r.unresolvedResearch,1);
 const q=planV32AdaptiveResearch({...f,reviews:[{...review,disposition:'qualifies'}]});
 assert.equal(q.editorialSynthesis[0].action,'review_hypothesis_in_light_of_evidence');
});
test('stale assessment cannot suppress an active candidate or synthesize an obsolete hypothesis',()=>{
 const f=matchingFixture('Can RFC 6920 clarify the issue?'),review=linkReview(f,'rfc6920','supports');
 const r=planV32AdaptiveResearch({...f,reviews:[{...review,requestDigest:hash('obsolete')}]});
 assert.equal(r.staleReviewCount,1);assert.equal(r.currentReviewedLinks,0);assert.equal(r.editorialSynthesis.length,0);assert.equal(r.portfolio.reviews[0].sourceId,'rfc6920');
 const revoked=planV32AdaptiveResearch({...f,approvals:{...f.approvals,entries:[]},reviews:[review]});
 assert.equal(revoked.staleReviewCount,1);assert.equal(revoked.unresolvedResearch,0);assert.equal(revoked.currentReviewedLinks,0);
});
test('adaptive review requires explicit editorial declaration and exact source excerpts',()=>{
 const f=matchingFixture('Can RFC 6920 clarify the issue?'),review=linkReview(f,'rfc6920','supports');
 assert.throws(()=>planV32AdaptiveResearch({...f,reviews:[{...review,editorialAssessment:false}]}),/adaptive_review_invalid/);
 assert.throws(()=>planV32AdaptiveResearch({...f,reviews:[{...review,excerptDigests:[]}]}),/adaptive_review_excerpt_required/);
 assert.throws(()=>planV32AdaptiveResearch({...f,reviews:[review,review]}),/adaptive_duplicate_current_review/);
 const stale=planV32AdaptiveResearch({...f,reviews:[{...review,excerptDigests:[hash('other')]}]});assert.equal(stale.staleReviewCount,1);
});


import {emptyV32ReviewHistory,appendV32ReviewHistory,validateV32ReviewHistory,deriveV32ReviewHistory,runV32ReviewHistory} from '../experiments/insight-reasoning/generator-v32-review-history.mjs';
function historyFixture(){
 const context=matchingFixture('Can RFC 6920 and RFC 8259 clarify integrity?');
 const history=emptyV32ReviewHistory(context.report.checkpointDigest,context.report.planDigest);
 const review=linkReview(context,'rfc6920','supports');
 const decision={expectedHead:null,action:'assess',review,editorialApproval:true,editorReference:review.reviewerReference,reason:'Initial source assessment',now:4};
 return {context,history,decision};
}
test('review history retains revisions, exposes changed assessment, and withdraws without losing history',()=>{
 const {context,history,decision}=historyFixture();
 const a=appendV32ReviewHistory({context,history,...decision});
 const revised={...decision,expectedHead:a.entryId,review:{...decision.review,disposition:'contradicts',reason:'Counterevidence considered',reviewedAt:5},now:6,reason:'Reconsidered source'};
 const b=appendV32ReviewHistory({context,history:a.history,...revised});
 const v=deriveV32ReviewHistory({context,history:b.history});
 assert.equal(v.currentReviews,1);assert.equal(v.recordedRevisions,2);assert.equal(v.plan.editorialSynthesis[0].action,'reassess_hypothesis');
 assert.deepEqual(v.lineages[0].revisions.map(x=>x.disposition),['supports','contradicts']);
 const c=appendV32ReviewHistory({context,history:b.history,expectedHead:b.entryId,action:'withdraw',linkKey:b.linkKey,editorialApproval:true,editorReference:decision.editorReference,reason:'Review withdrawn',now:7});
 const w=deriveV32ReviewHistory({context,history:c.history});
 assert.equal(w.currentReviews,0);assert.equal(w.recordedRevisions,3);assert.equal(w.lineages[0].status,'withdrawn');
 assert.equal(w.plan.portfolio.reviews[0].sourceId,'rfc6920');assert.equal(w.plan.unresolvedResearch,1);
 assert.equal(w.publicationAllowed,false);assert.equal(history.entries.length,0);
});
test('history rejects stale head, tampered chain, duplicate review and unapproved decisions',()=>{
 const {context,history,decision}=historyFixture(),a=appendV32ReviewHistory({context,history,...decision});
 assert.throws(()=>appendV32ReviewHistory({context,history:a.history,...decision}),/review_history_head_changed/);
 assert.throws(()=>appendV32ReviewHistory({context,history:a.history,...decision,expectedHead:a.entryId}),/review_history_duplicate_assessment/);
 assert.throws(()=>appendV32ReviewHistory({context,history,...decision,editorialApproval:false}),/review_history_decision_required/);
 const corrupt=structuredClone(a.history);corrupt.entries[0].review.disposition='contradicts';
 assert.throws(()=>validateV32ReviewHistory(corrupt),/review_history_chain_mismatch/);
 assert.throws(()=>appendV32ReviewHistory({context,history,...decision,review:{...decision.review,requestDigest:hash('old')}}),/review_history_assessment_not_current/);
});
test('revocation suppresses prior reasons and decisions without rewriting the archive',()=>{
 const {context,history,decision}=historyFixture(),a=appendV32ReviewHistory({context,history,...decision});
 const revoked={...context,approvals:{...context.approvals,entries:[]}};
 const v=deriveV32ReviewHistory({context:revoked,history:a.history});
 assert.equal(v.recordedRevisions,1);assert.equal(v.currentReviews,0);assert.equal(v.withheldLineages,1);assert.deepEqual(v.lineages,[]);
 assert.ok(!JSON.stringify(v).includes(decision.reason));assert.equal(a.history.entries.length,1);
});
test('persistent review history survives reopen and refuses changed inputs and parallel locks',async t=>{
 const {mkdtemp,rm,readFile,writeFile}=await import('node:fs/promises');const {tmpdir}=await import('node:os');const {join}=await import('node:path');
 const directory=await mkdtemp(join(tmpdir(),'aha-v32-reviews-'));t.after(()=>rm(directory,{recursive:true,force:true}));
 const {context,decision}=historyFixture(),readCurrent=async()=>context;
 const a=await runV32ReviewHistory({directory,readCurrent,decision});assert.equal(a.status,'review_history_committed');
 const v=await runV32ReviewHistory({directory,readCurrent});assert.equal(v.head,a.entryId);assert.equal(v.currentReviews,1);
 const lane=join(directory,'generator-v32-reviews',context.report.checkpointDigest),file=join(lane,'review-history.json'),before=await readFile(file,'utf8');
 const revised={...decision,expectedHead:a.entryId,review:{...decision.review,disposition:'qualifies',reviewedAt:5},now:6};
 let n=0;
 await assert.rejects(()=>runV32ReviewHistory({directory,decision:revised,readCurrent:async()=>++n===1?context:{...context,approvals:{...context.approvals,entries:[]}}}),/review_history_assessment_not_current/);
 assert.equal(await readFile(file,'utf8'),before);
 await writeFile(join(lane,'review-history.lock'),'reserved');
 await assert.rejects(()=>runV32ReviewHistory({directory,readCurrent}),/EEXIST/);
 assert.equal(await readFile(file,'utf8'),before);
});


import {deriveV32LivingResearch,readV32LivingResearch} from '../experiments/insight-reasoning/generator-v32-living-research.mjs';
import {loadOfflineCognitiveApis} from '../experiments/insight-reasoning/run-cognitive-cycle.mjs';
import {emptyLiving,followConcept} from '../experiments/insight-reasoning/living-collections.mjs';
function livingBindings(context){
 const documents=snapshotFromV32(context).documents;
 const subscriptions=followConcept({state:emptyLiving(),concept_key:'integrity',now:1});
 const conceptBindings=documents.slice(0,2).map(d=>({schema:'aha_v32_concept_binding_v1',editorialApproval:true,recordId:d.id,revision:d.revision,url:d.url,concept:'integrity'}));
 return {subscriptions,conceptBindings};
}
test('living views reuse actual projection engine without promoting research into insights',async()=>{
 const {context,history,decision}=historyFixture(),{apis}=await loadOfflineCognitiveApis();
 const a=appendV32ReviewHistory({context,history,...decision});
 const args={context,history:a.history,...livingBindings(context),apis},before=JSON.stringify(context);
 const r=deriveV32LivingResearch(args),c=r.collections[0];
 assert.equal(c.status,'current');assert.equal(c.documents.length,2);assert.equal(c.insights.length,0);assert.equal(c.path,null);
 assert.equal(c.map.nodes.length,3);assert.equal(c.research.questions.length,1);
 assert.equal(c.research.questions[0].membership,'all_parent_sources');assert.equal(c.research.questions[0].truthStatus,'not_established');
 assert.equal(c.research.researchTrail[0].disposition,'supports');
 assert.equal(c.research.network.nodes.length,2);assert.equal(c.research.network.edges.length,3);
 assert.ok(c.research.network.edges.every(e=>c.research.network.nodes.some(n=>n.id===e.from)&&[...c.map.nodes,...c.research.network.nodes].some(n=>n.id===e.to)));
 assert.equal(r.policy.canonicalWrite,false);assert.equal(JSON.stringify(context),before);
 assert.ok(!JSON.stringify(r).includes(decision.review.reviewerReference));
});
test('living research distinguishes partial memberships and does not infer concept labels',async()=>{
 const {context,history}=historyFixture(),{apis}=await loadOfflineCognitiveApis(),bindings=livingBindings(context);
 const partial=deriveV32LivingResearch({context,history,...bindings,conceptBindings:bindings.conceptBindings.slice(0,1),apis});
 assert.equal(partial.collections[0].research.questions[0].membership,'partial_parent_sources');
 const empty=deriveV32LivingResearch({context,history,...bindings,conceptBindings:[],apis});
 assert.equal(empty.collections[0].status,'no_current_members');assert.deepEqual(empty.collections[0].research.questions,[]);
 assert.throws(()=>deriveV32LivingResearch({context,history,...bindings,conceptBindings:[{...bindings.conceptBindings[0],editorialApproval:false}],apis}),/living_research_binding_invalid/);
});
test('revocation removes research overlays and stale memberships without deleting history',async()=>{
 const {context,history,decision}=historyFixture(),{apis}=await loadOfflineCognitiveApis(),bindings=livingBindings(context);
 const a=appendV32ReviewHistory({context,history,...decision});
 const revoked={...context,approvals:{...context.approvals,entries:[]}};
 const r=deriveV32LivingResearch({context:revoked,history:a.history,...bindings,apis});
 assert.equal(r.staleBindings,2);assert.equal(r.withheldLineages,1);assert.equal(r.collections[0].documents.length,0);
 assert.deepEqual(r.collections[0].research.questions,[]);assert.deepEqual(r.collections[0].research.network.nodes,[]);
 assert.equal(a.history.entries.length,1);
});
test('persistent living reader refuses changing context and uses current history only',async t=>{
 const {mkdtemp,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path');
 const directory=await mkdtemp(join(tmpdir(),'aha-living-research-'));t.after(()=>rm(directory,{recursive:true,force:true}));
 const {context,decision}=historyFixture(),bindings=livingBindings(context),readCurrent=async()=>context;
 const saved=await runV32ReviewHistory({directory,readCurrent,decision});
 const view=await readV32LivingResearch({directory,readCurrent,...bindings});
 assert.equal(view.historyHead,saved.entryId);assert.equal(view.collections[0].research.researchTrail.length,1);
 let n=0;
 await assert.rejects(()=>readV32LivingResearch({directory,...bindings,readCurrent:async()=>++n===1?context:{...context,approvals:{...context.approvals,entries:[]}}}),/living_research_context_changed/);
});


import {exportV32ResearchSnapshot} from '../experiments/insight-reasoning/generator-v32-research-export.mjs';
import {validateResearchSnapshot} from '../js/ahaResearchSnapshotContract.mjs';
test('explicit research export uses the durable view and strips private archive fields',async t=>{
 const {mkdtemp,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path');
 const directory=await mkdtemp(join(tmpdir(),'aha-research-export-'));t.after(()=>rm(directory,{recursive:true,force:true}));
 const {context,decision}=historyFixture(),bindings=livingBindings(context),readCurrent=async()=>context;
 await runV32ReviewHistory({directory,readCurrent,decision});
 const args={directory,readCurrent,...bindings,now:5};
 await assert.rejects(()=>exportV32ResearchSnapshot(args),/explicit_research_export_approval_required/);
 const snapshot=await exportV32ResearchSnapshot({...args,exportApproved:true});
 assert.equal(snapshot.live,false);assert.equal(snapshot.exportedAt,5);assert.equal(snapshot.collections[0].questions[0].trail[0].disposition,'supports');
 assert.deepEqual(validateResearchSnapshot(snapshot),snapshot);
 const raw=JSON.stringify(snapshot);
 for(const text of [decision.review.reviewerReference,decision.reason,decision.review.reason,decision.review.limitation,'requestDigest','sourceSha256','excerptDigests','hypothesis_to_test'])assert.ok(!raw.includes(text));
 const revoked=await exportV32ResearchSnapshot({...args,readCurrent:async()=>({...context,approvals:{...context.approvals,entries:[]}}),exportApproved:true});
 assert.deepEqual(revoked.collections[0].questions,[]);
 assert.deepEqual(revoked.collections[0].documents,[]);
 const {writeOwnerResearchSnapshot}=await import('../experiments/insight-reasoning/generator-v32-owner-delivery.mjs');
 const {readFile,stat}=await import('node:fs/promises');
 const file=join(directory,'owner-snapshot.json'),ownerId='11111111-1111-4111-8111-111111111111';
 await assert.rejects(()=>writeOwnerResearchSnapshot({...args,file,ownerId}),/owner_delivery_approval_required/);
 const delivered=await writeOwnerResearchSnapshot({...args,file,ownerId,deliveryApproved:true});
 assert.equal(delivered.status,'private_owner_snapshot_written');
 assert.deepEqual(JSON.parse(await readFile(file,'utf8')),{schema:'aha_owner_research_snapshot_v1',ownerId,snapshot});
 assert.equal((await stat(file)).mode&0o077,0);
 const altered=structuredClone(snapshot);altered.collections[0].documents[0].url='javascript:alert(1)';
 assert.throws(()=>validateResearchSnapshot(altered),/invalid_research_snapshot/);
});


import {readV32ReasoningReviewContext} from '../experiments/insight-reasoning/generator-v32-reasoning-context.mjs';
import {delegateToHostedAha,delegateCognitiveResearch} from '../experiments/insight-reasoning/cognitive-cycle.mjs';
import {emptyWorkRegister} from '../experiments/insight-reasoning/tankekraft-work-register.mjs';
async function reasoningReviewFixture(t){
 const {mkdtemp,rm}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path');
 const directory=await mkdtemp(join(tmpdir(),'aha-v38-reasoning-'));t.after(()=>rm(directory,{recursive:true,force:true}));
 const {context:f}=historyFixture();
 const parentDocs=snapshotFromV32(f).documents.slice(0,2);
 const refs=parentDocs.map(({id,revision,url})=>({id,revision,url})).sort((a,b)=>a.id.localeCompare(b.id));
 const task_id=JSON.stringify(['association_v1',...refs.map(r=>[r.id,r.revision,r.url])]);
 f.agenda.rows[0].parent_task_id=task_id;
 const review=linkReview(f,'rfc6920','contradicts');
 const item=f.report.items.find(i=>i.itemDigest===review.itemDigest);
 const approval={sourceId:item.sourceId,sourceSha256:item.sourceSha256,itemDigest:item.itemDigest,excerptDigests:review.excerptDigests};
 const decision={expectedHead:null,action:'assess',review,editorialApproval:true,editorReference:review.reviewerReference,reason:'Private synthetic review rationale',now:4};
 const saved=await runV32ReviewHistory({directory,readCurrent:async()=>f,decision});
 const approved={...f,approvals:{...f.approvals,entries:[...f.approvals.entries,approval]}};
 const state=emptyWorkRegister();state.associations.rows.push({id:task_id,refs,state:'curating',score:0.8,created_at:1,updated_at:2});
 const opened_sources=refs.map((r,i)=>{const d=parentDocs.find(x=>x.id===r.id);return {id:i?'B':'A',record_id:d.id,revision:d.revision,url:d.url,text:d.text};});
 const scope={population:'synthetic documents',setting:'test fixture',outcome:'integrity description',period:'fixture revision',condition:'supplied excerpts only'};
 const curation=opened_sources.map(s=>({source_id:s.id,confirmed:true,statement:s.text,reason:'Synthetic exact excerpt',strength:'observation',quote:s.text,scope}));
 const context={state,task_id,documents:parentDocs,opened_sources,question:'What do these documents suggest about integrity?',curation,agenda:f.agenda,generatorReview:approved};
 const proposal={stance:'hypothesis',basis_ids:['premise_1','premise_2'],claim:'Integrity may depend on the context.',bridge:'The two synthetic excerpts discuss integrity.',limitation:'No independent confirmation.',alternative:'The contexts may differ.',next_check:'Compare the contexts.'};
 return {directory,context,f,approved,saved,decision,proposal};
}
test('reasoning review context requires exact approved excerpts, current question and parent source pair',async t=>{
 const {directory,context,f,decision}=await reasoningReviewFixture(t);
 const args={directory,context,allowTestReviewContext:true};
 const r=await readV32ReasoningReviewContext(args);
 assert.equal(r.context.review_summaries.length,1);assert.equal(r.context.review_summaries[0].editorial_review_counts.contradicts,1);
 assert.equal(r.context.review_summaries[0].action,'reconsider_hypothesis');
 assert.ok(!JSON.stringify(r.context).includes(decision.reason));assert.ok(!JSON.stringify(r.context).includes(decision.review.reviewerReference));
 const noApproval=await readV32ReasoningReviewContext({...args,context:{...context,generatorReview:f}});
 assert.deepEqual(noApproval.context.review_summaries,[]);
 const unrelated=await readV32ReasoningReviewContext({...args,context:{...context,task_id:'another'}});
 assert.deepEqual(unrelated.context.review_summaries,[]);
 await assert.rejects(()=>readV32ReasoningReviewContext({...args,allowTestReviewContext:false}),/v32_read_only_report_required/);
 await assert.rejects(()=>readV32ReasoningReviewContext({...args,context:{...context,opened_sources:context.opened_sources.map((s,i)=>i?{...s,text:s.text+' changed'}:s)}}),/current_review_context_required/);
});
test('existing hosted adapter uses review counts only with explicit separate opt-in and rejects review changes',async t=>{
 const {directory,context,f,proposal,decision,saved}=await reasoningReviewFixture(t);
 let requests=0,current=context;
 const args={readCurrent:async()=>current,publicResearchOptIn:true,researchMemoryOptIn:true,reviewHistoryOptIn:true,reviewHistoryDirectory:directory,allowTestReviewContext:true,now:5};
 assert.equal((await delegateToHostedAha({...args})).reason,'test_review_context_requires_injected_transport');
 const response=()=>({ok:true,status:200,json:async()=>({ok:true,model:'gpt-4.1-mini-2025-04-14',reply:JSON.stringify(proposal)})});
 const out=await delegateToHostedAha({...args,fetcher:async(url,opts)=>{
  requests++;const body=JSON.parse(opts.body);assert.match(body.message,/source_review_context/);assert.match(body.message,/"contradicts":1/);assert.match(body.message,/reconsider_hypothesis/);
  assert.ok(!body.message.includes(decision.reason));assert.ok(!body.message.includes(decision.review.reviewerReference));return response();
 }});
 assert.equal(out.status,'research_review_pending',JSON.stringify(out));assert.equal(out.delegations,1);assert.equal(requests,1);assert.equal(out.canonical_write,false);
 const denied=await delegateCognitiveResearch({...args,researchMemoryOptIn:false,delegate:async()=>assert.fail('must not delegate')});
 assert.equal(denied.reason,'explicit_review_memory_opt_in_required');
 const invented=await delegateCognitiveResearch({...args,delegate:async()=>({...proposal,basis_ids:['source_review_context']})});assert.equal(invented.reason,'unavailable_basis');
 const stale=await delegateToHostedAha({...args,fetcher:async()=>{
  requests++;await runV32ReviewHistory({directory,readCurrent:async()=>f,decision:{expectedHead:saved.entryId,action:'withdraw',linkKey:saved.linkKey,editorialApproval:true,editorReference:decision.editorReference,reason:'Synthetic withdrawal',now:6}});return response();
 }});
 assert.equal(stale.reason,'context_changed_during_reasoning');assert.equal(stale.delegations,1);assert.equal(requests,2);
});


import {selectApprovedWork,validateWorkControl} from '../experiments/insight-reasoning/work-control.mjs';
test('work control prioritizes only valid editorial mappings and deduplicates pending sources',()=>{
 const f=matchingFixture(),policy={schema:'aha_work_control_v1',acquisitionMode:'approved_targeted_only',mappings:[f.mapping,f.mapping]};
 const a=selectApprovedWork({...f,policy});
 assert.equal(a.currentMappings,2);assert.equal(a.pendingSources,1);assert.equal(a.selected.sourceId,'rfc8259');
 assert.deepEqual(selectApprovedWork({...f,policy}),a);
 const revoked=selectApprovedWork({...f,policy,approvals:{...f.approvals,entries:[]}});
 assert.equal(revoked.staleMappings,2);assert.equal(revoked.selected,null);
 assert.throws(()=>selectApprovedWork({...f,policy:{...policy,mappings:[{...f.mapping,requestDigest:hash('changed')}]}}),/feedback_request_changed_or_budget_exceeded/);
 assert.throws(()=>validateWorkControl({...policy,mappings:[{...f.mapping,editorialApproval:false}]}),/work_control_invalid/);
 assert.throws(()=>validateWorkControl({...policy,acquisitionMode:'ordinary'}),/work_control_invalid/);
});


test('cross-topic research network uses exact shared memberships and does not turn review history into evidence links',async()=>{
 const {projectResearchNetwork,researchNeighbors}=await import('../js/ahaResearchSnapshotFocus.mjs');
 const d=n=>({id:'kg-v32:rfc'+n,title:'RFC '+n,url:'https://www.rfc-editor.org/rfc/rfc'+n+'.txt'});
 const q={id:'a'.repeat(64),question:'What is the integrity requirement?',state:'queued',membership:'partial_parent_sources',memberSourceIds:[d(1321).id],trail:[{id:'b'.repeat(64),sourceId:'rfc6920',at:1,action:'assess',disposition:'contradicts',assessmentStatus:'current'}]};
 const snapshot=validateResearchSnapshot({schema:'aha_research_view_export_v1',exportedAt:2,live:false,publicationAllowed:false,collections:[
  {concept:'integrity',documents:[d(1321)],questions:[q]},
  {concept:'hash',documents:[d(1321),d(8259)],questions:[]},
  {concept:'standards',documents:[d(8259)],questions:[{...q,memberSourceIds:[d(8259).id]}]},
  {concept:'review source',documents:[d(6920)],questions:[]},
  {concept:'different wording',documents:[d(8785)],questions:[{...q,question:'Different research question?',memberSourceIds:[d(8785).id]}]}
 ]});
 const before=JSON.stringify(snapshot),network=projectResearchNetwork(snapshot.collections);
 assert.equal(network.relation,'shared_snapshot_membership_only');
 assert.equal(network.topics.length,5);assert.equal(network.edges.length,3);
 const neighbors=researchNeighbors(network,0);assert.deepEqual(neighbors.map(n=>n.index),[1,2]);
 assert.deepEqual(neighbors[0].sources.map(s=>s.id),[d(1321).id]);assert.equal(neighbors[0].questions.length,0);
 assert.equal(neighbors[1].sources.length,0);assert.deepEqual(neighbors[1].questions.map(x=>x.id),[q.id]);
 assert.deepEqual(researchNeighbors(network,3),[]);assert.deepEqual(researchNeighbors(network,4),[]);
 assert.deepEqual(projectResearchNetwork(snapshot.collections),network);assert.equal(JSON.stringify(snapshot),before);
});


test('snapshot comparison distinguishes membership change, absence and lineage status without leaking old topic text',async()=>{
 const {compareResearchSnapshots}=await import('../js/ahaResearchSnapshotRevisions.mjs');
 const d=n=>({id:'kg-v32:rfc'+n,title:'RFC '+n,url:'https://www.rfc-editor.org/rfc/rfc'+n+'.txt'});
 const event={id:'b'.repeat(64),sourceId:'rfc6920',at:1,action:'assess',disposition:'contradicts',assessmentStatus:'current'};
 const q={id:'a'.repeat(64),question:'What is the integrity requirement?',state:'queued',membership:'partial_parent_sources',memberSourceIds:[d(1321).id],trail:[event]};
 const previous={schema:'aha_research_view_export_v1',exportedAt:2,live:false,publicationAllowed:false,collections:[
  {concept:'integrity',documents:[d(1321)],questions:[q]},
  {concept:'hash',documents:[d(1321),d(8259)],questions:[q]},
  {concept:'old private theme',documents:[d(8259)],questions:[]}
 ]};
 const current=JSON.parse(JSON.stringify(previous));current.exportedAt=3;
 current.collections.pop();
 current.collections[0].questions[0].state='review';
 current.collections[0].questions[0].trail=[{...event,id:'c'.repeat(64),assessmentStatus:'withdrawn'},{id:'d'.repeat(64),sourceId:'rfc6920',at:3,action:'withdraw',disposition:null,assessmentStatus:'withdrawn'}];
 current.collections.push({concept:'new topic',documents:[d(1321)],questions:[]});
 const oldRaw=JSON.stringify(previous),newRaw=JSON.stringify(current);
 const x=compareResearchSnapshots(previous,current);
 assert.deepEqual(x.topics,{added:1,absent:1,current:3});
 assert.deepEqual(x.connections,{added:2,absent:1,changed:1,current:3});
 assert.equal(x.totals.questionStateChanges,1);assert.equal(x.totals.reviewEventsAdded,1);assert.equal(x.totals.reviewStatusChanges,1);assert.equal(x.totals.reviewEventsAbsent,0);
 assert.equal(x.totals.sourceMembershipsAdded,1);assert.equal(x.totals.sourceMembershipsAbsent,1);
 assert.equal(x.scopeComparable,'not_established');assert.equal(x.publicationAllowed,false);
 assert.ok(!JSON.stringify(x).includes('old private theme'));
 assert.equal(JSON.stringify(previous),oldRaw);assert.equal(JSON.stringify(current),newRaw);
 assert.deepEqual(compareResearchSnapshots(previous,current),x);
 assert.throws(()=>compareResearchSnapshots(current,previous),/research_comparison_requires_older_snapshot/);
 assert.throws(()=>compareResearchSnapshots(previous,{...current,live:true}),/invalid_research_snapshot/);
});


test('private network history replaces identity baseline, retains bounded aggregates and rejects invalid replay',async t=>{
 const {recordResearchNetworkHistory}=await import('../experiments/insight-reasoning/network-history.mjs');
 const {mkdtemp,rm,readFile,stat,writeFile}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path');
 const directory=await mkdtemp(join(tmpdir(),'aha-network-history-'));t.after(()=>rm(directory,{recursive:true,force:true}));
 const d={id:'kg-v32:rfc1321',title:'RFC 1321',url:'https://www.rfc-editor.org/rfc/rfc1321.txt'};
 const event={id:'b'.repeat(64),sourceId:'rfc6920',at:1,action:'assess',disposition:'contradicts',assessmentStatus:'current'};
 const q={id:'a'.repeat(64),question:'Synthetic private question marker',state:'queued',membership:'all_parent_sources',memberSourceIds:[d.id],trail:[event]};
 const first={schema:'aha_research_view_export_v1',exportedAt:2,live:false,publicationAllowed:false,collections:[{concept:'synthetic sensitive theme marker',documents:[d],questions:[q]},{concept:'another theme',documents:[d],questions:[]}]};
 const args={directory,snapshot:first,checkpointDigest:hash('checkpoint'),mode:'injected-test',recordingApproved:true,readCurrent:async()=>{}};
 await assert.rejects(()=>recordResearchNetworkHistory({...args,recordingApproved:false}),/network_history_invalid/);
 const a=await recordResearchNetworkHistory(args);assert.equal(a.observations[0].counts.edges,1);assert.equal(a.observations[0].baselineReset,true);
 assert.deepEqual(await recordResearchNetworkHistory(args),a);
 const current=structuredClone(first);current.exportedAt=3;current.collections.pop();current.collections[0].questions[0].trail[0].id='c'.repeat(64);current.collections[0].questions[0].trail[0].assessmentStatus='withdrawn';
 const b=await recordResearchNetworkHistory({...args,snapshot:current});const last=b.observations.at(-1);
 assert.equal(last.changes.edges.absent,1);assert.equal(last.changes.sources.absent,1);assert.deepEqual(last.changes.reviewEvents,{added:0,absent:0});assert.deepEqual(last.changes.reviewStates,{added:1,absent:1});
 const file=join(directory,'network-history','history.json'),keyFile=join(directory,'network-history','history.key');
 const raw=await readFile(file,'utf8');
 for(const s of [q.question,first.collections[0].concept,d.url,d.id,event.sourceId,event.id])assert.ok(!raw.includes(s));
 assert.equal((await stat(file)).mode&0o077,0);assert.equal((await stat(keyFile)).size,32);
 await assert.rejects(()=>recordResearchNetworkHistory({...args,snapshot:{...current,exportedAt:4},readCurrent:async()=>{throw Error('revoked');}}),/revoked/);
 assert.equal(await readFile(file,'utf8'),raw);
 await assert.rejects(()=>recordResearchNetworkHistory(args),/network_history_invalid/);
 await assert.rejects(()=>recordResearchNetworkHistory({...args,snapshot:{...current,exportedAt:4},mode:'public-read-only-continuation'}),/network_history_invalid/);
 const reset=await recordResearchNetworkHistory({...args,snapshot:{...current,exportedAt:4},checkpointDigest:hash('new checkpoint')});assert.equal(reset.observations.at(-1).baselineReset,true);assert.equal(reset.observations.at(-1).changes,null);
 let retained;
 for(let at=5;at<=68;at++)retained=await recordResearchNetworkHistory({...args,snapshot:{...current,exportedAt:at},checkpointDigest:hash('new checkpoint')});
 assert.equal(retained.observations.length,64);assert.equal(retained.observations[0].at,5);assert.equal(retained.observations.at(-1).at,68);
 const broken=JSON.parse(await readFile(file,'utf8'));broken.observations[0].counts.topics=0;await writeFile(file,JSON.stringify(broken));
 await assert.rejects(()=>recordResearchNetworkHistory({...args,snapshot:{...current,exportedAt:69},checkpointDigest:hash('new checkpoint')}),/network_history_invalid/);
});
