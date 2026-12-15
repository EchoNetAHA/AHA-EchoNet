// Session-only public editorial research-map preview. Imported JSON is not
// authenticated evidence. All text is rendered inertly, no remote fetch/write.
const root=document.getElementById("research-map-workspace");
if(root){
 const $=id=>root.querySelector("#"+id), types={research_hypothesis:"Hypotese",research_article:"Artikkel",research_article_version:"Kildeversjon",research_review:"Faglig vurdering",research_gap:"Forskningsbehov",concept:"Fagområde"};
 const relations={curated_support:"Støtter",curated_counterevidence:"Motbevis",editorial_disagreement:"Uenige vurderinger",version_conflict:"Versjonskonflikt",evidence_not_established:"Belegg uavklart",editorial_domain_assignment:"Fagområde",version_of:"Versjon av",reviews_version:"Vurderer versjon",assessment_for_hypothesis:"Vurdering av hypotese",shared_lineage:"Felles forskningsgrunnlag",shared_risk:"Felles risiko",followup_for:"Oppfølging av"};
 const str=(s,n)=>typeof s==="string"&&s.length>0&&s.length<=n&&s.trim().length>0;
 const sha=s=>typeof s==="string"&&/^[a-f0-9]{64}$/.test(s);
 const allowed=(obj,keys)=>Object.keys(obj).every(k=>keys.includes(k));
 let data=null,selected=null,epoch=0;
 const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const svg=(tag,attrs)=>{const e=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
 function parse(raw){
  if(!raw||raw.schema!=="aha_research_map_export_v1"||raw.publicationAllowed!==false||raw.graphWrite!==false||!sha(raw.mapDigest)||!Array.isArray(raw.nodes)||!raw.nodes.length||raw.nodes.length>1024||!Array.isArray(raw.edges)||raw.edges.length>2048)throw Error("invalid");
  const ids=new Set();
  const nodes=raw.nodes.map(n=>{
   if(!n||!allowed(n,["id","nodeType","label","revision"])||!str(n.id,160)||ids.has(n.id)||!Object.hasOwn(types,n.nodeType)||!str(n.label,4000)||!sha(n.revision))throw Error("node");
   ids.add(n.id);return {id:n.id,nodeType:n.nodeType,label:n.label,revision:n.revision};
  });
  const edgeIds=new Set();
  const edges=raw.edges.map(e=>{
   if(!e||!allowed(e,["id","from","to","relationType"])||!str(e.id,160)||edgeIds.has(e.id)||!ids.has(e.from)||!ids.has(e.to)||e.from===e.to||!Object.hasOwn(relations,e.relationType))throw Error("edge");
   edgeIds.add(e.id);return {id:e.id,from:e.from,to:e.to,relationType:e.relationType};
  });
  return {nodes,edges};
 }
 function pick(id){selected=id;render();}
 function render(){
  const list=$("research-map-list"),detail=$("research-map-detail"),canvas=$("research-map-network");
  list.replaceChildren();detail.replaceChildren();canvas.replaceChildren();
  if(!data){$("research-map-counts").textContent="Ingen forskningskart åpnet.";detail.textContent="Åpne et eksportert forskningskart for å utforske forbindelsene.";return;}
  const byId=new Map(data.nodes.map(n=>[n.id,n])),filter=$("research-map-filter").value,query=$("research-map-search").value.trim().toLocaleLowerCase("nb");
  const matches=data.nodes.filter(n=>(filter==="all"||n.nodeType===filter)&&(!query||n.label.toLocaleLowerCase("nb").includes(query)));
  $("research-map-counts").textContent=data.nodes.length+" noder · "+data.edges.length+" forbindelser · "+matches.length+" treff";
  if(!matches.some(n=>n.id===selected))selected=matches[0]?.id??null;
  for(const n of matches.slice(0,80)){
   const b=make("button",undefined,"research-map-node");b.type="button";b.setAttribute("aria-pressed",String(n.id===selected));b.append(make("small",types[n.nodeType]),make("span",n.label));b.onclick=()=>pick(n.id);list.append(b);
  }
  if(matches.length>80)list.append(make("p","Viser 80 treff. Avgrens med søk eller type.","muted"));
  if(!selected){detail.textContent="Ingen treff.";return;}
  const n=byId.get(selected),links=data.edges.filter(e=>e.from===selected||e.to===selected);
  detail.append(make("p",types[n.nodeType],"eyebrow"),make("h3",n.label),make("p",links.length+" registrerte forbindelser. Faglig gyldighet må kontrolleres i originalsystemet.","muted"));
  const neighbors=[...new Set(links.map(e=>e.from===selected?e.to:e.from))].slice(0,8);
  const drawing=svg("svg",{viewBox:"0 0 320 220",role:"img","aria-label":"Nettverk rundt valgt forskningsnode"});
  const points=neighbors.map((id,i)=>({id,x:160+125*Math.cos(i*2*Math.PI/neighbors.length-Math.PI/2),y:110+83*Math.sin(i*2*Math.PI/neighbors.length-Math.PI/2)}));
  for(const p of points)drawing.append(svg("line",{x1:160,y1:110,x2:p.x,y2:p.y,stroke:"currentColor","stroke-opacity":".35"}));
  drawing.append(svg("circle",{cx:160,cy:110,r:21,fill:"#234f42"}));
  for(const [i,p] of points.entries()){const g=svg("g",{});g.append(svg("circle",{cx:p.x,cy:p.y,r:15,fill:"#64748b"}));const t=svg("text",{x:p.x,y:p.y+4,"text-anchor":"middle",fill:"white","font-size":"10"});t.textContent=String(i+1);g.append(t);drawing.append(g);}
  canvas.append(drawing);
  const nav=make("div",undefined,"research-map-related");
  for(const [i,other] of neighbors.entries()){
   const target=byId.get(other),labels=[...new Set(links.filter(e=>e.from===other||e.to===other).map(e=>relations[e.relationType]))];
   const b=make("button",undefined,"research-map-node");b.type="button";b.append(make("small",(i+1)+" · "+labels.join(" / ")),make("span",target.label));b.onclick=()=>{$("research-map-filter").value="all";$("research-map-search").value="";pick(other);};nav.append(b);
  }
  if(links.length&&!neighbors.length)nav.append(make("p","Ingen navigerbare forbindelser."));
  if(new Set(links.map(e=>e.from===selected?e.to:e.from)).size>8)nav.append(make("p","Viser åtte nærmeste registrerte naboer.","muted"));
  detail.append(nav);
 }
 $("research-map-file").addEventListener("change",async e=>{
  const turn=++epoch,file=e.target.files?.[0];data=null;selected=null;render();
  if(!file)return;
  try{
   if(file.size>2000000||!$("research-map-consent").checked)throw Error("approval");
   const next=parse(JSON.parse(await file.text()));
   if(turn!==epoch)return;
   data=next;$("research-map-status").textContent="Lokalt importert forskningskart · avsender og faglig gyldighet er ikke verifisert.";render();
  }catch{if(turn===epoch)$("research-map-status").textContent="Import avvist. Kontroller offentlig godkjenning og gyldig karteksport.";}
  finally{if(turn===epoch)e.target.value="";}
 });
 $("research-map-clear").onclick=()=>{epoch++;data=null;selected=null;$("research-map-file").value="";$("research-map-status").textContent="Kart fjernet fra sesjonen.";render();};
 $("research-map-consent").onchange=()=>{if(!$("research-map-consent").checked)$("research-map-clear").click();};
 $("research-map-search").oninput=render;$("research-map-filter").onchange=render;render();
}
