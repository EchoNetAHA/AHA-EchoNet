const {test,expect}=require("@playwright/test");
const origin="http://127.0.0.1:4177";
test.setTimeout(60000);
test.use({actionTimeout:10000});
const quote="Faste rammer styrker kreativ utforskning.";
const seed={notes:[{id:"note-1",title:"Ny observasjon",text:quote,last_source_event_id:"src-1"}],
 sources:[{id:"src-1",source_app:"aha_notes",source_type:"note",content_type:"text",title:"Ny observasjon",text:quote,user_created:true,meta:{note_id:"note-1"}}],
 corpus:[{id:"new",source:"aha_notes",sourceType:"note",sourceId:"note-1",title:"Ny observasjon",text:quote,status:"approved",consent:{useForKnowledge:true}},
 {id:"old",source:"aha_insights",sourceType:"insight",sourceId:"insight-1",title:"Tidligere innsikt",text:"Faste rammer svekker kreativ utforskning.",status:"approved",consent:{useForKnowledge:true}}]};
async function put(page,value){
 await page.evaluate(data=>{
   for(const [key,rows] of [["aha_notes_v1",data.notes],["aha_source_events_v1",data.sources],["aha_training_corpus_v1",data.corpus]])
    localStorage.setItem(key,JSON.stringify(rows));
 },value);
}
async function open(page){
 const external=[],errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",r=>{if(new URL(r.request().url()).origin!==origin){external.push(r.request().url());return r.abort();}return r.continue();});
 await page.goto("/dialectical-pilot.html");
 await put(page,seed);
 return {external,errors};
}
async function choose(page,manual=true){
 await page.locator("#pilot-start").click();
 await page.locator("#pilot-prior").selectOption({label:"Tidligere innsikt"});
 if(manual)await page.locator("#pilot-incoming").selectOption({label:"Ny observasjon"});
}
test("actual stored approved note: review, validate exact quote, draft and clear without domain writes",async({page})=>{
 const {external,errors}=await open(page);
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 await choose(page);
 await page.locator("#pilot-inspect").click();
 await expect(page.locator("#pilot-discuss")).toBeVisible();
 await page.locator("#pilot-discuss").click();
 await expect(page.locator("#pilot-review-form")).toBeVisible();
 for(const [key,text] of Object.entries({incoming_quote:"Dette finnes ikke i kilden.",contribution:"Rammer kan ha ulik effekt avhengig av handlingsrom.",preserved:"Rammer påvirker mulighetene.",changed:"Virkningen er betinget.",alternative:"Gruppene har ulik erfaring.",open_question:"Hva skiller handlingsrommet?",reason:"Situasjonene kan ha ulikt utfall.",uncertainty:"Ingen sikker årsak."})){
   await page.locator("#pilot-"+key).fill(text);
 }
 await page.locator("#pilot-submit").click();
 await expect(page.locator("#pilot-review-status")).toContainText("kunne ikke valideres");
 await page.locator("#pilot-incoming_quote").fill(quote);
 await page.locator("#pilot-submit").click();
 await expect(page.locator("#pilot-result")).toContainText("Ditt lokale refleksjonsutkast");
 await expect(page.locator("#pilot-result h2")).toContainText("Rammer kan ha ulik effekt");
 await page.locator("#pilot-finish").click();
 await expect(page.locator("#pilot-result")).toBeEmpty();
 await expect(page.locator("#pilot-selection")).toBeHidden();
 expect(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))).toBe(before);
 expect(await page.evaluate(()=>sessionStorage.length)).toBe(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2)).toBeTruthy();
 expect(external).toEqual([]);expect(errors).toEqual([]);
});
test("edited or revoked source cannot produce a draft; dismissal creates nothing",async({page})=>{
 await open(page);await choose(page);await page.locator("#pilot-inspect").click();
 await page.locator("#pilot-dismiss").click();
 await expect(page.locator("#pilot-status")).toContainText("avvist");
 await expect(page.locator("#pilot-result")).toBeEmpty();
 await page.locator("#pilot-inspect").click();await expect(page.locator("#pilot-discuss")).toBeVisible();
 await page.evaluate(()=>{const notes=JSON.parse(localStorage.getItem("aha_notes_v1"));notes[0].deleted_at="today";localStorage.setItem("aha_notes_v1",JSON.stringify(notes));});
 await page.locator("#pilot-discuss").click();await expect(page.locator("#pilot-selection")).toBeHidden();
 await expect(page.locator("#pilot-status")).toContainText("endret");
});
test("local note follow-up stays quiet until another approved note appears",async({page,context})=>{
 const {external,errors}=await open(page);await choose(page,false);
 await page.locator("#pilot-watch").click();await expect(page.locator("#pilot-status")).toContainText("Følger nye godkjente");
 await expect(page.locator("#pilot-result")).toBeEmpty();
 const other=await context.newPage();
 await other.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await other.goto("/dialectical-pilot.html");
 const text="Faste rammer kan styrke kreativ utforskning når lydvalgene er frie.";
 const newData={notes:[...seed.notes,{id:"note-2",title:"Ny betingelse",text,last_source_event_id:"src-2"}],
 sources:[...seed.sources,{id:"src-2",source_app:"aha_notes",source_type:"note",content_type:"text",title:"Ny betingelse",text,user_created:true,meta:{note_id:"note-2"}}],
 corpus:[...seed.corpus,{id:"new-2",source:"aha_notes",sourceType:"note",sourceId:"note-2",text,status:"approved",consent:{useForKnowledge:true}}]};
 await put(other,newData);await page.bringToFront();
 await expect(page.locator("#pilot-discuss")).toBeVisible();
 await expect(page.locator("#pilot-status")).toContainText("Ny mulig forbindelse");
 await page.locator("#pilot-dismiss").click();
 await expect(page.locator("#pilot-result")).toBeEmpty();
 await expect(page.locator("#pilot-status")).toContainText("Følger nye godkjente");
 await page.locator("#pilot-stop").click();await expect(page.locator("#pilot-selection")).toBeHidden();
 expect(external).toEqual([]);expect(errors).toEqual([]);
 await other.close();
});

