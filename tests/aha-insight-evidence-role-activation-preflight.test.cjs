const assert=require('assert'),fs=require('fs'),path=require('path'),crypto=require('crypto'),vm=require('vm');
// Read-only synthetic preflight for PR #1304. This deliberately does NOT replace the historical live proofs.
// A new production proof must observe the exact new asset, with distinct operator approvals and rollback,
// and immutable historical fixtures retained. This test neither grants authority nor performs any real write.
const root=process.cwd();
const sha=x=>crypto.createHash('sha256').update(String(x),'utf8').digest('hex');
const fixture=path.join(root,'tests/fixtures/semantic-live-reviewed-v2/post-stability-two-round-v1');
const proof={provenance:JSON.parse(fs.readFileSync(path.join(fixture,'provenance.json'))),summary:JSON.parse(fs.readFileSync(path.join(fixture,'summary.json')))};
const source="Et prosjekt brukte én felles mal for alle rapporter. Det gjorde sammenligning enklere, men tvang også svært ulike saker inn i samme struktur. Da malen fikk noen faste felt og noen valgfrie felt, beholdt rapportene en felles kjerne samtidig som de kunne tilpasses saken.";
const good={insight:"Delvis standardisering kan bevare sammenlignbarhet samtidig som ulike saker får nødvendig fleksibilitet.",type:"tension",abstraction:"Kobler ulempen ved én fast struktur med løsningen der noen felt er faste og andre valgfrie.",evidence:[{quote:"Det gjorde sammenligning enklere, men tvang også svært ulike saker inn i samme struktur.",role:"supports"},{quote:"Da malen fikk noen faste felt og noen valgfrie felt, beholdt rapportene en felles kjerne samtidig som de kunne tilpasses saken.",role:"supports"}],why_it_matters:"Prinsippet kan brukes når et system må kombinere en felles kjerne med lokal tilpasning.",confidence:"high",uncertainty:"",causal_status:"not_causal"};
const policy={production_gate_authority:false,synthesis_allowed:false,canonical_write:false,chamber_write:false,meta_write:false,persistent_write:false};
function load(){const context={console,window:null,globalThis:null};context.window=context;context.globalThis=context;for(const f of ['ahaInsightQualityGateV2.js','ahaInsightActivationV2.js'])vm.runInNewContext(fs.readFileSync(path.join(root,'js',f),'utf8'),context,{filename:f});return context;}
async function attempt(name,candidate,sourceText,alterSource=false){
 const context=load(),api=context.AHAInsightActivationV2;
 const shadow={schema:'aha_insight_synthesis_shadow_v2',version:2,source_event_id:'synthetic-proof-only',source_text_hash:sha(sourceText),deterministic_document_id:'synthetic-document',semantic_model_response_id:'synthetic-response',synthesis_model:'local-no-model',synthesis_response_id:'synthetic-synthesis',semantic_context:{concepts:[{label:'standardisering'},{label:'fleksibilitet'}]},candidates:[candidate],policy};
 const gate=context.AHAInsightQualityGateV2.evaluateSynthesisShadow({source_text:sourceText,synthesis_shadow:shadow});
 const values=new Map([[api.CHAMBER_STORAGE_KEY,JSON.stringify({insights:[{id:'untouched'}]})]]);
 const before=values.get(api.CHAMBER_STORAGE_KEY);let writes=0,id=0,reviewOps=0;
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>{writes++;if(k===api.REVIEW_STORAGE_KEY||k===api.CHAMBER_STORAGE_KEY)reviewOps++;values.set(k,String(v))},removeItem:k=>{writes++;if(k===api.REVIEW_STORAGE_KEY||k===api.CHAMBER_STORAGE_KEY)reviewOps++;values.delete(k)}};
 const c=api.create({storage,now:()=>new Date(0).toISOString(),nowMs:()=>1000,randomId:()=>`id_${++id}`,sha256Hex:sha,getRuntime:()=>({getLastSynthesisShadow:()=>shadow,getLastGateEvaluation:()=>gate}),getProof:()=>proof,getSourceEvent:()=>({id:'synthetic-proof-only',text:alterSource?sourceText+' Changed.':sourceText}),getEngine:()=>{throw Error('engine must not be called in prepare-only rehearsal')},createEvent:detail=>({detail}),dispatchEvent:()=>{}});
 let result,err;try{result=await c.prepareReview({candidate_index:0})}catch(e){err=e.code||e.message}
 // Never approve the challenge; no persistent review or Chamber mutation.
 assert.equal(values.get(api.CHAMBER_STORAGE_KEY),before);
 assert.equal(reviewOps,0);assert.equal(values.has(api.REVIEW_STORAGE_KEY),false);
 return {name,gateEligible:gate.decisions[0]?.eligible_for_insight_review,reasons:gate.decisions[0]?.blocking_reasons,challengePrepared:!!result,blocked:err??null,localReviewOrChamberWrites:reviewOps,auditOnlyWrites:writes};
}
(async()=>{
 const cases=[['positive support',structuredClone(good),source,false],['only limitations',structuredClone(good),source,false],['causal phrase marked limits',structuredClone(good),source+' En annen forklaring er at valgfrie felt fører til bedre samarbeid.',false],['mixed support and limit',structuredClone(good),source,false],['fabricated support',structuredClone(good),source,false],['changed source after gate',structuredClone(good),source,true]];
 cases[1][1].evidence.forEach(x=>x.role='limits');
 cases[2][1].causal_status='source_explicit';cases[2][1].evidence.push({quote:'En annen forklaring er at valgfrie felt fører til bedre samarbeid.',role:'limits'});
 cases[3][1].evidence[1].role='limits';
 cases[4][1].evidence[0].role='limits';cases[4][1].evidence[1].quote='This phrase does not appear in the source.';
 const results=[];for(const [name,c,s,changed] of cases)results.push(await attempt(name,c,s,changed));
 for(const r of results){assert.equal(r.challengePrepared,[true,false,false,true,false,false][cases.findIndex(x=>x[0]===r.name)],JSON.stringify(r));}
 assert(results[1].reasons.includes('evidence_support_missing'));
 assert(results[2].reasons.includes('causality_not_source_explicit'));
 console.log('Evidence role activation preflight: six actual prepare-only cases passed; no review/Chamber writes. No production-proof claim.');
})().catch(e=>{console.error(e);process.exitCode=1});
