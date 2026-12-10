const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function fixture(){
 const context={console};context.window=context;vm.createContext(context);
 for(const name of ["ahaInsightRelationClassifierV2","ahaPersonalRetrieval","ahaDialecticalSourceBridge","ahaDialecticalComparison","ahaDialecticalReview","ahaDialecticalLocalPilot"])vm.runInContext(fs.readFileSync("js/"+name+".js","utf8"),context);
 const source={id:"s",source_type:"note",source_app:"aha",content_type:"text",text:"Faste rammer styrker kreativ utforskning.",user_created:true,meta:{semantic_insight_eligible:true,role:"user"}};
 const rows=[{id:"new",sourceId:"s",title:"Ny kilde",text:source.text,status:"approved",local_only:true,consent:{useForKnowledge:true}},{id:"old",sourceId:"old-insight",sourceType:"insight",title:"Tidligere",text:"Faste rammer svekker kreativ utforskning.",status:"approved",local_only:true,consent:{useForKnowledge:true}}];
 const notes=[];
 const handlers=new Map(),target={addEventListener(n,f){handlers.set(n,f)},removeEventListener(n){handlers.delete(n)}};
 const pilot=context.AHADialecticalLocalPilot.create({getCorpus:()=>({loadCorpus:()=>rows}),getMemory:()=>({summarizeMemory:()=>({confirmedClaims:[]})}),getSources:()=>({loadSourceEvents:()=>[source]}),getNotes:()=>({load:()=>notes}),target});
 return {pilot,source,rows,handlers,notes};
}
const selection={claim_ids:[],corpus_ids:["old"]};
test("explicit historical source inspection uses actual local comparison and relation classifier",()=>{
 const h=fixture();assert.equal(h.handlers.size,0);
 const choices=h.pilot.list();assert.equal(choices.incoming.length,1);assert.equal(choices.prior.length,1);
 assert.equal(h.handlers.size,0);
 const r=h.pilot.inspect("s",selection);
 assert.equal(r.status,"awaiting_explicit_review");assert.equal(r.packets[0].signals.direction_conflict,true);
 assert.equal(r.truth_verified,false);assert.equal(r.model_called,false);
 h.pilot.stop();assert.equal(h.handlers.size,0);assert.equal(h.pilot.current().status,"not_active");
});
test("historical sources need explicit eligibility and live consent",()=>{
 for(const mutate of [h=>delete h.source.meta.semantic_insight_eligible,h=>h.source.meta.role="assistant",h=>h.rows[0].consent.useForKnowledge=false]){
  const h=fixture();mutate(h);assert.equal(h.pilot.list().incoming.length,0);
  assert.equal(h.pilot.inspect("s",selection).status,"no_eligible_source");
 }
});
test("revoked source or prior cannot reopen comparison",()=>{
 const h=fixture();h.pilot.inspect("s",selection);
 h.rows[1].status="raw";assert.equal(h.pilot.current().status,"no_relevant_prior");
 assert.equal(h.handlers.size,0);
});
test("pilot is explicitly linked from advanced Personal AI, not automatically started",()=>{
 const html=fs.readFileSync("personal-ai.html","utf8"),page=fs.readFileSync("dialectical-pilot.html","utf8");
 assert.ok(html.indexOf('href="dialectical-pilot.html"')>html.indexOf('id="personal-ai-advanced"'));
 assert.match(page,/id="pilot-selection" hidden/);
 assert.match(page,/js\/ahaDialecticalLocalPilotUi\.js/);
 assert.doesNotMatch(page,/https?:\/\//);
});

function actualNote(h){
 h.source.source_app="aha_notes";h.source.meta={note_id:"note-1"};
 h.rows[0].source="aha_notes";h.rows[0].sourceType="note";h.rows[0].sourceId="note-1";
 h.notes.push({id:"note-1",last_source_event_id:"s",text:h.source.text});
 return h;
}
const draft={relation:"unresolved_tension",reason:"Ulike utfall under tilsynelatende like rammer.",
 incoming_quote:"Faste rammer styrker kreativ utforskning.",contribution:"Rammer kan ha ulike virkninger avhengig av hvilke valg som er åpne.",
 preserved:"Handlingsrom kan påvirke utforskning.",changed:"Retningen er uavklart.",
 alternative:"Gruppene kan ha ulik erfaring.",open_question:"Hva skiller handlingsrommet?",uncertainty:"Ingen sikker årsak."};
test("ordinary approved AHA notes need no synthetic eligibility marker",()=>{
 const h=actualNote(fixture());
 assert.equal(h.pilot.list().incoming.length,1);
 const r=h.pilot.inspect("s",selection);
 assert.equal(r.status,"awaiting_explicit_review");
 const result=h.pilot.submit(r.packets[0],draft);
 assert.equal(result.status,"draft_for_human_review");
 assert.equal(result.source_anchor.quote,draft.incoming_quote);
 assert.equal(result.canonical_write,false);assert.equal(result.persistent_write,false);
});
test("edited, deleted, replaced, ambiguous and source-only notes are excluded",()=>{
 for(const mutate of [h=>h.notes[0].text+=" Endret.",h=>h.notes[0].deleted_at="today",
  h=>h.notes[0].last_source_event_id="different",h=>h.notes.push({...h.notes[0]}),
  h=>h.source.source_type="note_edit",h=>h.source.meta.semantic_insight_eligible=false,
  h=>h.rows.push({...h.rows[0],id:"another",sourceId:"s"})]){
  const h=actualNote(fixture());mutate(h);assert.equal(h.pilot.list().incoming.length,0);
  assert.equal(h.pilot.inspect("s",selection).status,"no_eligible_source");
 }
});
test("historical permission is checked again after opening and before draft validation",()=>{
 const h=fixture();const r=h.pilot.inspect("s",selection);delete h.source.meta.semantic_insight_eligible;
 assert.throws(()=>h.pilot.submit(r.packets[0],draft),/Stale/);
 assert.equal(h.pilot.current().status,"not_active");
 const n=actualNote(fixture());const q=n.pilot.inspect("s",selection);n.notes[0].deleted_at="today";
 assert.throws(()=>n.pilot.submit(q.packets[0],draft),/Stale/);
});
test("manual rejection and exact quote validation use existing review policy",()=>{
 const h=actualNote(fixture()),p=h.pilot.inspect("s",selection).packets[0];
 assert.throws(()=>h.pilot.submit(p,{...draft,incoming_quote:"Oppdiktet kildeutdrag."}),/source quote/);
 assert.equal(h.pilot.current().status,"awaiting_explicit_review");
 const rejected=h.pilot.submit(p,{relation:"unrelated",reason:"Ingen vesentlig sammenheng.",uncertainty:"Uavklart.",
  incoming_quote:null,contribution:null,preserved:null,changed:null,alternative:null,open_question:null});
 assert.equal(rejected.status,"suppressed_by_reviewer");
});