test("legacy unstamped corpus comparison remains stable but a content edit rejects the open editor",async({page})=>{
 await open(page);await choose(page);await page.locator("#pilot-inspect").click();
 await page.locator("#pilot-discuss").click();await expect(page.locator("#pilot-review-form")).toBeVisible();
 for(const [key,text] of Object.entries({incoming_quote:quote,contribution:"Rammer kan ha ulik effekt avhengig av handlingsrom.",preserved:"Rammer påvirker mulighetene.",changed:"Virkningen er betinget.",alternative:"Gruppene har ulik erfaring.",open_question:"Hva skiller handlingsrommet?",reason:"Situasjonene kan ha ulikt utfall.",uncertainty:"Ingen sikker årsak."}))await page.locator("#pilot-"+key).fill(text);
 await page.evaluate(()=>{const rows=JSON.parse(localStorage.getItem("aha_training_corpus_v1"));rows[1].text+=" I en annen sammenheng.";localStorage.setItem("aha_training_corpus_v1",JSON.stringify(rows));});
 await page.locator("#pilot-submit").click();await expect(page.locator("#pilot-selection")).toBeHidden();
 await expect(page.locator("#pilot-status")).toContainText("endret");
 await expect(page.locator("#pilot-result")).toBeEmpty();
});

async function fillReflection(page,sourceQuote=quote){
 for(const [key,text] of Object.entries({incoming_quote:sourceQuote,contribution:"Rammer kan ha ulik effekt avhengig av handlingsrom.",preserved:"Rammer påvirker mulighetene.",changed:"Virkningen er betinget.",alternative:"Gruppene kan ha ulik erfaring.",open_question:"Hva skiller handlingsrommet?",reason:"Situasjonene kan ha ulikt utfall.",uncertainty:"Ingen sikker årsak."}))
  await page.locator("#pilot-"+key).fill(text);
 await page.locator("#pilot-submit").click();
 await expect(page.locator("#pilot-result")).toContainText("Ditt lokale refleksjonsutkast");
}
test("revise, retain, and continue a question with a second approved source without writes",async({page})=>{
 const {external,errors}=await open(page);
 const text="Faste rammer styrker kreativ utforskning når lydvalgene er frie.";
 await put(page,{notes:[...seed.notes,{id:"note-2",title:"Ny betingelse",text,last_source_event_id:"src-2"}],
 sources:[...seed.sources,{id:"src-2",source_app:"aha_notes",source_type:"note",content_type:"text",title:"Ny betingelse",text,user_created:true,meta:{note_id:"note-2"}}],
 corpus:[...seed.corpus,{id:"new-2",source:"aha_notes",sourceType:"note",sourceId:"note-2",text,status:"approved",consent:{useForKnowledge:true}}]});
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 await choose(page);await page.locator("#pilot-inspect").click();await page.locator("#pilot-discuss").click();
 await fillReflection(page);await page.locator("#pilot-revise").click();
 await expect(page.locator("#pilot-open_question")).toHaveValue("Hva skiller handlingsrommet?");
 await page.locator("#pilot-open_question").fill("Hvilke lydvalg er fortsatt åpne?");
 await page.locator("#pilot-submit").click();await page.locator("#pilot-keep").click();
 await expect(page.locator("#pilot-reflections")).toBeVisible();
 await expect(page.locator("#pilot-reflection-list summary")).toHaveText("Hvilke lydvalg er fortsatt åpne?");
 await expect(page.locator("#pilot-result")).toBeEmpty();
 await page.locator("#pilot-incoming").selectOption({label:"Ny betingelse"});
 await page.locator("#pilot-inspect").click();
 await expect(page.locator(".pilot-follow-context")).toContainText("Hvilke lydvalg er fortsatt åpne?");
 await expect(page.locator(".pilot-follow-context")).toContainText("ikke belegg");
 await page.locator("#pilot-reflection-list summary").click();
 await page.locator("#pilot-remove-reflection-1").click();
 await expect(page.locator("#pilot-reflections")).toBeHidden();
 await expect(page.locator(".pilot-follow-context")).toHaveCount(0);
 await page.locator("#pilot-stop").click();
 expect(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))).toBe(before);
 expect(await page.evaluate(()=>sessionStorage.length)).toBe(0);
 expect(external).toEqual([]);expect(errors).toEqual([]);
});
test("retained question cannot survive an explicit source-only invalidation",async({page})=>{
 await open(page);await choose(page);await page.locator("#pilot-inspect").click();
 await page.locator("#pilot-discuss").click();await fillReflection(page);
 await page.locator("#pilot-keep").click();await expect(page.locator("#pilot-reflections")).toBeVisible();
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent("aha:source-only",{detail:{sourceEvent:{id:"src-1"}}})));
 await expect(page.locator("#pilot-reflection-list")).toBeEmpty();
 await expect(page.locator("#pilot-result")).toBeEmpty();
 await expect(page.locator("#pilot-selection")).toBeHidden();
});

