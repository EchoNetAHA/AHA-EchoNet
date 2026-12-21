(function(root){
"use strict";
const fields=Object.freeze([["ordvalg","Ordvalg og register"],["rytme","Rytme og syntaks"],["perspektiv","Fortellerstemme og perspektiv"],["komposisjon","Komposisjon og dramaturgi"],["humor","Humor og ironi"],["billedsprak","Metaforer og billedspråk"],["samfunn","Tematiske tilbøyeligheter (ikke stilbevis)"],["unngaa","Unngå og begrensninger"],["feature","Feature"],["essay","Essay"],["kommentar","Kommentar"],["nyhet","Nyhet"],["prosa","Litterær prosa"],["annet","Annet"]]);
const genres=["feature","essay","kommentar","nyhet","prosa","annet"];
function validate(p){
 if(!p||p.schema!=="aha.stilprofil.v1"||typeof p.name!=="string"||p.name.length>120||!genres.includes(p.genre)||!p.fields||typeof p.fields!=="object"||Array.isArray(p.fields))throw Error("Ugyldig stilprofil.");
 const out={schema:"aha.stilprofil.v1",name:p.name,genre:p.genre,fields:{}};
 for(const [id] of fields){const v=p.fields[id]??"";if(typeof v!=="string"||v.length>8000)throw Error("Ugyldig felt: "+id);out.fields[id]=v;}
 return out;
}
function brief(p){p=validate(p);const g=fields.find(x=>x[0]===p.genre)[1];return ["Stilprofil: "+p.name,"Sjanger: "+g,"Bruk M01–M04 før førsteutkast, M05–M07 til berikelse og M14–M15 til kontroll. Stiltrekk er hypoteser inntil kontrollert mot originaltekst.",...fields.filter(([id])=>!genres.includes(id)).map(([id,label])=>label+": "+(p.fields[id]||"Ikke dokumentert")),g+": "+(p.fields[p.genre]||"Ingen særskilt profil dokumentert"),"Ikke tving inn alle stiltrekk. Skill fakta, tolkning og forfatterens preferanser. Ikke dikt opp sitater eller scener."].join("\n\n");}
const api={fields,validate,brief};if(typeof module!=="undefined"&&module.exports)module.exports=api;if(!root.document)return;
const doc=root.document,$=id=>doc.getElementById(id),status=s=>{$("profile-status").textContent=s;};const container=$("profile-fields");
for(const [id,title] of fields){const wrap=doc.createElement("div"),label=doc.createElement("label"),area=doc.createElement("textarea");label.textContent=title;label.htmlFor="style-"+id;area.id="style-"+id;area.rows=3;area.maxLength=8000;area.style.width="100%";area.style.boxSizing="border-box";wrap.append(label,area);container.append(wrap);}
function read(){return validate({schema:"aha.stilprofil.v1",name:$("profile-name").value,genre:$("profile-genre").value,fields:Object.fromEntries(fields.map(([id])=>[id,$("style-"+id).value]))});}
function render(p){p=validate(p);$("profile-name").value=p.name;$("profile-genre").value=p.genre;for(const [id] of fields)$("style-"+id).value=p.fields[id];$("profile-output").value="";}
$("profile-import").addEventListener("change",async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>500000)throw Error("Filen er for stor.");const p=validate(JSON.parse(await f.text()));render(p);status("Profil importert i denne fanen.");}catch(e){status("Import avvist: "+e.message);}finally{e.target.value="";}});
$("profile-export").addEventListener("click",()=>{try{const blob=new Blob([JSON.stringify(read(),null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=doc.createElement("a");a.href=url;a.download="aha-stilprofil.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status("Eksport startet. Behandle filen som privat.");}catch(e){status(e.message);}});
$("profile-brief").addEventListener("click",()=>{try{$("profile-output").value=brief(read());status("Skrivebrief generert lokalt.");}catch(e){status(e.message);}});
$("profile-clear").addEventListener("click",()=>{render({schema:"aha.stilprofil.v1",name:"",genre:"feature",fields:{}});status("Arbeidsflaten er tømt.");});
})(typeof globalThis!=="undefined"?globalThis:this);
