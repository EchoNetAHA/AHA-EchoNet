const {test,expect}=require("@playwright/test");
test("Tankekraft demo uses real legacy modules without writes or remote requests",async({page})=>{
 const external=[];await page.route("**/*",route=>{if(!route.request().url().startsWith("http://127.0.0.1:4177/")){external.push(route.request().url());return route.abort();}return route.continue();});
 await page.goto("/tankekraft-research.html");
 await expect(page.getByRole("heading",{name:"Tankekraft",exact:true})).toBeVisible();
 await page.evaluate(()=>{localStorage.setItem("aha_lists_v1","[]");localStorage.setItem("aha_paths_v1","[]");});
 const before=await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()));
 await page.locator("#run").click();
 await expect(page.locator("#notice")).toContainText("Ny arbeidsrunde");
 await expect(page.locator("#tasks")).toContainText("Kunnskapshull");
 await expect(page.locator("#tasks")).toContainText("Semantisk forbindelse");
 await expect(page.locator("#previews")).toContainText("Lister");
 await expect(page.locator("#organization-delta")).toContainText("Første oversikt");
 await expect(page.locator("#meta-signals")).toContainText("Begreper som opptrer sammen");
 await expect(page.locator("#save")).toBeDisabled();
 await page.getByRole("button",{name:"Åpne undersøkelse"}).first().click();
 await expect(page.locator("#active")).toHaveText("1");
 await page.getByRole("button",{name:"Til vurdering",exact:true}).click();
 await expect(page.locator("#review")).toHaveText("1");
 await page.getByRole("button",{name:"Avslutt arbeidsoppgave"}).click();
 await expect(page.locator("#finished")).toHaveText("1");
 await page.locator("#run").click();
 await expect(page.locator("#finished")).toHaveText("1");
 await expect(page.locator("#organization-delta")).toContainText("Endringer siden forrige arbeidsrunde");
 await expect(page.locator("#organization-delta")).toContainText("0 nye · 0 endret · 0 bortfalt");
 expect(await page.evaluate(()=>JSON.stringify(Object.entries(localStorage).sort()))).toBe(before);
 expect(external).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});