test("optional multi-insight scope follows a second approved prior while keeping other insights outside",async({page,context})=>{
 await open(page);
 const extra={id:"soil-prior",source:"aha_insights",sourceType:"insight",sourceId:"insight-soil",title:"Vanning og jord",text:"Vanning av planter kan være gunstig i sandjord.",status:"approved",consent:{useForKnowledge:true}};
 const unused={...extra,id:"unused",sourceId:"insight-unused",title:"Ikke valgt",text:"Vanning av planter i tett leirjord gir skader."};
 const initial={...seed,corpus:[...seed.corpus,extra,unused]};
 await put(page,initial);await choose(page,false);
 await page.locator("#pilot-watch-scope summary").click();
 await page.getByLabel("Vanning og jord",{exact:true}).check();
 await expect(page.locator("#pilot-scope-count")).toContainText("2 av 8");
 await page.locator("#pilot-watch").click();
 await expect(page.locator("#pilot-result")).toBeEmpty();
 const other=await context.newPage();
 await other.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await other.goto("/dialectical-pilot.html");
 const text="Vanning av planter kan gi skader i tett leirjord.";
 const next={notes:[...initial.notes,{id:"soil",title:"Jordtype",text,last_source_event_id:"src-soil"}],
 sources:[...initial.sources,{id:"src-soil",source_app:"aha_notes",source_type:"note",content_type:"text",title:"Jordtype",text,user_created:true,meta:{note_id:"soil"}}],
 corpus:[...initial.corpus,{id:"soil",source:"aha_notes",sourceType:"note",sourceId:"soil",text,status:"approved",consent:{useForKnowledge:true}}]};
 await put(other,next);await page.bringToFront();
 await expect(page.locator("#pilot-discuss")).toBeVisible();
 await expect(page.locator("#pilot-result")).toContainText(extra.text);
 await expect(page.locator("#pilot-result")).not.toContainText(unused.text);
 await page.locator("#pilot-dismiss").click();await expect(page.locator("#pilot-result")).toBeEmpty();
 await page.locator("#pilot-stop").click();await expect(page.locator("#pilot-selection")).toBeHidden();
 await other.close();
});

