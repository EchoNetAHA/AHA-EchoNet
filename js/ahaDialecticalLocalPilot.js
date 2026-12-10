// Explicit, local inspection of approved material. No automatic activation.
(function(global){
  "use strict";
  const validId=id=>typeof id==="string"&&id.length>0&&id.length<=200;
  const available=x=>x&&!x.deleted_at&&!x.deletedAt&&x.archived!==true&&!["archived","rejected"].includes(x.status);
  function create({getCorpus=()=>global.AHATrainingCorpus,getMemory=()=>global.AHAMetaInsightsMemory,
    getSources=()=>global.AHASources,target=global}={}){
    const bridge=global.AHADialecticalSourceBridge.create({getCorpus,getSources,target});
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
      const incoming=[];
      for(const c of rows){
        if(!validId(c.sourceId)||typeof c.text!=="string"||!c.text.trim()||c.text.length>8000)continue;
        const src=sources.filter(s=>s?.id===c.sourceId);
        if(src.length!==1||!available(src[0])||src[0].meta?.semantic_insight_eligible!==true||
          src[0].text!==c.text||src[0].user_created!==true)continue;
        // Reuse the bridge for the definitive policy check, without event dispatch.
        const probe=global.AHADialecticalSourceBridge.create({getCorpus,getSources,target});
        try{probe.start([c.sourceId]);if(probe.queueApproved(c.sourceId))incoming.push({id:c.sourceId,title:String(c.title||"Godkjent kilde").slice(0,120)});}
        finally{probe.stop();}
      }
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
    return Object.freeze({list,inspect,current,stop});
  }
  global.AHADialecticalLocalPilot=Object.freeze({create});
})(window);
