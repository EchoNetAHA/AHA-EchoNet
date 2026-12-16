import {SEMANTIC_MODEL_SCHEMA,SEMANTIC_MODEL_CONTRACT,SEMANTIC_MODEL_MAX_SOURCE_CHARS,requireValidSemanticModelPayload} from "../server/ahaSemanticModelContract.js";
const ids=new Set(["konfliktatlas","samfunnsatlas","kunstatlas","sportsstatistikk"]);
const ensure=(v,m)=>{if(!v)throw Error(m);};
const obj=v=>v&&typeof v==="object"&&!Array.isArray(v);
const str=(v,n=1600)=>typeof v==="string"&&v.trim().length>0&&v.length<=n;
const hex=v=>typeof v==="string"&&/^[a-f0-9]{64}$/.test(v);
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const url=v=>{try{const u=new URL(v);return typeof v==="string"&&u.protocol==="https:"&&!u.username&&!u.password&&!u.hash;}catch{return false;}};
const limited=(v,n)=>Array.isArray(v)&&v.length<=n;
const scopeOk=(id,scope)=>ids.has(id)&&(scope==="all_atlases"||scope===id);
const unique=a=>new Set(a).size===a.length;
export function importEditorialContext(raw){
 ensure(obj(raw)&&raw.schema==="paradisavisa.aha-atlas-context.v1"&&raw.source_app==="Paradisavisa"&&raw.status==="reference_context_only"&&(raw.scope==="all_atlases"||ids.has(raw.scope)),"invalid_context");
 ensure(raw.policy?.source_text_included===false&&raw.policy.context_is_primary_evidence===false&&raw.policy.auto_publish===false&&raw.policy.personal_data_allowed===false,"unsafe_context_policy");
 const {article_references:a,pending_candidates:c,approved_records:k,statistical_series:s}=raw;
 ensure([a,c,k,s].every(v=>limited(v,20000)),"invalid_context_lists");
 const articles=a.map(r=>{ensure(scopeOk(r?.atlas_id,raw.scope)&&str(r.title,240)&&url(r.url)&&date(r.published_at)&&str(r.topic,120),"invalid_article");return {atlas_id:r.atlas_id,title:r.title,url:r.url,published_at:r.published_at,topic:r.topic};});
 const candidates=c.map(r=>{ensure(scopeOk(r?.atlas_id,raw.scope)&&str(r.id,160)&&r.id.startsWith(r.atlas_id+":")&&str(r.title,240)&&str(r.summary)&&str(r.topic,120)&&r.status==="source_checked_pending_editorial_review"&&r.aha_analysis==="not_run"&&limited(r.sources,100)&&r.sources.length>0&&limited(r.related_candidates,1000)&&r.related_candidates.every(v=>str(v,160)),"invalid_pending_candidate");return {id:r.id,atlas_id:r.atlas_id,title:r.title,summary:r.summary,topic:r.topic,sources:r.sources.map(s=>{ensure(str(s?.publisher,160)&&url(s.url)&&str(s.supports,500),"invalid_candidate_source");return {publisher:s.publisher,url:s.url,supports:s.supports};}),related_candidates:[...r.related_candidates]};});
 ensure(unique(candidates.map(c=>c.id)),"duplicate_candidate");
 const records=k.map(r=>{ensure(scopeOk(r?.atlas_id,raw.scope)&&str(r.id,160)&&r.id.startsWith(r.atlas_id+":")&&limited(r.revisions,500)&&r.revisions.length>0,"invalid_approved_record");const v=r.revisions.at(-1);ensure(v.version===r.revisions.length&&str(v.title,240)&&str(v.summary)&&str(v.topic,120)&&["source_observation","attributed_claim","editorial_interpretation"].includes(v.classification)&&url(v.source?.url)&&hex(v.source.sha256)&&date(v.source.published_at),"invalid_approved_revision");return {id:r.id,atlas_id:r.atlas_id,title:v.title,summary:v.summary,topic:v.topic,classification:v.classification,source_url:v.source.url,version:v.version};});
 ensure(unique(records.map(r=>r.id)),"duplicate_record");
 const series=s.map(r=>{ensure(scopeOk(r?.atlas_id,raw.scope)&&str(r.id,160)&&str(r.title,240)&&str(r.unit,120)&&str(r.coverage,1200)&&url(r.source?.url)&&str(r.source.publisher,160)&&date(r.source.checked_at)&&["table_text","full_text","official_search_excerpt"].includes(r.source.access)&&limited(r.points,10000)&&r.points.length>0,"invalid_series");const frequency=r.frequency===undefined?"annual":r.frequency;const domain=r.value_domain===undefined?"nonnegative":r.value_domain;ensure(["annual","quarterly","monthly"].includes(frequency)&&["nonnegative","signed"].includes(domain),"invalid_series_frequency_or_domain");let last=0;const points=r.points.map(p=>{ensure(obj(p)&&Number.isFinite(p.value)&&(p.value>=0||domain==="signed"),"invalid_point");let order,point;if(frequency==="annual"){ensure(!Object.hasOwn(p,"period")&&Number.isInteger(p.year)&&p.year>=1&&p.year<=9999,"invalid_point");order=p.year;point={year:p.year,value:p.value};}else{ensure(!Object.hasOwn(p,"year")&&typeof p.period==="string","invalid_point");const m=(frequency==="monthly"?/^([0-9]{4})-(0[1-9]|1[0-2])$/:/^([0-9]{4})-Q([1-4])$/).exec(p.period);ensure(m&&Number(m[1])>=1,"invalid_point");order=Number(m[1])*12+Number(m[2]);point={period:p.period,value:p.value};}ensure(order>last,"invalid_point");last=order;return point;});return {id:r.id,atlas_id:r.atlas_id,title:r.title,unit:r.unit,coverage:r.coverage,source_url:r.source.url,source_access:r.source.access,...(r.frequency===undefined?{}:{frequency}),...(r.value_domain===undefined?{}:{value_domain:domain}),points};});
 ensure(unique(series.map(s=>s.id)),"duplicate_series");
 return {scope:raw.scope,articles,candidates,records,series};
}
export function selectEditorialAtlas(context,atlasId){ensure(ids.has(atlasId)&&(context.scope==="all_atlases"||context.scope===atlasId),"invalid_atlas_selection");return {articles:context.articles.filter(r=>r.atlas_id===atlasId),candidates:context.candidates.filter(r=>r.atlas_id===atlasId),records:context.records.filter(r=>r.atlas_id===atlasId),series:context.series.filter(r=>r.atlas_id===atlasId)};}
export async function sha256(text){const bytes=new TextEncoder().encode(text);return [...new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256",bytes))].map(n=>n.toString(16).padStart(2,"0")).join("");}
export async function prepareEditorialAnalysis(context,input){
 const selected=selectEditorialAtlas(context,input.atlas_id);
 const focus=input.analysis_focus??"general";ensure(["general","ideological_premises"].includes(focus),"invalid_analysis_focus");
 ensure(input.rights_confirmed===true&&input.public_editorial_only===true,"explicit_source_attestation_required");
 ensure(str(input.title,240)&&url(input.url)&&date(input.published_at)&&str(input.text,SEMANTIC_MODEL_MAX_SOURCE_CHARS),"invalid_primary_source");
 const keys=input.reference_ids||[];ensure(limited(keys,8)&&unique(keys),"invalid_reference_selection");
 const available=new Map([...selected.candidates.map(c=>["candidate:"+c.id,{status:"pending_editorial_review",title:c.title,topic:c.topic,summary:c.summary,source_urls:c.sources.map(s=>s.url)}]),...selected.records.map(r=>["record:"+r.id,{status:r.classification,title:r.title,topic:r.topic,summary:r.summary,source_urls:[r.source_url]}]),...selected.series.map(r=>["series:"+r.id,{status:"historical_series_reference",title:r.title,unit:r.unit,coverage:r.coverage,source_urls:[r.source_url]}])]);
 ensure(keys.every(k=>available.has(k)),"unknown_reference");
 const source={schema:"paradisavisa.editorial-source.v1",atlas_id:input.atlas_id,title:input.title,url:new URL(input.url).href,published_at:input.published_at,text:input.text,rights_confirmed:true,public_editorial_only:true};
 const hash=await sha256(source.text);
 // Reference material is deliberately not injected into source text. The canonical model instruction permits evidence only from SOURCE_TEXT.
 const payload={format:SEMANTIC_MODEL_SCHEMA,text:source.text,context:{source_app:"Paradisavisa",scope:"public_editorial",atlas_id:source.atlas_id,source_url:source.url,source_sha256:hash,reference_policy:"untrusted_reference_context_only_not_evidence",...(focus==="ideological_premises"?{analysis_focus:focus}:{}),atlas_references:keys.map(k=>({id:k,...available.get(k)}))}};
 return {source,source_sha256:hash,payload,analysis_focus:focus};
}
export async function analyzeEditorialContext(context,input,{baseUrl,allowPaidRequest=false,fetchImpl=globalThis.fetch,timeoutMs=45000}={}){
 ensure(allowPaidRequest===true,"explicit_paid_request_required");
 const prepared=await prepareEditorialAnalysis(context,input);
 const endpoint=new URL(baseUrl);
 ensure(endpoint.protocol==="https:"&&!endpoint.username&&!endpoint.password&&!endpoint.search&&!endpoint.hash&&endpoint.pathname==="/","invalid_engine_base");
 const response=await fetchImpl(new URL("/api/aha-agent/semantic-document",endpoint),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(prepared.payload),credentials:"omit",redirect:"error",signal:AbortSignal.timeout(timeoutMs)});
 ensure(response.ok,"aha_http_"+response.status);
 const env=await response.json();
 ensure(env?.ok===true&&env.schema===SEMANTIC_MODEL_CONTRACT&&str(env.model,240)&&str(env.response_id,240)&&["source_text_returned","canonical_write","persistent_write","meta_write","synthesis_allowed"].every(k=>env.policy?.[k]===false)&&!Object.hasOwn(env,"source_text")&&!Object.hasOwn(env,"raw_model_output"),"invalid_aha_envelope");
 const analysis=requireValidSemanticModelPayload(env.analysis,prepared.source.text);
 return {schema:"aha.paradisavisa.editorial-result.v1",status:"pending_editorial_review",...(prepared.analysis_focus==="ideological_premises"?{analysis_focus:prepared.analysis_focus}:{}),source:{atlas_id:prepared.source.atlas_id,title:prepared.source.title,url:prepared.source.url,published_at:prepared.source.published_at,sha256:prepared.source_sha256},reference_ids:[...(input.reference_ids||[])],response:{ok:true,schema:SEMANTIC_MODEL_CONTRACT,analysis,model:env.model,response_id:env.response_id,policy:{source_text_returned:false,canonical_write:false,persistent_write:false,meta_write:false,synthesis_allowed:false}}};
}

export async function buildEditorialSourceHandoff(input,result){
 ensure(input?.rights_confirmed===true&&input.public_editorial_only===true,"explicit_source_attestation_required");
 ensure(ids.has(input.atlas_id)&&str(input.title,240)&&url(input.url)&&date(input.published_at)&&str(input.text,SEMANTIC_MODEL_MAX_SOURCE_CHARS),"invalid_primary_source");
 const source={schema:"paradisavisa.editorial-source.v1",atlas_id:input.atlas_id,title:input.title,url:new URL(input.url).href,published_at:input.published_at,text:input.text,rights_confirmed:true,public_editorial_only:true};
 const hash=await sha256(source.text);
 ensure(result?.schema==="aha.paradisavisa.editorial-result.v1"&&result.status==="pending_editorial_review"&&result.source?.sha256===hash&&["atlas_id","title","url","published_at"].every(k=>source[k]===result.source[k]),"handoff_source_mismatch");
 return source;
}