test("two explicitly linked drafts retain separate evidence and cascade removal in the local session",async({page})=>{
 const {external,errors}=await open(page);
 const text="Faste rammer styrker kreativ utforskning når lydvalgene er frie.";
 await put(page,{notes:[...seed.notes,{id:"note-2",title:"Ny betingelse",text,last_source_event_id:"src-2"}],
 sources:[...seed.sources,{id:"src-2",source_app:"aha_notes",source_type:"note",content_type:"text",title:"Ny betingelse",text,user_created:true,meta:{note_id:"note-2"}}],
 corpus:[...seed.corpus,{id:"new-2",source:"aha_notes",sourceType:"note",sourceId:"note-2",text,status:"approved",consent:{useForKnowledge:true}}]});
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 await choose(page);await page.locator("#pilot-inspect").click();await page.locator("#pilot-discuss").click();
 await fillReflection(page);await page.locator("#pilot-keep").click();
 await page.locator("#pilot-incoming").selectOption({label:"Ny betingelse"});
 await page.locator("#pilot-inspect").click();await page.locator("#pilot-discuss").click();
 await fillReflection(page,text);
 await expect(page.locator("#pilot-link-previous")).not.toBeChecked();
 await page.locator("#pilot-link-previous").check();
 await page.locator("#pilot-keep").click();
 await expect(page.locator("#pilot-reflection-list > details")).toHaveCount(2);
 await page.locator("#pilot-reflection-list > details").first().locator("summary").click();
 const history=page.locator(".pilot-reflection-history");
 await expect(history.locator("li")).toHaveCount(2);
 await expect(history.locator("li").first()).toContainText(quote);
 await expect(history.locator("li").last()).toContainText(text);
 await page.locator("#pilot-reflection-list > details").last().locator("summary").click();
 await page.locator("#pilot-remove-reflection-1").click();
 await expect(page.locator("#pilot-reflections")).toBeHidden();
 expect(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))).toBe(before);
 expect(await page.evaluate(()=>sessionStorage.length)).toBe(0);
 expect(external).toEqual([]);expect(errors).toEqual([]);
});

test("explicit source sentence picker distinguishes repeated wording and keeps its location on revision",async({page})=>{
 const {external,errors}=await open(page);
 const text=quote+" En annen gruppe arbeidet med lyd. "+quote+" De har lov.";
 await put(page,{notes:[{...seed.notes[0],text}],sources:[{...seed.sources[0],text}],corpus:[{...seed.corpus[0],text},seed.corpus[1]]});
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 await choose(page);await page.locator("#pilot-inspect").click();await page.locator("#pilot-discuss").click();
 const picker=page.locator("#pilot-source-claim");
 await expect(picker).toBeVisible();
 const labels=await picker.locator("option").allTextContents();
 const repeated=labels.filter(s=>s.endsWith(quote));expect(repeated).toHaveLength(2);
 await picker.selectOption({label:repeated[1]});
 await expect(page.locator("#pilot-incoming_quote")).toHaveValue(quote);
 await page.locator("#pilot-incoming_quote").fill("Faste rammer styrker");
 await expect(picker).toHaveValue("");
 await picker.selectOption({label:repeated[1]});
 // A selected exact occurrence allows retaining a quote that is ambiguous in manual mode.
 for(const [key,value] of Object.entries({contribution:"Rammer kan ha ulik effekt avhengig av handlingsrom.",
  preserved:"Rammer påvirker mulighetene.",changed:"Virkningen er betinget.",alternative:"Gruppene har ulik erfaring.",
  open_question:"Hva skiller handlingsrommet?",reason:"Situasjonene kan ha ulikt utfall.",uncertainty:"Ingen sikker årsak."}))
    await page.locator("#pilot-"+key).fill(value);
 await page.locator("#pilot-submit").click();
 await expect(page.locator("#pilot-result")).toContainText("Ditt lokale refleksjonsutkast");
 await page.locator("#pilot-revise").click();
 await expect(picker.locator("option:checked")).toHaveText(repeated[1]);
 await expect(page.locator("#pilot-incoming_quote")).toHaveValue(quote);
 const short=labels.find(s=>s.endsWith("De har lov."));expect(short).toBeTruthy();
 await picker.selectOption({label:short});
 await expect(page.locator("#pilot-incoming_quote")).toHaveValue("De har lov.");
 await page.locator("#pilot-submit").click();await expect(page.locator("#pilot-result")).toContainText("Ditt lokale refleksjonsutkast");
 await page.locator("#pilot-keep").click();
 await expect(page.locator("#pilot-reflections")).toBeVisible();
 await expect(page.locator("#pilot-reflection-list")).toContainText("De har lov.");
 await page.locator("#pilot-stop").click();
 expect(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))).toBe(before);
 expect(await page.evaluate(()=>sessionStorage.length)).toBe(0);
 expect(external).toEqual([]);expect(errors).toEqual([]);
});

