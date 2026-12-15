import {projectResearchFocus,projectResearchNetwork,researchNeighbors} from "./ahaResearchSnapshotFocus.mjs";
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,fn)=>{const b=el("button",text);b.type="button";b.addEventListener("click",fn);return b;};
const outcomes={supports:"Støtter",qualifies:"Nyanserer",contradicts:"Motsier",unrelated:"Urelatert",insufficient:"Utilstrekkelig"};
const states={proposed:"Forslag",queued:"I kø",collecting:"Innhenting",review:"Til vurdering"};
const date=at=>new Date(at).toLocaleString("nb-NO",{dateStyle:"short",timeStyle:"short"});
const option=(value,label)=>{const n=el("option",label);n.value=value;return n;};
export function renderResearchExplorer(collections){
 const section=el("section",undefined,"aha-research-explorer");
 section.setAttribute("aria-label","Utforsk tankekart og tankestier");
 const network=projectResearchNetwork(collections);
 let expanded=false,topic=0,sourceId="",questionId="",eventIndex=0,networkOpen=false;
 const content=el("div",undefined,"aha-research-explorer-content");content.hidden=true;
 const toggle=button("Utforsk tankekart og tankestier",()=>{
  expanded=!expanded;content.hidden=!expanded;toggle.setAttribute("aria-expanded",String(expanded));
  if(expanded)render();
 });
 toggle.setAttribute("aria-expanded","false");section.append(toggle,content);
 function render(){
  const c=collections[topic],view=projectResearchFocus(c,{sourceId,questionId});
  questionId=view.question?.id??"";
  eventIndex=Math.max(0,Math.min(eventIndex,view.trail.length-1));
  const focus=document.activeElement?.dataset?.researchFocus;
  const fragment=document.createDocumentFragment();
  fragment.append(el("p","Dokumenterte medlemskap og registrerte vurderinger. Ikke et kart over etablerte årsakssammenhenger.","aha-research-meta"));
  const controls=el("div",undefined,"aha-research-explorer-controls");
  function select(label,key,options,value,change){
   const wrap=el("label",label),s=el("select");s.dataset.researchFocus=key;s.setAttribute("aria-label",label);
   for(const [v,t] of options)s.append(option(v,t));s.value=value;
   s.addEventListener("change",()=>{change(s.value);render();});wrap.append(s);controls.append(wrap);
  }
  select("Tema","topic",collections.map((v,i)=>[String(i),v.concept]),String(topic),v=>{topic=Number(v);sourceId="";questionId="";eventIndex=0;});
  select("Filtrer på foreldrekilde","source",[["","Alle kilder"],...c.documents.map(d=>[d.id,d.title])],sourceId,v=>{sourceId=v;questionId="";eventIndex=0;});
  select("Forskningsspørsmål","question",view.matching.length?view.matching.map(q=>[q.id,q.question]):[["","Ingen tilknyttede spørsmål"]],questionId,v=>{questionId=v;eventIndex=0;});
  fragment.append(controls);
  const overview=el("details",undefined,"aha-research-network");overview.open=networkOpen;overview.addEventListener("toggle",()=>{if(overview.isConnected)networkOpen=overview.open;});
  overview.append(el("summary","Kunnskapsnettverk · "+network.topics.length+" temaer · "+network.edges.length+" temakoblinger"),el("p","Kun delte kilder og identiske registrerte forskningsspørsmål i dette øyeblikksbildet. Ingen slutninger om faglig likhet eller årsak.","aha-research-meta"));
  const neighbors=researchNeighbors(network,topic);
  overview.append(el("strong",c.concept));
  if(!neighbors.length)overview.append(el("p","Ingen dokumenterte temakoblinger."));
  const cards=el("div",undefined,"aha-research-network-neighbors");
  for(const edge of neighbors){
   const card=el("div",undefined,"aha-research-network-neighbor");
   const visit=button(collections[edge.index].concept,()=>{topic=edge.index;sourceId="";questionId="";eventIndex=0;networkOpen=true;render();content.querySelector('[data-research-focus="topic"]')?.focus();});
   visit.dataset.researchFocus="neighbor:"+edge.index;
   card.append(visit,el("p",edge.sources.length+" delte kilder · "+edge.questions.length+" delte spørsmål","aha-research-meta"));
   const evidence=el("details");evidence.append(el("summary","Se forbindelsene"));
   const list=el("ul");
   for(const d of edge.sources)list.append(el("li",d.title));
   for(const q of edge.questions)list.append(el("li",q.question));
   evidence.append(list);card.append(evidence);cards.append(card);
  }
  overview.append(cards);fragment.append(overview);
  const map=el("section",undefined,"aha-research-focus-map");map.setAttribute("aria-label","Tankekart");
  map.append(el("h4","Tankekart"));
  if(!view.question){
   map.append(el("p","Ingen forskningsspørsmål for dette kildevalget."));
  }else{
   const center=el("div",undefined,"aha-research-focus-question");
   center.append(el("strong",view.question.question),el("p",states[view.question.state]+" · Ikke etablert kunnskap","aha-research-meta"));
   map.append(center,el("p","Tilknyttede foreldrekilder · "+(view.question.membership==="all_parent_sources"?"alle i temaet":"delvis medlemskap"),"aha-research-meta"));
   const parents=el("div",undefined,"aha-research-focus-parents");
   for(const d of view.parents){
    const node=button(d.title,()=>{sourceId=sourceId===d.id?"":d.id;eventIndex=0;render();});
    node.dataset.researchFocus="parent:"+d.id;node.setAttribute("aria-pressed",String(sourceId===d.id));parents.append(node);
   }
   map.append(parents);
   const links=el("div",undefined,"aha-research-focus-links");
   for(const d of view.parents){
    const a=el("a","Åpne "+d.title);a.href=d.url;a.target="_blank";a.rel="noopener noreferrer";links.append(a);
   }
   map.append(links);
  }
  fragment.append(map);
  const path=el("section",undefined,"aha-research-focus-path");path.setAttribute("aria-label","Tankesti");
  path.append(el("h4","Tankesti · vurderingshistorikk"));
  if(!view.trail.length)path.append(el("p","Ingen synlige vurderingshendelser for dette spørsmålet."));
  else{
   const e=view.trail[eventIndex],step=el("div",undefined,"aha-research-focus-event");
   step.setAttribute("aria-live","polite");
   step.append(el("p","Hendelse "+(eventIndex+1)+" av "+view.trail.length+" · "+date(e.at),"aha-research-meta"),el("strong",e.sourceId.replace(/^rfc/,"RFC ")+" · "+(e.action==="withdraw"?"Trukket tilbake":outcomes[e.disposition])),el("p",e.assessmentStatus==="withdrawn"?"Tilhører en tilbaketrukket vurdering.":"Registrert vurderingshistorikk, ikke faglig godkjenning.","aha-research-meta"));
   if(!view.parents.some(d=>d.id==="kg-v32:"+e.sourceId))step.append(el("p","Vurdert kilde er ikke en foreldrekilde i dette kartet.","aha-research-meta"));
   path.append(step);
   const nav=el("div",undefined,"aha-research-focus-nav");
   const previous=button("Forrige hendelse",()=>{eventIndex--;render();}),next=button("Neste hendelse",()=>{eventIndex++;render();});
   previous.dataset.researchFocus="previous";next.dataset.researchFocus="next";
   previous.disabled=eventIndex===0;next.disabled=eventIndex===view.trail.length-1;
   const position=el("label","Velg hendelse"),range=el("input");range.type="range";range.min="1";range.max=String(view.trail.length);range.value=String(eventIndex+1);range.dataset.researchFocus="position";
   range.addEventListener("change",()=>{eventIndex=Number(range.value)-1;render();});position.append(range);nav.append(previous,next,position);path.append(nav);
  }
  fragment.append(path);content.replaceChildren(fragment);
  if(focus){const n=[...content.querySelectorAll("[data-research-focus]")].find(x=>x.dataset.researchFocus===focus);if(n&&!n.disabled)n.focus();else if(focus==="next"||focus==="previous")content.querySelector('[data-research-focus="position"]')?.focus();}
 }
 return section;
}
