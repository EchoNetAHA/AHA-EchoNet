// Read-only local comparison material, never an automatic insight or model input.
(function(global){
  "use strict";
  const MAX_SELECTED=32,MAX_RETURN=4;
  const policy={local_only:true,review_only:true,model_called:false,semantic_value_verified:false,
    truth_verified:false,canonical_write:false,persistent_write:false,remote_upload_enabled:false};
  const validId=id=>typeof id==="string"&&id.length>0&&id.length<=200;
  const text=s=>typeof s==="string"&&s.trim()&&s.length<=8000;
  const norm=s=>s.normalize("NFC").trim().toLowerCase().replace(/\s+/g," ");
  function available(x){return x&&!x.deleted_at&&!x.deletedAt&&x.archived!==true&&!["archived","rejected"].includes(x.status);}
  function selection(input){
    if(!input||typeof input!=="object"||Array.isArray(input)||
       Object.keys(input).sort().join(",")!=="claim_ids,corpus_ids")throw new TypeError("Explicit prior selection required");
    for(const ids of [input.claim_ids,input.corpus_ids]){
      if(!Array.isArray(ids)||ids.length>MAX_SELECTED||ids.some(x=>!validId(x))||
         new Set(ids).size!==ids.length)throw new TypeError("Invalid prior selection");
    }
    if(input.claim_ids.length+input.corpus_ids.length>MAX_SELECTED)throw new TypeError("Too many selected records");
    return {claim_ids:[...input.claim_ids],corpus_ids:[...input.corpus_ids]};
  }
  function create({sourceBridge,getCorpus=()=>global.AHATrainingCorpus,
    getMemory=()=>global.AHAMetaInsightsMemory,getRetrieval=()=>global.AHAPersonalRetrieval}={}){
    if(typeof sourceBridge?.readNext!=="function"||typeof sourceBridge?.readCurrent!=="function")throw new TypeError("Existing source bridge required");
    function compare(incoming,selected){
      const result={format:"aha-dialectical-comparison-v1",incoming_source_event_id:incoming?.source_event_id||null,
        status:"no_eligible_source",comparisons:[],...policy};
      if(!incoming||incoming.local_only!==true||!text(incoming.source_text))return result;
      const scorer=getRetrieval()?.scoreItemAgainstQuery;
      if(typeof scorer!=="function")return {...result,status:"retrieval_unavailable"};
      const options=[];
      if(selected.corpus_ids.length){
        const rows=getCorpus()?.loadCorpus?.();
        if(!Array.isArray(rows))return {...result,status:"corpus_unavailable"};
        for(const id of selected.corpus_ids){
          const matches=rows.filter(c=>c?.id===id);
          if(matches.length!==1)continue;
          const c=matches[0];
          if(!available(c)||c.status!=="approved"||c.sourceType!=="insight"||
             c.local_only!==true||c.consent?.useForKnowledge!==true||!validId(c.sourceId)||
             c.id===incoming.corpus_id||c.sourceId===incoming.source_event_id||!text(c.text))continue;
          options.push({kind:"approved_insight",record_id:c.id,origin_id:c.sourceId,claim:c.text,
            source:"training_corpus",sourceType:"corpus_item",created_at:c.updatedAt||c.createdAt||null});
        }
      }
      if(selected.claim_ids.length){
        const memory=getMemory(),summary=memory?.summarizeMemory?.();
        if(!Array.isArray(summary?.confirmedClaims)||typeof memory?.getLatestFeedbackForClaim!=="function")
          return {...result,status:"memory_unavailable"};
        for(const id of selected.claim_ids){
          const matches=summary.confirmedClaims.filter(c=>c?.claimId===id);
          if(matches.length!==1||!text(matches[0].claimText))continue;
          const c=matches[0],latest=memory.getLatestFeedbackForClaim(c.claimText);
          if(!latest||latest.response!=="stemmer"||latest.claimId!==id||latest.claimText!==c.claimText||
             latest.createdAt!==c.createdAt)continue;
          options.push({kind:"confirmed_self_insight",record_id:id,origin_id:id,claim:c.claimText,
            source:"meta_insights_memory",sourceType:"confirmed_claim",created_at:c.createdAt||null});
        }
      }
      const ranked=[];
      for(const item of options){
        if(norm(item.claim)===norm(incoming.source_text))continue;
        const score=scorer({source:item.source,sourceId:item.record_id,sourceType:item.sourceType,
          title:item.claim,text:item.claim,excerpt:item.claim,weight:1},incoming.source_text,{ignoreSourceWeight:true});
        if(!Number.isFinite(score?.score)||score.score<=0)continue;
        ranked.push({prior:{kind:item.kind,record_id:item.record_id,origin_id:item.origin_id,
          claim:item.claim,created_at:item.created_at,source_truth_verified:false},
          retrieval_score:score.score,retrieval_method:"existing_personal_lexical_scorer",
          review_required:true,evidence_relation_verified:false});
      }
      ranked.sort((a,b)=>b.retrieval_score-a.retrieval_score||a.prior.kind.localeCompare(b.prior.kind)||a.prior.record_id.localeCompare(b.prior.record_id));
      const seen=new Set();
      const comparisons=ranked.filter(r=>{const k=norm(r.prior.claim);if(seen.has(k))return false;seen.add(k);return true;}).slice(0,MAX_RETURN);
      return {...result,status:comparisons.length?"material_for_review":"no_relevant_prior",
        incoming:comparisons.length?{source_event_id:incoming.source_event_id,corpus_id:incoming.corpus_id,
          text:incoming.source_text,source_truth_verified:false}:null,comparisons};
    }
    function prepareNext(input){const selected=selection(input);return compare(sourceBridge.readNext(),selected);}
    function prepareCurrent(id,input){const selected=selection(input);if(!validId(id))throw new TypeError("Invalid source ID");return compare(sourceBridge.readCurrent(id),selected);}
    return Object.freeze({prepareNext,prepareCurrent});
  }
  global.AHADialecticalComparison=Object.freeze({create});
})(window);
