import {validateResearchSnapshot} from "./ahaResearchSnapshotContract.mjs";
const origins=new Set(["https://echonetaha.github.io","https://paradispartiet.github.io","https://aha-preview.aha-echonet-preview.pages.dev","https://aha-echo-net.vercel.app"]);
const endpoint="https://aha-agent-7a3y.onrender.com/api/aha-agent/research-snapshot";
const fail=r=>{throw Error(r)};
export async function fetchOwnedResearchSnapshot({getSession,origin,fetcher=globalThis.fetch,clock=Date.now}={}){
 if(!origins.has(origin)||typeof getSession!=="function")fail("research_origin_denied");
 const before=await getSession(),token=before?.access_token,id=before?.user?.id;
 if(typeof token!=="string"||!token||!id)fail("research_sign_in_required");
 const response=await fetcher(endpoint,{method:"GET",headers:{Authorization:"Bearer "+token,Accept:"application/json"},credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)});
 if(!response.ok)fail(response.status===401?"research_sign_in_required":"research_snapshot_unavailable");
 const raw=await response.text();if(new TextEncoder().encode(raw).length>2_000_000)fail("research_snapshot_unavailable");
 const body=JSON.parse(raw);if(body.ok!==true)fail("research_snapshot_unavailable");
 const snapshot=validateResearchSnapshot(body.snapshot),after=await getSession();
 if(after?.user?.id!==id||after?.access_token!==token)fail("research_session_changed");
 if(snapshot.workStatus?.mode==="injected-test")fail("research_snapshot_unavailable");
 const now=clock();if(snapshot.exportedAt>now||now-(snapshot.workStatus?.observedAt??snapshot.exportedAt)>45*60_000)fail("research_snapshot_stale");
 return snapshot;
}
