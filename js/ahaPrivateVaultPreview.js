(() => {
  "use strict";
  // Fixed synthetic fixture only. No arbitrary input, account, persistence or transport.
  const $ = id => document.getElementById(id);
  const fixture = "Teststemme A · Testsak B (fiktivt)";
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const subtle = window.isSecureContext ? window.crypto?.subtle : null;
  const random = n => window.crypto.getRandomValues(new Uint8Array(n));
  const aad = purpose => encoder.encode("aha-vault-demo-v1:" + purpose);
  const params = (iv,purpose) => ({ name:"AES-GCM", iv, additionalData:aad(purpose), tagLength:128 });
  let backup = null, recovery = null, active = null, busy = false, generation = 0;
  let status = subtle ? "Ikke opprettet" : "Web Crypto er ikke tilgjengelig i denne nettleserkonteksten.";
  function render(){
    $("vault-state").textContent = status;
    $("vault-content").hidden = !active;
    $("vault-fixture").textContent = active ? fixture : "";
    $("vault-backup").textContent = backup ? "Kryptert testkopi finnes i sidens minne." : "Ingen kryptert testkopi.";
    $("vault-create").disabled = !subtle || busy || !!backup;
    $("vault-lock").disabled = !active && !busy;
    $("vault-restore").disabled = busy || !backup || !!active;
    $("vault-wrong").disabled = busy || !backup || !!active;
    $("vault-reset").disabled = !backup && !busy;
  }
  function reset(){
    generation++; active=null; backup=null; recovery=null; busy=false;
    status=subtle?"Ikke opprettet":"Web Crypto er ikke tilgjengelig i denne nettleserkonteksten.";
    render();
  }
  function lock(){
    generation++;active=null;busy=false;
    status=backup?"Hvelvet er låst.":"Ikke opprettet";render();
  }
  async function operation(fn){
    if(busy || !subtle)return;
    const ticket=++generation;busy=true;status="Arbeider med testdata …";render();
    try{
      await fn(()=>ticket===generation);
    }catch{
      if(ticket===generation){active=null;status="Testhandlingen ble avvist. Ingen åpning bekreftet.";}
    }finally{
      if(ticket===generation){busy=false;render();}
    }
  }
  async function verify(key,copy){
    const raw=new Uint8Array(await subtle.decrypt(params(copy.dataIV,"content"),key,copy.data));
    try{if(decoder.decode(raw)!==fixture)throw Error("fixture_mismatch");}
    finally{raw.fill(0);}
  }
  async function create(current){
    // Temporary extractability is required for wrapKey; the active imported key is non-extractable.
    const dataKey=await subtle.generateKey({name:"AES-GCM",length:256},true,["encrypt","decrypt"]);
    const recoverKey=await subtle.generateKey({name:"AES-GCM",length:256},false,["wrapKey","unwrapKey"]);
    const dataIV=random(12),wrapIV=random(12);
    const data=await subtle.encrypt(params(dataIV,"content"),dataKey,encoder.encode(fixture));
    const wrapped=await subtle.wrapKey("raw",dataKey,recoverKey,params(wrapIV,"wrap"));
    const copy={dataIV,wrapIV,data,wrapped};
    const key=await unwrap(copy,recoverKey);
    await verify(key,copy);
    if(!current())return;
    backup=copy;recovery=recoverKey;active=key;status="Testhvelvet er opprettet og åpent.";
  }
  function unwrap(copy,key){
    return subtle.unwrapKey("raw",copy.wrapped,key,params(copy.wrapIV,"wrap"),"AES-GCM",false,["encrypt","decrypt"]);
  }
  async function restore(current){
    const copy=backup, recoverKey=recovery;
    if(!copy || !recoverKey)return;
    const key=await unwrap(copy,recoverKey);
    await verify(key,copy);
    if(!current())return;
    active=key;status="Testhvelvet er gjenopprettet og åpent.";
  }
  async function wrong(current){
    const copy=backup;
    if(!copy)return;
    const other=await subtle.generateKey({name:"AES-GCM",length:256},false,["wrapKey","unwrapKey"]);
    let rejected=false;
    try{await unwrap(copy,other);}catch{rejected=true;}
    if(!current())return;
    active=null;
    status=rejected?"Feil testnøkkel avvist. Hvelvet er fortsatt låst.":"Uventet testresultat. Nullstill demonstrasjonen.";
    if(!rejected){backup=null;recovery=null;}
  }
  $("vault-create").addEventListener("click",()=>operation(create));
  $("vault-lock").addEventListener("click",lock);
  $("vault-restore").addEventListener("click",()=>operation(restore));
  $("vault-wrong").addEventListener("click",()=>operation(wrong));
  $("vault-reset").addEventListener("click",reset);
  window.addEventListener("pagehide",reset);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)reset();});
  render();
})();
