const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const {webcrypto}=require("node:crypto");
function fixture(){
 const context={console,crypto:webcrypto,TextEncoder,Uint8Array};context.window=context;vm.createContext(context);
 for(const name of ["ahaInsightRelationClassifierV2","ahaPersonalRetrieval","ahaDialecticalSourceBridge","ahaDialecticalComparison","ahaDialecticalReview","ahaDialecticalLocalPilot","ahaDialecticalReflectionSession","ahaDialecticalWatch"])
  vm.runInContext(fs.readFileSync("js/"+name+".js","utf8"),context);
 const rows=[{id:"old",sourceId:"old-insight",sourceType:"insight",title:"Tidligere",text:"Faste rammer svekker kreativ utforskning.",status:"approved",local_only:true,consent:{useForKnowledge:true}}],sources=[],notes=[];
 const confirmedClaims=[],feedback=new Map();
 const handlers=new Map(),target={addEventListener(n,f){handlers.set(n,f)},removeEventListener(n){handlers.delete(n)}};
 const pilot=context.AHADialecticalLocalPilot.create({getCorpus:()=>({loadCorpus:()=>rows}),getMemory:()=>({summarizeMemory:()=>({confirmedClaims}),getLatestFeedbackForClaim:text=>feedback.get(text)}),getSources:()=>({loadSourceEvents:()=>sources}),getNotes:()=>({load:()=>notes}),target});
 function add(id,text="Faste rammer styrker kreativ utforskning.",status="approved"){
   sources.push({id:"src-"+id,source_app:"aha_notes",source_type:"note",content_type:"text",title:id,text,user_created:true,meta:{note_id:"note-"+id}});
   notes.push({id:"note-"+id,last_source_event_id:"src-"+id,text});
   const row={id:"corpus-"+id,source:"aha_notes",sourceType:"note",sourceId:"note-"+id,text,status,local_only:true,consent:{useForKnowledge:true}};
   rows.push(row);return row;
 }
 return {pilot,rows,sources,notes,add,handlers,confirmedClaims,feedback,session:()=>context.AHADialecticalReflectionSession.create({pilot}),create:opts=>context.AHADialecticalWatch.create({pilot,...opts})};
}
const selection={claim_ids:[],corpus_ids:["old"]};
test("disabled by default and baseline is silent; new approved notes create one local review card",async()=>{
 const h=fixture(),w=h.create();h.add("baseline");
 assert.equal((await w.scan()).outcome,"disabled");w.start(selection);
 assert.equal((await w.scan()).active,null);
 const row=h.add("new",undefined,"raw");assert.equal((await w.scan()).active,null);
 row.status="approved";const r=await w.scan();assert.equal(r.active.incoming.source_event_id,"src-new");
 assert.equal(r.model_called,false);assert.equal(r.canonical_write,false);assert.equal(r.persistent_write,false);
 assert.equal((await w.scan()).active.incoming.source_event_id,"src-new");
 w.stop();assert.equal(h.handlers.size,0);assert.equal(w.status().active,null);
});
test("duplicate text, irrelevant text and unapproved sources remain quiet",async()=>{
 const h=fixture(),w=h.create();w.start(selection);
 h.add("one");assert.ok((await w.scan()).active);w.dismiss();
 h.add("repeat");h.add("unrelated","Vinterjakken hang i skapet.");h.add("unapproved",undefined,"raw");
 const r=await w.scan();assert.equal(r.active,null);assert.equal(r.processed_count,3);
});
test("revocation removes the displayed card and prior revocation stops the watcher",async()=>{
 const h=fixture(),w=h.create();w.start(selection);
 const row=h.add("one");assert.ok((await w.scan()).active);
 row.consent.useForKnowledge=false;assert.equal((await w.scan()).active,null);
 h.rows[0].status="raw";const r=await w.scan();assert.equal(r.enabled,false);assert.equal(r.outcome,"prior_unavailable");
});
test("stop during async fingerprint discards stale completion",async()=>{
 const h=fixture();let release;
 const w=h.create({hashText:()=>new Promise(resolve=>{release=resolve;})});
 w.start(selection);h.add("one");const pending=w.scan();assert.equal(w.status().busy,true);
 w.stop();release("digest");const r=await pending;
 assert.equal(r.outcome,"stale_discarded");assert.equal(r.enabled,false);assert.equal(r.active,null);
});
test("source edit during digest cannot create a review card",async()=>{
 const h=fixture();let release;
 const w=h.create({hashText:()=>new Promise(resolve=>{release=resolve;})});
 w.start(selection);const row=h.add("one");const pending=w.scan();row.status="raw";release("digest");
 const r=await pending;assert.equal(r.active,null);
});

