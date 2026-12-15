// Local opt-in adapter for canonical AHAIngest events and explicitly selected
// approved historical sources. No model, writes or independent insight store.
(function(global){
  "use strict";
  const LIMIT=32;
  const policy={local_only:true,review_only:true,model_called:false,canonical_write:false,
    persistent_write:false,remote_upload_enabled:false};
  const validId=id=>typeof id==="string"&&id.length>0&&id.length<=200;
  const unavailable=x=>!x||x.deletedAt||x.deleted_at||x.archived===true||["archived","rejected"].includes(x.status);
  function eligible(x){
    const m=x?.meta||{},roles=[m.role,x?.role].map(v=>String(v||"").toLowerCase());
    return !unavailable(x)&&x.user_created===true&&typeof x.text==="string"&&!!x.text.trim()&&
      x.text.length<=8000&&x.skip_insight!==true&&m.skip_insight!==true&&
      m.source_event_only!==true&&m.semantic_insight_eligible!==false&&
      !roles.some(r=>["assistant","system","tool","ai"].includes(r))&&
      !/(?:assistant|ai_reply|model_output|metadata|reference|note_edit)/i.test(String(x.source_type)+" "+String(x.content_type))&&
      [x.access_status,m.access_status].every(v=>!v||v==="full");
  }
  function group(rows,key){
    const map=new Map();
    for(const row of rows){const id=row?.[key];if(!validId(id))continue;const list=map.get(id)||[];list.push(row);map.set(id,list);}
    return map;
  }
  function approved(c,src){
    return !unavailable(c)&&validId(c.id)&&c.status==="approved"&&c.consent?.useForKnowledge===true&&
      c.local_only===true&&c.text===src.text;
  }
  // A normal note or explicit reanalysis has a stronger provenance path than
  // a legacy chat event: the live note must link to THIS exact event and text.
  // Note edits are intentionally excluded because canonical ingestion marks
  // them source-only. No inferred or backfilled eligibility markers.
  function noteEvidence(src,notes){
    if(src.source_app!=="aha_notes"||!["note","note_reanalysis"].includes(src.source_type)||
       !validId(src.meta?.note_id)||src.imported===true)return null;
    const candidates=notes.get(src.meta.note_id)||[];
    if(candidates.length!==1)return null;
    const n=candidates[0];
    if(unavailable(n)||n.last_source_event_id!==src.id||n.text!==src.text)return null;
    return n;
  }
  function create({getSources=()=>global.AHASources,getCorpus=()=>global.AHATrainingCorpus,
      getNotes=()=>global.AHANotes,target=global}={}){
    let bound=false,enabled=false;
    const allowed=new Set(),pending=new Set(),completed=new Set(),historical=new Set();
    function snapshot(){
      const sources=getSources()?.loadSourceEvents?.(),corpus=getCorpus()?.loadCorpus?.();
      if(!Array.isArray(sources)||!Array.isArray(corpus))return null;
      const notes=getNotes()?.load?.();
      return {sources:group(sources,"id"),corpus:group(corpus,"sourceId"),
        notes:group(Array.isArray(notes)?notes:[],"id"),sourceRows:sources};
    }
    function resolveSnapshot(id,data,requireHistorical){
      const matches=data?.sources.get(id)||[];
      if(matches.length!==1||!eligible(matches[0]))return null;
      const src=matches[0],note=noteEvidence(src,data.notes);
      // If a source identifies itself as a note, a missing/deleted/changed
      // original is never allowed to fall back to an older event approval.
      const noteSource=src.source_app==="aha_notes"&&["note","note_reanalysis"].includes(src.source_type);
      if(noteSource&&!note)return null;
      if(requireHistorical&&src.meta?.semantic_insight_eligible!==true&&!note)return null;
      const direct=data.corpus.get(id)||[];
      const noteRows=note?(data.corpus.get(note.id)||[]).filter(c=>c.source==="aha_notes"&&c.sourceType==="note"):[];
      // Fail closed on conflicting approvals or ambiguous provenance.
      const candidates=[...direct,...noteRows];
      if(candidates.length!==1||!approved(candidates[0],src))return null;
      const c=candidates[0];
      return {source_event_id:id,corpus_id:c.id,source_text:src.text,source_type:src.source_type,
        source_app:src.source_app,...policy};
    }
    function resolve(id,requireHistorical=historical.has(id)){
      if(!enabled||!allowed.has(id))return null;
      try{return resolveSnapshot(id,snapshot(),requireHistorical);}catch{return null;}
    }
    function listApproved(){
      // Explicit read-only listing; one snapshot, no event listeners or state change.
      try{
        const data=snapshot();
        if(!data)return [];
        const out=[];
        for(const src of data.sourceRows){
          if(!validId(src?.id))continue;
          const record=resolveSnapshot(src.id,data,true);
          if(record)out.push({id:src.id,title:String(src.title||"Godkjent kilde").slice(0,120),source_app:record.source_app,source_type:record.source_type});
        }
        return out;
      }catch{return [];}
    }
    function onIngest(event){
      const src=event?.detail?.sourceEvent,signal=event?.detail?.signal,id=src?.id;
      if(!enabled||!validId(id)||!allowed.has(id)||signal?.source_event_id!==id||
         !eligible(src)||completed.has(id)||pending.size>=LIMIT)return;
      pending.add(id);
    }
    function onSourceOnly(event){
      const id=event?.detail?.sourceEvent?.id;
      pending.delete(id);completed.delete(id);historical.delete(id);allowed.delete(id);
    }
    function stop(){
      enabled=false;allowed.clear();pending.clear();completed.clear();historical.clear();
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
        if(!data){historical.delete(id);continue;}
        completed.add(id);return data;
      }
      return null;
    }
    function readCurrent(id){return completed.has(id)?resolve(id):null;}
    function queueApproved(id){
      if(!enabled||!allowed.has(id)||completed.has(id)||pending.size>=LIMIT||!resolve(id,true))return false;
      historical.add(id);pending.add(id);return true;
    }
    return Object.freeze({start,stop,status,readNext,readCurrent,queueApproved,listApproved});
  }
  global.AHADialecticalSourceBridge=Object.freeze({create});
})(window);
