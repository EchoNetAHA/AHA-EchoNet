import {parseResearchOperation} from "./research-operation-contract.mjs";
import {parseResearchMapExport} from "./research-map-export-contract.mjs";
// Deployment-owned exact HTTPS URL, never read from user input or an import.
const ENDPOINT="https://aha-agent-7a3y.onrender.com/api/aha-agent/research-map";
const origins=new Set(["https://echonetaha.github.io","https://paradispartiet.github.io","https://aha-echo-net.vercel.app","https://aha-preview.aha-echonet-preview.pages.dev"]);
async function fetchPrivateExport({sessionProvider,fetchImpl=globalThis.fetch,endpoint,parse}){
 if(typeof sessionProvider!=="function"||typeof fetchImpl!=="function")throw Error("missing_session");
 const token=(await sessionProvider())?.access_token;
 if(typeof token!=="string"||token.length<20||token.length>8192||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))throw Error("invalid_session");
 const r=await fetchImpl(endpoint,{method:"GET",credentials:"omit",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(15000),headers:{Authorization:"Bearer "+token,Accept:"application/json"}});
 if(!r.ok||r.redirected||r.url!==endpoint||!r.body||!/^application\/json(?:;|$)/i.test(r.headers.get("content-type")??"")){await r.body?.cancel();throw Error("remote_unavailable");}
 const reader=r.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});let n=0,text="";
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>2000000)throw Error("response_size");text+=decoder.decode(value,{stream:true});}text+=decoder.decode();}
 catch(e){await reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}
 return parse(JSON.parse(text));
}
// Load the existing AHA auth stack only after a user requests server access.
// Do not initiate login, create profiles or use any caller-selected origin.
let loading;
function script(url){return new Promise((ok,fail)=>{const s=document.createElement("script");s.src=url;s.onload=ok;s.onerror=fail;document.head.append(s);});}
export async function loadExistingAhaSession(){
 if(!origins.has(location.origin))throw Error("unverified_app_origin");
 if(!window.AHAAuth?.getSession){
  loading??=(async()=>{
   if(!window.supabase)await script("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2");
   if(!window.AHA_SUPABASE_URL)await script(new URL("../../js/ahaConfig.js",import.meta.url).href);
   if(!window.AHADb)await script(new URL("../../js/ahaDb.js",import.meta.url).href);
   if(!window.AHAAuth)await script(new URL("../../js/ahaAuth.js",import.meta.url).href);
  })().catch(e=>{loading=null;throw e;});
  await loading;
 }
 if(window.AHA_AUTH_ORIGIN_BLOCKED===true)throw Error("unverified_app_origin");
 return await window.AHAAuth.getSession();
}

export function fetchHostedResearchMap(options){return fetchPrivateExport({...options,endpoint:ENDPOINT,parse:parseResearchMapExport});}

export function fetchHostedResearchOperation(options){return fetchPrivateExport({...options,endpoint:"https://aha-agent-7a3y.onrender.com/api/aha-agent/research-operation",parse:parseResearchOperation});}
