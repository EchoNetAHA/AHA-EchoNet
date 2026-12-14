// Owner-scoped read-only snapshot delivery. Disabled unless explicitly configured.
import {open,realpath} from "node:fs/promises";
import {constants} from "node:fs";
import {isAbsolute,relative,resolve,sep} from "node:path";
import {validateResearchSnapshot} from "../js/ahaResearchSnapshotContract.mjs";
const MAX=2_000_000,AGE=45*60_000;
const uuid=x=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const originSet=new Set(["https://echonetaha.github.io","https://paradispartiet.github.io","https://aha-preview.aha-echonet-preview.pages.dev","https://aha-echo-net.vercel.app"]);
const authUrl="https://wshmybqyksrwkawqleiz.supabase.co/auth/v1/user";
export function createResearchSnapshotHandler({env=process.env,fetcher=globalThis.fetch,clock=Date.now,checkout=process.cwd()}={}){
 const enabled=env.AHA_RESEARCH_SNAPSHOT_ENABLED==="yes",owner=env.AHA_RESEARCH_SNAPSHOT_OWNER_ID,file=env.AHA_RESEARCH_SNAPSHOT_FILE,key=env.AHA_RESEARCH_SUPABASE_PUBLISHABLE_KEY;
 const configured=enabled&&uuid(owner)&&typeof file==="string"&&isAbsolute(file)&&typeof key==="string"&&/^sb_publishable_[A-Za-z0-9_-]{10,}$/.test(key);
 return async(req,res)=>{
  res.set("Cache-Control","no-store, private");res.set("Pragma","no-cache");res.set("X-Content-Type-Options","nosniff");
  const deny=(status,error)=>res.status(status).json({ok:false,error});
  if(!configured)return deny(503,"research_snapshot_disabled");
  const origin=req.get("origin");
  if(origin&&!originSet.has(origin))return deny(403,"research_origin_denied");
  const token=req.get("authorization")?.match(/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i)?.[1];
  if(!token||token.length>8192)return deny(401,"research_sign_in_required");
  try{
   const auth=await fetcher(authUrl,{method:"GET",headers:{apikey:key,Authorization:"Bearer "+token,Accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(8000),cache:"no-store"});
   if(auth.status===401||auth.status===403)return deny(401,"research_sign_in_required");
   if(!auth.ok)return deny(503,"research_auth_unavailable");
   const user=await auth.json();
   if(!uuid(user?.id)||user.id.toLowerCase()!==owner.toLowerCase()||user.is_anonymous===true)return deny(403,"research_access_denied");
  }catch{return deny(503,"research_auth_unavailable");}
  try{
   const path=await realpath(file),root=await realpath(resolve(checkout)),rel=relative(root,path);
   if(!rel||!rel.startsWith(".."+sep)&&rel!=="..")return deny(503,"research_snapshot_unavailable");
   const f=await open(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
   let raw;
   try{
    const st=await f.stat();if(!st.isFile()||(st.mode&0o077)!==0||st.size>MAX)return deny(503,"research_snapshot_unavailable");
    const bytes=Buffer.alloc(MAX+1);let used=0;
    while(used<bytes.length){const {bytesRead}=await f.read(bytes,used,bytes.length-used,null);if(!bytesRead)break;used+=bytesRead;}
    if(used>MAX)return deny(503,"research_snapshot_unavailable");
    raw=bytes.subarray(0,used).toString("utf8");
   }finally{await f.close();}
   const envelope=JSON.parse(raw);
   if(envelope?.schema!=="aha_owner_research_snapshot_v1"||envelope.ownerId!==owner)return deny(503,"research_snapshot_unavailable");
   const snapshot=validateResearchSnapshot(envelope.snapshot),now=clock();
   if(snapshot.workStatus?.mode==="injected-test")return deny(503,"research_snapshot_unavailable");
   if(!Number.isSafeInteger(now)||snapshot.exportedAt>now||now-(snapshot.workStatus?.observedAt??snapshot.exportedAt)>AGE)return deny(503,"research_snapshot_stale");
   return res.json({ok:true,snapshot});
  }catch{return deny(503,"research_snapshot_unavailable");}
 };
}
