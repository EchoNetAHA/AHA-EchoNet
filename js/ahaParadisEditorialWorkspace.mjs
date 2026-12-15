import {importEditorialContext,selectEditorialAtlas,analyzeEditorialContext,buildEditorialSourceHandoff} from "./ahaParadisEditorialContext.mjs";
const $=id=>document.getElementById(id),say=t=>{$("status").textContent=t;};
let context=null,result=null,sourceHandoff=null,busy=false,importSequence=0;
const clearResult=()=>{result=null;sourceHandoff=null;$("download").disabled=true;$("download-source").disabled=true;$("result").textContent="";};
const downloadJSON=(value,name)=>{const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
const configuredEngine=()=>{try{const u=new URL(window.AHA_AGENT_API);if(u.protocol==="https:"&&!u.username&&!u.password&&u.pathname==="/api/aha-agent"&&!u.search&&!u.hash)return u.origin;}catch{}return "";};
$("engine").value=configuredEngine();
function render(){
 clearResult();const scope=$("atlas").value;
 $("refs").replaceChildren();if(!context||!scope){$("run").disabled=true;return;}
 const s=selectEditorialAtlas(context,scope);
 $("counts").textContent=s.articles.length+" artikkelreferanser · "+s.candidates.length+" kandidater · "+s.records.length+" godkjente poster · "+s.series.length+" serier";
 for(const [type,list] of [["candidate",s.candidates],["record",s.records],["series",s.series]]){
 const label=type==="candidate"?"Kandidat (ikke godkjent)":type==="record"?"Godkjent registerpost":"Historisk serie";
 for(const item of list){const row=document.createElement("label"),check=document.createElement("input");check.type="checkbox";check.value=type+":"+item.id;row.append(check,document.createTextNode(" "+label+": "+item.title));$("refs").append(row);}
 }
 $("run").disabled=busy;
}
$("file").addEventListener("change",async()=>{const ticket=++importSequence;context=null;clearResult();$("atlas").replaceChildren();$("refs").replaceChildren();$("counts").textContent="";$("run").disabled=true;try{const file=$("file").files[0];if(!file||file.size>10000000)throw Error("Fil mangler eller overstiger 10 MB");const parsed=importEditorialContext(JSON.parse(await file.text()));if(ticket!==importSequence)return;context=parsed;const atlasNames={konfliktatlas:"Konfliktatlaset",samfunnsatlas:"Samfunnsatlaset",kunstatlas:"Kunstatlaset",sportsstatistikk:"Sportsstatistikk"};for(const id of Object.keys(atlasNames).filter(id=>context.scope==="all_atlases"||context.scope===id)){const o=document.createElement("option");o.value=id;o.textContent=atlasNames[id];$("atlas").append(o);}render();say("Kontekst åpnet lokalt. Ingen data sendt.");}catch(e){if(ticket===importSequence)say("Import avvist: "+e.message);}});
$("atlas").addEventListener("change",render);
$("analysis-focus").addEventListener("change",clearResult);
$("reset").addEventListener("click",()=>{importSequence++;context=null;clearResult();for(const id of ["file","source-url","source-title","source-date","source-text","engine"] )$(id).value="";$("engine").value=configuredEngine();$("rights").checked=false;$("paid").checked=false;$("analysis-focus").value="general";$("atlas").replaceChildren();$("refs").replaceChildren();$("counts").textContent="";$("run").disabled=true;say("Arbeidsrom tømt.");});
$("run").addEventListener("click",async()=>{if(busy||!context)return;busy=true;clearResult();$("run").disabled=true;$("file").disabled=true;$("atlas").disabled=true;$("reset").disabled=true;$("analysis-focus").disabled=true;try{
 const input={analysis_focus:$("analysis-focus").value,atlas_id:$("atlas").value,title:$("source-title").value,url:$("source-url").value,published_at:$("source-date").value,text:$("source-text").value,rights_confirmed:$("rights").checked,public_editorial_only:$("rights").checked,reference_ids:[...$("refs").querySelectorAll("input:checked")].map(n=>n.value)};
 say("Analyserer den valgte originalkilden med eksisterende AHA-motor …");
 const received=await analyzeEditorialContext(context,input,{baseUrl:$("engine").value,allowPaidRequest:$("paid").checked});
 sourceHandoff=await buildEditorialSourceHandoff(input,received);result=received;
 $("result").textContent=JSON.stringify(result.response.analysis,null,2);$("download").disabled=false;$("download-source").disabled=false;say("Analyse mottatt. Eksporter resultat og eksakt originalkilde separat til redaksjonell kontroll.");
 }catch(e){say("Analyse stoppet: "+e.message);}finally{busy=false;$("run").disabled=false;$("file").disabled=false;$("atlas").disabled=false;$("reset").disabled=false;$("analysis-focus").disabled=false;}});
$("download").addEventListener("click",()=>{if(result)downloadJSON(result,"aha-redaksjonsresultat.json");});
$("download-source").addEventListener("click",()=>{if(sourceHandoff)downloadJSON(sourceHandoff,"paradisavisa-originalkilde.json");});
