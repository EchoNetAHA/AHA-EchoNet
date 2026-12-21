(function(root){
"use strict";
const sources=[
{key:"sprak",label:"Språkbiblioteket",path:"knowledge/sprakbibliotek/intake.nb.json",method:"M05"},
{key:"dikotomi",label:"Dikotomiatlaset",path:"knowledge/dikotomiatlas/updates/2026-12-20-v19/data/leksikon/sprak/dikotomiatlas/preview.json",method:"M06"},
{key:"klisje",label:"Klisjébiblioteket",path:"knowledge/klisjebibliotek/nb.json",method:"M07"}];
function norm(s){return String(s??"").normalize("NFC").toLocaleLowerCase("nb-NO").trim();}
function normalizeEntries(key,data){
const list=key==="dikotomi"?data.articles:data.entries;
if(!Array.isArray(list))throw Error("Ugyldig register");
return list.filter(e=>typeof e.id==="string").map(e=>({id:e.id,library:key,label:key==="sprak"?e.headword:key==="dikotomi"?(e.poles||[]).join(" – "):e.expression,meaning:e.meaning||"",detail:key==="dikotomi"?[e.relation_type,e.nuance].filter(Boolean).join(" · "):key==="klisje"?(e.critical_analysis||""):"",status:e.status||"ukjent",variants:key==="sprak"?(e.original_forms||[]):key==="dikotomi"?(e.poles||[]):(e.variants||[])})).filter(e=>typeof e.label==="string"&&e.label.trim());
}
function search(entries,query,limit=12){const qs=norm(query).split(/[,;\s]+/u).filter(Boolean);if(!qs.length)return [];return entries.map(e=>{const label=norm(e.label),variants=e.variants.map(norm),body=norm(e.meaning);let score=0;for(const q of qs){if(label===q||variants.includes(q))score+=12;else if(label.includes(q)||variants.some(v=>v.includes(q)))score+=5;else if(body.includes(q))score+=1;}return {e,score};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.e.label.localeCompare(b.e.label,"nb")).slice(0,limit).map(x=>x.e);}
function journal(selected,own,context,loaded){return {schema:"aha.berikelsesjournal.v1",methods:["M05","M06","M07","M08","M09"],sources:loaded.map(x=>({library:x.key,path:x.path,count:x.entries.length,sha256:x.sha256||null})),selected:selected.map(e=>({library:e.library,id:e.id,label:e.label,status:e.status,meaning:e.meaning,detail:e.detail,reason:e.reason||""})),ownSuggestions:own.split(/\n/).map(s=>s.trim()).filter(Boolean),context,limitations:"Leksikalske treff og egne assosiasjoner; ingen automatisk stilvurdering eller faktakontroll. Atlaset viser bare artikler med utkaststatus, ikke uklassifiserte kandidater."};}
// Shared, local lexical retrieval for the enrichment workshop and writing engine.
async function load(s){const r=await fetch(s.path,{credentials:"same-origin"});if(!r.ok)throw Error("HTTP "+r.status);const buf=await r.arrayBuffer(),data=JSON.parse(new TextDecoder().decode(buf));let sha256=null;try{if(root.crypto?.subtle)sha256=Array.from(new Uint8Array(await root.crypto.subtle.digest("SHA-256",buf)),x=>x.toString(16).padStart(2,"0")).join("");}catch(_){}return {...s,entries:normalizeEntries(s.key,data),sha256};}
const stop=new Set("ikke dette denne disse derfor også bare eller fordi hvor hvem hvilken hvilke gjennom mellom under over etter før videre rundt slik som skal kan vil med den det de en et ei og av til på for fra om er var har hadde være blir ble seg sin sitt sine jeg du vi dere han hun dem man alle noen noe".split(" "));
function contextTerms(context){
 const words=norm(context).match(/[\p{L}][\p{L}\p{M}-]{2,}/gu)||[];
 const counts=new Map();
 for(const word of words.slice(0,2500)){if(!stop.has(word))counts.set(word,(counts.get(word)||0)+1);}
 return [...counts].sort((a,b)=>b[1]-a[1]||b[0].length-a[0].length).slice(0,12).map(x=>x[0]);
}
function contextSearch(loaded,methods,context,explicit=""){
 const query=explicit.trim()||contextTerms(context).join(" ");
 if(!query)return [];
 return loaded.filter(s=>methods.includes(s.method)).map(s=>({library:s.key,label:s.label,path:s.path,sha256:s.sha256||null,count:s.entries.length,hits:search(s.entries,query,6)}));
}
const api={sources,normalizeEntries,search,journal,load,contextTerms,contextSearch};if(typeof module!=="undefined"&&module.exports)module.exports=api;if(!root.document)return;root.AHABerikelse=api;if(!root.document.getElementById("enrich-search"))return;
const d=root.document,$=id=>d.getElementById(id),selected=new Map();let loaded=[];
const node=(tag,text)=>{const el=d.createElement(tag);if(text!==undefined)el.textContent=text;return el;};
function renderSelected(){const el=$("enrich-selection");el.replaceChildren();for(const [key,e] of selected){const card=node("article");card.className="aha-panel";card.append(node("strong",e.label),node("p",e.id+" · "+e.status));const label=node("label","Hvorfor passer dette?"),input=node("textarea");input.rows=2;input.maxLength=2000;input.value=e.reason||"";input.style.width="100%";label.append(input);input.addEventListener("input",()=>{e.reason=input.value;});const button=node("button","Fjern");button.type="button";button.addEventListener("click",()=>{selected.delete(key);renderSelected();});card.append(label,button);el.append(card);}}
function renderSearch(){const query=$("enrich-query").value,el=$("enrich-results");el.replaceChildren();for(const s of loaded){const card=node("section");card.className="aha-panel";card.append(node("h3",s.label));const hits=search(s.entries,query);if(!hits.length)card.append(node("p","Ingen treff. Prøv et annet ord."));for(const e of hits){const row=node("article");row.append(node("strong",e.label),node("p",e.meaning),node("p",[e.id,e.status,e.detail].filter(Boolean).join(" · ")));const button=node("button","Velg");button.type="button";button.addEventListener("click",()=>{const key=e.library+":"+e.id;if(!selected.has(key))selected.set(key,{...e,reason:""});renderSelected();});row.append(button);card.append(row);}el.append(card);}}
function output(){return journal([...selected.values()],$("enrich-own").value,$("enrich-context").value,loaded);}
$("enrich-search").disabled=true;$("enrich-search").addEventListener("click",renderSearch);$("enrich-query").addEventListener("keydown",e=>{if(e.key==="Enter"&&!$("enrich-search").disabled)renderSearch();});
$("enrich-brief").addEventListener("click",()=>{$("enrich-output").value=JSON.stringify(output(),null,2);$("enrich-journal-status").textContent="Journal generert lokalt.";});
$("enrich-export").addEventListener("click",()=>{const blob=new Blob([JSON.stringify(output(),null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=node("a");a.href=url;a.download="aha-berikelsesjournal.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$("enrich-journal-status").textContent="Eksport startet.";});
Promise.allSettled(sources.map(load)).then(results=>{loaded=results.filter(x=>x.status==="fulfilled").map(x=>x.value);$("enrich-status").textContent=loaded.length+"/3 registre lastet. "+results.map((r,i)=>r.status==="rejected"?sources[i].label+" utilgjengelig.":"").filter(Boolean).join(" ");$("enrich-sources").textContent=loaded.map(s=>s.label+": "+s.entries.length+" oppføringer").join(" · ");$("enrich-search").disabled=!loaded.length;});
})(typeof globalThis!=="undefined"?globalThis:this);
