// Private bounded history of aggregate research membership observations.
import {createHmac,randomBytes,randomUUID,timingSafeEqual} from "node:crypto";
import {open,realpath,stat,rename,unlink,mkdir} from "node:fs/promises";
import {constants} from "node:fs";
import {join,isAbsolute,relative,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {validateResearchSnapshot,validateNetworkHistory} from "../../js/ahaResearchSnapshotContract.mjs";
import {projectResearchNetwork} from "../../js/ahaResearchSnapshotFocus.mjs";
const root=fileURLToPath(new URL("../../",import.meta.url));
const fail=()=>{throw Error("network_history_invalid");};
const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const stamp=x=>Number.isSafeInteger(x)&&x>=0&&x<=8_640_000_000_000_000;
const modeOk=m=>["public-read-only-continuation","injected-test"].includes(m);
const mac=(key,domain,x)=>createHmac("sha256",key).update(JSON.stringify([domain,x])).digest("hex");
const sorted=x=>[...x].sort();
const keys=["topics","sources","questions","edges","edgeSets","questionStates","parentSets","reviewEvents","reviewStates"];
const limits={topics:64,sources:4096,questions:512,edges:2016,edgeSets:2016,questionStates:512,parentSets:512,reviewEvents:2048,reviewStates:2048};
const MAX=2_000_000;
async function privateRead(path,max){
 const f=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const s=await f.stat();if(!s.isFile()||(s.mode&0o077)!==0||s.size>max)fail();
  const b=Buffer.alloc(max+1);let n=0;
  while(n<b.length){const r=await f.read(b,n,b.length-n,null);if(!r.bytesRead)break;n+=r.bytesRead;}
  if(n>max)fail();return b.subarray(0,n);
 }finally{await f.close();}
}
async function syncDir(dir){const d=await open(dir,"r");try{await d.sync();}finally{await d.close();}}
async function writeAtomic(dir,name,bytes){
 if(bytes.length>MAX)fail();
 const p=join(dir,".history-"+randomUUID()+".tmp"),f=await open(p,"wx",0o600);
 try{try{await f.writeFile(bytes);await f.sync();}finally{await f.close();}await rename(p,join(dir,name));}
 catch(e){await unlink(p).catch(()=>{});throw e;}
 await syncDir(dir);
}
async function privateDirectory(directory){
 if(typeof directory!=="string"||!isAbsolute(directory))fail();
 const p=await realpath(directory),checkout=await realpath(root),r=relative(checkout,p),s=await stat(p);
 if(!s.isDirectory()||(s.mode&0o077)!==0||!(r===".."||r.startsWith(".."+sep)))fail();
 const sub=join(p,"network-history");await mkdir(sub,{mode:0o700,recursive:true});
 const q=await realpath(sub),t=await stat(q);if(q!==sub||!t.isDirectory()||(t.mode&0o077)!==0)fail();return q;
}
function project(snapshot,key){
 const result=Object.fromEntries(keys.map(k=>[k,[]]));
 const add=(k,v)=>result[k].push(mac(key,k,v));
 for(const c of snapshot.collections){
  add("topics",c.concept);
  for(const d of c.documents)add("sources",[c.concept,d.id,d.url]);
  for(const q of c.questions){
   const identity=[c.concept,q.id,q.question];
   add("questions",[c.concept,q.id]);add("questionStates",[identity,q.state]);
   add("parentSets",[identity,q.membership,sorted(q.memberSourceIds)]);
   for(const e of q.trail){
    const event=[identity,e.sourceId,e.at,e.action,e.disposition];
    add("reviewEvents",event);add("reviewStates",[event,e.assessmentStatus]);
   }
  }
 }
 const network=projectResearchNetwork(snapshot.collections);
 for(const e of network.edges){
  const pair=sorted([network.topics[e.from].concept,network.topics[e.to].concept]);
  // edge identity remains stable when the membership explaining it changes.
  add("edges",pair);
  add("edgeSets",[pair,sorted(e.sources.map(d=>JSON.stringify([d.id,d.url]))),sorted(e.questions.map(q=>JSON.stringify([q.id,q.question,q.state])))]);
 }
 return Object.fromEntries(keys.map(k=>[k,sorted(result[k])]));
}
function validateBaseline(b){
 if(!b||Object.keys(b).length!==keys.length)fail();
 for(const k of keys){const a=b[k];if(!Array.isArray(a)||a.length>limits[k]||a.some((v,i)=>!hex(v)||i>0&&v<a[i-1]))fail();}
 return b;
}
function diff(a,b){
 // sorted multisets preserve repeated review signatures, not export event IDs
 let i=0,j=0,added=0,absent=0;
 while(i<a.length||j<b.length){
  if(i===a.length){added+=b.length-j;break;}
  if(j===b.length){absent+=a.length-i;break;}
  if(a[i]===b[j]){i++;j++;}else if(a[i]<b[j]){absent++;i++;}else{added++;j++;}
 }
 return {added,absent};
}
function counts(b){return Object.fromEntries(keys.map(k=>[k,b[k].length]));}
function observation({at,baseline,previous,reset}){
 return {at,baselineReset:reset,counts:counts(baseline),changes:reset?null:Object.fromEntries(keys.map(k=>[k,diff(previous[k],baseline[k])]))};
}
function verifyStored(raw,key,mode){
 const {integrity,...body}=JSON.parse(raw.toString("utf8"));
 if(!hex(integrity)||!timingSafeEqual(Buffer.from(integrity,"hex"),Buffer.from(mac(key,"state",body),"hex"))||body.schema!=="aha_private_network_history_v1"||body.mode!==mode||!hex(body.scope)||!stamp(body.updatedAt))fail();
 validateBaseline(body.baseline);
 const view=validateNetworkHistory({schema:"aha_network_history_view_v1",mode,observations:body.observations,publicationAllowed:false},body.updatedAt);
 if(view.observations.at(-1).at!==body.updatedAt||JSON.stringify(view.observations.at(-1).counts)!==JSON.stringify(counts(body.baseline)))fail();
 return {...body,observations:view.observations};
}
export async function recordResearchNetworkHistory({directory,snapshot,checkpointDigest,mode,recordingApproved=false,readCurrent}={}){
 if(recordingApproved!==true||!hex(checkpointDigest)||!modeOk(mode)||typeof readCurrent!=="function")fail();
 const current=validateResearchSnapshot(snapshot),at=current.exportedAt;
 if(current.workStatus&&current.workStatus.mode!==mode)fail();
 const dir=await privateDirectory(directory),lockPath=join(dir,"history.lock"),lock=await open(lockPath,"wx",0o600);
 try{
  const file=join(dir,"history.json"),keyFile=join(dir,"history.key");
  let raw=null,key;
  try{raw=await privateRead(file,MAX);}catch(e){if(e.code!=="ENOENT")throw e;}
  try{key=await privateRead(keyFile,32);}catch(e){
   if(e.code!=="ENOENT"||raw!==null)throw e;
   key=randomBytes(32);const h=await open(keyFile,"wx",0o600);
   try{await h.writeFile(key);await h.sync();}finally{await h.close();}await syncDir(dir);
  }
  if(key.length!==32)fail();
  const old=raw?verifyStored(raw,key,mode):null,scope=mac(key,"scope",checkpointDigest),baseline=validateBaseline(project(current,key));
  // Trusted caller rechecks authoritative inputs immediately before commit.
  await readCurrent();
  if(old&&at<old.updatedAt)fail();
  if(old&&at===old.updatedAt){
   if(scope!==old.scope||JSON.stringify(baseline)!==JSON.stringify(old.baseline))fail();
   return {schema:"aha_network_history_view_v1",mode,observations:old.observations,publicationAllowed:false};
  }
  const next=observation({at,baseline,previous:old?.baseline,reset:!old||old.scope!==scope});
  const observations=[...(old?.observations??[]),next].slice(-64);
  const view=validateNetworkHistory({schema:"aha_network_history_view_v1",mode,observations,publicationAllowed:false},at);
  const body={schema:"aha_private_network_history_v1",mode,scope,updatedAt:at,baseline,observations:view.observations};
  await writeAtomic(dir,"history.json",Buffer.from(JSON.stringify({...body,integrity:mac(key,"state",body)})));
  return view;
 }finally{try{await lock.close();}finally{await unlink(lockPath);}}
}
