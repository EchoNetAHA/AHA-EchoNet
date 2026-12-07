(function(){
"use strict";
const $=id=>document.getElementById(id),api=window.AHAModuleApi.get("knowledge.sprakbibliotek",{version:1,required:true});
const labels={kandidat:"Kandidat",kildekontrollert:"Kildekontrollert",uavklart_form:"Usikker ordform",normalisering_må_kontrolleres:"Normalisering må kontrolleres",historisk_eller_sensitiv_bruk:"Historisk eller sensitiv bruk",talemater_1:"Talemåter",ordliste_2:"Alfabetisk ordliste",lesenotater_3:"Lesenotater"};
let entries=[],cliches=new Map(),initial="",selected=null,page=0;const size=14;
function node(tag,text=""){const e=document.createElement(tag);e.textContent=text;return e;}
function button(text,action){const b=node("button",text);b.type="button";b.addEventListener("click",action);return b;}
function section(parent,title,value){const box=node("section");box.className="kl-detail-section";box.append(node("h3",title),node("p",value));parent.append(box);}
function detail(e){selected=e.id;const target=$("sp-detail");target.replaceChildren(node("h2",e.headword),node("p",labels[e.status]));
section(target,"Betydning",e.meaning??"Betydning er ikke kildekontrollert ennå.");section(target,"Registrerte originalformer",e.original_forms.join(" · "));section(target,"Notatbolker",e.batches.map(b=>labels[b]||b).join(" · "));
if(e.review_flags.length)section(target,"Redaksjonell merknad",e.review_flags.map(f=>labels[f]||f).join(" · "));
const sources=node("section");sources.className="kl-detail-section";sources.append(node("h3","Kilder"));
if(!e.sources.length)sources.append(node("p","Ingen kontrollert kilde ennå."));
else{const ul=node("ul");for(const s of e.sources){const li=node("li"),url=api.safeSource(s.url),a=node(url?"a":"span",s.title||"Kilde");if(url){a.href=url;a.target="_blank";a.rel="noopener noreferrer";}li.append(a,node("span",s.verification==="verified"?" · Betydning kontrollert":" · Ikke kontrollert"));ul.append(li);}sources.append(ul);}target.append(sources);
if(e.related_cliche_ids.length){const links=node("section");links.className="kl-detail-section";links.append(node("h3","Relaterte klisjeoppføringer"),node("p","Formtreff som må vurderes i sammenheng."));for(const id of e.related_cliche_ids){const a=node("a",cliches.get(id)||id);a.className="aha-tile-btn";a.href="klisjebibliotek.html?entry="+encodeURIComponent(id);links.append(a);}target.append(links);}
for(const b of $("sp-results").querySelectorAll("button"))b.setAttribute("aria-current",String(b.dataset.entryId===selected));}
function list(){const rows=api.search(entries,{query:$("sp-query").value,initial,status:$("sp-review").value,batch:$("sp-batch").value,flag:$("sp-flag").value});page=Math.max(0,Math.min(page,Math.ceil(rows.length/size)-1));$("sp-count").textContent=rows.length+" treff";$("sp-page").textContent=rows.length?"Side "+(page+1)+" av "+Math.ceil(rows.length/size):"Ingen treff";$("sp-prev").disabled=page===0;$("sp-next").disabled=(page+1)*size>=rows.length;$("sp-results").replaceChildren();for(const e of rows.slice(page*size,(page+1)*size)){const b=button(e.headword,()=>{detail(e);if(window.matchMedia("(max-width:700px)").matches)$("sp-detail").scrollIntoView({block:"start"});});b.className="kl-result sp-entry";b.dataset.entryId=e.id;b.setAttribute("aria-current",String(selected===e.id));b.append(node("small",labels[e.status]));$("sp-results").append(b);}
if(!rows.some(e=>e.id===selected)){selected=null;$("sp-detail").replaceChildren(node("p",rows.length?"Velg et ord.":"Ingen ord matcher filtrene."));}}
for(const id of ["sp-query","sp-review","sp-batch","sp-flag"])$(id).addEventListener(id==="sp-query"?"input":"change",()=>{page=0;list();});
$("sp-prev").addEventListener("click",()=>{page--;list();});$("sp-next").addEventListener("click",()=>{page++;list();});
const load=url=>fetch(url,{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error("Register utilgjengelig");return r.json();});
Promise.all([load("knowledge/sprakbibliotek/intake.nb.json"),load("knowledge/klisjebibliotek/nb.json").catch(()=>null)]).then(([data,kl])=>{
entries=api.validate(data);cliches=new Map((kl?.entries||[]).map(e=>[e.id,e.expression]));const s=api.stats(entries);$("sp-status").textContent=s.total+" registrerte ord og kandidater · "+s.checked+" kildekontrollerte betydninger";
for(const [title,value] of [["Registrerte",s.total],["Kildekontrollerte",s.checked],["Usikre ordformer",s.uncertain],["Klisjekoblinger",s.linked]]){const box=node("div");box.className="sp-stat";box.append(node("strong",String(value)),node("span",title));$("sp-stats").append(box);}
for(const letter of ["",...api.alphabet,"Annet"]){const b=button(letter||"Alle",()=>{initial=letter;page=0;for(const x of $("sp-alphabet").querySelectorAll("button"))x.setAttribute("aria-pressed",String(x===b));list();});b.setAttribute("aria-pressed",String(!letter));b.disabled=Boolean(letter)&&!entries.some(e=>api.letter(e.headword)===letter);$("sp-alphabet").append(b);}
for(const id of ["sp-query","sp-review","sp-batch","sp-flag"])$(id).disabled=false;list();
}).catch(()=>{$("sp-status").textContent="Språkbiblioteket kunne ikke lastes. Prøv å laste siden på nytt.";});
})();
