// Verifies AHA access tokens at the existing Auth service, not browser metadata.
// Only a single configured operator can access the shared simulation queue.
const AUTH='https://wshmybqyksrwkawqleiz.supabase.co/auth/v1/user';
const UUID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export function createAhaSimulationVerifier({publicKey,operatorId,fetchImpl=globalThis.fetch}={}){
 if(typeof publicKey!=='string'||!publicKey.trim()||publicKey.length>4096||!UUID.test(operatorId??'')||typeof fetchImpl!=='function')throw Error('Explicit AHA Auth configuration required');
 // Reject secret keys and legacy service-role JWTs; a legacy anon JWT is allowed.
 if(!publicKey.startsWith('sb_publishable_')){
  let role;
  try{role=JSON.parse(Buffer.from(publicKey.split('.')[1],'base64url').toString('utf8')).role;}catch{}
  if(role!=='anon')throw Error('Only a publishable or anon key is allowed');
 }
 return async function verify(token){
  if(typeof token!=='string'||token.length<20||token.length>8192||!/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(token))return false;
  try{
   const response=await fetchImpl(AUTH,{method:'GET',redirect:'error',signal:AbortSignal.timeout(8000),headers:{apikey:publicKey,Authorization:'Bearer '+token,Accept:'application/json'}});
   if(!response.ok){await response.body?.cancel();return false;}
   const reader=response.body?.getReader();if(!reader)return false;
   const chunks=[];let bytes=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>65536){await reader.cancel();return false;}chunks.push(Buffer.from(value));}}finally{reader.releaseLock();}
   const user=JSON.parse(Buffer.concat(chunks).toString('utf8'));
   return user.id===operatorId&&user.role==='authenticated'&&user.is_anonymous!==true;
  }catch{return false;}
 };
}