test("explicit no-overlap comparison is visibly manual and retains a follow-up without writes",async({page})=>{
 const {external,errors}=await open(page);
 const prior="Reproducibility og replicability er helt samme forskningsmetode.";
 const first="NASEMs terminologi skiller reproduksjon av beregninger på samme data fra replikasjon med nye data.";
 const second="Samsvar mellom resultater fra nye data kan vurderes med hensyn til måleusikkerhet og metode.";
 const data={notes:[{...seed.notes[0],text:first},{id:"note-2",title:"Ny betingelse",text:second,last_source_event_id:"src-2"}],
 sources:[{...seed.sources[0],text:first},{...seed.sources[0],id:"src-2",title:"Ny betingelse",text:second,meta:{note_id:"note-2"}}],
 corpus:[{...seed.corpus[0],text:first},{...seed.corpus[1],text:prior},{...seed.corpus[0],id:"new2",sourceId:"note-2",title:"Ny betingelse",text:second}]};
 await put(page,data);
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 async function fillScience(sourceQuote,contribution){
   for(const [key,value] of Object.entries({incoming_quote:sourceQuote,contribution,
     preserved:"Begge kontrollformer gjelder etterprøvbar forskning.",changed:"Kontrollene er ikke identiske.",
     alternative:"Andre fagtradisjoner kan definere ordene annerledes.",open_question:"Hvordan vurderes samsvar ved nye målinger?",
     reason:"Skill beregningskontroll fra empirisk utprøving.",uncertainty:"Begrepene garanterer ikke kvalitet."}))
     await page.locator("#pilot-"+key).fill(value);
   await page.locator("#pilot-submit").click();
   await expect(page.locator("#pilot-result")).toContainText("Ditt lokale refleksjonsutkast");
 }
 await choose(page);await page.locator("#pilot-inspect").click();await page.locator("#pilot-discuss").click();
 await fillScience(first,"Kontroller beregningen og datainnsamlingen som to forskjellige spørsmål.");await page.locator("#pilot-keep").click();
 await page.locator("#pilot-incoming").selectOption({label:"Ny betingelse"});
 await page.locator("#pilot-inspect").click();
 await expect(page.locator("#pilot-discuss")).toHaveCount(0);
 await expect(page.locator("#pilot-status")).toContainText("Ingen språklig");
 await page.locator("#pilot-manual-inspect").click();
 await expect(page.locator("#pilot-status")).toContainText("Manuell gjennomgang");
 await expect(page.locator("#pilot-result")).toContainText("Ingen ordtreff");
 await expect(page.locator(".pilot-follow-context")).toContainText("ikke belegg");
 await page.locator("#pilot-discuss").click();
 await fillScience(second,"Vurder samsvar i nye datasett med den aktuelle målemetodens begrensninger.");
 await expect(page.locator("#pilot-result")).toContainText("Du valgte sammenligningen manuelt");
 await expect(page.locator("#pilot-link-previous")).not.toBeChecked();
 await page.locator("#pilot-link-previous").check();await page.locator("#pilot-keep").click();
 await expect(page.locator("#pilot-reflections")).toBeVisible();
 expect(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))).toBe(before);
 expect(await page.evaluate(()=>sessionStorage.length)).toBe(0);
 expect(external).toEqual([]);expect(errors).toEqual([]);
});
