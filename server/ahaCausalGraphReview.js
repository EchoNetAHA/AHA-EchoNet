// Structural review of an explicitly stated causal DAG. This is not a
// causal discovery algorithm and cannot verify the graph or identify a
// numerical effect. Back-door checks concern total effects in this graph.
const valid=n=>typeof n==="string"&&n.trim()===n&&n.length>0&&n.length<=60;
export function reviewCausalGraph(edges,exposure,outcome,adjustment=[]){
  if(!Array.isArray(edges)||edges.length<1||edges.length>18||!valid(exposure)||!valid(outcome)||exposure===outcome||
    !Array.isArray(adjustment)||new Set(adjustment).size!==adjustment.length||adjustment.some(x=>!valid(x)||x===exposure||x===outcome))return null;
  const nodes=new Set(),children=new Map(),parents=new Map(),seen=new Set();
  for(const e of edges){
    if(!e||!valid(e.from)||!valid(e.to)||e.from===e.to)return null;
    const key=JSON.stringify([e.from,e.to]);if(seen.has(key))return null;seen.add(key);
    nodes.add(e.from);nodes.add(e.to);
    if(!children.has(e.from))children.set(e.from,[]);
    if(!parents.has(e.to))parents.set(e.to,[]);
    children.get(e.from).push(e.to);parents.get(e.to).push(e.from);
  }
  if(nodes.size>12||!nodes.has(exposure)||!nodes.has(outcome)||adjustment.some(n=>!nodes.has(n)))return null;
  const active=new Set(),done=new Set();
  function acyclic(n){
    if(active.has(n))return false;if(done.has(n))return true;active.add(n);
    for(const x of children.get(n)??[])if(!acyclic(x))return false;
    active.delete(n);done.add(n);return true;
  }
  if([...nodes].some(n=>!acyclic(n)))return null;
  function closure(start,adj){
    const found=new Set(),queue=[...start];
    while(queue.length){const n=queue.pop();if(found.has(n))continue;found.add(n);queue.push(...(adj.get(n)??[]));}
    return found;
  }
  const paths=[];
  function walk(n,path){
    if(n===outcome){paths.push(path);return;}
    for(const next of children.get(n)??[])walk(next,[...path,next]);
  }
  walk(exposure,[exposure]);
  const indirect=paths.filter(p=>p.length>2);
  const mediators=[...new Set(indirect.flatMap(p=>p.slice(1,-1)))].sort();
  const ancestorsX=closure([exposure],parents),ancestorsY=closure([outcome],parents);
  const sharedAncestors=[...ancestorsX].filter(n=>n!==exposure&&n!==outcome&&ancestorsY.has(n)).sort();
  const descendants=closure([exposure],children);
  const forbidden=adjustment.filter(n=>descendants.has(n)).sort();
  // Back-door graph: remove arrows leaving exposure. D-separation is
  // equivalent to separation in the moralized ancestral graph of X,Y,Z.
  const backParents=new Map();
  for(const e of edges)if(e.from!==exposure){
    if(!backParents.has(e.to))backParents.set(e.to,[]);
    backParents.get(e.to).push(e.from);
  }
  function blocked(z){
    const ancestral=closure([exposure,outcome,...z],backParents),graph=new Map([...ancestral].map(n=>[n,new Set()]));
    const link=(a,b)=>{graph.get(a).add(b);graph.get(b).add(a);};
    for(const n of ancestral){
      const ps=(backParents.get(n)??[]).filter(x=>ancestral.has(x));
      for(const x of ps)link(n,x);
      for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++)link(ps[i],ps[j]);
    }
    const removed=new Set(z),visited=new Set(),queue=[exposure];
    while(queue.length){
      const n=queue.pop();if(removed.has(n)||visited.has(n))continue;
      if(n===outcome)return false;
      visited.add(n);queue.push(...graph.get(n));
    }
    return true;
  }
  const unadjustedBlocked=blocked([]),adjustedBlocked=blocked(adjustment);
  return {exposure,outcome,direct:paths.some(p=>p.length===2),indirectPaths:indirect.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),
    mediators,sharedAncestors,forbidden,adjustment:[...adjustment].sort(),unadjustedBlocked,adjustedBlocked,
    adjustmentStatus:forbidden.length?"descendant_not_allowed":adjustedBlocked?"backdoor_blocked":"backdoor_open",
    opensBackdoor:unadjustedBlocked&&!adjustedBlocked};
}
const label="«([\\p{L}\\p{N}][\\p{L}\\p{N} -]{0,59})»";
const header=/^(Årsaksmodell|Årsaksvurdering) for sak ([A-ZÆØÅ][A-ZÆØÅ0-9-]{2,39})\.$/u;
const arrow=new RegExp("^I modellen går en pil fra "+label+" til "+label+"\\.$","u");
const question=new RegExp("^Vurder total sammenheng fra "+label+" til "+label+"\\.$","u");
const adjust=new RegExp("^Foreslått kontrollvariabel er "+label+"\\.$","u");
function read(text,source){
  if(typeof text!=="string"||text.length>420||!text.trimEnd().endsWith("."))return null;
  const spans=[];let start=0;
  for(const m of text.matchAll(/\.(?=\s|$)/gu)){
    const end=m.index+1,raw=text.slice(start,end),quote=raw.trim();if(!quote)return null;
    const offset=start+raw.indexOf(quote);spans.push({source,quote,start:offset,end:offset+quote.length});start=end;
  }
  if(text.slice(start).trim()||spans.length<2||spans.length>19)return null;
  const [h,...body]=spans,m=header.exec(h.quote);if(!m)return null;
  const doc={role:m[1],id:m[2],header:h,edges:[],questions:[],adjustment:[]};
  for(const evidence of body){
    let a;
    if(doc.role==="Årsaksmodell"&&(a=arrow.exec(evidence.quote)))doc.edges.push({from:a[1],to:a[2],evidence});
    else if(doc.role==="Årsaksvurdering"&&(a=question.exec(evidence.quote)))doc.questions.push({exposure:a[1],outcome:a[2],evidence});
    else if(doc.role==="Årsaksvurdering"&&(a=adjust.exec(evidence.quote)))doc.adjustment.push({node:a[1],evidence});
    else return null;
  }
  return doc;
}
export function reviewScopedCausalGraph(pair){
  const docs=["note","article"].map(source=>read(pair?.[source],source));
  if(docs.some(d=>!d)||docs[0].role===docs[1].role||docs[0].id!==docs[1].id)return null;
  const model=docs.find(d=>d.role==="Årsaksmodell"),query=docs.find(d=>d.role==="Årsaksvurdering");
  if(query.questions.length!==1)return null;
  const q=query.questions[0],r=reviewCausalGraph(model.edges,q.exposure,q.outcome,query.adjustment.map(x=>x.node));
  return r?{...r,id:model.id,edges:model.edges,question:q,adjustmentEvidence:query.adjustment,scopeEvidence:docs.map(x=>x.header)}:null;
}
export function causalGraphCandidate(pair){
  const r=reviewScopedCausalGraph(pair);if(!r)return null;
  const parts=["I den oppgitte modellen for "+r.id+" er det "+(r.direct?"en direkte":"ingen direkte")+" modellpil fra «"+r.exposure+"» til «"+r.outcome+"»."];
  if(r.mediators.length)parts.push("Mellomledd i modellens rettede veier: "+r.mediators.join(", ")+".");
  if(r.sharedAncestors.length)parts.push("Felles forløpere i modellen: "+r.sharedAncestors.join(", ")+".");
  parts.push(r.unadjustedBlocked?"Uten kontroll er bakdørsveiene stengt i modellen.":"Uten kontroll finnes en åpen bakdørsvei i modellen.");
  if(r.adjustment.length){
    parts.push(r.adjustmentStatus==="descendant_not_allowed"?"Foreslått kontroll omfatter et etterfølgende ledd i modellen og består ikke det valgte bakdørskriteriet.":r.opensBackdoor?"Den foreslåtte kontrollen åpner en bakdørsvei i modellen.":r.adjustedBlocked?"Foreslått kontroll stenger bakdørsveiene i modellen.":"En bakdørsvei står fortsatt åpen med foreslått kontroll.");
  }
  const insight=parts.join(" ");if(insight.length>600)return null;
  return {type:r.adjustmentStatus==="backdoor_blocked"?"pattern":"tension",confidence:"medium",causal_status:"not_causal",insight,
    abstraction:"Retningen på modellpilene skiller mellom mellomledd, felles forløpere og alternative veier. Kontrollvariabler må vurderes ut fra nettverksstrukturen, ikke bare samvariasjon.",
    why_it_matters:"Undersøk om modellen omfatter relevante variabler og om pilretningene og målingene har selvstendig belegg før en effekt estimeres.",
    uncertainty:"Dette er en strukturell kontroll av den oppgitte grafen, ikke bevis for at pilene er riktige eller at en faktisk effekt kan identifiseres. Uobserverte variabler og datakvalitet er ikke verifisert.",
    evidence:[pair.note.trim(),pair.article.trim()].map(quote=>({quote,role:"supports"}))};
}
