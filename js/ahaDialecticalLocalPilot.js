// Explicit, local inspection of approved material. No automatic activation.
(function(global){
  "use strict";
  const validId=id=>typeof id==="string"&&id.length>0&&id.length<=200;
  const available=x=>x&&!x.deleted_at&&!x.deletedAt&&x.archived!==true&&!["archived","rejected"].includes(x.status);
  function create({getCorpus=()=>global.AHATrainingCorpus,getMemory=()=>global.AHAMetaInsightsMemory,
    getSources=()=>global.AHASources,getNotes=()=>global.AHANotes,target=global}={}){
    const bridge=global.AHADialecticalSourceBridge.create({getCorpus,getSources,getNotes,target});
    const comparison=global.AHADialecticalComparison.create({sourceBridge:bridge,getCorpus,getMemory});
    const review=global.AHADialecticalReview.create({comparison});
    let active=null;
    function stop(){active=null;bridge.stop();}
    function list(){
      const corpus=getCorpus()?.loadCorpus?.(),sources=getSources()?.loadSourceEvents?.();
      const summary=getMemory()?.summarizeMemory?.();
      if(!Array.isArray(corpus)||!Array.isArray(sources))return {incoming:[],prior:[],status:"unavailable"};
      const rows=corpus.filter(c=>available(c)&&validId(c.id)&&c.status==="approved"&&
        c.local_only===true&&c.consent?.useForKnowledge===true);
      const incoming=bridge.listApproved();
      const prior=rows.filter(c=>c.sourceType==="insight"&&validId(c.sourceId)&&typeof c.text==="string"&&c.text.trim()&&c.text.length<=8000)
        .map(c=>({kind:"corpus",id:c.id,title:String(c.title||c.text).slice(0,120)}));
      for(const c of Array.isArray(summary?.confirmedClaims)?summary.confirmedClaims:[]){
        if(validId(c.claimId)&&typeof c.claimText==="string"&&c.claimText.trim()&&c.claimText.length<=8000)
          prior.push({kind:"claim",id:c.claimId,title:c.claimText.slice(0,120)});
      }
      return {status:"ready",incoming,prior};
    }
    function inspect(sourceId,selection){
      stop();
      try{
        bridge.start([sourceId]);
        if(!bridge.queueApproved(sourceId)){stop();return {status:"no_eligible_source",packets:[]};}
        comparison.prepareNext(selection);
        const report=review.prepare(sourceId,selection);
        if(report.status==="awaiting_explicit_review")active={sourceId,selection:{claim_ids:[...selection.claim_ids],corpus_ids:[...selection.corpus_ids]}};
        else stop();
        return report;
      }catch(error){stop();throw error;}
    }
    function current(){
      if(!active)return {status:"not_active",packets:[]};
      const report=review.prepare(active.sourceId,active.selection);
      if(report.status!=="awaiting_explicit_review")stop();
      return report;
    }
    function isCurrent(packet){
      const report=current();
      return report.packets?.some(p=>JSON.stringify(p)===JSON.stringify(packet))===true;
    }
    function submit(packet,decision){
      if(!active)throw new Error("No active comparison");
      try{return review.review(active.sourceId,active.selection,packet,decision);}
      catch(error){if(!isCurrent(packet))stop();throw error;}
    }
    // Reopen a retained historical packet using a separate, short-lived local
    // pilot so the active watcher/card is not replaced. No trust in cached text.
    function recheckHistorical(packet,decision){
      const prior=packet?.prior,incoming=packet?.incoming;
      if(!validId(prior?.record_id)||!validId(incoming?.source_event_id)||
         !["approved_insight","confirmed_self_insight"].includes(prior.kind))throw Error("Invalid retained packet");
      const selected={claim_ids:prior.kind==="confirmed_self_insight"?[prior.record_id]:[],
        corpus_ids:prior.kind==="approved_insight"?[prior.record_id]:[]};
      const verifier=create({getCorpus,getMemory,getSources,getNotes,target});
      try{
        const report=verifier.inspect(incoming.source_event_id,selected);
        const currentPacket=report.packets?.find(p=>JSON.stringify(p)===JSON.stringify(packet));
        if(!currentPacket)throw Error("Retained material is no longer current");
        return verifier.submit(currentPacket,decision);
      }finally{verifier.stop();}
    }
    return Object.freeze({list,inspect,current,isCurrent,submit,recheckHistorical,stop,
      snapshotSelection:comparison.snapshotSelection});
  }
  global.AHADialecticalLocalPilot=Object.freeze({create});
})(window);
