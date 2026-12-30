const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function fixture(){
 const context={console};context.window=context;vm.createContext(context);
 for(const name of ["ahaInsightRelationClassifierV2","ahaPersonalRetrieval","ahaDialecticalSourceBridge","ahaDialecticalComparison","ahaChatIngestRuntime","ahaDialecticalReview","ahaDialecticalLocalPilot","ahaDialecticalReflectionSession"])vm.runInContext(fs.readFileSync("js/"+name+".js","utf8"),context);
 const source={id:"s",source_type:"note",source_app:"aha",content_type:"text",text:"Faste rammer styrker kreativ utforskning.",user_created:true,meta:{semantic_insight_eligible:true,role:"user"}};
 const rows=[{id:"new",sourceId:"s",title:"Ny kilde",text:source.text,status:"approved",local_only:true,consent:{useForKnowledge:true}},{id:"old",sourceId:"old-insight",sourceType:"insight",title:"Tidligere",text:"Faste rammer svekker kreativ utforskning.",status:"approved",local_only:true,consent:{useForKnowledge:true}}];
 const notes=[],sources=[source];
 const handlers=new Map(),target={addEventListener(n,f){handlers.set(n,f)},removeEventListener(n){handlers.delete(n)}};
 const pilot=context.AHADialecticalLocalPilot.create({getCorpus:()=>({loadCorpus:()=>rows}),getMemory:()=>({summarizeMemory:()=>({confirmedClaims:[]})}),getSources:()=>({loadSourceEvents:()=>sources}),getNotes:()=>({load:()=>notes}),target});
 return {pilot,source,sources,rows,handlers,notes,session:()=>context.AHADialecticalReflectionSession.create({pilot})};
}
const selection={claim_ids:[],corpus_ids:["old"]};
test("explicit historical source inspection uses actual local comparison and relation classifier",()=>{
 const h=fixture();assert.equal(h.handlers.size,0);
 const choices=h.pilot.list();assert.equal(choices.incoming.length,1);assert.equal(choices.prior.length,1);
 assert.equal(h.handlers.size,0);
 const r=h.pilot.inspect("s",selection);
 assert.equal(r.status,"awaiting_explicit_review");assert.equal(r.packets[0].signals.direction_conflict,true);
 assert.equal(r.packets[0].source_claim_context.status,"literal_claim_inventory");
 assert.equal(r.packets[0].source_claim_context.semantic_identity_verified,false);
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
 assert.ok(page.indexOf("js/ahaChatIngestRuntime.js")>=0&&page.indexOf("js/ahaChatIngestRuntime.js")<page.indexOf("js/ahaDialecticalReview.js"));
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

test("retained drafts are explicitly saved, isolated, rechecked and never replace active review",()=>{
 const h=actualNote(fixture()),p=h.pilot.inspect("s",selection).packets[0],session=h.session();
 assert.equal(session.list().length,0);
 const d={...draft},id=session.save(p,d);
 assert.equal(session.list().length,1);
 assert.equal(session.list()[0].id,id);
 assert.equal(session.list()[0].draft.canonical_write,false);
 assert.equal(session.list()[0].draft.persistent_write,false);
 assert.equal(h.pilot.isCurrent(p),true);
 d.contribution="Modified externally";session.list()[0].draft.contribution="Modified externally";
 assert.equal(session.list()[0].draft.contribution,draft.contribution);
 assert.equal(session.save(p,{...draft,open_question:"Hvilke valg er åpne?"}),id);
 assert.equal(session.list().length,1);
 assert.equal(session.list()[0].draft.open_question,"Hvilke valg er åpne?");
 assert.equal(session.contextFor(p),null);
 const next={...p,incoming:{...p.incoming,source_event_id:"other"}};
 assert.equal(session.contextFor(next).id,id);
 assert.equal(session.contextFor({...next,prior:{...p.prior,claim:"Other"}}),null);
 session.remove(id);assert.equal(session.list().length,0);
});
test("retained drafts permanently disappear on source edit or consent revocation",()=>{
 for(const mutate of [h=>h.notes[0].text+=" Endret.",h=>h.rows[0].consent.useForKnowledge=false,h=>h.rows[1].status="raw"]){
  const h=actualNote(fixture()),p=h.pilot.inspect("s",selection).packets[0],session=h.session();
  session.save(p,draft);h.pilot.stop();mutate(h);
  assert.equal(session.list().length,0);
  h.notes[0].text=h.source.text;h.rows[0].consent.useForKnowledge=true;h.rows[1].status="approved";
  assert.equal(session.list().length,0);
  assert.equal(h.handlers.size,0);
 }
});
test("no suppressed or invalid draft can enter the session; explicit clear works",()=>{
 const h=actualNote(fixture()),p=h.pilot.inspect("s",selection).packets[0],session=h.session();
 const suppressed={relation:"unrelated",reason:"Ingen sammenheng.",uncertainty:"Uavklart.",
  incoming_quote:null,contribution:null,preserved:null,changed:null,alternative:null,open_question:null};
 assert.throws(()=>session.save(p,suppressed),/Only a reviewed draft/);
 assert.throws(()=>session.save(p,{...draft,incoming_quote:"Falskt sitat."}),/source quote/);
 assert.equal(session.list().length,0);
 session.save(p,draft);session.clear();assert.equal(session.list().length,0);
});
test("reflection session has a bounded capacity, rejects stale input and permits explicit removal",()=>{
 // Capacity can be tested without weakening the real integration tests above.
 const draftFor=(p,d)=>({status:"draft_for_human_review",source_event_id:p.incoming.source_event_id,prior_statement:p.prior,...d});
 const context={};context.window=context;vm.createContext(context);
 vm.runInContext(fs.readFileSync("js/ahaDialecticalReflectionSession.js","utf8"),context);
 const active={submit:draftFor,recheckHistorical:draftFor},s=context.AHADialecticalReflectionSession.create({pilot:active});
 const p=i=>({prior:{kind:"approved_insight",record_id:"old",claim:"Prior"},incoming:{source_event_id:"s"+i}});
 for(let i=0;i<s.limit;i++)s.save(p(i),draft);
 assert.throws(()=>s.save(p(100),draft),/full/);
 assert.equal(s.list().length,s.limit);
 s.remove(s.list()[0].id);s.save(p(100),draft);assert.equal(s.list().length,s.limit);
});

test("an older question with matching words outranks a recent unrelated question without changing canonical material",()=>{
 const context={console};context.window=context;vm.createContext(context);
 for(const name of ["ahaPersonalRetrieval","ahaDialecticalReflectionSession"])vm.runInContext(fs.readFileSync("js/"+name+".js","utf8"),context);
 const make=(p,d)=>({status:"draft_for_human_review",source_event_id:p.incoming.source_event_id,prior_statement:p.prior,...d});
 const session=context.AHADialecticalReflectionSession.create({pilot:{submit:make,recheckHistorical:make}});
 const prior={kind:"approved_insight",record_id:"old",claim:"Rammer påvirker utforskning."};
 const packet=(id,text,p=prior)=>({prior:p,incoming:{source_event_id:id,text}});
 const older=session.save(packet("older","Lydvalg i film."),{...draft,open_question:"Hvordan påvirker lydvalg utforskningen?"});
 const newer=session.save(packet("newer","Scenografi i film."),{...draft,open_question:"Hvordan påvirker scenografi utforskningen?"});
 const next=packet("new","Lydvalg og klipping ble endret.");
 const result=session.contextFor(next);
 assert.equal(result.id,older);assert.ok(result.question_score>0);
 assert.equal(result.question_answered,false);assert.equal(result.semantic_relevance_verified,false);
 assert.equal(session.contextFor(packet("other","Vinterjakken hang i skapet.")).id,newer);
 const other=packet("new",next.incoming.text,{...prior,record_id:"other"});
 const before=JSON.stringify([other,next]);
 assert.equal(session.prioritize([other,next]),next);
 assert.equal(JSON.stringify([other,next]),before);
 session.remove(older);
 assert.equal(session.prioritize([other,next]),other);
 assert.equal(session.contextFor(other),null);
});

function addContinuationSource(h,id,text){
 h.sources.push({id,source_type:"note",source_app:"aha_notes",content_type:"text",text,user_created:true,meta:{note_id:"note-"+id}});
 h.notes.push({id:"note-"+id,last_source_event_id:id,text});
 const row={id:"corpus-"+id,source:"aha_notes",sourceType:"note",sourceId:"note-"+id,text,status:"approved",local_only:true,consent:{useForKnowledge:true}};
 h.rows.push(row);return row;
}
test("explicitly linked reflection history preserves each actual approved source and prior",()=>{
 const h=actualNote(fixture()),session=h.session();
 const first=h.pilot.inspect("s",selection).packets[0],a=session.save(first,draft);
 const text="Faste rammer styrker kreativ utforskning når lydvalgene er frie.";
 addContinuationSource(h,"s2",text);
 const second=h.pilot.inspect("s2",selection).packets[0];
 const next={...draft,incoming_quote:text,contribution:"Kreativ frihet kan ligge i andre virkemidler enn kamera.",open_question:"Har lydvalg ulik betydning ved lik erfaring?"};
 const b=session.save(second,next,{parent_id:a});
 const chain=session.history(b);
 assert.equal(chain.length,2);assert.equal(chain[0].id,a);assert.equal(chain[1].parent_id,a);
 assert.equal(chain[0].draft.source_anchor.quote,h.source.text);
 assert.equal(chain[1].draft.source_anchor.quote,text);
 assert.equal(chain[1].draft.prior_statement.claim,chain[0].draft.prior_statement.claim);
 assert.equal(chain[1].draft.canonical_write,false);assert.equal(chain[1].draft.persistent_write,false);
 chain[0].draft.contribution="external change";assert.equal(session.history(b)[0].draft.contribution,draft.contribution);
 h.pilot.inspect("s",selection);
 assert.throws(()=>session.save(first,{...draft,open_question:"Et annet spørsmål?"}),/linked later steps/);
 assert.equal(session.history(b).length,2);
 session.remove(a);assert.equal(session.list().length,0);
});
test("a revoked parent removes its descendants but not an independent draft",()=>{
 const h=actualNote(fixture()),session=h.session();
 const a=session.save(h.pilot.inspect("s",selection).packets[0],draft);
 const text="Faste rammer påvirker kreativ utforskning når lydvalgene er frie.";
 addContinuationSource(h,"s2",text);
 const b=session.save(h.pilot.inspect("s2",selection).packets[0],{...draft,incoming_quote:text},{parent_id:a});
 const third="Faste rammer påvirker kreativ utforskning i grupper med erfaring.";
 addContinuationSource(h,"s3",third);
 const c=session.save(h.pilot.inspect("s3",selection).packets[0],{...draft,incoming_quote:third});
 assert.equal(session.history(b).length,2);
 h.rows[0].consent.useForKnowledge=false;
 assert.equal(session.history(b).length,0);assert.deepEqual(Array.from(session.list(),r=>r.id),[c]);
 h.rows[0].consent.useForKnowledge=true;assert.deepEqual(Array.from(session.list(),r=>r.id),[c]);
});
test("linked history requires explicit existing same-prior different-source parent and refuses cycles",()=>{
 const h=actualNote(fixture()),session=h.session();
 const p=h.pilot.inspect("s",selection).packets[0],a=session.save(p,draft);
 assert.throws(()=>session.save(p,draft,{parent_id:a}),/incompatible/);
 assert.throws(()=>session.save(p,draft,{parent_id:999}),/incompatible/);
 const text="Faste rammer påvirker kreativ utforskning i andre situasjoner.";
 addContinuationSource(h,"s2",text);
 const next=h.pilot.inspect("s2",selection).packets[0],b=session.save(next,{...draft,incoming_quote:text},{parent_id:a});
 h.pilot.inspect("s",selection);
 assert.throws(()=>session.save(p,draft,{parent_id:b}),/incompatible/);
 assert.equal(session.history(b).length,2);
});

test("retained exact source selection preserves the selected occurrence and rechecks consent",()=>{
 const h=actualNote(fixture()),session=h.session(),quote=h.source.text;
 const text=quote+" En annen gruppe arbeidet med lyd. "+quote;
 h.source.text=text;h.rows[0].text=text;h.notes[0].text=text;
 const p=h.pilot.inspect("s",selection).packets[0];
 const ctx=p.source_claim_context,claims=ctx.claims.filter(c=>c.text===quote),c=claims[1];
 assert.equal(claims.length,2);
 const decision={...draft,incoming_anchor:{claim_id:c.id,source_text_hash:ctx.source_text_hash,start_utf16:c.start_utf16,end_utf16:c.end_utf16}};
 const id=session.save(p,decision);
 const row=session.history(id)[0];
 assert.equal(row.draft.source_anchor.start_utf16,text.lastIndexOf(quote));
 assert.equal(row.draft.source_anchor.selection_method,"explicit_literal_span");
 assert.equal(row.draft.canonical_write,false);assert.equal(row.draft.persistent_write,false);
 h.pilot.stop();
 assert.equal(session.list()[0].draft.source_anchor.start_utf16,text.lastIndexOf(quote));
 h.rows[0].consent.useForKnowledge=false;
 assert.equal(session.list().length,0);
});

function scienceFixture(){
 const h=fixture();
 h.rows[1].text="Reproducibility og replicability er helt samme forskningsmetode.";
 h.source.text="NASEMs terminologi skiller reproduksjon av beregninger på samme data fra replikasjon med nye data.";
 h.rows[0].text=h.source.text;
 const next={...h.source,id:"s2",text:"Samsvar mellom resultater fra nye data kan vurderes med hensyn til måleusikkerhet og metode."};
 h.sources.push(next);h.rows.push({...h.rows[0],id:"new2",sourceId:"s2",text:next.text});
 return {h,next};
}
const scienceDraft={...draft,reason:"Undersøk om kontrollformene har ulike krav.",contribution:"Skill kontroll av beregning fra ny empirisk utprøving.",
 preserved:"Begge gjelder etterprøvbar forskning.",changed:"Kontrollformene er ikke identiske.",
 alternative:"Andre fag kan bruke terminologien annerledes.",open_question:"Hvordan vurderes samsvar mellom nye målinger?",uncertainty:"Begrepene gir ikke automatisk kvalitetsbevis."};
test("explicit low-overlap follow-up stays a manual review and retains the exact earlier question",()=>{
 const {h,next}=scienceFixture(),session=h.session();
 const first=h.pilot.inspect("s",selection).packets[0];
 assert.ok(first);const parent=session.save(first,{...scienceDraft,incoming_quote:h.source.text});
 const ranked=h.pilot.inspect("s2",selection);
 assert.equal(ranked.status,"no_relevant_prior");assert.equal(ranked.packets.length,0);
 assert.equal(h.pilot.current().status,"not_active");
 const manual=h.pilot.inspect("s2",selection,{manualSelectedPrior:true});
 assert.equal(manual.status,"awaiting_explicit_review");
 const p=manual.packets[0];assert.equal(p.manual_selection_only,true);
 assert.equal(p.signals.relation,"uncertain");assert.equal(p.signals.lexical_overlap,0);
 assert.equal(p.signals.conflict_verified,false);assert.equal(p.signals.direction_conflict,false);
 assert.equal(p.source_claim_context.semantic_identity_verified,false);
 assert.equal(session.contextFor(p).id,parent);assert.equal(session.contextFor(p).question_answered,false);
 const decision={...scienceDraft,incoming_quote:next.text,contribution:"Vurder samsvar i nye datasett med den aktuelle målemetodens begrensninger."};
 const child=session.save(p,decision,{parent_id:parent});
 const retained=session.history(child);assert.equal(retained.length,2);
 assert.equal(retained[1].draft.manual_selection_only,true);assert.equal(retained[1].draft.source_anchor.quote,next.text);
 assert.equal(retained[1].draft.canonical_write,false);assert.equal(retained[1].draft.model_called,false);
 h.rows[0].consent.useForKnowledge=false;assert.equal(session.list().length,0);
 h.rows[0].consent.useForKnowledge=true;assert.equal(session.list().length,0);
});
test("manual fallback refuses multiple, unavailable, duplicate, and self-selected sources",()=>{
 const {h}=scienceFixture(),opt={manualSelectedPrior:true};
 assert.throws(()=>h.pilot.inspect("s2",{claim_ids:[],corpus_ids:["old","new"]},opt),/exactly one prior/);
 assert.throws(()=>h.pilot.inspect("s2",selection,{manualSelectedPrior:false}),/Invalid manual/);
 assert.equal(h.pilot.inspect("s2",{claim_ids:[],corpus_ids:["not-there"]},opt).status,"no_relevant_prior");
 h.rows[1].status="raw";assert.equal(h.pilot.inspect("s2",selection,opt).status,"no_relevant_prior");
 h.rows[1].status="approved";h.rows[1].text=h.sources[1].text;
 assert.equal(h.pilot.inspect("s2",selection,opt).status,"no_relevant_prior");
 h.rows[1].text="Annen tekst.";h.rows[1].sourceId="s2";
 assert.equal(h.pilot.inspect("s2",selection,opt).status,"no_eligible_source");
});
test("manual selection does not rescue source-only or revoked evidence and cannot be forged",()=>{
 const {h,next}=scienceFixture(),opt={manualSelectedPrior:true};
 const p=h.pilot.inspect("s2",selection,opt).packets[0];
 const decision={...scienceDraft,incoming_quote:next.text};
 assert.throws(()=>h.pilot.submit({...p,manual_selection_only:false},decision),/Stale/);
 const fresh=h.pilot.inspect("s2",selection,opt).packets[0];
 assert.throws(()=>h.pilot.submit(fresh,{...decision,incoming_quote:"Falsk kilde."}),/source quote/);
 const suppress={relation:"insufficient_evidence",reason:"Ingen dokumentert forbindelse.",uncertainty:"Krever mer.",incoming_quote:null,contribution:null,preserved:null,changed:null,alternative:null,open_question:null};
 assert.equal(h.pilot.submit(fresh,suppress).status,"suppressed_by_reviewer");
 h.rows[2].consent.useForKnowledge=false;
 assert.throws(()=>h.pilot.submit(fresh,decision),/Stale/);
 assert.equal(h.pilot.inspect("s2",selection,opt).status,"no_eligible_source");
 h.rows[2].consent.useForKnowledge=true;next.meta.source_event_only=true;
 assert.equal(h.pilot.inspect("s2",selection,opt).status,"no_eligible_source");
});
test("normal comparison after manual inspection never emits low-overlap packets",()=>{
 const {h}=scienceFixture(),opt={manualSelectedPrior:true};
 assert.equal(h.pilot.inspect("s2",selection,opt).packets[0].manual_selection_only,true);
 h.pilot.stop();
 assert.equal(h.pilot.inspect("s2",selection).status,"no_relevant_prior");
});
