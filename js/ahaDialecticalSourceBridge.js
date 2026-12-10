// Local, opt-in adapter for existing AHAIngest events. No model, writes,
 // private export, automatic activation or independent insight store.
(function(global){
  "use strict";
  const LIMIT=32;
  function create({getSources=()=>global.AHASources,getCorpus=()=>global.AHATrainingCorpus,
      target=global}={}){
    let bound=false, enabled=false;
    const allowed=new Set(),pending=new Set(),completed=new Set();
    const policy={local_only:true,review_only:true,model_called:false,canonical_write:false,
      persistent_write:false,remote_upload_enabled:false};
    function validId(id){return typeof id==="string"&&id.length>0&&id.length<=200;}
    function unavailable(x){return !x||x.deletedAt||x.deleted_at||x.archived===true||["archived","rejected"].includes(x.status);}
    function eligible(x){
      const m=x?.meta||{};
      return !unavailable(x)&&x.user_created===true&&typeof x.text==="string"&&x.text.trim()&&
        x.text.length<=8000&&x.skip_insight!==true&&m.skip_insight!==true&&
        m.source_event_only!==true&&m.semantic_insight_eligible!==false&&
        !["assistant","system","tool","ai"].includes(String(m.role||x.role||"").toLowerCase())&&
        !/(?:assistant|ai_reply|model_output|metadata|reference)/i.test(String(x.source_type)+" "+String(x.content_type))&&
        (!m.access_status||m.access_status==="full");
    }
    function resolve(id){
      if(!enabled||!allowed.has(id))return null;
      try{
        const sources=getSources()?.loadSourceEvents?.(),corpus=getCorpus()?.loadCorpus?.();
        if(!Array.isArray(sources)||!Array.isArray(corpus))return null;
        const matches=sources.filter(s=>s?.id===id);
        if(matches.length!==1||!eligible(matches[0]))return null;
        const src=matches[0];
        const rows=corpus.filter(c=>c?.sourceId===id);
        // Reject ambiguous or revoked approvals and require exact source bytes.
        if(rows.length!==1)return null;
        const c=rows[0];
        if(unavailable(c)||c.status!=="approved"||c.consent?.useForKnowledge!==true||
           c.local_only!==true||c.text!==src.text)return null;
        return {source_event_id:id,corpus_id:c.id,source_text:src.text,source_type:src.source_type,
          source_app:src.source_app,...policy};
      }catch{return null;}
    }
    function onIngest(event){
      const src=event?.detail?.sourceEvent,signal=event?.detail?.signal,id=src?.id;
      if(!enabled||!validId(id)||!allowed.has(id)||signal?.source_event_id!==id||
         !eligible(src)||completed.has(id)||pending.size>=LIMIT)return;
      // Only retain IDs; source text is re-read after consent is checked again.
      pending.add(id);
    }
    function onSourceOnly(event){
      const id=event?.detail?.sourceEvent?.id;
      pending.delete(id);completed.delete(id);allowed.delete(id);
    }
    function stop(){
      enabled=false;allowed.clear();pending.clear();completed.clear();
      if(bound){target.removeEventListener("aha:ingested",onIngest);target.removeEventListener("aha:source-only",onSourceOnly);bound=false;}
      return status();
    }
    function start(ids){
      if(!Array.isArray(ids)||!ids.length||ids.length>LIMIT||ids.some(id=>!validId(id))||
         new Set(ids).size!==ids.length)throw new TypeError("Explicit source selection required");
      if(typeof target.addEventListener!=="function"||typeof target.removeEventListener!=="function")throw new Error("Event target unavailable");
      stop();ids.forEach(id=>allowed.add(id));enabled=true;
      target.addEventListener("aha:ingested",onIngest);target.addEventListener("aha:source-only",onSourceOnly);bound=true;
      return status();
    }
    function status(){return {enabled,bound,pending_count:pending.size,completed_count:completed.size,...policy};}
    function readNext(){
      if(!enabled)return null;
      for(const id of pending){
        pending.delete(id);
        const data=resolve(id);
        if(!data)continue;
        // Explicit local consumer must perform separate review. No publication.
        completed.add(id);
        return data;
      }
      return null;
    }
    function readCurrent(id){return completed.has(id)?resolve(id):null;}
    // Explicit inspection of a historical source, NOT a synthetic ingest event.
    // The original top-level skip_insight flag may not survive source storage.
    // Require affirmative stored eligibility, as well as current approval.
    function queueApproved(id){
      if(!enabled||!allowed.has(id)||completed.has(id)||pending.size>=LIMIT)return false;
      try{
        const rows=getSources()?.loadSourceEvents?.();
        if(!Array.isArray(rows))return false;
        const matches=rows.filter(s=>s?.id===id);
        if(matches.length!==1||matches[0].meta?.semantic_insight_eligible!==true||!resolve(id))return false;
        pending.add(id);return true;
      }catch{return false;}
    }
    return Object.freeze({start,stop,status,readNext,readCurrent,queueApproved});
  }
  global.AHADialecticalSourceBridge=Object.freeze({create});
})(window);
