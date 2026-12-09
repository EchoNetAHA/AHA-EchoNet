// Same-origin simulation client. Never submits paid work or project content.
const ROUTE='/bildefabrikken/simulation/jobs';
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const fields=['queued','running','ready','uncertain','cancelled'];
export function validateSimulationJob(job){
 if(job?.mode!=='simulation'||job.productionEnabled!==false||job.realImages!==0||!UUID.test(job.id??'')||
 !fields.every(k=>Number.isSafeInteger(job.counts?.[k])&&job.counts[k]>=0&&job.counts[k]<=20)||
 job.simulatedCompleted!==job.counts.ready||typeof job.stopped!=='boolean'||fields.reduce((n,k)=>n+job.counts[k],0)>20)
 throw Error('Ugyldig svar fra prøveserveren.');
 return job;
}
function simulationTransport({getToken,origin='',fetchImpl}){
 async function request(path,method='GET',body){
  const token=await getToken();
  const res=await fetchImpl(origin+path,{method,redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(!res.ok)throw Error(res.status===401?'Tilgang avvist.':res.status===409?'En prøveøkt er aktiv eller krever avstemming.':'Prøveserveren svarte med feil '+res.status+'.');
  return res.json();
 }
 return {
  async list(){const r=await request(ROUTE);if(r?.mode!=='simulation'||r.productionEnabled!==false||!Array.isArray(r.jobs)||r.jobs.length>100)throw Error('Ugyldig køsvar.');return r.jobs.map(validateSimulationJob);},
  async start(count,durationMinutes){if(!Number.isSafeInteger(count)||count<1||count>20||!Number.isSafeInteger(durationMinutes)||durationMinutes<1||durationMinutes>120)throw Error('Velg 1–20 oppgaver og 1–120 minutter.');return validateSimulationJob(await request(ROUTE,'POST',{count,durationMinutes}));},
  async stop(id){if(!UUID.test(id))throw Error('Ugyldig økt.');return validateSimulationJob(await request(ROUTE+'/'+id+'/stop','POST'));}
 };
}
export function createSimulationClient({token,fetchImpl=globalThis.fetch}={}){
 if(typeof token!=='string'||token.length<32||token.length>512||/\s/.test(token)||typeof fetchImpl!=='function')throw Error('Ugyldig operatørtilgang.');
 return simulationTransport({getToken:async()=>token,fetchImpl});
}
// Deployment-owned HTTPS origin only. Never use a URL entered by the operator,
// query-string, localStorage, imported inventory, or a redirect as token target.
export function createAhaRemoteSimulationClient({deploymentOrigin,sessionProvider,fetchImpl=globalThis.fetch}={}){
 let url;
 try{url=new URL(deploymentOrigin);}catch{throw Error('Prøveserver ikke konfigurert.');}
 if(url.protocol!=='https:'||url.origin!==deploymentOrigin||url.username||url.password||typeof sessionProvider!=='function'||typeof fetchImpl!=='function')throw Error('Ugyldig prøveserver.');
 return simulationTransport({origin:url.origin,fetchImpl,getToken:async()=>{
  const session=await sessionProvider(),token=session?.access_token;
  if(typeof token!=='string'||token.length<20||token.length>8192||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))throw Error('Logg inn i AHA først.');
  return token;
 }});
}
export function mountSimulationPanel(doc){
 // Marker inserted only by the explicitly started private staging service.
 if(!doc.querySelector('meta[name="bf-private-staging"][content="simulation"]'))return;
 const el=id=>doc.getElementById('bf-sim-'+id);
 if(!el('panel'))return;
 el('panel').hidden=false;
 let client=null,job=null,busy=false,known=false,timer=null;
 const hasWork=j=>Boolean(j&&(j.counts.queued||j.counts.running));
 function controls(){
  el('connect').disabled=busy;el('refresh').disabled=busy||!client;
  el('start').disabled=busy||!client||!known||hasWork(job);
  el('stop').disabled=busy||!client||!known||!hasWork(job)||job.stopped;
 }
 function render(jobs){
  job=[...jobs].reverse().find(hasWork)??jobs.at(-1)??null;
  const c=job?.counts??{queued:0,running:0,ready:0,uncertain:0,cancelled:0};
  for(const k of fields)el(k).textContent=String(c[k]);
  const total=fields.reduce((n,k)=>n+c[k],0);
  el('progress').max=total||1;el('progress').value=c.ready+c.uncertain+c.cancelled;
  el('job').textContent=job?'Prøveøkt '+job.id+(job.stopped?' · Stoppet':''):'Ingen prøveøkt.';
  known=true;
 }
 function schedule(){clearTimeout(timer);if(client)timer=setTimeout(()=>void refresh(),2000);}
 async function refresh(){
  if(busy||!client){schedule();return;}
  busy=true;controls();
  try{render(await client.list());el('status').textContent='Køstatus hentet fra serveren.';}
  catch{known=false;el('status').textContent='Køstatus ukjent. Hent status på nytt før start eller stopp.';}
  finally{busy=false;controls();schedule();}
 }
 el('connect').addEventListener('click',async()=>{
  if(busy)return;
  try{client=createSimulationClient({token:el('token').value});el('token').value='';known=false;await refresh();}
  catch{el('token').value='';client=null;known=false;el('status').textContent='Kunne ikke koble til prøveserveren.';controls();}
 });
 el('refresh').addEventListener('click',()=>void refresh());
 async function mutate(action){
  if(busy||!client||!known)return;
  busy=true;known=false;controls();
  try{await action();el('status').textContent='Kommando mottatt. Henter køstatus.';}
  catch{el('status').textContent='Kommandoens utfall er ukjent eller avvist. Ingen automatisk gjentakelse.';}
  finally{busy=false;await refresh();}
 }
 el('start').addEventListener('click',()=>void mutate(()=>client.start(el('count').valueAsNumber,el('duration').valueAsNumber)));
 el('stop').addEventListener('click',()=>{if(job)void mutate(()=>client.stop(job.id));});
 controls();
}
if(typeof document!=='undefined')mountSimulationPanel(document);
