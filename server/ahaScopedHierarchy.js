// Scoped, explicit universal inheritance. Category membership is directional:
// a subclass inherits a stated universal property, never the converse.
// Non-universal claims are retained, never projected onto an individual.
const label="«([\\p{L}\\p{N}][\\p{L}\\p{N} -]{0,59})»";
const header=/^(Begrepsmodell|Tilfeller) for vurdering ([A-ZÆØÅ][A-ZÆØÅ0-9-]{2,39})\.$/u;
const subclass=new RegExp("^"+label+" er en underkategori av "+label+"\\.$","u");
const property=new RegExp("^Alle tilfeller av "+label+" har (ikke )?egenskapen "+label+"\\.$","u");
const quantifiedProperty=new RegExp("^(De fleste|Noen|Ingen) tilfeller av "+label+" har egenskapen "+label+"\\.$","u");
const conditionalProperty=new RegExp("^Alle tilfeller av "+label+" har (ikke )?egenskapen "+label+" (dersom de har egenskapen|med unntak av tilfeller med egenskapen) "+label+"\\.$","u");
const observedProperty=new RegExp("^"+label+" har (ikke )?egenskapen "+label+"\\.$","u");
const member=new RegExp("^"+label+" er et tilfelle av "+label+"\\.$","u");
const query=new RegExp("^Vurder om "+label+" har egenskapen "+label+"\\.$","u");
function spans(text){
  if(typeof text!=="string"||text.length>420||!text.trimEnd().endsWith("."))return null;
  const out=[];let start=0;
  for(const match of text.matchAll(/\.(?=\s|$)/gu)){
    const end=match.index+1,raw=text.slice(start,end),quote=raw.trim();
    if(!quote)return null;
    const offset=start+raw.indexOf(quote);
    out.push({quote,start:offset,end:offset+quote.length});start=end;
  }
  return text.slice(start).trim()||out.length<2||out.length>12?null:out;
}
function read(text,source){
  const list=spans(text);if(!list)return null;
  const [h,...body]=list,m=header.exec(h.quote);if(!m)return null;
  const doc={role:m[1],scope:m[2],scopeEvidence:{source,...h},edges:[],properties:[],members:[],queries:[],facts:[]};
  for(const span of body){
    const evidence={source,...span};let match;
    if(doc.role==="Begrepsmodell"){
      if((match=subclass.exec(span.quote)))doc.edges.push({child:match[1],parent:match[2],evidence});
      else if((match=property.exec(span.quote)))doc.properties.push({category:match[1],property:match[3],value:!match[2],quantifier:"all",evidence});
      else if((match=quantifiedProperty.exec(span.quote)))doc.properties.push({category:match[2],property:match[3],value:match[1]!=="Ingen",quantifier:match[1]==="Ingen"?"all":match[1]==="Noen"?"some":"most",evidence});
      else if((match=conditionalProperty.exec(span.quote))){
        if(match[3]===match[5])return null;
        doc.properties.push({category:match[1],property:match[3],value:!match[2],quantifier:"all",condition:{property:match[5],value:match[4]==="dersom de har egenskapen"},evidence});
      }
      else return null;
    }else{
      if((match=member.exec(span.quote)))doc.members.push({instance:match[1],category:match[2],evidence});
      else if((match=query.exec(span.quote)))doc.queries.push({instance:match[1],property:match[2],evidence});
      else if((match=observedProperty.exec(span.quote)))doc.facts.push({instance:match[1],property:match[3],value:!match[2],evidence});
      else return null;
    }
  }
  return doc;
}
export function reasonFromHierarchy(pair){
  const docs=["note","article"].map(s=>read(pair?.[s],s));
  if(docs.some(d=>!d)||docs[0].scope!==docs[1].scope||docs[0].role===docs[1].role)return null;
  const model=docs.find(d=>d.role==="Begrepsmodell"),cases=docs.find(d=>d.role==="Tilfeller");
  if(!model.edges.length||!model.properties.length||cases.queries.length!==1||!cases.members.length)return null;
  const q=cases.queries[0];
  if([...cases.members,...cases.facts].some(m=>m.instance!==q.instance))return null;
  const categories=new Set([...model.edges.flatMap(e=>[e.child,e.parent]),...model.properties.map(p=>p.category),...cases.members.map(m=>m.category)]);
  const properties=new Set([...model.properties.flatMap(p=>[p.property,...(p.condition?[p.condition.property]:[])]),...cases.facts.map(f=>f.property),q.property]);
  // Strict typing: instances, class labels and property labels stay separate.
  if(categories.has(q.instance)||properties.has(q.instance)||[...properties].some(x=>categories.has(x)))return null;
  const parents=new Map(),seenEdges=new Set(),seenMembers=new Set(),seenProperties=new Set();
  for(const e of model.edges){
    const key=JSON.stringify([e.child,e.parent]);
    if(e.child===e.parent||seenEdges.has(key))return null;
    seenEdges.add(key);if(!parents.has(e.child))parents.set(e.child,[]);parents.get(e.child).push(e);
  }
  for(const m of cases.members){if(seenMembers.has(m.category))return null;seenMembers.add(m.category);}
  for(const p of model.properties){
    const key=JSON.stringify([p.category,p.property,p.quantifier,p.condition??null]);
    if(seenProperties.has(key))return null;seenProperties.add(key);
  }
  const active=new Set(),done=new Set();
  function acyclic(node){
    if(active.has(node))return false;
    if(done.has(node))return true;
    active.add(node);
    for(const e of parents.get(node)??[])if(!acyclic(e.parent))return false;
    active.delete(node);done.add(node);return true;
  }
  if([...categories].some(n=>!acyclic(n)))return null;
  // Keep a complete evidence path for every applicable universal statement.
  const reachable=new Map(),queue=[...cases.members].sort((a,b)=>a.category<b.category?-1:a.category>b.category?1:0).map(m=>({category:m.category,path:[m]}));
  while(queue.length){
    const item=queue.shift();if(reachable.has(item.category))continue;
    reachable.set(item.category,item.path);
    const next=[...(parents.get(item.category)??[])].sort((a,b)=>a.parent<b.parent?-1:a.parent>b.parent?1:0);
    for(const e of next)queue.push({category:e.parent,path:[...item.path,e]});
  }
  const applicable=model.properties.filter(p=>reachable.has(p.category));
  const relevant=applicable.filter(p=>p.property===q.property);
  const conditionNames=new Set(relevant.flatMap(p=>p.condition?[p.condition.property]:[]));
  const facts=new Map();
  for(const f of cases.facts){
    if(!conditionNames.has(f.property)||facts.has(f.property))return null;
    // Reject a directly observed condition that contradicts a universal
    // statement already applicable to this instance.
    if(applicable.some(p=>p.property===f.property&&p.quantifier==="all"&&!p.condition&&p.value!==f.value))return null;
    facts.set(f.property,f);
  }
  const supports=[],limited=[],blocked=[];
  for(const p of relevant){
    const path=[...reachable.get(p.category),p];
    if(p.quantifier!=="all"){limited.push({quantifier:p.quantifier,path});continue;}
    if(p.condition){
      const fact=facts.get(p.condition.property);
      if(!fact||fact.value!==p.condition.value){
        blocked.push({reason:fact?"condition_not_met":"condition_unknown",path,...(fact?{fact}:{})});
        continue;
      }
      path.push(fact);
    }
    supports.push({value:p.value,path});
  }
  if(supports.some(x=>x.value)&&supports.some(x=>!x.value))return null;
  // An exception removes the rule's applicability; it does not imply the
  // opposite property. Missing condition evidence stays unknown.
  return {scope:model.scope,instance:q.instance,property:q.property,value:supports.length?supports[0].value:null,
    categories:[...reachable.keys()].sort(),supports,limited,blocked,query:q,scopeEvidence:docs.map(d=>d.scopeEvidence)};
}
export function scopedHierarchyCandidate(pair){
  const r=reasonFromHierarchy(pair);if(!r)return null;
  const quotes=[pair.note.trim(),pair.article.trim()];
  const conclusion=r.value===null?"Om «"+r.instance+"» har egenskapen «"+r.property+"», er uavklart i modellen.":
    "Ifølge modellen har «"+r.instance+"» "+(r.value?"":"ikke ")+"egenskapen «"+r.property+"».";
  const insight=[...quotes].sort().join(" ")+" "+conclusion;
  if(insight.length>600)return null;
  return {type:"pattern",confidence:"medium",causal_status:"not_causal",insight,
    abstraction:r.limited.length||r.blocked.length||r.supports.some(x=>x.path.some(p=>p.condition))?"En ikke-universell generalisering fastslår ikke egenskapen til et enkelttilfelle. En betinget regel krever dokumentasjon på at vilkåret er oppfylt; et unntak fastslår ikke motsatt egenskap.":"En uttrykkelig universell egenskap kan overføres fra en kategori til dokumenterte enkelttilfeller via underkategorier. Kategoritilhørighet er ikke begrepsidentitet.",
    why_it_matters:r.value===null?"Undersøk egenskapen direkte, eller dokumenter et anvendelig universelt vilkår. Ikke bruk en generell tendens som bevis for enkelttilfellet.":"Kontroller kategoriens avgrensning og om den universelle regelen har unntak.",
    uncertainty:"Slutningen gjelder den oppgitte begrepsmodellen. Kildenes klassifisering og universelle egenskaper er ikke kontrollert mot uavhengige observasjoner.",
    evidence:quotes.map(quote=>({quote,role:"supports"}))};
}
