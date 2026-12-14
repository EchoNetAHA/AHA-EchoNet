// Local handoff from a current Tankekraft task to the existing reasoning catalog.
// Human-curated mappings only. No automatic entailment, writes or model calls.
import {validateWorkRegister} from "./tankekraft-work-register.mjs";
import {prepareAssociationHandoff} from "./association-bridge.mjs";
import {prepareCatalog,checkProposal} from "./catalog-proposal.mjs";
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
const strengths=["observation","association","causal","definition","hypothesis","recommendation"];
const fields=["population","setting","outcome","period","condition"];
const blocked=reason=>({status:"blocked",reason,model_calls:0});
export function resolveInvestigationSources({state,task_id,documents,opened_sources}={}){
 const q=validateWorkRegister(state),row=q.associations.rows.find(r=>r.id===task_id);
 if(!row||row.state!=="curating")return blocked("source_task_not_in_curation");
 const handoff=prepareAssociationHandoff({task:{type:"semantic_association",status:"needs_premise_curation",refs:row.refs,question:"Kildebasert undersøkelse"},documents});
 if(handoff.status!=="needs_premise_curation")return blocked(handoff.reason);
 if(!Array.isArray(opened_sources)||opened_sources.length!==2||handoff.sources.some((s,i)=>["id","record_id","revision","url","text"].some(k=>s[k]!==opened_sources[i]?.[k])))return blocked("opened_source_changed");
 return {status:"current_sources",sources:handoff.sources,model_calls:0};
}
export function prepareInvestigationCatalog({state,task_id,documents,opened_sources,question,curation}={}){
 const handoff=resolveInvestigationSources({state,task_id,documents,opened_sources});
 if(handoff.status!=="current_sources")return handoff;
 if(!nonempty(question)||question.length>1000||!Array.isArray(curation)||curation.length<2||curation.length>12)return blocked("invalid_curation");
 const premises=[],assessments=[],steps=[];
 for(const [i,c] of curation.entries()){
  const source=handoff.sources.find(s=>s.id===c?.source_id);
  if(!source||c.confirmed!==true||!nonempty(c.statement)||c.statement.length>2000||!nonempty(c.reason)||c.reason.length>2000||!strengths.includes(c.strength)||!nonempty(c.quote)||c.quote.length<12||c.quote.length>2000||!source.text.includes(c.quote))return blocked("unconfirmed_or_unanchored_premise");
  if(!c.scope||!fields.every(k=>c.scope[k]===null||nonempty(c.scope[k])&&c.scope[k].length<=250))return blocked("invalid_scope");
  const id="premise_"+(i+1),scope=Object.fromEntries(fields.map(k=>[k,c.scope[k]]));
  premises.push({id,statement:c.statement,scope,strength:c.strength});
  assessments.push({premise_id:id,source_id:source.id,relation:"supports",reason:c.reason,quotes:[c.quote],scope,strength:c.strength});
  steps.push({id,kind:"premise",premise_id:id,source_ids:[source.id],scope,strength:c.strength});
 }
 const input={question,sources:handoff.sources.map(({id,url,text})=>({id,url,text})),premises,assessments,quantities:[],steps};
 const checked=prepareCatalog(input);
 const ready=new Set(checked.usable.flatMap(x=>x.source_urls)).size===2&&checked.unavailable.length===0;
 return {status:ready?"ready_for_proposal":"needs_more_curation",input,usable:checked.usable.map(x=>({id:x.id,proposition:x.proposition,source_urls:x.source_urls})),unavailable:checked.unavailable,verification:"human_curated_basis_only",semantic_conclusion:"not_verified",model_calls:0};
}
export function checkInvestigationDraft({proposal,...context}){
 const catalog=prepareInvestigationCatalog(context);
 if(catalog.status!=="ready_for_proposal")return catalog;
 return {...checkProposal(catalog.input,proposal),model_calls:0,canonical_write:false};
}
