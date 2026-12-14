// Read-only reuse of Meta Insights pure analyses on opted-in material.
// Co-occurrence and polarity are heuristic discovery signals, never proof.
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const denied=r=>[r,r?.meta].some(x=>x&&(x.private===true||x.private_psychology===true||x.sensitive===true||x.deleted===true||x.deleted_at||x.deletedAt||x.archived===true||["deleted","archived","rejected","dismissed","proposal"].includes(x.status)));
const cleanKey=x=>typeof x==="string"?x.trim().toLowerCase().slice(0,100):"";
const validConcept=x=>x.length>2&&!x.includes("||")&&!["__proto__","constructor","prototype"].includes(x);
const conceptsOf=r=>[...new Set((Array.isArray(r.concepts)?r.concepts:[]).map(c=>cleanKey(typeof c==="string"?c:c?.key??c?.label)).filter(validConcept))].sort().slice(0,30);
export function discoverMetaSignals({records=[],api,limit=12}={}){
 if(!api?.buildConceptCoOccurrenceGraph||!api?.buildTensionProfile)throw Error("missing_meta_api");
 if(!Array.isArray(records)||records.length>64||!Number.isInteger(limit)||limit<1||limit>24)throw Error("invalid_meta_budget");
 const rows=[],seen=new Set();
 for(const r of records){
  if(r?.approved_for_local_analysis!==true||denied(r))continue;
  if(!nonempty(r.id)||!nonempty(r.revision)||seen.has(r.id))throw Error("invalid_meta_record");
  seen.add(r.id);
  const keys=conceptsOf(r);
  if(!keys.length)continue;
  const semantic=r.semantic;
  const curated=semantic?.editorially_assessed===true&&["positiv","negativ","blandet","nøytral"].includes(semantic.valence)&&["krav","mulighet","hindring","nøytral"].includes(semantic.modality);
  rows.push({id:r.id,revision:r.revision,theme_id:cleanKey(r.theme_id)||"ukjent",concepts:keys.map(key=>({key})),...(curated?{semantic:{valence:semantic.valence,modality:semantic.modality}}:{})});
 }
 rows.sort((a,b)=>a.id.localeCompare(b.id));
 const co=api.buildConceptCoOccurrenceGraph(rows,{minPairCount:2,maxEdges:48,maxNodes:64});
 const assessed=rows.filter(r=>r.semantic);
 const tension=api.buildTensionProfile(assessed,{minInsightCount:2,domainConceptTensionPairs:[]});
 const refs=rs=>rs.map(r=>({id:r.id,revision:r.revision}));
 const has=(r,k)=>r.concepts.some(c=>c.key===k);
 const signals=[];
 function add(type,keys,rs,score){
  if(rs.length<2||!Number.isFinite(score))return;
  const record_refs=refs(rs);
  signals.push({id:JSON.stringify(["meta_signal_v1",type,keys,...record_refs.map(r=>[r.id,r.revision])]),type,concepts:keys,record_refs,score,status:"needs_investigation",truth_status:"not_evaluated",model_handoff_allowed:false});
 }
 for(const e of co.edges??[]){
  if(!validConcept(e.source)||!validConcept(e.target))continue;
  add("concept_cooccurrence",[e.source,e.target],rows.filter(r=>has(r,e.source)&&has(r,e.target)),e.count);
 }
 for(const t of tension.concept_tensions??[]){
  if(!validConcept(t.key))continue;
  add("possible_tension",[t.key],assessed.filter(r=>has(r,t.key)),t.combined);
 }
 signals.sort((a,b)=>Number(b.type==="possible_tension")-Number(a.type==="possible_tension")||b.score-a.score||a.id.localeCompare(b.id));
 return {schema:"aha_tankekraft_meta_signals_v1",signals:signals.slice(0,limit),deferred:Math.max(0,signals.length-limit),approved_records:rows.length,assessed_semantic_records:assessed.length,policy:{local_only:true,candidate_only:true,canonical_write:false,persistent_write:false,model_calls:0}};
}
