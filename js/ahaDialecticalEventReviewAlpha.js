// 6.4: opt-in, session-only source-event review adapter.
// Reuses actual source and comparison approval rules. Never calls a model.
(function(global){
  "use strict";
  const POLICY=Object.freeze({local_only:true,review_only:true,model_called:false,
    semantic_quality_verified:false,canonical_write:false,persistent_write:false,remote_upload_enabled:false});
  const MAX=8;
  function create(deps={}){
    const bridge=global.AHADialecticalSourceBridge.create(deps);
    const comparison=global.AHADialecticalComparison.create({...deps,sourceBridge:bridge});
    let selected=null,snapshot=null,active=null;
    function stop(){bridge.stop();selected=null;snapshot=null;active=null;}
    function status(){return {enabled:selected!==null,active:active!==null,...POLICY};}
    function start(ids,prior){
      stop();
      try{
        if(!prior||!Array.isArray(prior.claim_ids)||!Array.isArray(prior.corpus_ids)||
           prior.claim_ids.length+prior.corpus_ids.length>MAX)throw Error("Select up to eight approved prior insights");
        const selection={claim_ids:[...prior.claim_ids],corpus_ids:[...prior.corpus_ids]};
        const current=comparison.snapshotSelection(selection);
        if(!current)throw Error("Approved prior selection unavailable");
        bridge.start(ids);selected=selection;snapshot=current;
        return status();
      }catch(e){stop();throw e;}
    }
    function live(){
      if(!selected)return false;
      try{
        if(comparison.snapshotSelection(selected)===snapshot)return true;
      }catch{}
      stop();return false;
    }
    function queueApproved(id){return live()&&bridge.queueApproved(id);}
    function current(){
      if(!live()||!active)return null;
      try{
        const now=comparison.prepareCurrent(active.id,selected);
        if(now.status!=="material_for_review"||JSON.stringify(now)!==active.fingerprint){
          active=null;return null;
        }
        return {status:"awaiting_local_review",source_event_id:active.id,
          prior_count:now.comparisons.length,questions:now.comparisons.map(()=>({
            stage:"relevance",question:"Hvilken del av den nye kilden belyser den tidligere innsikten, og hva ligger utenfor dens rekkevidde?",
            requires_explicit_review:true})),...POLICY};
      }catch{active=null;return null;}
    }
    function readNext(){
      if(!live())return null;
      if(active&&current())return null;
      active=null;
      try{
        const row=comparison.prepareNext(selected);
        if(row.status!=="material_for_review")return null;
        active={id:row.incoming_source_event_id,fingerprint:JSON.stringify(row)};
        return current();
      }catch{stop();return null;}
    }
    // No text or source quotes leave this adapter. The existing local pilot
    // remains the only UI that can show selected comparison material.
    function dismiss(){active=null;}
    return Object.freeze({start,stop,status,queueApproved,current,readNext,dismiss});
  }
  global.AHADialecticalEventReviewAlpha=Object.freeze({create});
})(window);
