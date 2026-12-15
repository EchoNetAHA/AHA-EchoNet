import {parseResearchOperation} from "./research-operation-contract.mjs";
import {fetchHostedResearchOperation,loadExistingAhaSession} from "./research-map-remote.mjs";
const root=document.getElementById("research-operation");
if(root){
 const $=id=>root.querySelector("#"+id),labels={ready:"Klar for neste godkjente runde",paused:"På pause",review_required:"Stoppet for kontroll",finished:"Plan avsluttet",in_progress_or_interrupted:"Reservert – kjøring eller avbrudd uavklart"};
 let epoch=0;
 const time=n=>n===null?"–":new Date(n).toLocaleString("nb-NO");
 function clear(){epoch++;$("operation-data").hidden=true;$("operation-status").textContent="Ingen driftsstatus hentet."; $("operation-file").value="";}
 function render(v,kind){
  $("operation-state").textContent=labels[v.status];$("operation-observed").textContent=kind+" · øyeblikksbilde "+time(v.observedAt)+" · ikke live-bekreftelse";
  $("operation-rounds").textContent=String(v.rounds);$("operation-interval").textContent=v.intervalMinutes+" min";
  $("operation-next").textContent=v.status==="ready"?time(v.nextDue):"–";
  const b=v.lastResult?.budget;
  $("operation-budget").textContent=b?b.charged+" / "+b.limit:"–";
  $("operation-progress").hidden=!b;
  if(b){$("operation-progress").max=b.limit;$("operation-progress").value=b.charged;}
  $("operation-budget-note").textContent=b?"Reservert: "+b.reserved+" · Tilgjengelig: "+b.available:"Budsjett ennå ikke rapportert.";
  $("operation-history").replaceChildren();
  for(const h of v.history){
   const li=document.createElement("li");
   li.textContent="Runde "+h.round+" · "+time(h.started)+" · "+labels[h.state]+" · "+(h.result?.completed??0)+" fullførte totalt";
   $("operation-history").append(li);
  }
  $("operation-history-note").textContent=v.history.length?"Opptil 12 journalførte runder. Tidligere runder kan mangle historikk.":"Ingen journalførte runder i eksporten.";
  $("operation-data").hidden=false;$("operation-status").textContent="Status lest. Ingen kjøring eller endring startet.";
 }
 async function load(reader,kind){
  const n=++epoch;$("operation-data").hidden=true;
  try{$("operation-status").textContent="Henter status …";const v=await reader();if(n===epoch)render(v,kind);}
  catch{if(n===epoch)$("operation-status").textContent="Driftsstatus utilgjengelig eller ugyldig.";}
 }
 $("operation-file").onchange=e=>{const f=e.target.files?.[0];if(!f)return;void load(async()=>{if(f.size>100000)throw Error("size");return parseResearchOperation(JSON.parse(await f.text()));},"Lokal eksport");e.target.value="";};
 $("operation-hosted").onclick=()=>void load(()=>fetchHostedResearchOperation({sessionProvider:loadExistingAhaSession}),"Autentisert servereksport");
 $("operation-clear").onclick=clear;
 window.addEventListener("aha:auth-ready",e=>{if(!e.detail?.user)clear();});
 window.addEventListener("storage",e=>{if(e.key===null||e.key?.startsWith("sb-")&&e.key?.endsWith("-auth-token"))clear();});
}
