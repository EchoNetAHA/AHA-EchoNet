// Read-only provenance history for explicitly promoted, local Psyko insights.
// No source note reads, inference, snapshots, network or writes.
(function(global){
  "use strict";
  const MAX_NODES=24,MAX_DEPTH=6;
  const ACTIVE=new Set(["draft","suggested","accepted","edited"]);
  const LABELS=Object.freeze({extends:"Videreutvikler",challenges:"Utfordrer",qualifies:"Avgrenser",complements:"Utfyller",unresolved:"Uavklart motsetning"});
  const validId=id=>typeof id==="string"&&id.length>0&&id.length<=200;
  const validDate=value=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}T/.test(value)&&Number.isFinite(Date.parse(value))?value:"";
  const order=(a,b)=>{const x=validDate(a.created_at),y=validDate(b.created_at);return x&&y?(Date.parse(x)-Date.parse(y)||a.id.localeCompare(b.id)):x?-1:y?1:a.id.localeCompare(b.id);};
  function dialectic(p){
    const d=p?.meta?.user_dialectic;
    return d?.schema==="psyko_user_dialectic_v1"&&Object.prototype.hasOwnProperty.call(LABELS,d.relation)&&Array.isArray(d.parent_ids)&&d.parent_ids.length===2&&d.parent_ids.every(validId)&&new Set(d.parent_ids).size===2?d:null;
  }
  function eligible(input){
    if(!Array.isArray(input))return [];
    const counts=new Map();
    for(const item of input)if(validId(item?.id))counts.set(item.id,(counts.get(item.id)||0)+1);
    return input.filter(p=>p&&validId(p.id)&&counts.get(p.id)===1&&p.source_app==="aha_psychology_room"&&p.claim_kind==="personal_reflection"&&p.meta?.manual_promotion===true&&p.local_only===true&&!p.merged_into&&ACTIVE.has(p.status)&&typeof p.summary==="string"&&p.summary.trim().length>0&&p.summary.length<=1500).sort(order);
  }
  function choices(input){
    return eligible(input).map(p=>({id:p.id,label:(typeof p.title==="string"&&p.title.trim()?p.title:p.summary).slice(0,120),synthesis:Boolean(dialectic(p))})).reverse();
  }
  function build(input,rootId){
    const items=eligible(input),byId=new Map(items.map(p=>[p.id,p]));
    const empty={root_id:null,nodes:[],edges:[],missing_count:0,invalid_count:0,cycle_count:0,truncated:false};
    if(!byId.has(rootId))return empty;
    const children=new Map(),parents=new Map();
    for(const p of items){
      const d=dialectic(p);
      if(!d)continue;
      parents.set(p.id,d.parent_ids.filter(id=>byId.has(id)));
      for(const id of parents.get(p.id)){
        if(!children.has(id))children.set(id,[]);
        children.get(id).push(p.id);
      }
    }
    const chosen=new Set([rootId]),up=new Set(),down=new Set();
    let truncated=false;
    function walk(adjacency,seen){
      const queue=[[rootId,0]],visited=new Set([rootId]);
      for(let cursor=0;cursor<queue.length;cursor++){
        const [id,depth]=queue[cursor];
        for(const other of adjacency.get(id)||[]){
          if(visited.has(other))continue;
          if(depth>=MAX_DEPTH||(!chosen.has(other)&&chosen.size>=MAX_NODES)){truncated=true;continue;}
          visited.add(other);chosen.add(other);seen.add(other);queue.push([other,depth+1]);
        }
      }
    }
    walk(parents,up);walk(children,down);
    let missing=0,invalid=0;
    const raw=[];
    for(const id of chosen){
      const p=byId.get(id),d=dialectic(p);
      if(!d){if(p.meta?.user_dialectic!==undefined)invalid++;continue;}
      for(const parent of d.parent_ids){
        if(!byId.has(parent)){missing++;continue;}
        if(!chosen.has(parent))continue; // other parent outside the selected branch
        raw.push({from:parent,to:id,relation:d.relation});
      }
    }
    // Detect cycles within the displayed subgraph. Never present a cycle as a valid development path.
    const adjacency=new Map();
    for(const e of raw){if(!adjacency.has(e.from))adjacency.set(e.from,[]);adjacency.get(e.from).push(e.to);}
    function reaches(from,to){
      const queue=[from],seen=new Set();
      for(let i=0;i<queue.length;i++){const id=queue[i];if(id===to)return true;if(seen.has(id))continue;seen.add(id);queue.push(...(adjacency.get(id)||[]).filter(n=>!seen.has(n)));}
      return false;
    }
    const edges=raw.filter(e=>!reaches(e.to,e.from)),cycles=raw.length-edges.length;
    const nodes=items.filter(p=>chosen.has(p.id)).map(p=>{
      const d=dialectic(p);
      return {id:p.id,title:(typeof p.title==="string"&&p.title.trim()?p.title:p.summary).slice(0,120),summary:p.summary,created_at:validDate(p.created_at),
        role:p.id===rootId?"selected":up.has(p.id)&&down.has(p.id)?"ambiguous":up.has(p.id)?"earlier":"later",
        relation:d?.relation||null,unavailable_parents:d?d.parent_ids.filter(id=>!byId.has(id)).length:0,
        omitted_parents:d?d.parent_ids.filter(id=>byId.has(id)&&!chosen.has(id)).length:0,
        invalid_link:p.meta?.user_dialectic!==undefined&&!d};
    });
    return {root_id:rootId,nodes,edges,missing_count:missing,invalid_count:invalid,cycle_count:cycles,truncated};
  }
  global.AHAPsykoInsightHistory=Object.freeze({choices,build,labels:LABELS});
})(typeof window!=="undefined"?window:globalThis);