function addPrior(h,id,text){
 h.rows.push({id,sourceId:"insight-"+id,sourceType:"insight",title:id,text,status:"approved",local_only:true,consent:{useForKnowledge:true}});
}
test("new notes can match an explicitly selected second insight without accessing unselected insights",async()=>{
 const h=fixture(),w=h.create();
 addPrior(h,"water","Vanning av planter kan være gunstig i sandjord.");
 addPrior(h,"unselected","Vanning av planter i tett leirjord gir skader.");
 const r=w.start({claim_ids:[],corpus_ids:["old","water"]});
 assert.equal(r.prior_count,2);
 h.add("soil","Vanning av planter kan gi skader i tett leirjord.");
 const result=await w.scan();
 assert.equal(result.active.prior.record_id,"water");
 assert.equal(result.prior_count,2);assert.equal(result.model_called,false);
 assert.equal(result.canonical_write,false);
 w.dismiss();assert.equal((await w.scan()).active,null);
});
test("multiple selected matches show one card per new source and stop if any selected prior is revoked",async()=>{
 const h=fixture(),w=h.create();
 addPrior(h,"second","Kreativ utforskning kan svekkes av faste rammer.");
 w.start({claim_ids:[],corpus_ids:["old","second"]});
 h.add("note");assert.ok((await w.scan()).active);
 w.dismiss();assert.equal((await w.scan()).active,null);
 h.rows[1].consent.useForKnowledge=false;
 const r=await w.scan();assert.equal(r.enabled,false);assert.equal(r.outcome,"prior_unavailable");
});
test("invalid multi-prior scopes fail closed before processing",()=>{
 const h=fixture(),w=h.create();
 for(const ids of [[],["old","old"],Array.from({length:9},(_,i)=>"p"+i),["old","missing"]]){
   assert.throws(()=>w.start({claim_ids:[],corpus_ids:ids}));
   assert.equal(w.status().enabled,false);
 }
});
test("revocation of another selected prior during digest stops the entire session",async()=>{
 const h=fixture();let release;
 addPrior(h,"water","Vanning av planter kan være gunstig i sandjord.");
 const w=h.create({hashText:()=>new Promise(resolve=>{release=resolve;})});
 w.start({claim_ids:[],corpus_ids:["old","water"]});
 h.add("one");const pending=w.scan();assert.equal(w.status().busy,true);
 h.rows[1].status="raw";release("digest");
 const r=await pending;assert.equal(r.enabled,false);assert.equal(r.outcome,"prior_unavailable");assert.equal(r.active,null);
});

test("watch follows an explicitly retained question from an existing selected prior",async()=>{
 const h=fixture();
 addPrior(h,"second","Faste rammer påvirker kreativ utforskning og lydvalg.");
 h.add("earlier","Faste rammer styrker kreativ utforskning med frie lydvalg.");
 const reflection=h.session(),second={claim_ids:[],corpus_ids:["second"]};
 const p=h.pilot.inspect("src-earlier",second).packets[0];
 assert.ok(p);
 reflection.save(p,{relation:"new_condition",reason:"En mulig forskjell i handlingsrom.",
   uncertainty:"Ingen sikker årsak.",incoming_quote:p.incoming.text,
   contribution:"Virkningen av rammer kan avhenge av hvilke valg som er åpne.",
   preserved:"Rammer kan ha betydning.",changed:"Virkningen er ikke ensrettet.",
   alternative:"Ulik erfaring kan forklare forskjeller.",open_question:"Hvilke lydvalg er åpne?"});
 const w=h.create({reflections:reflection});
 w.start({claim_ids:[],corpus_ids:["old","second"]});
 h.add("next","Faste rammer styrker kreativ utforskning når lydvalg er åpne.");
 const r=await w.scan();assert.equal(r.active.prior.record_id,"second");
 assert.equal(r.active.incoming.source_event_id,"src-next");
 assert.equal(r.model_called,false);assert.equal(r.canonical_write,false);
 const context=reflection.contextFor(r.active);assert.ok(context.question_score>0);
 assert.equal(context.question_answered,false);assert.equal(context.draft.prior_statement.claim,p.prior.claim);
 w.stop();reflection.clear();
});
test("watch refuses a packet invented by an optional prioritizer",async()=>{
 const h=fixture(),w=h.create({reflections:{prioritize:()=>({prior:{record_id:"fabricated"}})}});
 w.start(selection);h.add("one");const r=await w.scan();
 assert.equal(r.active.prior.record_id,"old");
});

