// Read-only atlas review inventories, not semantic source verification.
export function adaptAtlasDrafts(batch,ref){
 const id=x=>typeof x==="string"&&x.length>0&&x.length<=100&&x.trim()===x;
 const str=x=>typeof x==="string"&&x.trim().length>0;
 const unique=a=>Array.isArray(a)&&a.every(id)&&new Set(a).size===a.length;
 if(!/^[a-f0-9]{40}$/.test(ref)||batch?.schema!=="dikotomier_produksjonsrapport_v1"||!Number.isInteger(batch.batch)||batch.batch<1||!Array.isArray(batch.articles)||batch.articles.length>1000||!unique(batch.articles.map(a=>a?.id))||batch.articles.some(a=>a.status!=="editorial_draft"))return null;
 const items=[],notes=[],snapshotRef="AHA@"+ref+":dikotomiatlas/pulje-"+batch.batch;
 const stats={articles:batch.articles.length,structured:0,sourceLinked:0,excerptOnly:0,questions:Array.isArray(batch.questions)?batch.questions.length:null};
 for(const a of batch.articles){
  const fields={poles:Array.isArray(a.poles)&&a.poles.length===2&&a.poles.every(str)&&new Set(a.poles.map(v=>v.trim().toLowerCase())).size===2,relation:str(a.relation_type),subjects:unique(a.subjects)&&a.subjects.length>0,meaning:str(a.meaning),nuance:str(a.nuance),"analysis-question":str(a.analysis_question),"constructed-example":str(a.example)&&a.example_origin==="constructed"};
  const required=Object.keys(fields),present=required.filter(k=>fields[k]),sources=a.external_sources;
  if(sources!==undefined&&(!Array.isArray(sources)||sources.some(s=>!s||!str(s.url)||!str(s.title))))return null;
  const excerptOnly=!!sources?.length&&sources.every(s=>s.evidence==="retrieved_search_excerpt");
  stats.structured+=Number(present.length===required.length);stats.sourceLinked+=Number(!!sources?.length);stats.excerptOnly+=Number(excerptOnly);
  notes.push({id:a.id,referenceCount:sources?.length??null,evidence:excerptOnly?"search-excerpt-only":"unassessed",candidateLinks:Array.isArray(a.candidate_links)?a.candidate_links.length:null});
  items.push({claim:"atlas:"+a.id,scope:"editorial-draft-review",question:"Hvilket belegg og hvilken faglig vurdering kreves for "+a.id+"?",products:["Dikotomiatlaset","AHA"],rules:[{id:"draft-structure",kind:"coverage",policyRef:"AHA:atlas-draft-fields-v1",required,observed:{snapshotRef,present,complete:true}},{id:"editorial-review",kind:"insight-review",policyRef:"AHA:atlas-draft-review-v1",observed:{snapshotRef,state:"pending"}}]});
 }
 return {items,notes,stats,sourceRef:ref,scope:"draft-review-only"};
}
export function adaptNewsAtlasReview({atlasData,candidates,register,sourceRef}={}){
 const id=x=>typeof x==="string"&&x.length>0&&x.length<=100&&x.trim()===x;
 const unique=a=>Array.isArray(a)&&a.every(id)&&new Set(a).size===a.length;
 if(!/^[a-f0-9]{40}$/.test(sourceRef)||!Array.isArray(atlasData)||!unique(atlasData.map(a=>a?.id))||atlasData.some(a=>!Array.isArray(a.entries))||candidates?.schema!=="paradisavisa.atlas-source-candidates.v1"||!Array.isArray(candidates.candidates)||candidates.candidates.length>1000||!unique(candidates.candidates.map(c=>c?.id))||register?.schema!=="paradisavisa.atlas-knowledge.v1"||!Array.isArray(register.records)||!unique(register.records.map(r=>r?.id)))return null;
 const atlases=new Set(atlasData.map(a=>a.id)),ids=new Set(candidates.candidates.map(c=>c.id));
 if(candidates.candidates.some(c=>!atlases.has(c.atlas_id)||!id(c.key)||c.id!==c.atlas_id+":"+c.key||typeof c.title!=="string"||!c.title.trim()||!Array.isArray(c.related_candidates)||!unique(c.related_candidates)||c.related_candidates.some(x=>!ids.has(x)||x===c.id))||register.records.some(r=>!atlases.has(r.atlas_id)||!id(r.key)||r.id!==r.atlas_id+":"+r.key||!Array.isArray(r.revisions)||!r.revisions.length))return null;
 const items=[],notes=[],snapshotRef="Paradisavisa@"+sourceRef+":kategoriatlas-kandidater.json";
 for(const c of candidates.candidates){
  notes.push({id:c.id,status:c.status,matchingRecord:register.records.some(r=>r.id===c.id),ahaAnalysis:c.aha_analysis??"unknown"});
  if(c.status!=="source_checked_pending_editorial_review")continue;
  items.push({claim:"news-atlas:"+c.id,scope:"candidate-editorial-review",question:"Kan kandidaten "+c.title+" godkjennes med etterprøvbart belegg?",products:["Paradisavisa",c.atlas_id],rules:[{id:"editorial-review",kind:"insight-review",policyRef:"Paradisavisa:redaksjon/ATLAS_KUNNSKAPSREGISTER_V1.md",observed:{snapshotRef,state:"pending"}}]});
 }
 return {items,notes,sourceRef,stats:{atlases:atlasData.length,articleReferences:atlasData.reduce((n,a)=>n+a.entries.length,0),candidates:candidates.candidates.length,pendingReview:items.length,analysisNotRun:candidates.candidates.filter(c=>c.aha_analysis==="not_run").length,registeredRecords:register.records.length,relatedCandidateLinks:candidates.candidates.reduce((n,c)=>n+c.related_candidates.length,0)},scope:"review-inventory-only"};
}
