// Authenticated, simulation-only HTTP service. No provider imports or paid claims.
// Use a dedicated private queue directory, never the production archive.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { timingSafeEqual, createHash, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { openImageQueue } from '../scripts/bildefabrikken-queue.mjs';
import { runImageJob } from '../scripts/bildefabrikken-worker.mjs';
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const digest=s=>createHash('sha256').update(s).digest();
const MAX_JOBS=100;
const staticFiles=new Map([
 ['/bildefabrikken.html','text/html; charset=utf-8'],
 ['/data/bildefabrikken/fysen.json','application/json; charset=utf-8'],
 ...['aha-chat','aha-dashboard','aha-global-nav','aha-bildefabrikken'].map(n=>['/css/'+n+'.css','text/css; charset=utf-8']),
 ...['ahaBildefabrikken.mjs','ahaBildefabrikkenPricing.mjs','ahaBildefabrikkenSimulation.mjs','ahaModules.js','ahaGlobalNav.js'].map(n=>['/js/'+n,'text/javascript; charset=utf-8'])
]);
async function servePanelFile(req,res){
 const type=staticFiles.get(req.url);
 if(req.method!=='GET'||!type)return false;
 let bytes=await readFile(new URL('..'+req.url,import.meta.url));
 if(req.url==='/bildefabrikken.html')bytes=Buffer.from(bytes.toString('utf8').replace('<head>','<head>\n<meta name="bf-private-staging" content="simulation">'));
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"});
 res.end(bytes);return true;
}
function json(res,status,body){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
 res.end(JSON.stringify(body));
}
function summary(job){
 const counts={queued:0,running:0,ready:0,uncertain:0,cancelled:0};
 for(const t of job.tasks)counts[t.status]++;
 return {id:job.id,mode:'simulation',productionEnabled:false,createdAt:job.createdAt,startedAt:job.startedAt,stopped:job.stopped,stopReason:job.stopReason,counts,simulatedCompleted:counts.ready,realImages:0};
}
export async function createBildefabrikkenSimulation({directory,operatorToken,stepMs=100,servePanel=false,verifyOperator=null,allowedOrigin=null}={}){
 const remote=typeof verifyOperator==='function';
 if(typeof directory!=='string'||!directory.trim()||!Number.isSafeInteger(stepMs)||stepMs<0||stepMs>10000||
    (remote?(servePanel||operatorToken!==undefined||allowedOrigin!=='https://paradispartiet.github.io'):(verifyOperator!==null||allowedOrigin!==null||typeof operatorToken!=='string'||operatorToken.length<32||operatorToken.length>512)))
    throw Error('Private simulation configuration required');
 const expected=remote?null:digest(operatorToken);
 const queue=await openImageQueue(directory);
 let active=null,closing=false,tail=Promise.resolve();
 const serialized=fn=>{const p=tail.then(fn);tail=p.catch(()=>{});return p;};
 const adapter={live:false,async generate(){await delay(stepMs);return {simulated:true};},async store(_,{taskId}){return 'simulation/'+taskId;}};
 async function list(){
  const s=await queue.snapshot();
  // Refuse a production queue or any job not created by this service.
  if(s.jobs.some(j=>j.budget||j.tasks.some(t=>!t.request.custom_id.startsWith('aha:simulation-'))))throw Error('Non-simulation queue');
  return s.jobs;
 }
 try{await list();}catch(e){await queue.close();throw e;}
 async function readBody(req){
  if(req.headers['content-type']?.split(';')[0].trim()!=='application/json')throw Error('JSON required');
  const parts=[];let bytes=0;
  for await(const part of req){bytes+=part.length;if(bytes>4096)throw Error('Body too large');parts.push(part);}
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
 }
 async function authorized(req){
  const h=req.headers.authorization;
  if(typeof h!=='string'||!h.startsWith('Bearer '))return false;
  if(remote){if(h.length>8199)return false;try{return await verifyOperator(h.slice(7))===true;}catch{return false;}}
  return h.length<=519&&timingSafeEqual(digest(h.slice(7)),expected);
 }
 const server=createServer(async(req,res)=>{
  if(servePanel){
   const port=server.address()?.port;
   const host=req.headers.host;
   if(!['127.0.0.1:'+port,'localhost:'+port,'[::1]:'+port].includes(host)||
      (req.headers.origin&&req.headers.origin!=='http://'+host))
    return json(res,403,{error:'loopback_only'});
   try{if(await servePanelFile(req,res))return;}catch{return json(res,404,{error:'panel_asset_unavailable'});}
  }
  if(remote){
   const origin=req.headers.origin;
   if(origin&&origin!==allowedOrigin)return json(res,403,{error:'origin_denied'});
   if(origin===allowedOrigin){
    res.setHeader('Access-Control-Allow-Origin',allowedOrigin);
    res.setHeader('Vary','Origin');
    res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');
   }
   if(req.method==='OPTIONS')return origin===allowedOrigin?json(res,204,{}):json(res,403,{error:'origin_denied'});
  }
  if(!await authorized(req)){json(res,401,{error:'unauthorized'});return;}
  if(closing){json(res,503,{error:'closing'});return;}
  try{
   const path=req.url;
   if(req.method==='GET'&&path==='/bildefabrikken/simulation/jobs'){
    return json(res,200,{mode:'simulation',productionEnabled:false,jobs:(await list()).map(summary)});
   }
   if(req.method==='POST'&&path==='/bildefabrikken/simulation/jobs'){
    let body;
    try{body=await readBody(req);}catch{return json(res,400,{error:'invalid_json'});}
    if(!body||Object.keys(body).sort().join(',')!=='count,durationMinutes'||!Number.isSafeInteger(body.count)||body.count<1||body.count>20||!Number.isSafeInteger(body.durationMinutes)||body.durationMinutes<1||body.durationMinutes>120)return json(res,400,{error:'invalid_simulation_settings'});
    return await serialized(async()=>{
     const jobs=await list();
     if(closing||active||jobs.length>=MAX_JOBS||jobs.some(j=>j.tasks.some(t=>t.status==='queued'||t.status==='running')))return json(res,409,{error:'simulation_busy_or_unresolved'});
     const batch=randomUUID();
     const job=await queue.enqueue({model:'gpt-image-2.5-flare',formatProvider:'openai',quality:'low',existing:[],maxImages:body.count,candidates:Array.from({length:body.count},(_,i)=>({project:'aha',id:'simulation-'+batch+'-'+i,prompt:'Simulation only; no provider request'}))},{maxDurationMs:body.durationMinutes*60000});
     // Detached from the HTTP response, but lives only in this server process.
     const work=runImageJob(queue,job.id,{adapter,paid:false});
     active={id:job.id,work};
     work.catch(()=>{}).finally(()=>{if(active?.id===job.id)active=null;});
     return json(res,202,summary(job));
    });
   }
   const match=/^\/bildefabrikken\/simulation\/jobs\/([a-f0-9-]+)(\/stop)?$/.exec(path??'');
   if(match&&UUID.test(match[1])){
    const job=(await list()).find(j=>j.id===match[1]);
    if(!job)return json(res,404,{error:'not_found'});
    if(req.method==='GET'&&!match[2])return json(res,200,summary(job));
    if(req.method==='POST'&&match[2])return json(res,200,summary(await queue.stop(job.id)));
   }
   return json(res,404,{error:'not_found'});
  }catch{return json(res,500,{error:'simulation_unavailable'});}
 });
 server.requestTimeout=15000;server.headersTimeout=10000;server.keepAliveTimeout=2000;
 return {server,async close(){
  closing=true;
  await tail;
  if(active){const a=active;await queue.stop(a.id);await a.work.catch(()=>{});}
  if(server.listening)await new Promise((ok,fail)=>server.close(e=>e?fail(e):ok()));
  await queue.close();
 }};
}