test("watch stops if an approved prior changes text beyond the displayed title",async()=>{
 const h=fixture(),w=h.create();
 h.rows[0].text="Faste rammer svekker kreativ utforskning. "+"x".repeat(150)+" A";
 w.start(selection);h.add("one");assert.ok((await w.scan()).active);
 h.rows[0].text=h.rows[0].text.slice(0,-1)+"B";
 const r=await w.scan();
 assert.equal(r.outcome,"prior_changed");assert.equal(r.enabled,false);assert.equal(r.active,null);
 assert.equal(Object.hasOwn(r,"priorSnapshot"),false);
 assert.equal(h.handlers.size,0);
});
test("watch stops on changed origin of an otherwise identical prior",async()=>{
 const h=fixture(),w=h.create();w.start(selection);
 h.rows[0].sourceId="different-origin";
 const r=await w.scan();assert.equal(r.outcome,"prior_changed");assert.equal(r.enabled,false);
});
test("watch cannot silently adopt a changed second prior while a first card is hashing",async()=>{
 const h=fixture();let release;
 addPrior(h,"water","Vanning av planter kan være gunstig i sandjord.");
 const w=h.create({hashText:()=>new Promise(resolve=>{release=resolve;})});
 w.start({claim_ids:[],corpus_ids:["old","water"]});
 h.add("one");const pending=w.scan();
 h.rows[1].text="Vanning av planter kan være skadelig i sandjord.";
 release("digest");const r=await pending;
 assert.equal(r.outcome,"prior_changed");assert.equal(r.active,null);assert.equal(r.enabled,false);
 assert.equal(h.handlers.size,0);
});
test("unselected edits and display metadata do not alter the approved scope",async()=>{
 const h=fixture(),w=h.create();addPrior(h,"other","Urelatert innsikt.");
 w.start(selection);h.rows[0].title="Ny overskrift";h.rows[1].text="En annen urelatert innsikt.";
 h.add("one");const r=await w.scan();
 assert.equal(r.enabled,true);assert.equal(r.active.prior.record_id,"old");
 w.stop();
});
test("confirmed claim requires matching latest feedback and unchanged confirmation version",async()=>{
 const h=fixture(),w=h.create(),claim={claimId:"confirmed",claimText:"Faste rammer svekker kreativ utforskning.",createdAt:"2026-01-01"};
 h.confirmedClaims.push(claim);
 const selected={claim_ids:["confirmed"],corpus_ids:[]};
 assert.throws(()=>w.start(selected),/Prior insight unavailable/);
 h.feedback.set(claim.claimText,{...claim,response:"stemmer"});
 w.start(selected);
 claim.createdAt="2026-01-02";h.feedback.set(claim.claimText,{...claim,response:"stemmer"});
 const r=await w.scan();assert.equal(r.outcome,"prior_changed");assert.equal(r.enabled,false);
 w.start(selected);h.feedback.set(claim.claimText,{...claim,response:"feil"});
 assert.equal((await w.scan()).outcome,"prior_unavailable");
});
test("a duplicate prior ID is unavailable even when the duplicate lacks consent",()=>{
 const h=fixture(),w=h.create();
 h.rows.push({...h.rows[0],consent:{useForKnowledge:false}});
 assert.throws(()=>w.start(selection),/Prior insight unavailable/);
 assert.equal(w.status().enabled,false);
});

test("the same no-overlap source remains quiet in automatic watch, even after explicit manual review",async()=>{
 const h=fixture();h.rows[0].text="Reproducibility og replicability er helt samme forskningsmetode.";
 const text="Samsvar mellom resultater fra nye data kan vurderes med hensyn til måleusikkerhet og metode.";
 h.add("manual",text);
 assert.equal(h.pilot.inspect("src-manual",selection,{manualSelectedPrior:true}).packets[0].manual_selection_only,true);
 const w=h.create();w.start(selection);
 h.add("unranked",text+" Uavhengig kontroll.");
 const result=await w.scan();assert.equal(result.active,null);assert.equal(result.outcome,"no_new_connection");
 w.stop();
});
