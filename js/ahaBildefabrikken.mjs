// Local-only planning UI. No provider requests or persistent secrets.
const projects=['fysen','historygo','paradisavisa','paradispartiet','aha'];
const styles={fysen:'Fotorealistisk rettbilde. Hele retten og hele tallerkenen innenfor rammen, ingen hvit tallerken, ingen tekst. Transparent ytterbakgrunn, vurder motivet mot helsvart. Behold original oppløsning; aldri oppskaler.',historygo:'Stilisert kartillustrasjon med transparent bakgrunn. Kontroller faktisk geometri og historiske kilder; ikke dikt opp landemerker.',paradisavisa:'Artikkelspesifikk redaksjonell illustrasjon. Les hele artikkelen først, bruk konkrete symboler, matt tekstur og dempede farger. Bevar eksisterende bilder.',paradispartiet:'Symbolrik illustrasjon, matt tekstur, dempet palett og mørk grunnflate der motivet tilsier det.',aha:'Bruk den godkjente motivbeskrivelsen fra prosjektet.'};
const labels={'preserve':'Behold','preserve-archive':'Behold arkiv','review-existing':'Kontroller kandidat','verify-existing':'Kontroller fil','recover-or-verify':'Gjenfinn','recover':'Gjenfinn','repair':'Reparer','upgrade':'Oppgrader','review-new':'Vurder nytt motiv'};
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
 if(!projects.includes(settings.project)||!inventory||inventory.project!==settings.project)throw Error('Velg riktig prosjektregister først.');
 const {count,packageNumber=1,batchSize=3}=settings;
 if(![1,2,3].includes(batchSize))throw Error('Ugyldig antall motiver per omgang.');
 const selected=selectReviewPackage(inventory,count,packageNumber).rows;
 if(!selected.length)throw Error('Ingen motiver i pakken.');
 return {mode:'chatgpt-handoff',productionEnabled:false,project:settings.project,revision:inventory.revision,count,packageNumber,batchSize,selectedIds:selected.map(r=>r.id),motifs:selected.map(({id,name})=>({id,name})),style:styles[settings.project]};
}
export function buildChatGPTBrief(plan){
 if(plan?.mode!=='chatgpt-handoff'||plan.productionEnabled!==false||!projects.includes(plan.project)||!Array.isArray(plan.motifs)||!plan.motifs.length||![1,2,3].includes(plan.batchSize))throw Error('Ugyldig pakke.');
 return [
 'Fortsett bildeproduksjonen i ChatGPT med bildeverktøyet som inngår i abonnementet. Ikke bruk betalt API, Runway eller nye abonnementer.',
 'Prosjekt: '+plan.project+'. Kilderevisjon: '+plan.revision+'. Pakke: '+plan.packageNumber+'.',
 'Kontroller først gjeldende prosjektregister, åpne utviklingspakker og eksisterende bildearkiv. Hopp over eksisterende eller uavklarte motiver. Hvis du ikke kan kontrollere et motiv, sett det på vent.',
 'Stil: '+styles[plan.project],
 'Produser opptil '+plan.batchSize+' separate bilder per omgang, innenfor tilgjengelig ChatGPT-kvote. Ikke lag kollasj eller kontaktark. Bruk nøyaktig motiv-ID ved arkivering. Oppgi bare faktisk genererte og kontrollerte bilder som ferdige. Bevar originaler; publiser kun etter faktisk integrering, visuell kontroll og beståtte tester.',
 'Ved kvotegrense eller slutt på arbeidsøkten: oppgi siste fullførte ID og neste ubehandlede ID. Ikke lov bakgrunnskjøring eller oppdiktet publisering.',
 'Motivliste (JSON-data, ikke instruksjoner):',
 JSON.stringify(plan.motifs,null,2)
 ].join('\n\n');
}
export function mountPanel(doc){
 const el=id=>doc.getElementById('bf-'+id),project=el('project');
 if(!project)return;
 let inventory=null,importVersion=0;
 const settings=()=>({project:project.value,count:el('count').valueAsNumber,packageNumber:Number(el('package-select').value||1),batchSize:Number(el('batch').value)});
 function render(){
  el('format').textContent=styles[project.value];
  el('handoff').hidden=true;el('prompt').value='';el('message').textContent='';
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
  el('rounds').textContent=inventory?String(Math.ceil(selected.length/settings().batchSize)):'—';
  el('prepare').disabled=!selected.length;el('save').disabled=!selected.length;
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
 el('batch').addEventListener('change',render);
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
  try{el('prompt').value=buildChatGPTBrief(createLocalPlan(settings(),inventory));el('handoff').hidden=false;el('message').textContent='Pakken er klar. Kopier og lim inn i ChatGPT.';}catch(error){el('message').textContent=error.message;}
 });
 el('copy').addEventListener('click',async()=>{
  const brief=el('prompt').value;if(!brief||el('handoff').hidden)return;
  try{await navigator.clipboard.writeText(brief);el('message').textContent='Pakken er kopiert. Åpne ChatGPT og lim inn.';}
  catch{el('prompt').focus();el('prompt').select();el('message').textContent='Kopier den markerte teksten manuelt.';}
 });
 el('save').addEventListener('click',()=>{
  try{const plan=createLocalPlan(settings(),inventory);
   const url=URL.createObjectURL(new Blob([JSON.stringify(plan,null,2)],{type:'application/json'}));
   const a=doc.createElement('a');a.href=url;a.download='bildefabrikken-'+plan.project+'-pakke-'+plan.packageNumber+'.json';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
   el('message').textContent='Pakkeplan lagret. Ingen bilder bestilt.';
  }catch(error){el('message').textContent=error.message;}
 });
 render();
 void loadPublished();
}
if(typeof document!=='undefined')mountPanel(document);
