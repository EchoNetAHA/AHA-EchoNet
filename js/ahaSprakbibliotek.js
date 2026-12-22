(function(global){
"use strict";
const alphabet=Object.freeze(Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ"));
const norm=s=>String(s??"").normalize("NFC").toLocaleLowerCase("nb").trim().replace(/\s+/g," ");
function letter(s){const x=Array.from(norm(s))[0]?.toLocaleUpperCase("nb");return alphabet.includes(x)?x:"Annet";}
function safeSource(s){try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null;}catch{return null;}}
function validate(data){
 if(data?.schema_version!==1||!Array.isArray(data.entries))throw Error("Ugyldig register");
 const ids=new Set(),words=new Set();
 for(const e of data.entries){
  if(!/^sp-\d{5}$/.test(e.id)||ids.has(e.id)||typeof e.headword!=="string"||!norm(e.headword)||words.has(norm(e.headword)))throw Error("Ugyldig ID eller oppslagsord");
  if(!["kandidat","kildekontrollert"].includes(e.status)||![e.original_forms,e.batches,e.review_flags,e.related_cliche_ids].every(a=>Array.isArray(a)&&a.every(v=>typeof v==="string"))||!e.original_forms.length||!e.batches.length||!Array.isArray(e.sources)||!e.related_cliche_ids.every(id=>/^kl-\d{5}$/.test(id))||(e.status==="kildekontrollert"&&(!(typeof e.meaning==="string"&&e.meaning.trim())||!e.sources.some(s=>s?.verification==="verified"&&typeof s.url==="string"&&s.url.startsWith("https://"))))||(e.status==="kandidat"&&e.meaning!==null))throw Error("Ugyldig oppføring "+e.id);
  if(e.lexical){const l=e.lexical;if(![l.domains,l.word_classes,l.register,l.etymology_sources].every(Array.isArray)||!l.domains.every(k=>Object.hasOwn(data.taxonomy?.domains||{},k))||!l.word_classes.every(k=>Object.hasOwn(data.taxonomy?.word_classes||{},k))||!["ikke_klassifisert","redaksjonelt_utkast","ordklasse_kildekontrollert"].includes(l.classification_status)||(l.etymology!==null&&(!l.etymology_sources.length||typeof l.etymology!=="string")))throw Error("Ugyldig leksikalsk metadata "+e.id);}
  ids.add(e.id);words.add(norm(e.headword));
 }validateMeaningGroups(data,ids);return data.entries;
}
function validateMeaningGroups(data,ids){
 if(data.meaning_groups===undefined)return;
 if(!Array.isArray(data.meaning_groups))throw Error("Ugyldige ordgrupper");
 const seen=new Set();
 for(const g of data.meaning_groups){
  if(typeof g.id!=="string"||!g.id||seen.has(g.id)||typeof g.title!=="string"||!g.title.trim()||typeof g.summary!=="string"||!g.summary.trim()||g.classification_status!=="redaksjonell_sammenligning"||!Array.isArray(g.members)||g.members.length<2||!ids.has(g.anchor_id))throw Error("Ugyldig ordgruppe");
  const members=new Set();
  for(const m of g.members){
   if(!ids.has(m.entry_id)||members.has(m.entry_id)||!["anker","nærsynonym","nyanse","beslektet","kontrast"].includes(m.relation_to_anchor)||(m.relation_to_anchor==="anker")!==(m.entry_id===g.anchor_id)||typeof m.nuance!=="string"||!m.nuance.trim())throw Error("Ugyldig ordrelasjon "+g.id);
   if(m.example!==undefined&&(typeof m.example!=="string"||!m.example.trim()||m.example_basis!=="redaksjonelt_eksempel"))throw Error("Ugyldig brukseksempel "+g.id);
   members.add(m.entry_id);
  }
  if(!members.has(g.anchor_id))throw Error("Ordgruppe uten anker");
  seen.add(g.id);
 }
}
function meaningGroups(data,id){return (data.meaning_groups||[]).filter(g=>g.members.some(m=>m.entry_id===id));}
function inCollection(e,c){const values=c.field==="batch"?e.batches:e.lexical?.[c.field];return Array.isArray(values)&&c.values.some(v=>values.includes(v));}
function search(entries,{query="",initial="",status="",batch="",flag="",domain="",wordClass="",collection=null}={}){
 const q=norm(query);return entries.filter(e=>(!initial||letter(e.headword)===initial)&&(!status||e.status===status)&&(!batch||e.batches.includes(batch))&&(!flag||e.review_flags.includes(flag))&&(!domain||e.lexical?.domains.includes(domain))&&(!wordClass||e.lexical?.word_classes.includes(wordClass))&&(!collection||inCollection(e,collection))&&(!q||[e.headword,...e.original_forms,e.meaning].some(v=>norm(v).includes(q)))).slice().sort((a,b)=>{const exact=e=>q&&[e.headword,...e.original_forms].some(v=>norm(v)===q)?1:0;return exact(b)-exact(a)||a.headword.localeCompare(b.headword,"nb")||a.id.localeCompare(b.id);});
}
function stats(e){return {total:e.length,checked:e.filter(x=>x.status==="kildekontrollert").length,uncertain:e.filter(x=>x.review_flags.includes("uavklart_form")).length,linked:e.filter(x=>x.related_cliche_ids.length).length,classified:e.filter(x=>x.lexical?.domains.length||x.lexical?.word_classes.length).length,etymologies:e.filter(x=>x.lexical?.etymology).length};}
global.AHAModuleApi.register("knowledge.sprakbibliotek",{alphabet,letter,safeSource,validate,search,stats,inCollection,meaningGroups},{version:1});
})(typeof window!=="undefined"?window:globalThis);
