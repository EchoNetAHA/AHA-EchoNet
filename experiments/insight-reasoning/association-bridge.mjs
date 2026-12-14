// Research adapter for the existing AHA modules. One bounded local pass.
// Association is a discovery signal, never a truth or evidence score.
// The caller supplies an explicitly approved snapshot; no storage or network.
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const clone=x=>JSON.parse(JSON.stringify(x));
const MAX_DOCUMENTS=64,MAX_INSIGHTS=64,MAX_TASKS=24;
const policy=()=>({local_only:true,candidate_only:true,model_calls:0,automatic_write:false,canonical_write:false,lists_write:false,paths_write:false,mindmap_write:false,chamber_write:false,remote_write:false});
const allowed=d=>d?.approved_for_local_analysis===true&&d.deleted!==true&&!d.deleted_at&&!d.deletedAt&&d.archived!==true&&!["archived","rejected","deleted"].includes(d.status)&&d.private!==true&&d.private_psychology!==true&&d.sensitive!==true;
function validateDocuments(documents){
 if(!Array.isArray(documents)||documents.length>MAX_DOCUMENTS)throw Error("document_batch_budget");
 const seen=new Set(),accepted=[];
 for(const d of documents){
  if(!allowed(d))continue;
  if(!nonempty(d.id)||d.id.length>120||seen.has(d.id)||!nonempty(d.revision)||!nonempty(d.text)||d.text.length>8000||!nonempty(d.url))throw Error("invalid_approved_document");
  seen.add(d.id);
  accepted.push({id:d.id,revision:d.revision,url:d.url,text:d.text,title:typeof d.title==="string"?d.title.slice(0,200):"",concepts:Array.isArray(d.concepts)?d.concepts.filter(nonempty).slice(0,30):[],project:typeof d.project==="string"?d.project.slice(0,100):""});
 }
 return accepted.sort((a,b)=>a.id.localeCompare(b.id));
}
function verifyProjection(p,api){
 if(!p||p.schema!=="aha_semantic_projections_v2"||!["ready","ready_with_exclusions"].includes(p.status)||p.validation?.valid!==true||api.validate(p)?.valid!==true)return false;
 return ["production_gate_authority","automatic_projection_authority","canonical_write","persistent_write","remote_write","lists_write","paths_write","mindmap_write","chamber_write"].every(k=>p.policy?.[k]===false);
}
export function runAssociationPass({documents=[],insights=[],apis,threshold=0.22,limit=12,excludeTaskIds=[]}={}){
 if(!apis?.retrieval?.extractSemanticFeatures||!apis?.retrieval?.semanticSimilarity||!apis?.projection?.project||!apis?.projection?.validate)throw Error("missing_legacy_api");
 if(!Number.isFinite(threshold)||threshold<0||threshold>1||!Number.isInteger(limit)||limit<1||limit>MAX_TASKS)throw Error("invalid_discovery_budget");
 if(!Array.isArray(insights)||insights.length>MAX_INSIGHTS)throw Error("insight_batch_budget");
 if(!Array.isArray(excludeTaskIds)||excludeTaskIds.length>4096||excludeTaskIds.some(id=>!nonempty(id)))throw Error("invalid_exclusion_budget");
 const excluded=new Set(excludeTaskIds);
 const docs=validateDocuments(documents);
 const features=docs.map(d=>apis.retrieval.extractSemanticFeatures(d.text,d));
 const pairs=[];
 for(let i=0;i<docs.length;i++)for(let j=i+1;j<docs.length;j++){
  const a=docs[i],b=docs[j];
  if(a.url===b.url)continue; // distinct URLs are not proof of independence
  const similarity=apis.retrieval.semanticSimilarity(features[i],features[j]);
  if(!Number.isFinite(similarity?.score)||similarity.score<0||similarity.score>1)throw Error("invalid_similarity");
  if(similarity.score<threshold)continue;
  const refs=[a,b].map(d=>({id:d.id,revision:d.revision,url:d.url}));
  pairs.push({id:JSON.stringify(["association_v1",...refs.map(r=>[r.id,r.revision,r.url])]),type:"semantic_association",status:"needs_premise_curation",refs,similarity_score:similarity.score,reasons:Array.isArray(similarity.reasons)?similarity.reasons.filter(nonempty).slice(0,8):[],question:"Hvilken faglig sammenheng, forskjell eller motsetning kan undersøkes mellom disse kildene?",truth_status:"not_evaluated",independence_status:"not_evaluated"});
 }
 pairs.sort((a,b)=>b.similarity_score-a.similarity_score||a.id.localeCompare(b.id));
 const fresh=pairs.filter(p=>!excluded.has(p.id));
 // Only explicitly opted-in existing records reach the old projection engine;
 // its own existing quality gate still applies. Never inject provisional proposals.
 const projectionInput=insights.filter(allowed).filter(i=>i.research_proposal!==true&&i.status!=="proposal");
 const p=apis.projection.project({insights:clone(projectionInput)});
 const projectionReady=verifyProjection(p,apis.projection);
 return {schema:"aha_association_pass_v1",tasks:fresh.slice(0,limit),deferred_task_count:Math.max(0,fresh.length-limit),known_task_count:pairs.length-fresh.length,document_count:docs.length,projection_input_count:projectionInput.length,projection_status:projectionReady?p.status:"blocked",projection_exclusions:clone(p?.exclusions??[]),previews:projectionReady?clone({insights:p.projections.insights,lists:p.projections.lists,paths:p.projections.paths,mindmap:p.projections.mindmap,concepts:p.projections.concepts}):null,policy:policy()};
}
// A handoff is a local source packet, not a ready-to-send model request.
// A changed/deleted source invalidates the task; the caller must re-discover it.
export function prepareAssociationHandoff({task,documents}){
 if(task?.type!=="semantic_association"||task.status!=="needs_premise_curation"||!Array.isArray(task.refs)||task.refs.length!==2||!nonempty(task.question))return {status:"blocked",reason:"invalid_task"};
 const docs=validateDocuments(documents);
 const matched=task.refs.map(r=>docs.find(d=>d.id===r.id&&d.revision===r.revision&&d.url===r.url));
 if(matched.some(d=>!d)||matched[0].id===matched[1].id||matched[0].url===matched[1].url)return {status:"blocked",reason:"stale_or_unavailable_source"};
 return {status:"needs_premise_curation",question:task.question,sources:matched.map((d,i)=>({id:i===0?"A":"B",url:d.url,text:d.text,record_id:d.id,revision:d.revision})),policy:policy(),semantic_conclusion:"not_evaluated"};
}
