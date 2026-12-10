// Bounded local review discovery while the explicitly enabled page is open.
// No model inference, storage, cross-device monitoring or autonomous revision.
(function(global){
  "use strict";
  const MAX_PENDING=32,MAX_PROCESSED=64,MAX_PER_SCAN=8,MAX_BASELINE=20000;
  const isNote=s=>s?.source_app==="aha_notes"&&["note","note_reanalysis"].includes(s.source_type);
  const clone=x=>JSON.parse(JSON.stringify(x));
  const norm=s=>s.normalize("NFC").toLowerCase().trim().replace(/\s+/g," ");
  async function digest(text){
    if(!global.crypto?.subtle||!global.TextEncoder)throw new Error("Local digest unavailable");
    const bytes=new global.TextEncoder().encode(norm(text));
    const result=await global.crypto.subtle.digest("SHA-256",bytes);
    return Array.from(new Uint8Array(result),n=>n.toString(16).padStart(2,"0")).join("");
  }
  function create({pilot,hashText=digest}={}){
    if(typeof pilot?.list!=="function"||typeof pilot?.inspect!=="function"||
       typeof pilot?.current!=="function"||typeof pilot?.stop!=="function")throw new TypeError("Local pilot required");
    let enabled=false,busy=false,generation=0,selection=null,prior=null,active=null,processed=0;
    const known=new Set(),pending=[],seen=new Set();
    function status(outcome="idle"){
      return {enabled,busy,outcome,active:active?clone(active):null,pending_count:pending.length,
        processed_count:processed,limit_reached:processed>=MAX_PROCESSED,
        scope:"approved_current_notes",local_only:true,review_only:true,
        model_called:false,canonical_write:false,persistent_write:false};
    }
    function stop(){
      generation++;enabled=false;busy=false;selection=null;prior=null;active=null;processed=0;
      known.clear();pending.length=0;seen.clear();pilot.stop();return status("stopped");
    }
    function hasPrior(list){
      return list?.status==="ready"&&Array.isArray(list.prior)&&
        list.prior.filter(p=>p.kind===prior?.kind&&p.id===prior?.id).length===1;
    }
    function start(value){
      stop();
      if(!value||!Array.isArray(value.claim_ids)||!Array.isArray(value.corpus_ids)||
        value.claim_ids.length+value.corpus_ids.length!==1)throw new TypeError("Select exactly one prior insight");
      const id=value.claim_ids[0]||value.corpus_ids[0];
      if(typeof id!=="string"||!id||id.length>200)throw new TypeError("Invalid prior selection");
      prior={kind:value.claim_ids.length?"claim":"corpus",id};
      selection={claim_ids:[...value.claim_ids],corpus_ids:[...value.corpus_ids]};
      try{
        const list=pilot.list();
        if(!hasPrior(list))throw new Error("Prior insight unavailable");
        const sources=list.incoming.filter(isNote);
        if(sources.length>MAX_BASELINE)throw new Error("Too many approved notes");
        for(const s of sources)known.add(s.id);
        enabled=true;return status("started");
      }catch(error){stop();throw error;}
    }
    async function scan(){
      if(!enabled)return status("disabled");
      if(busy)return status("busy");
      const epoch=generation;busy=true;
      try{
        const list=pilot.list();
        if(!hasPrior(list)){stop();return status("prior_unavailable");}
        // Recheck the current card against live source and prior approval before reuse.
        if(active){
          const report=pilot.current();
          if(!report.packets?.some(p=>JSON.stringify(p)===JSON.stringify(active))){
            active=null;pilot.stop();
          }
        }
        const sources=list.incoming.filter(isNote);
        const live=new Set(sources.map(s=>s.id));
        for(let i=pending.length-1;i>=0;i--)if(!live.has(pending[i]))pending.splice(i,1);
        for(const s of sources){
          if(known.has(s.id))continue;
          if(pending.length>=MAX_PENDING||processed+pending.length>=MAX_PROCESSED)break;
          known.add(s.id);pending.push(s.id);
        }
        if(active){busy=false;return status("card_ready");}
        for(let i=0;i<MAX_PER_SCAN&&pending.length&&processed<MAX_PROCESSED;i++){
          const id=pending.shift();processed++;
          const report=pilot.inspect(id,selection);
          const packet=report.packets?.[0];
          if(report.status!=="awaiting_explicit_review"||!packet){pilot.stop();continue;}
          const key=await hashText(packet.incoming.text);
          if(epoch!==generation||!enabled)return status("stale_discarded");
          // A source can change or be revoked while the digest is computed.
          const fresh=pilot.current();
          if(!fresh.packets?.some(p=>JSON.stringify(p)===JSON.stringify(packet))){pilot.stop();continue;}
          if(seen.has(key)){pilot.stop();continue;}
          seen.add(key);active=clone(packet);break;
        }
        busy=false;return status(active?"card_ready":"no_new_connection");
      }catch{
        if(epoch===generation){stop();return status("review_unavailable");}
        return status("stale_discarded");
      }finally{if(epoch===generation)busy=false;}
    }
    function dismiss(){
      if(!enabled||busy)return status("not_ready");
      active=null;pilot.stop();return status("dismissed");
    }
    return Object.freeze({start,stop,scan,status,dismiss});
  }
  global.AHADialecticalWatch=Object.freeze({create});
})(window);
