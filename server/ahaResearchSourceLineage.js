// Claim-scoped, explicitly attested provenance; no inferred independence.
export function auditResearchSources(claim,records,selected){
  const id=x=>typeof x==="string"&&x.length>0&&x.length<=160&&x.trim()===x;
  const unique=a=>Array.isArray(a)&&a.every(id)&&new Set(a).size===a.length;
  if(!id(claim)||!Array.isArray(records)||!records.length||records.length>128||!unique(selected)||!selected.length||selected.length>16||
    records.some(x=>!x||x.claim!==claim||!id(x.id)||!["primary","derived","unknown"].includes(x.kind)||!unique(x.parents)||!unique(x.risks)||
      typeof x.lineageComplete!=="boolean"||typeof x.risksComplete!=="boolean"||!id(x.evidence)||
      (x.kind==="primary"&&x.parents.length)||(x.kind==="derived"&&!x.parents.length)||
      (x.kind==="unknown"&&x.lineageComplete))||
    new Set(records.map(x=>x.id)).size!==records.length)return null;
  const byId=new Map(records.map(x=>[x.id,x]));
  if(selected.some(x=>!byId.has(x)))return null;
  const sorted=s=>[...s].sort();
  function trace(start){
    const ancestors=new Set(),roots=new Set(),risks=new Set(),missing=new Set(),cycles=new Set(),incomplete=new Set(),riskUnknown=new Set(),active=new Set(),done=new Set();
    function visit(n){
      if(active.has(n)){cycles.add(n);return;}
      if(done.has(n))return;
      ancestors.add(n);
      const x=byId.get(n);
      if(!x){missing.add(n);done.add(n);return;}
      active.add(n);
      if(x.kind==="primary")roots.add(n);
      if(!x.lineageComplete||x.kind==="unknown")incomplete.add(n);
      if(!x.risksComplete)riskUnknown.add(n);
      for(const risk of x.risks)risks.add(risk);
      for(const p of [...x.parents].sort())visit(p);
      active.delete(n);done.add(n);
    }
    visit(start);
    return {id:start,ancestors:sorted(ancestors),roots:sorted(roots),risks:sorted(risks),
      missing:sorted(missing),cycles:sorted(cycles),incomplete:sorted(incomplete),riskUnknown:sorted(riskUnknown),
      lineageComplete:!missing.size&&!cycles.size&&!incomplete.size&&roots.size>0,
      risksComplete:!missing.size&&!cycles.size&&!riskUnknown.size&&!incomplete.size};
  }
  const sources=[...selected].sort().map(trace),pairs=[];
  const intersect=(a,b)=>a.filter(x=>b.includes(x));
  for(let i=0;i<sources.length;i++)for(let j=i+1;j<sources.length;j++){
    const a=sources[i],b=sources[j], sharedAncestors=intersect(a.ancestors,b.ancestors),sharedRoots=intersect(a.roots,b.roots),sharedRisks=intersect(a.risks,b.risks);
    const status=sharedAncestors.length?"shared-lineage":sharedRisks.length?"shared-risk":
      a.lineageComplete&&b.lineageComplete&&a.risksComplete&&b.risksComplete?"documented-disjoint":"unresolved";
    pairs.push({sources:[a.id,b.id],status,sharedAncestors,sharedRoots,sharedRisks});
  }
  // Maximum pairwise disjoint set under documented graph/risk declarations,
  // not a count of statistically independent observations.
  const eligible=sources.filter(s=>s.lineageComplete&&s.risksComplete).map(s=>s.id);
  const allowed=new Set(pairs.filter(p=>p.status==="documented-disjoint").map(p=>JSON.stringify(p.sources)));
  let best=[];
  function choose(index,subset){
    if(subset.length>best.length)best=subset.slice();
    if(subset.length+eligible.length-index<=best.length)return;
    for(let i=index;i<eligible.length;i++){
      const n=eligible[i];
      if(subset.every(x=>allowed.has(JSON.stringify([x,n]))))choose(i+1,[...subset,n]);
    }
  }
  choose(0,[]);
  return {claim,sourceCount:sources.length,knownRootIds:sorted(new Set(sources.flatMap(s=>s.roots))),
    sources,pairs,documentedDisjointCount:best.length,documentedDisjointSet:best,
    statisticalIndependence:"not-established",evidence:records.filter(x=>sources.some(s=>s.ancestors.includes(x.id))).map(x=>({id:x.id,evidence:x.evidence})).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)};
}
export function auditResearchMethodSources(claim,records,methods){
  if(!Array.isArray(methods)||!methods.length||methods.length>8||methods.some(m=>!m||typeof m.id!=="string"||!m.id.trim()||!Array.isArray(m.sourceIds)||!m.sourceIds.length||m.sourceIds.some(x=>typeof x!=="string")||new Set(m.sourceIds).size!==m.sourceIds.length)||new Set(methods.map(m=>m.id)).size!==methods.length)return null;
  const audit=auditResearchSources(claim,records,[...new Set(methods.flatMap(m=>m.sourceIds))]);
  if(!audit)return null;
  const pairs=[];
  for(let i=0;i<methods.length;i++)for(let j=i+1;j<methods.length;j++){
    const a=methods[i],b=methods[j];
    const relations=a.sourceIds.flatMap(x=>b.sourceIds.map(y=>x===y?{sources:[x,y],status:"shared-source"}:audit.pairs.find(p=>p.sources.includes(x)&&p.sources.includes(y))));
    const statuses=relations.map(x=>x.status);
    pairs.push({methods:[a.id,b.id],status:statuses.some(s=>s==="shared-source"||s==="shared-lineage")?"shared-lineage":statuses.includes("shared-risk")?"shared-risk":statuses.every(s=>s==="documented-disjoint")?"documented-disjoint":"unresolved",relations});
  }
  return {audit,methodPairs:pairs,statisticalIndependence:"not-established"};
}
