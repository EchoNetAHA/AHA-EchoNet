(function(){
"use strict";
const $=id=>document.getElementById(id);
const api=window.AHAModuleApi.get("knowledge.klisjebibliotek",{version:1,required:true});
const base="knowledge/klisjebibliotek/";
const names=["nb.json","relations.nb.json","mechanisms.nb.json","depth-tests.nb.json","clarity-tests.nb.json","media-tests.nb.json","culture-tests.nb.json","logic-tests.nb.json"];
const labels=["Maktmekanisme","Dybdeprøven","Presisjonsprøven","Medieprøven","Kulturprøven","Logikkprøven"];
let entries=[],relations=[],models=[],byId=new Map(),match=()=>[],page=0,selected=null;
const size=12;
function node(tag,text){const e=document.createElement(tag);e.textContent=text;return e;}
function button(text,action){const b=node("button",text);b.type="button";b.addEventListener("click",action);return b;}
function section(parent,title,text){if(!text)return;const div=node("section","");div.className="kl-detail-section";div.append(node("h3",title),node("p",text));parent.append(div);}
function view(catcher){$("kl-library").hidden=catcher;$("kl-catcher").hidden=!catcher;$("kl-tab-library").setAttribute("aria-pressed",String(!catcher));$("kl-tab-catcher").setAttribute("aria-pressed",String(catcher));}
function detail(id){const e=byId.get(id);if(!e)return;selected=id;const target=$("kl-detail");target.replaceChildren(node("h2",e.expression),node("p",e.category+" · "+e.assessment+" · "+e.status));
section(target,"Betydning",e.meaning);section(target,"Kritisk analyse",e.critical_analysis);section(target,"Kulturhypotese – tolkning",e.cultural_hypothesis);section(target,"Mer presis formulering",e.alternative);section(target,"Opprinnelse (må kildekontrolleres)",e.origin);section(target,"Varianter",(e.variants||[]).join("; "));
for(let i=0;i<models.length;i++){const model=models[i];for(const m of model.mappings.filter(x=>x.entry_id===id)){const type=m.possible_function||m.test_type;section(target,labels[i]+" · "+type,model.types[type]);}}
for(const r of api.related(id,relations)){const other=byId.get(r.entry_ids.find(x=>x!==id));if(!other)continue;section(target,"Relasjon · "+r.theme,r.analysis+" "+r.context_question);target.append(button(other.expression,()=>openEntry(other.id)));}
section(target,"Kildegrunnlag",e.sources.length?e.sources.map(s=>s.title+" – "+s.url+" (må etterkontrolleres)").join("\n"):"Ingen kilde dokumentert ennå.");
for(const b of $("kl-results").querySelectorAll("button"))b.setAttribute("aria-current",String(b.dataset.entryId===id));}
function list(){const rows=api.search(entries,$("kl-query").value,$("kl-category").value,$("kl-assessment").value);page=Math.max(0,Math.min(page,Math.ceil(rows.length/size)-1));$("kl-count").textContent=rows.length+" treff";$("kl-page").textContent=rows.length?"Side "+(page+1)+" av "+Math.ceil(rows.length/size):"Ingen treff";$("kl-prev").disabled=page===0;$("kl-next").disabled=(page+1)*size>=rows.length;$("kl-results").replaceChildren();for(const e of rows.slice(page*size,(page+1)*size)){const b=button(e.expression,()=>{detail(e.id);if(window.matchMedia("(max-width: 700px)").matches){$("kl-detail").scrollIntoView({block:"start"});}});b.className="kl-result";b.dataset.entryId=e.id;b.setAttribute("aria-current",String(e.id===selected));$("kl-results").append(b);}if(!rows.some(e=>e.id===selected)){selected=null;$("kl-detail").replaceChildren(node("p",rows.length?"Velg et uttrykk.":"Ingen uttrykk matcher filtrene."));}}
function openEntry(id){view(false);$("kl-query").value="";$("kl-category").value="";$("kl-assessment").value="";page=Math.floor(entries.findIndex(e=>e.id===id)/size);list();detail(id);}
function fill(id,values){for(const value of [...new Set(values)].sort((a,b)=>a.localeCompare(b,"nb"))){const o=node("option",value);o.value=value;$(id).append(o);}}
$("kl-tab-library").addEventListener("click",()=>view(false));$("kl-tab-catcher").addEventListener("click",()=>view(true));
for(const id of ["kl-query","kl-category","kl-assessment"])$(id).addEventListener(id==="kl-query"?"input":"change",()=>{page=0;list();});
$("kl-prev").addEventListener("click",()=>{page--;list();});$("kl-next").addEventListener("click",()=>{page++;list();});
$("kl-text").addEventListener("input",()=>{$("kl-matches").replaceChildren();$("kl-match-status").textContent="";});
$("kl-clear").addEventListener("click",()=>{$("kl-text").value="";$("kl-matches").replaceChildren();$("kl-match-status").textContent="";});
$("kl-analyze").addEventListener("click",()=>{const results=match($("kl-text").value);$("kl-match-status").textContent=results.length+" mulige treff"+(results.length>100?" – viser de første 100":"");$("kl-matches").replaceChildren();for(const hit of results.slice(0,100)){const e=byId.get(hit.entry_id);const div=node("article","");div.className="kl-match";div.append(button(hit.text,()=>openEntry(e.id)),node("p",hit.context),node("p",e.critical_analysis));$("kl-matches").append(div);}});
$("kl-analyze").disabled=true;
Promise.all(names.map(name=>fetch(base+name,{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error("Register kunne ikke leses");return r.json();}))).then(data=>{entries=data[0].entries;relations=data[1].relations;models=data.slice(2);byId=new Map(entries.map(e=>[e.id,e]));match=api.createMatcher(entries);fill("kl-category",entries.map(e=>e.category));fill("kl-assessment",entries.map(e=>e.assessment));$("kl-status").textContent=entries.length+" uttrykk · "+relations.length+" relasjoner · faglige utkast";$("kl-analyze").disabled=false;list();const id=location.hash.slice(1);if(byId.has(id))openEntry(id);}).catch(()=>{$("kl-status").textContent="Klisjébiblioteket kunne ikke lastes. Last siden på nytt for å prøve igjen.";});
})();