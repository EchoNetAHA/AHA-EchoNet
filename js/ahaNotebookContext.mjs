// History Go public context handoff. No private note content, owner identity,
// credentials, coordinates, navigation target or legacy note identifiers.
const VERSION='1';
const KINDS=new Set(['place','person','fagverk','knowledge']);
const ID=/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,119}$/u;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const validId=v=>typeof v==='string'&&v.length<=120&&v===v.normalize('NFC')&&ID.test(v);
const fail=()=>{throw Error('invalid_historygo_context')};
export function normalizeHistoryGoContext(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||!own(value,'kind')||!own(value,'id')||
 !KINDS.has(value.kind)||!validId(value.id)||Object.keys(value).some(k=>!['kind','id','placeId'].includes(k)))fail();
 const out={kind:value.kind,id:value.id};
 if(own(value,'placeId')){
  if(!['person','knowledge'].includes(value.kind)||!validId(value.placeId))fail();
  out.placeId=value.placeId;
 }
 return Object.freeze(out);
}
export function formatHistoryGoContextFragment(value){
 const c=normalizeHistoryGoContext(value);
 const params=new URLSearchParams([['hgNote',VERSION],['kind',c.kind],['id',c.id]]);
 if(own(c,'placeId'))params.set('place',c.placeId);
 return '#'+params.toString();
}
export function parseHistoryGoContextFragment(fragment){
 if(typeof fragment!=='string'||fragment.length>2048||!fragment.startsWith('#')||fragment.includes('\u0000'))return null;
 try{
  const params=new URLSearchParams(fragment.slice(1)),keys=[...params.keys()];
  if(keys.length<3||keys.length>4||new Set(keys).size!==keys.length||
     keys.some(k=>!['hgNote','kind','id','place'].includes(k))||params.get('hgNote')!==VERSION)return null;
  const candidate={kind:params.get('kind'),id:params.get('id')};
  if(params.has('place'))candidate.placeId=params.get('place');
  return normalizeHistoryGoContext(candidate);
 }catch{return null;}
}
// Explicitly called by a verified ingress bootstrap, never by the default
// synthetic entrypoint. If URL cleanup fails, do not offer the context.
export function consumeHistoryGoContextFragment(location,history){
 const parsed=parseHistoryGoContextFragment(location?.hash);
 if(!parsed)return null;
 const path=location?.pathname,query=location?.search;
 if(typeof path!=='string'||!path.startsWith('/')||path.startsWith('//')||
    /[\\\u0000-\u001f]/u.test(path)||typeof query!=='string'||(query&&!query.startsWith('?')))return null;
 try{history.replaceState(history.state,'',path+query);return location.hash===''?parsed:null;}catch{return null;}
}
export function historyGoContextProvenance(value){
 const c=normalizeHistoryGoContext(value);
 const p={source:'historygo',origin:'public_context_v1',contextKind:c.kind,contextId:c.id};
 if(c.kind==='place'||c.kind==='fagverk')p.placeId=c.id;
 if(c.kind==='person')p.personId=c.id;
 if(c.kind==='knowledge')p.knowledgeId=c.id;
 if(own(c,'placeId'))p.placeId=c.placeId;
 return p;
}
// Only the new explicitly tagged provenance type has this contract. Historic
// legacy imports retain their existing, separately validated provenance.
export function validHistoryGoContextProvenance(p){
 if(!p||typeof p!=='object'||Array.isArray(p))return false;
 try{
  const c={kind:p.contextKind,id:p.contextId};
  if(['person','knowledge'].includes(c.kind)&&own(p,'placeId'))c.placeId=p.placeId;
  const expected=historyGoContextProvenance(c);
  return Object.keys(p).length===Object.keys(expected).length&&
    Object.keys(expected).every(k=>own(p,k)&&p[k]===expected[k]);
 }catch{return false;}
}
