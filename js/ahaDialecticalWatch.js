// Bounded local review discovery while the explicitly enabled page is open.
// No model inference, storage, cross-device monitoring or autonomous revision.
(function(global){
  "use strict";
  const MAX_PENDING=32,MAX_PROCESSED=64,MAX_PER_SCAN=8,MAX_BASELINE=20000,MAX_PRIORS=8,MAX_NEW_IDS=128;
  const isNote=s=>s?.source_app==="aha_notes"&&["note","note_reanalysis"].includes(s.source_type);
  const clone=x=>JSON.parse(JSON.stringify(x));
  const norm=s=>s.normalize("NFC").toLowerCase().trim().replace(/\s+/g," ");
  async function digest(text){
    if(!global.crypto?.subtle||!global.TextEncoder)throw new Error("Local digest unavailable");
    const bytes=new global.TextEncoder().encode(norm(text));
    const result=await global.crypto.subtle.digest("SHA-256",bytes);
    return Array.from(new Uint8Array(result),n=>n.toString(16).padStart(2,"0")).join("");
  }
  function create({pilot,reflections=null,hashText=digest}={}){
    if(typeof pilot?.list!=="function"||typeof pilot?.inspect!=="function"||
       typeof pilot?.current!=="function"||typeof pilot?.stop!=="function"||
       typeof pilot?.snapshotSelection!=="function")throw new TypeError("Local pilot required");
    let enabled=false,busy=false,generation=0,selection=null,priors=[],priorSnapshot=null,active=null,processed=0,admitted=0;
    const known=new Set(),pending=[],seen=new Set();
    function status(outcome="idle"){
      return {enabled,busy,outcome,active:active?clone(active):null,pending_count:pending.length,
        processed_count:processed,prior_count:priors.length,limit_reached:processed>=MAX_PROCESSED||(admitted>=MAX_NEW_IDS&&!pending.length&&!active),
        scope:"approved_current_notes",local_only:true,review_only:true,
        model_called:false,canonical_write:false,persistent_write:false};
    }
    function stop(){
      generation++;enabled=false;busy=false;selection=null;priors=[];priorSnapshot=null;active=null;processed=0;admitted=0;
      known.clear();pending.length=0;seen.clear();pilot.stop();return status("stopped");
    }
    function hasPrior(list){
      return list?.status==="ready"&&Array.isArray(list.prior)&&priors.length>0&&
        priors.every(prior=>list.prior.filter(p=>p.kind===prior.kind&&p.id===prior.id).length===1);
    }
    function scopeProblem(list){
      if(!hasPrior(list))return "prior_unavailable";
      const live=pilot.snapshotSelection(selection);
      if(live===null)return "prior_unavailable";
      return live===priorSnapshot?null:"prior_changed";
    }
    function start(value){
      stop();
      if(!value||!Array.isArray(value.claim_ids)||!Array.isArray(value.corpus_ids)||
        value.claim_ids.length+value.corpus_ids.length<1||value.claim_ids.length+value.corpus_ids.length>MAX_PRIORS)
        throw new TypeError("Select one to eight prior insights");
      for(const ids of [value.claim_ids,value.corpus_ids]){
        if(ids.some(id=>typeof id!=="string"||!id||id.length>200)||new Set(ids).size!==ids.length)
          throw new TypeError("Invalid prior selection");
      }
      priors=[...value.claim_ids.map(id=>({kind:"claim",id})),...value.corpus_ids.map(id=>({kind:"corpus",id}))];
      selection={claim_ids:[...value.claim_ids],corpus_ids:[...value.corpus_ids]};
      try{
        const list=pilot.list();
        if(!hasPrior(list))throw new Error("Prior insight unavailable");
        priorSnapshot=pilot.snapshotSelection(selection);
        if(priorSnapshot===null)throw new Error("Prior insight unavailable");
        const sources=list.incoming.filter(isNote);
        if(sources.length>MAX_BASELINE)throw new Error("Too many approved notes");
        for(const s of sources)known.add(s.id);
        enabled=true;return status("started");
      }catch(error){stop();throw error;}
    }
    function choose(packets){
      if(!Array.isArray(packets)||!packets.length)return null;
      // Explicit manual no-overlap packets can never be surfaced by a watch.
      packets=packets.filter(packet=>packet.manual_selection_only!==true);
      if(!packets.length)return null;
      // Optional session questions can prioritize existing comparison packets
      // only. No newly retrieved or fabricated packet is accepted.
      const selected=reflections?.prioritize?.(packets);
      return packets.includes(selected)?selected:packets[0];
    }
    async function scan(){
      if(!enabled)return status("disabled");
      if(busy)return status("busy");
      const epoch=generation;busy=true;
      try{
        const list=pilot.list();
        const initialProblem=scopeProblem(list);
        if(initialProblem){stop();return status(initialProblem);}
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
          if(pending.length>=MAX_PENDING||processed+pending.length>=MAX_PROCESSED||admitted>=MAX_NEW_IDS)break;
          known.add(s.id);pending.push(s.id);admitted++;
        }
        if(active){busy=false;return status("card_ready");}
        for(let i=0;i<MAX_PER_SCAN&&pending.length&&processed<MAX_PROCESSED;i++){
          const id=pending.shift();processed++;
          const report=pilot.inspect(id,selection);
          const packet=choose(report.packets);
          if(report.status!=="awaiting_explicit_review"||!packet){pilot.stop();continue;}
          const key=await hashText(packet.incoming.text);
          if(epoch!==generation||!enabled)return status("stale_discarded");
          // A source can change or be revoked while the digest is computed.
          const changedScope=scopeProblem(pilot.list());
          if(changedScope){stop();return status(changedScope);}
          const fresh=pilot.current();
          if(!fresh.packets?.some(p=>JSON.stringify(p)===JSON.stringify(packet))){pilot.stop();continue;}
          if(seen.has(key)){pilot.stop();continue;}
          const selected=choose(fresh.packets);
          if(!selected||selected.incoming.source_event_id!==packet.incoming.source_event_id||
             selected.incoming.text!==packet.incoming.text){pilot.stop();continue;}
          const finalProblem=scopeProblem(pilot.list());
          if(finalProblem){stop();return status(finalProblem);}
          seen.add(key);active=clone(selected);break;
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
    return Object.freeze({start,stop,scan,status,dismiss,maxPriors:MAX_PRIORS});
  }
  global.AHADialecticalWatch=Object.freeze({create});
})(window);
