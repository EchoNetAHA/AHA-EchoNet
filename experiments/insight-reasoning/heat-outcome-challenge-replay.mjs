// Replay the verified public heat case and route the actual missing-outcome
// evidence into the existing agenda. No source or model request is executed.
import {readFile,writeFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {prepareFollowupComparison} from "./hosted-heat-followup.mjs";
import {emptyResearchAgenda,enqueueOutcomeResearch,changeResearch} from "./research-agenda.mjs";
import {prepareGeneratorRequest} from "./generator-research-handoff.mjs";
import {assessOutcomeChallenge} from "./outcome-challenge.mjs";
const [catalogFile,out,root]=process.argv.slice(2);
if(!catalogFile||!out||!root)throw Error("usage: heat-outcome-research-replay.mjs catalog.json output.json registry-root");
const read=async p=>JSON.parse(await readFile(p,"utf8")),require=createRequire(import.meta.url);
const baseline=await read(new URL("./results/hosted-tankekraft-heat.json",import.meta.url));
const {report}=await read(new URL("./results/hosted-heat-followup.json",import.meta.url));
const extended=await read(catalogFile);
const {input}=await prepareFollowupComparison(extended,baseline);
const {context}=await prepareHeatCase();
const archive=input.sources[2];
const revision=extended.evidence[0].source_revision;
const documents=[...context.documents,{id:"epa-archive-reviewed-excerpts",revision,url:archive.url,text:archive.text,approved_for_local_analysis:true,public_research_approved:true}];
const sourceBindings=[...context.opened_sources.map(s=>({source_id:s.id,record_id:s.record_id,revision:s.revision})),{source_id:archive.id,record_id:"epa-archive-reviewed-excerpts",revision}];
const proposal=report.updated;
const review={claim:proposal.claim,kind:"causal_effect",reason:"Same-assistant editorial replay: recommendations do not establish a measured combined health effect.",reviewer:"same-assistant-editorial-development-review",scope:{population:"older adults",setting:"urban heat adaptation",outcome:"heat-related health outcomes",period:"heat waves",condition:"combined vegetation-based cooling and community cooling centers"},outcome_bindings:[]};
const args={agenda:emptyResearchAgenda(),documents,input,proposal,review,sourceBindings,parent_task_id:context.task_id,editorialApproval:true,now:1,priority:2};
const initial=enqueueOutcomeResearch(args);
if(initial.status!=="registered"||initial.registered!==3)throw Error("initial_research_failed");
// Review all supplied excerpts, not the full external corpus. None directly
// addresses the combined intervention\u0027s measured health outcomes.
const challengeReview={claim:proposal.claim,reviewer:"same-assistant-editorial-development-review",assessments:[
 {source_id:"A",relation:"not_addressed",reason:"The excerpt describes physical cooling, not combined health outcomes.",scope:review.scope,strength:null,quotes:[]},
 {source_id:"B",relation:"not_addressed",reason:"The excerpt describes vulnerability, not intervention effects.",scope:review.scope,strength:null,quotes:[]},
 {source_id:"C",relation:"not_addressed",reason:"The two excerpts recommend interventions, not measured combined health outcomes.",scope:review.scope,strength:null,quotes:[]}
]};
const challengeArgs={...args,agenda:initial.agenda,challengeReview,now:2};
const result=enqueueOutcomeResearch(challengeArgs);
const assessment=assessOutcomeChallenge(challengeArgs);
if(assessment.disposition!=="direct_outcome_evidence_not_established"||assessment.matrix.some(x=>x.status!=="not_addressed"))throw Error("unexpected_challenge_review");
if(result.status!=="registered"||result.registered!==2)throw Error("outcome_research_admission_failed");
const dedup=enqueueOutcomeResearch({...challengeArgs,agenda:result.agenda,now:3});
if(dedup.status!=="already_registered")throw Error("research_replay_duplicate");
const registry=await read(resolve(root,"data/kunnskapsgenerator/registry.v1.json")),{validateRegistry}=require(resolve(root,"scripts/knowledge-generator-registry.cjs"));
const previews=[];
for(const id of result.ids){
 // Simulate an explicit owner queue decision on an isolated copy only.
 // The durable replay artifact preserves the original proposed state.
 const q=changeResearch({agenda:result.agenda,documents,id,to:"queued",now:3});
 const req=prepareGeneratorRequest({agenda:q.agenda,documents,id,registry,validateRegistry,targets:[{surface_id:"innsiktsmotor",product:"premisser"}],editorialApproval:true,sourceBudget:4});
 if(req.status!=="ready_for_generator_review"||req.request.source_refs.length!==3||!req.request.evidence_requirement)throw Error("outcome_generator_preview_failed");
 previews.push(req.request);
}
const output={schema:"aha_heat_outcome_challenge_replay_v1",parent_run:49255842234,agenda:result.agenda,plan:result.plan,assessment,simulated_handoff_previews:previews,policy:{actual_queue_approval:false,independent_review:"not_performed",model_calls:0,source_requests:0,canonical_write:false}};
await writeFile(out,JSON.stringify(output,null,2)+"\n");
console.log("AHA_OUTCOME_CHALLENGE "+JSON.stringify({proposed:result.registered,combined_agenda:result.agenda.rows.length,disposition:assessment.disposition,reviewed_sources:assessment.matrix.length,actual_counterevidence:assessment.counts.curated_counterevidence,duplicate_replay:dedup.registered,source_revisions:3,simulated_handoffs:previews.length,requirements:result.plan.tasks.map(t=>t.requirement),model_calls:0,source_requests:0}));
