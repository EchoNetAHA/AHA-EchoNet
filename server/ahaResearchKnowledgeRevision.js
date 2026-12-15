// Append-only event replay with exact-version dependencies and deterministic review outbox.
export function replayResearchKnowledge(events,subscriptions=[]){
  const id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
  const text=x=>typeof x==="string"&&x.trim().length>0&&x.length<=4000;
  const unique=a=>Array.isArray(a)&&a.every(id)&&new Set(a).size===a.length;
  if(!Array.isArray(events)||events.length>2000||!Array.isArray(subscriptions)||subscriptions.length>1000||
    subscriptions.some(s=>!s||!id(s.claim)||!id(s.product)||!id(s.item))||
    new Set(subscriptions.map(s=>JSON.stringify([s.claim,s.product,s.item]))).size!==subscriptions.length)return null;
  const versions=new Map(),heads=new Map(),journal=[],outbox=[],ids=new Set();
  const allowed=["register","revise","withdraw","contest"];
  for(const e of events){
    if(!e||!id(e.id)||ids.has(e.id)||!id(e.claim)||!id(e.scope)||!allowed.includes(e.action)||
      !text(e.evidenceRef)||!text(e.reason)||!id(e.reviewRef))return null;
    const prior=heads.get(e.claim);
    if(e.action==="register"){
      if(prior||e.expected!==null)return null;
    }else if(!prior||e.expected!==prior.id||prior.scope!==e.scope)return null;
    const substantive=e.action==="register"||e.action==="revise";
    if(substantive){
      if(!text(e.statement)||!unique(e.dependsOn)||e.dependsOn.length>32)return null;
      for(const dep of e.dependsOn){
        const d=versions.get(dep);
        if(!d||d.status!=="active"||heads.get(d.claim)!==d||d.claim===e.claim)return null;
      }
      // An updated claim cannot depend on a conclusion derived from an older
      // version of itself, even if that conclusion is still active today.
      const seen=new Set();
      function reachesClaim(v){
        if(v.claim===e.claim)return true;
        if(seen.has(v.id))return false;
        seen.add(v.id);
        return v.dependsOn.some(d=>reachesClaim(versions.get(d)));
      }
      if(e.dependsOn.some(d=>reachesClaim(versions.get(d))))return null;
    }else if(e.statement!==undefined||e.dependsOn!==undefined)return null;
    const before=new Map([...heads].map(([k,v])=>[k,{version:v.id,status:v.status}]));
    if(prior)prior.status="superseded";
    const next={id:e.id,claim:e.claim,scope:e.scope,previous:prior?.id??null,action:e.action,
      statement:substantive?e.statement:prior.statement,dependsOn:substantive?[...e.dependsOn]:[...prior.dependsOn],
      evidenceRef:e.evidenceRef,reviewRef:e.reviewRef,reason:e.reason,status:substantive?"active":e.action==="withdraw"?"withdrawn":"contested"};
    versions.set(next.id,next);heads.set(next.claim,next);ids.add(next.id);
    // Exact-version dependencies: a new version never silently repairs an old
    // derivation. All descendants are invalidated in topological event order.
    for(const v of versions.values()){
      if(v.status!=="active"||heads.get(v.claim)!==v)continue;
      if(v.dependsOn.some(dep=>{const d=versions.get(dep);return d.status!=="active"||heads.get(d.claim)!==d;}))v.status="stale";
    }
    const changes=[];
    for(const [claim,v] of heads){
      const old=before.get(claim);
      if(old?.version===v.id&&old.status===v.status)continue;
      const change={claim,from:old??null,to:{version:v.id,status:v.status}};
      changes.push(change);
      for(const s of subscriptions.filter(x=>x.claim===claim)){
        outbox.push({id:JSON.stringify([e.id,s.claim,s.product,s.item]),event:e.id,claim,product:s.product,item:s.item,
          version:v.id,status:v.status,action:v.status==="active"?"review-update":"review-withdrawal",delivery:"pending"});
      }
    }
    journal.push({id:e.id,claim:e.claim,action:e.action,changes});
  }
  return {versions:[...versions.values()],heads:[...heads.values()].map(v=>({claim:v.claim,scope:v.scope,version:v.id,status:v.status})),
    journal,outbox,reopened:[...heads.values()].filter(v=>["stale","withdrawn","contested"].includes(v.status)).map(v=>({claim:v.claim,version:v.id,reason:v.status})),
    publication:"review-required"};
}
