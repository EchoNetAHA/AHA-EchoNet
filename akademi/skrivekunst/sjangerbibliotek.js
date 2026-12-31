"use strict";
const field=document.getElementById("sokefelt");
const search=document.getElementById("sjangersok");
const entries=Array.from(document.querySelectorAll(".genre"));
const links=Array.from(document.querySelectorAll("[data-genre]"));
const norm=s=>s.normalize("NFC").toLocaleLowerCase("nb-NO");
function filter(){const terms=norm(search.value.trim()).split(/\s+/).filter(Boolean);let count=0;const visible=new Set();for(const entry of entries){const haystack=norm(entry.textContent);entry.hidden=!terms.every(t=>haystack.includes(t));if(!entry.hidden){visible.add(entry.id);count++;}}for(const li of links)li.hidden=!visible.has(li.dataset.genre);document.getElementById("treff").textContent=count+" av "+entries.length+" oppføringer";}
function revealHash(){const id=location.hash.slice(1);const entry=entries.find(e=>e.id===id);if(entry&&entry.hidden){search.value="";filter();entry.scrollIntoView();}}
search.addEventListener("input",filter);
document.getElementById("nullstill").addEventListener("click",()=>{search.value="";filter();search.focus();});
window.addEventListener("hashchange",revealHash);
field.hidden=false;filter();revealHash();
