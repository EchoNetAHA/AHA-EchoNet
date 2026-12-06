(() => {
  "use strict";
  // Fixed synthetic choices only. No live identity, ballot verifier or transport.
  const views=["profile","votes","issues","privacy"];
  const $=id=>document.getElementById(id);
  const controls=Array.from(document.querySelectorAll("button[data-view]"));
  const subtle=window.isSecureContext?window.crypto?.subtle:null;
  const encoder=new TextEncoder(), decoder=new TextDecoder();
  const random=n=>window.crypto.getRandomValues(new Uint8Array(n));
  const params=(iv,purpose)=>({name:"AES-GCM",iv,tagLength:128,additionalData:encoder.encode("aha-profile-synthetic-v2:"+purpose)});
  let key=null,recovery=null,backup=null,choices=null,busy=false,generation=0;
  const announce=text=>{$("demo-status").textContent=text;};
  function render(){
    const open=!!key&&!!choices;
    $("vault-state").textContent=!subtle?"Kryptering utilgjengelig":open?"Hvelvet er åpent":backup?"Hvelvet er låst":"Ikke opprettet";
    $("profile-votes").textContent=open?(choices.supported?"1 teststemme":"0 teststemmer"):"Hvelv låst";
    $("profile-issues").textContent=open?(choices.followed?"1 testsak fulgt":"0 testsaker fulgt"):"Hvelv låst";
    $("vote-state").textContent=open?(choices.supported?"Teststøtte gitt.":"Ingen teststøtte gitt."):"Hvelv låst.";
    $("issue-state").textContent=open?(choices.followed?"Følges.":"Følges ikke."):"Hvelv låst.";
    $("vote-toggle").textContent=open&&choices.supported?"Trekk tilbake teststøtte":"Gi teststøtte";
    $("issue-toggle").textContent=open&&choices.followed?"Slutt å følge testsak":"Følg testsak";
    $("vote-toggle").setAttribute("aria-pressed",String(open&&choices.supported));
    $("issue-toggle").setAttribute("aria-pressed",String(open&&choices.followed));
    for(const id of ["vote-toggle","issue-toggle"])$(id).disabled=!open||busy;
    $("vault-create").disabled=!subtle||busy||!!backup;
    $("vault-lock").disabled=!open&&!busy;
    $("vault-restore").disabled=busy||open||!backup;
    $("reset-demo").disabled=!backup&&!busy;
    // Public text never receives private state or counts.
  }
  function show(view){
    if(!views.includes(view))return;
    for(const name of views)$("view-"+name).hidden=name!==view;
    for(const b of controls)if(b.closest("nav")){
      if(b.dataset.view===view)b.setAttribute("aria-current","page");
      else b.removeAttribute("aria-current");
    }
    announce("");
  }
  async function seal(k,value){
    const iv=random(12),raw=encoder.encode(JSON.stringify(value));
    try{return {iv,data:await subtle.encrypt(params(iv,"content"),k,raw)};}
    finally{raw.fill(0);}
  }
  async function decode(k,copy){
    const raw=new Uint8Array(await subtle.decrypt(params(copy.iv,"content"),k,copy.data));
    try{
      const v=JSON.parse(decoder.decode(raw));
      if(!v||Object.keys(v).sort().join(",")!=="followed,supported"||typeof v.followed!=="boolean"||typeof v.supported!=="boolean")throw Error("invalid");
      return v;
    }finally{raw.fill(0);}
  }
  function unwrap(copy,r){return subtle.unwrapKey("raw",copy.wrapped,r,params(copy.wrapIV,"wrap"),"AES-GCM",false,["encrypt","decrypt"]);}
  function lock(){
    generation++;key=null;choices=null;busy=false;render();announce("Testhvelvet er låst.");
  }
  function reset(){
    generation++;key=null;choices=null;recovery=null;backup=null;busy=false;render();announce("Testvalg nullstilt. Ingen reelle data er berørt.");
  }
  async function run(fn){
    if(!subtle||busy)return;
    const ticket=++generation;busy=true;render();
    try{await fn(()=>ticket===generation);}
    catch{if(ticket===generation){key=null;choices=null;announce("Testhandlingen mislyktes. Hvelvet er låst.");}}
    finally{if(ticket===generation){busy=false;render();}}
  }
  async function create(current){
    if(backup)return;
    const temp=await subtle.generateKey({name:"AES-GCM",length:256},true,["encrypt","decrypt"]);
    const r=await subtle.generateKey({name:"AES-GCM",length:256},false,["wrapKey","unwrapKey"]);
    const wrapIV=random(12),wrapped=await subtle.wrapKey("raw",temp,r,params(wrapIV,"wrap"));
    const value={supported:false,followed:false};
    const copy={wrapIV,wrapped,...await seal(temp,value)};
    const k=await unwrap(copy,r), verified=await decode(k,copy);
    if(!current())return;
    backup=copy;recovery=r;key=k;choices=verified;announce("Testhvelvet er opprettet.");
  }
  async function restore(current){
    if(!backup||!recovery||key)return;
    const copy=backup,k=await unwrap(copy,recovery),value=await decode(k,copy);
    if(!current())return;
    key=k;choices=value;announce("Krypterte testvalg gjenåpnet.");
  }
  async function toggle(field,current){
    if(!key||!choices||!backup)return;
    const value={...choices,[field]:!choices[field]},copy={...backup,...await seal(key,value)};
    if(!current())return;
    backup=copy;choices=value;announce("Kryptert testvalg oppdatert. Ingen reell stemme.");
  }
  for(const b of controls)b.addEventListener("click",()=>show(b.dataset.view));
  $("vault-create").addEventListener("click",()=>run(create));
  $("vault-lock").addEventListener("click",lock);
  $("vault-restore").addEventListener("click",()=>run(restore));
  $("vote-toggle").addEventListener("click",()=>run(c=>toggle("supported",c)));
  $("issue-toggle").addEventListener("click",()=>run(c=>toggle("followed",c)));
  $("reset-demo").addEventListener("click",reset);
  window.addEventListener("pagehide",()=>{reset();show("profile");});
  document.addEventListener("visibilitychange",()=>{if(document.hidden){reset();show("profile");}});
  render();show("profile");
})();
