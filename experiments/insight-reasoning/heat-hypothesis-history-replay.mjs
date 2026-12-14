// Replay actual T01 history using the frozen baseline, expanded model reply,
// and V22 editorial alternative. No provider requests or canonical writes.
import {readFile,writeFile} from "node:fs/promises";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {prepareFollowupComparison} from "./hosted-heat-followup.mjs";
import {emptyHypothesisHistory,appendHypothesisRevision,validateHypothesisHistory} from "./hypothesis-history.mjs";
const [catalogFile,reviewFile,out]=process.argv.slice(2);
if(!catalogFile||!reviewFile||!out)throw Error("usage: heat-hypothesis-history-replay.mjs catalog.json outcome.json output.json");
const read=async p=>JSON.parse(await readFile(p,"utf8"));
const baseline=await read(new URL("./results/hosted-tankekraft-heat.json",import.meta.url));
const {report}=await read(new URL("./results/hosted-heat-followup.json",import.meta.url));
const extended=await read(catalogFile),editorial=await read(reviewFile);
if(editorial.schema!=="aha_heat_outcome_editorial_replay_v1"||editorial.run_id!==49255842234)throw Error("editorial_revision_mismatch");
const {base,input,original}=await prepareFollowupComparison(extended,baseline);
const {context}=await prepareHeatCase();
const bindings=context.opened_sources.map(s=>({source_id:s.id,record_id:s.record_id,revision:s.revision}));
const common={editorialApproval:true,reviewer:"same-assistant-development-replay"};
const a=appendHypothesisRevision({...common,history:emptyHypothesisHistory("T01"),input:base,documents:context.documents,sourceBindings:bindings,action:"draft",proposal:original,reason:"Original archived model proposal; not a verified effect.",now:1});
const source=input.sources[2],revision=extended.evidence[0].source_revision;
const documents=[...context.documents,{id:"epa-archive-reviewed-excerpts",revision,url:source.url,text:source.text,approved_for_local_analysis:true,public_research_approved:true}];
const ctx={...common,input,documents,sourceBindings:[...bindings,{source_id:source.id,record_id:"epa-archive-reviewed-excerpts",revision}]};
const b=appendHypothesisRevision({...ctx,history:a.history,expectedHead:a.entry.id,action:"draft",proposal:report.updated,reason:"New archived model proposal using both added recommendations.",now:2});
const scope={population:"older adults",setting:"urban heat adaptation",outcome:"heat-related health outcomes",period:"heat waves",condition:"combined vegetation-based cooling and community cooling centers"};
const review={claim:report.updated.claim,kind:"causal_effect",reason:"The proposal asserts effective health protection; no direct measured combined outcome is supplied.",reviewer:common.reviewer,scope,outcome_bindings:[]};
const challengeReview={claim:report.updated.claim,reviewer:common.reviewer,assessments:[
 {source_id:"A",relation:"not_addressed",reason:"Physical cooling, not measured combined health outcomes.",scope,strength:null,quotes:[]},
 {source_id:"B",relation:"not_addressed",reason:"Vulnerability, not measured intervention effects.",scope,strength:null,quotes:[]},
 {source_id:"C",relation:"not_addressed",reason:"Recommendations, not measured combined health effects.",scope,strength:null,quotes:[]}
]};
const c=appendHypothesisRevision({...ctx,history:b.history,expectedHead:b.entry.id,action:"review",review,challengeReview,reason:"Outcome and counterevidence review: insufficient evidence is not refutation.",now:3});
const replacement=editorial.safer_editorial_draft;
const d=appendHypothesisRevision({...ctx,history:c.history,expectedHead:c.entry.id,action:"qualify",review,challengeReview,replacement,replacementReview:{...review,claim:replacement.claim,kind:"planning_proposal",reason:"Explicit editorial planning hypothesis, not an assertion of established effectiveness."},reason:"Replace the unsupported effectiveness assertion with a testable planning hypothesis; preserve the earlier wording.",now:4});
const history=validateHypothesisHistory(d.history);
if(c.entry.status!=="not_established"||d.entry.status!=="replacement_hypothesis"||history.entries.length!==4)throw Error("unexpected_history");
const result={schema:"aha_heat_hypothesis_history_replay_v1",baseline_run:49228040014,followup_run:49255842234,editorial_run:49256758522,history,policy:{canonical_write:false,model_calls:0,source_requests:0,independent_review:"not_performed"}};
await writeFile(out,JSON.stringify(result,null,2)+"\n");
console.log("AHA_HYPOTHESIS_HISTORY "+JSON.stringify({versions:history.entries.length,states:history.entries.map(e=>e.status),source_counts:history.entries.map(e=>e.source_refs.length),head:d.entry.id,model_calls:0,source_requests:0}));
