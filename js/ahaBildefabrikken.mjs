// Local-only planning UI. No provider requests or persistent secrets.
import {runwayBaseCents,runwayPriceDate} from './ahaBildefabrikkenPricing.mjs';
const projects=['fysen','historygo','paradisavisa','paradispartiet','aha'];
const providers=['openai','runway'];
const labels={'preserve':'Behold','preserve-archive':'Behold arkiv','review-existing':'Kontroller kandidat','verify-existing':'Kontroller fil','recover-or-verify':'Gjenfinn','recover':'Gjenfinn','repair':'Reparer','upgrade':'Oppgrader','review-new':'Vurder nytt motiv'};
const formats={fysen:['2048 × 2048','2560 × 2560','transparent'],historygo:['1536 × 1024','1920 × 1280','transparent'],paradisavisa:['2048 × 1152','2560 × 1440','16:9'],paradispartiet:['2048 × 1152','2560 × 1440','motivtilpasset'],aha:['1024 × 1024','1920 × 1920','valgfritt']};
export function readInventory(data,project){
 if(!projects.includes(project)||data?.project!==project||!/^[a-f0-9]{40}$/.test(data.revision??'')||!Array.isArray(data.rows)||data.rows.length>20000||data.productionEnabled!==false)throw Error('Ugyldig register eller feil prosjekt.');
 const seen=new Set();
 const rows=data.rows.map(r=>{
  if(r?.project!==project||!/^[a-z0-9][a-z0-9_-]{0,95}$/.test(r.id??'')||seen.has(r.id)||typeof r.name!=='string'||!r.name.trim()||r.name.length>500||!Object.hasOwn(labels,r.action))throw Error('Ugyldig eller duplisert registeroppføring.');
  seen.add(r.id);
  return {id:r.id,name:r.name,action:r.action};
 });
 return {project,revision:data.revision,rows};
}
// Fixed published snapshot paths. Never accept URLs from imports or user input.
const snapshotPaths=Object.freeze({fysen:'data/bildefabrikken/fysen.json'});
export async function loadProjectInventory(project,{fetchImpl=globalThis.fetch}={}){
 if(!Object.hasOwn(snapshotPaths,project))throw Error('Automatisk register er ikke tilgjengelig for dette prosjektet ennå.');
 const response=await fetchImpl(snapshotPaths[project],{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw Error('Kunne ikke hente publisert prosjektregister.');
 const body=await response.text();
 if(body.length>8*1024*1024)throw Error('Prosjektregisteret er for stort.');
 return readInventory(JSON.parse(body),project);
}
export function projectBasePrice(project,provider,quality){
 if(provider!=='runway'||!Object.hasOwn(formats,project))return 0;
 return runwayBaseCents(formats[project][1].replace(' × ',':'),quality)/100;
}
export function estimatePlan({count,duration,budget,price}){
 if(!Number.isSafeInteger(count)||count<0||count>1000||!Number.isSafeInteger(duration)||duration<1||duration>1440||![budget,price].every(v=>Number.isFinite(v)&&v>=0&&v<=100000&&Math.abs(v*100-Math.round(v*100))<1e-6))throw Error('Kontroller antall, tid og prisramme.');
 const cents=Math.round(budget*100),unit=Math.round(price*100);
 return {count,duration,budget,price,estimatedLimit:unit?Math.min(count,Math.floor(cents/unit)):0};
}
// Partition the review queue without overlaps at a fixed package size.
// These are review packages only, not approvals or reservations.
export function selectReviewPackage(inventory,count,packageNumber=1){
 if(!inventory||!Array.isArray(inventory.rows)||!Number.isSafeInteger(count)||count<1||count>1000||
    !Number.isSafeInteger(packageNumber)||packageNumber<1)throw Error('Ugyldig pakkevalg.');
 const rows=inventory.rows.filter(r=>r.action==='review-new');
 const totalPackages=Math.ceil(rows.length/count);
 if(packageNumber>Math.max(1,totalPackages))throw Error('Pakken finnes ikke i dette registeret.');
 const start=(packageNumber-1)*count;
 return {packageNumber,totalPackages,totalReview:rows.length,rows:rows.slice(start,start+count)};
}
export function createLocalPlan(settings,inventory){
 if(!projects.includes(settings.project)||!providers.includes(settings.provider))throw Error('Ugyldig prosjekt eller leverandør.');
 if(!inventory||inventory.project!==settings.project)throw Error('Importer riktig prosjektregister først.');
 const estimate=estimatePlan(settings);
 const selected=estimate.count===0?[]:selectReviewPackage(inventory,estimate.count,settings.packageNumber??1).rows;
 return {mode:'planning-only',productionEnabled:false,project:settings.project,provider:settings.provider,revision:inventory.revision,quality:settings.quality??'high',priceDate:settings.provider==='runway'?runwayPriceDate:null,...estimate,packageNumber:settings.packageNumber??1,selectedIds:selected.map(r=>r.id),reviewIds:selected.slice(0,estimate.estimatedLimit).map(r=>r.id)};
}
export function mountPanel(doc){
 const el=id=>doc.getElementById('bf-'+id),project=el('project'),provider=el('provider');
 if(!project||!provider)return;
 let inventory=null,importVersion=0;
 const settings=()=>({project:project.value,provider:provider.value,count:el('count').valueAsNumber,duration:el('duration').valueAsNumber,budget:el('budget').valueAsNumber,price:projectBasePrice(project.value,provider.value,el('quality').value),quality:el('quality').value,packageNumber:Number(el('package-select').value||1)});
 function render(){
  const f=formats[project.value];el('format').textContent='Standard: '+f[provider.value==='openai'?0:1]+' · '+f[2];
  el('review').textContent=inventory?String(inventory.rows.filter(r=>r.action==='review-new').length):'—';
  el('held').textContent=inventory?String(inventory.rows.filter(r=>r.action!=='review-new').length):'—';
  const count=settings().count,select=el('package-select'),previous=Number(select.value||1);
  const totalReview=inventory?inventory.rows.filter(r=>r.action==='review-new').length:0;
  const valid=inventory&&Number.isSafeInteger(count)&&count>0&&count<=1000;
  const packages=valid?Math.ceil(totalReview/count):0;
  select.replaceChildren();
  if(packages===0){const opt=doc.createElement('option');opt.value='1';opt.textContent='Ingen pakker';select.append(opt);}
  else for(let n=1;n<=packages;n++){
   const opt=doc.createElement('option');opt.value=String(n);
   opt.textContent='Pakke '+n+' · motiv '+((n-1)*count+1)+'–'+Math.min(n*count,totalReview);
   select.append(opt);
  }
  select.disabled=packages===0;select.value=String(Math.min(previous,Math.max(1,packages)));
  const selected=valid?selectReviewPackage(inventory,count,Number(select.value)).rows:[];
  el('package').textContent=inventory?String(selected.length):'—';
  const price=settings().price;
  el('price').value=price.toFixed(2);
  el('price-total').textContent=provider.value==='runway'?'Grunnpris for valgt pakke: USD '+(Math.round(price*100)*selected.length/100).toFixed(2)+' (ekskl. tillegg og avgifter).':'Ingen verifisert OpenAI-pris. Bestilling sperret.';
  el('selected-instructions').textContent=inventory?.project==='fysen'&&selected.length?'Run workflow: count '+count+', package_number '+select.value+', duration_minutes '+settings().duration+', revision '+inventory.revision+'. Kun simulering.':'Velg en Fysen-pakke først. Kun simulering.';
  try{el('limit').textContent=String(Math.min(selected.length,estimatePlan(settings()).estimatedLimit));}catch{el('limit').textContent='—';}
  el('package-status').textContent=packages?'Pakke '+select.value+' av '+packages+' · '+selected.length+' motiver til gjennomgang.':'Ingen pakke valgt.';
  el('revision').textContent=inventory?'Kildecommit: '+inventory.revision:'Ingen kildeversjon importert.';
  const queue=el('queue');queue.replaceChildren();
  if(!inventory){const p=doc.createElement('p');p.textContent='Hent prosjektregisteret for å vise motiver.';queue.append(p);return;}
  for(const r of selected){
   const row=doc.createElement('div'),name=doc.createElement('span'),status=doc.createElement('small');
   row.className='bf-row';name.textContent=r.name;status.textContent='Valgt til gjennomgang';row.append(name,status);queue.append(row);
  }
  if(!selected.length){const p=doc.createElement('p');p.textContent='Ingen motiver i valgt pakke.';queue.append(p);}
 }
 async function loadPublished(){
  const version=++importVersion,selected=project.value;
  inventory=null;el('import').value='';el('message').textContent='';render();
  el('import-status').textContent='Henter publisert prosjektregister …';
  try{
   const next=await loadProjectInventory(selected);
   if(version!==importVersion)return;
   inventory=next;el('import-status').textContent=next.rows.length+' oppføringer · publisert øyeblikksbilde, ikke sanntid.';
  }catch(error){if(version!==importVersion)return;el('import-status').textContent=error.message;}
  render();
 }
 project.addEventListener('change',()=>void loadPublished());
 el('load').addEventListener('click',()=>void loadPublished());
 for(const id of ['provider','duration','budget','quality'])el(id).addEventListener('input',render);
 el('count').addEventListener('input',()=>{el('package-select').value='1';render();});
 el('package-select').addEventListener('change',render);
 el('import').addEventListener('change',async()=>{
  const version=++importVersion,file=el('import').files[0],selected=project.value;inventory=null;render();
  try{
   if(!file||file.size>8*1024*1024)throw Error('Velg en JSON-fil på maksimalt 8 MB.');
   const next=readInventory(JSON.parse(await file.text()),selected);
   if(version!==importVersion)return;
   inventory=next;el('import-status').textContent=next.rows.length+' oppføringer importert lokalt.';
  }catch(error){if(version!==importVersion)return;el('import-status').textContent=error.message;}
  render();
 });
 el('form').addEventListener('submit',event=>{
  event.preventDefault();
  try{
   const plan=createLocalPlan(settings(),inventory);
   const url=URL.createObjectURL(new Blob([JSON.stringify(plan,null,2)],{type:'application/json'}));
   const a=doc.createElement('a');a.href=url;a.download='bildefabrikken-'+plan.project+'-plan.json';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
   el('message').textContent='Plan eksportert lokalt. Ingen produksjon startet.';
  }catch(error){el('message').textContent=error.message;}
 });
 render();
 void loadPublished();
}
if(typeof document!=='undefined')mountPanel(document);
