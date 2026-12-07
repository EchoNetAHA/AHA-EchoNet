(function(){
"use strict";
const $=id=>document.getElementById(id),api=window.AHAModuleApi.get("knowledge.sprakbibliotek",{version:1,required:true});
const labels={kandidat:"Kandidat",kildekontrollert:"Kildekontrollert",uavklart_form:"Usikker ordform",normalisering_må_kontrolleres:"Normalisering må kontrolleres",historisk_eller_sensitiv_bruk:"Historisk eller sensitiv bruk",talemater_1:"Talemåter",ordliste_2:"Alfabetisk ordliste",lesenotater_3:"Lesenotater"};
let entries=[],cliches=new Map(),taxonomy={domains:{},word_classes:{}},collections=[],meaningData={},initial="",selected=null,page=0;const size=14;
function node(tag,text=""){const e=document.createElement(tag);e.textContent=text;return e;}
function button(text,action){const b=node("button",text);b.type="button";b.addEventListener("click",action);return b;}
function section(parent,title,value){const box=node("section");box.className="kl-detail-section";box.append(node("h3",title),node("p",value));parent.append(box);}
function openRelated(id){
 const e=entries.find(x=>x.id===id);if(!e)return;
 for(const key of ["sp-review","sp-batch","sp-flag","sp-domain","sp-wordclass","sp-collection"])$(key).value="";
 initial="";page=0;$("sp-query").value=e.headword;
 for(const b of $("sp-alphabet").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.textContent==="Alle"));
 list();detail(e);if(window.matchMedia("(max-width:700px)").matches)$("sp-detail").scrollIntoView({block:"start"});
}
function detail(e){selected=e.id;const target=$("sp-detail");target.replaceChildren(node("h2",e.headword),node("p",labels[e.status]));
section(target,"Betydning",e.meaning??"Betydning er ikke kildekontrollert ennå.");
if(e.lexical){const l=e.lexical;if(l.domains.length)section(target,"Fagområder – redaksjonell sortering",l.domains.map(k=>taxonomy.domains[k]||k).join(" · "));if(l.word_classes.length)section(target,"Ordklasse"+(l.classification_status==="ordklasse_kildekontrollert"?" – kildekontrollert":" – utkast"),l.word_classes.map(k=>taxonomy.word_classes[k]||k).join(" · "));if(l.register.length)section(target,"Språklig register",l.register.join(" · "));if(l.etymology){section(target,"Etymologi",l.etymology);for(const s of l.etymology_sources){const url=api.safeSource(s.url);if(url){const a=node("a",s.title+" – etymologi og ordklasse");a.href=url;a.target="_blank";a.rel="noopener noreferrer";target.append(a,node("p",""));}}}}section(target,"Registrerte originalformer",e.original_forms.join(" · "));section(target,"Notatbolker",e.batches.map(b=>labels[b]||b).join(" · "));
if(e.review_flags.length)section(target,"Redaksjonell merknad",e.review_flags.map(f=>labels[f]||f).join(" · "));
const sources=node("section");sources.className="kl-detail-section";sources.append(node("h3","Kilder"));
if(!e.sources.length)sources.append(node("p","Ingen kontrollert kilde ennå."));
else{const ul=node("ul");for(const s of e.sources){const li=node("li"),url=api.safeSource(s.url),a=node(url?"a":"span",s.title||"Kilde");if(url){a.href=url;a.target="_blank";a.rel="noopener noreferrer";}li.append(a,node("span",s.verification==="verified"?" · Betydning kontrollert":" · Ikke kontrollert"));ul.append(li);}sources.append(ul);}target.append(sources);
const relationLabels={anker:"Utgangspunkt",nærsynonym:"Nærsynonym",nyanse:"Betydningsnyanse",beslektet:"Beslektet",kontrast:"Kontrast"};
for(const g of api.meaningGroups(meaningData,e.id)){
 const group=node("section");group.className="kl-detail-section sp-meaning-group";group.dataset.meaningGroupId=g.id;
 group.append(node("h3",g.title),node("p",g.summary),node("small","Redaksjonell sammenligning. Relasjonene gjelder gruppens utgangspunkt, ikke alle ordpar."));
 const anchor=entries.find(x=>x.id===g.anchor_id);group.append(node("p","Utgangspunkt: "+anchor.headword));
 const ul=node("ul");
 for(const m of g.members){const w=entries.find(x=>x.id===m.entry_id),li=node("li");if(!w)continue;
 const label=relationLabels[m.relation_to_anchor];if(w.id===e.id)li.append(node("strong",w.headword+" – "+label+" (valgt ord)"));
 else{const b=button(w.headword,()=>openRelated(w.id));b.className="sp-related";b.dataset.relatedId=w.id;li.append(b,node("span"," – "+label));}
 li.append(node("p",m.nuance));if(m.example){const ex=node("p","Eksempel: "+m.example);ex.className="sp-example";li.append(ex);}ul.append(li);}
 group.append(ul);target.append(group);
}
if(e.related_cliche_ids.length){const links=node("section");links.className="kl-detail-section";links.append(node("h3","Relaterte klisjeoppføringer"),node("p","Formtreff som må vurderes i sammenheng."));for(const id of e.related_cliche_ids){const a=node("a",cliches.get(id)||id);a.className="aha-tile-btn";a.href="klisjebibliotek.html?entry="+encodeURIComponent(id);links.append(a);}target.append(links);}
for(const b of $("sp-results").querySelectorAll("button"))b.setAttribute("aria-current",String(b.dataset.entryId===selected));}
function list(){const rows=api.search(entries,{query:$("sp-query").value,initial,status:$("sp-review").value,batch:$("sp-batch").value,flag:$("sp-flag").value,domain:$("sp-domain").value,wordClass:$("sp-wordclass").value,collection:collections.find(c=>c.id===$("sp-collection").value)||null});page=Math.max(0,Math.min(page,Math.ceil(rows.length/size)-1));$("sp-count").textContent=rows.length+" treff";$("sp-page").textContent=rows.length?"Side "+(page+1)+" av "+Math.ceil(rows.length/size):"Ingen treff";$("sp-prev").disabled=page===0;$("sp-next").disabled=(page+1)*size>=rows.length;$("sp-results").replaceChildren();for(const e of rows.slice(page*size,(page+1)*size)){const b=button(e.headword,()=>{detail(e);if(window.matchMedia("(max-width:700px)").matches)$("sp-detail").scrollIntoView({block:"start"});});b.className="kl-result sp-entry";b.dataset.entryId=e.id;b.setAttribute("aria-current",String(selected===e.id));b.append(node("small",labels[e.status]));$("sp-results").append(b);}
if(!rows.some(e=>e.id===selected)){selected=null;$("sp-detail").replaceChildren(node("p",rows.length?"Velg et ord.":"Ingen ord matcher filtrene."));}}
for(const id of ["sp-query","sp-review","sp-batch","sp-flag","sp-domain","sp-wordclass","sp-collection"])$(id).addEventListener(id==="sp-query"?"input":"change",()=>{page=0;list();});
$("sp-prev").addEventListener("click",()=>{page--;list();});$("sp-next").addEventListener("click",()=>{page++;list();});
const load=url=>fetch(url,{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error("Register utilgjengelig");return r.json();});
Promise.all([load("knowledge/sprakbibliotek/intake.nb.json"),load("knowledge/klisjebibliotek/nb.json").catch(()=>null)]).then(([data,kl])=>{
entries=api.validate(data);meaningData=data;taxonomy=data.taxonomy||taxonomy;collections=data.collections?.items||[];Object.assign(labels,data.batch_labels||{});$("sp-batch").replaceChildren();const all=node("option","Alle");all.value="";$("sp-batch").append(all);for(const [id,label] of Object.entries(data.batch_labels||{})){const o=node("option",label);o.value=id;$("sp-batch").append(o);}for(const c of collections){const o=node("option",c.label+" ("+entries.filter(e=>api.inCollection(e,c)).length+")");o.value=c.id;$("sp-collection").append(o);}for(const [id,group] of [["sp-domain",taxonomy.domains],["sp-wordclass",taxonomy.word_classes]])for(const [key,label] of Object.entries(group)){const o=node("option",label);o.value=key;$(id).append(o);}cliches=new Map((kl?.entries||[]).map(e=>[e.id,e.expression]));const s=api.stats(entries);$("sp-status").textContent=s.total+" registrerte ord og kandidater · "+s.checked+" kildekontrollerte betydninger";
for(const [title,value] of [["Registrerte",s.total],["Kildekontrollerte",s.checked],["Usikre ordformer",s.uncertain],["Klisjekoblinger",s.linked],["Kategorisert / ordklasse",s.classified],["Etymologi",s.etymologies]]){const box=node("div");box.className="sp-stat";box.append(node("strong",String(value)),node("span",title));$("sp-stats").append(box);}
for(const letter of ["",...api.alphabet,"Annet"]){const b=button(letter||"Alle",()=>{initial=letter;page=0;for(const x of $("sp-alphabet").querySelectorAll("button"))x.setAttribute("aria-pressed",String(x===b));list();});b.setAttribute("aria-pressed",String(!letter));b.disabled=Boolean(letter)&&!entries.some(e=>api.letter(e.headword)===letter);$("sp-alphabet").append(b);}
for(const id of ["sp-query","sp-review","sp-batch","sp-flag","sp-domain","sp-wordclass","sp-collection"])$(id).disabled=false;list();
}).catch(()=>{$("sp-status").textContent="Språkbiblioteket kunne ikke lastes. Prøv å laste siden på nytt.";});
})();