test("explicit import and save restores only research queue metadata",async({page})=>{
 await page.goto("/tankekraft-research.html");
 const documents=["a","b"].map(id=>({id,revision:"1",url:"https://example.org/"+id,text:"Standardisering og fleksibilitet i kunnskapsarbeid.",concepts:["standardisering","fleksibilitet"],approved_for_local_analysis:true}));
 await page.locator("#snapshot").setInputFiles({name:"snapshot.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({documents,insights:[],graph:{nodes:[],edges:[]}}))});
 await expect(page.locator("#mode")).toContainText("Lokalt importert");
 await page.locator("#run").click();
 await expect(page.locator("#pending")).toHaveText("1");
 await page.locator("#save").click();
 const saved=await page.evaluate(()=>localStorage.getItem("aha_tankekraft_work_register_v2"));
 expect(saved).not.toContain(documents[0].text);
 await page.reload();
 await expect(page.locator("#restore")).toBeDisabled();
 await page.locator("#snapshot").setInputFiles({name:"snapshot.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({documents,insights:[],graph:{nodes:[],edges:[]}}))});
 await expect(page.locator("#restore")).toBeEnabled();
 await page.locator("#restore").click();
 await expect(page.locator("#pending")).toHaveText("1");
 await expect(page.locator("#notice")).toContainText("Lokal kø hentet");
});

test("article-following mode reacts to actual same-origin storage changes and stops",async({page,context})=>{
 const make=id=>({id,source:"aha_articles",status:"approved",consent:{useForRetrieval:true},meta:{url:"https://example.org/"+id},text:"Standardisering og fleksibilitet i faglig kunnskapsarbeid.",concepts:["standardisering","fleksibilitet"]});
 const initial=[make("a"),make("b")];
 await page.goto("/tankekraft-research.html");
 await page.evaluate(rows=>localStorage.setItem("aha_data_intake_queue_v1",JSON.stringify(rows)),initial);
 await page.locator("#live").click();
 await expect(page.locator("#notice")).toContainText("2 godkjente artikler");
 await expect(page.locator("#pending")).toHaveText("1");
 const other=await context.newPage();
 await other.goto("/tankekraft-research.html");
 await other.evaluate(rows=>localStorage.setItem("aha_data_intake_queue_v1",JSON.stringify(rows)),[...initial,make("c")]);
 await page.bringToFront();
 await expect(page.locator("#notice")).toContainText("3 godkjente artikler");
 await expect(page.locator("#pending")).toHaveText("3");
 await other.evaluate(rows=>localStorage.setItem("aha_data_intake_queue_v1",JSON.stringify(rows)),[{...initial[0],consent:{useForRetrieval:false}},initial[1],make("c")]);
 await page.bringToFront();
 await expect(page.locator("#notice")).toContainText("2 godkjente artikler");
 await expect(page.locator("#pending")).toHaveText("1");
 await page.locator("#stop-live").click();
 await expect(page.locator("#pending")).toHaveText("0");
 await expect(page.locator("#save")).toBeDisabled();
 await other.close();
});

test("Meta Insights displays only explicit curated tension metadata from a local import",async({page})=>{
 await page.goto("/tankekraft-research.html");
 const meta_records=[{id:"a",revision:"1",concepts:["energi","effektivitet"],approved_for_local_analysis:true,semantic:{editorially_assessed:true,valence:"positiv",modality:"mulighet"}},{id:"b",revision:"1",concepts:["energi","effektivitet"],approved_for_local_analysis:true,semantic:{editorially_assessed:true,valence:"negativ",modality:"hindring"}}];
 await page.locator("#snapshot").setInputFiles({name:"meta.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({documents:[],insights:[],graph:{nodes:[],edges:[]},meta_records}))});
 await expect(page.locator("#meta-signals")).toContainText("Mulig spenning");
 await expect(page.locator("#meta-signals")).toContainText("faglig ikke vurdert");
});

test("living collections follow approved concepts and update with article revisions and revocations",async({page,context})=>{
 const make=(id)=>({id,source:"aha_articles",status:"approved",consent:{useForRetrieval:true},meta:{url:"https://example.org/"+id},title:"Artikkel "+id,text:"Standardisering og fleksibilitet i faglig kunnskapsarbeid.",concepts:["standardisering"]});
 const initial=[make("a"),make("b")];
 await page.goto("/tankekraft-research.html");
 await page.evaluate(rows=>localStorage.setItem("aha_data_intake_queue_v1",JSON.stringify(rows)),initial);
 await page.locator("#live").click();
 await expect(page.locator("#notice")).toContainText("2 godkjente artikler");
 await page.getByRole("button",{name:"Følg standardisering",exact:true}).click();
 await expect(page.locator("#living-collections")).toContainText("2 artikler");
 await page.locator("#living-save").click();
 const saved=await page.evaluate(()=>localStorage.getItem("aha_tankekraft_living_collections_v1"));
 expect(saved).not.toContain("Artikkel a");expect(saved).not.toContain("https:");
 const other=await context.newPage();await other.goto("/tankekraft-research.html");
 await other.evaluate(rows=>localStorage.setItem("aha_data_intake_queue_v1",JSON.stringify(rows)),[...initial,make("c")]);
 await page.bringToFront();await expect(page.locator("#living-collections")).toContainText("3 artikler");
 await other.evaluate(rows=>localStorage.setItem("aha_data_intake_queue_v1",JSON.stringify(rows)),[{...initial[0],consent:{useForRetrieval:false}},initial[1],make("c")]);
 await page.bringToFront();await expect(page.locator("#living-collections")).toContainText("2 artikler");
 await expect(page.locator("#living-collections")).not.toContainText("Artikkel a");
 await page.reload();await page.locator("#live").click();
 await expect(page.locator("#notice")).toContainText("2 godkjente artikler");
 await page.locator("#living-restore").click();
 await expect(page.getByRole("button",{name:"Slutt å følge standardisering",exact:true})).toBeVisible();
 await expect(page.locator("#living-collections")).toContainText("Artikkel c");
 await other.close();
});

test("source-pair editor validates curated exact premises locally",async({page})=>{
 await page.goto("/tankekraft-research.html");
 await page.locator("#run").click();
 await page.locator(".task").filter({has:page.getByRole("heading",{name:"Semantisk forbindelse",exact:true})}).first().getByRole("button",{name:"Åpne undersøkelse"}).click();
 const editor=page.locator("#premise-editor");await expect(editor).toBeVisible();
 const sources=(await page.locator("#detail > p").allTextContents()).slice(1,3);expect(sources.length).toBe(2);
 for(const [i,source] of sources.entries()){
  const group=editor.locator("fieldset").nth(i);
  await group.getByLabel("Eksakt kildeutdrag").fill(source);
  await group.getByLabel("Avgrenset påstand").fill(source);
  await group.getByLabel("Hvorfor støtter utdraget påstanden?").fill("Eksplisitt i utdraget.");
  await group.getByLabel("Påstandstype").selectOption("observation");
  for(const label of ["Hvem / hva","Kontekst","Fenomen / utfall","Periode","Vilkår"])await group.getByLabel(label,{exact:true}).fill("Avgrenset eksempel");
  await group.getByLabel("Jeg har vurdert kildebelegg og avgrensning").check();
 }
 await editor.getByRole("button",{name:"Kontroller premissgrunnlaget"}).click();
 await expect(page.locator("#premise-result")).toContainText("Premissgrunnlag klart");
 await expect(page.locator("#premise-result")).toContainText("Ingen modellforespørsel sendt");
 await editor.locator("fieldset").first().getByLabel("Eksakt kildeutdrag").fill("Et oppdiktet kildeutdrag.");
 await editor.locator("fieldset").first().getByLabel("Jeg har vurdert kildebelegg og avgrensning").check();
 await editor.getByRole("button",{name:"Kontroller premissgrunnlaget"}).click();
 await expect(page.locator("#premise-result")).toContainText("stoppet");
});
