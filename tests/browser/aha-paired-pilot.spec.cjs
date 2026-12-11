const { test, expect } = require("@playwright/test");

const path = "/aha-innsikt-pilot.html";
const provider = /\/api\/aha-agent\/semantic-document$/;

test("demo labels the evidence and never requests analysis", async ({ page }, testInfo) => {
  const sends = [];
  await page.route(provider, route => { sends.push(route.request().url()); return route.abort(); });
  await page.goto(path);
  await page.getByRole("button", { name: "Vis et eksempel" }).click();
  const result = page.getByRole("region", { name: "Én mulig innsikt" });
  await expect(result).toContainText("Demonstrasjon");
  await expect(result).toContainText("Notat");
  await expect(result).toContainText("Artikkel");
  await expect(result).toContainText("Hva kildene ikke viser");
  await expect(result).toContainText("Undersøk videre");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(sends).toHaveLength(0);
  if (testInfo.project.name.startsWith("ipad-")) await page.screenshot({ path: testInfo.outputPath("aha-ipad-pilot.png"), fullPage: true });
  await expect(page.getByLabel("Notat", { exact: true })).toHaveAttribute("readonly", "");
});

const note = "Feltnotatet beskriver køen ved vestinngangen.";
const article = "Artikkelen dokumenterer at forhåndssalget økte.";
const result = {
  insight: "Oppgangen i forhåndssalget var forenlig med at køen fortsatt samlet seg ved vestinngangen.",
  type: "pattern",
  abstraction: "Digitalt salg og lokal kø er ulike mål.",
  evidence: [note, article].map(quote => ({ role:"supports", quote })),
  why_it_matters: "Ikke bruk forhåndssalg alene som mål på kø.",
  uncertainty: "Det er ikke kjent om forhåndssalget påvirket køen.",
  confidence: "medium",
  causal_status: "not_causal"
};
const source_pair = { note, article };

for (const scenario of ["valid", "empty", "unsupported", "wrong-label", "provider-error"]) {
  test("pilot separates sources and handles " + scenario, async ({ page }) => {
    const { createSemanticModelHandler } = await import("../../server/ahaSemanticModelEndpoint.js");
    const handler = createSemanticModelHandler({ hasOpenAIKey:true, model:"fake-model",
      openai:{ responses:{ async create() {
        if (scenario === "provider-error") throw Object.assign(new Error("quota"), { status:429, code:"insufficient_quota" });
        return { output_parsed:{ schema:"aha_insight_synthesis_output_v2", candidates:scenario === "empty" ? [] : scenario === "unsupported" ? [{...result,evidence:[result.evidence[0],{...result.evidence[1],role:"limits"}]}] : [result] } };
      } } }
    });
    const posted = [];
    await page.route(provider, async route => {
      const body = route.request().postDataJSON();
      posted.push(body);
      let status = 200;
      await handler({ body }, { status(code) { status = code; return this; }, async json(json) {
        if (scenario === "wrong-label" && json.evidence_sources) json.evidence_sources = [["article","note"]];
        await route.fulfill({ status, json,
          headers: { "access-control-allow-origin":"*" } });
      } });
    });
    await page.goto(path + "?modell=1");
    await page.getByLabel("Notat", { exact:true }).fill(note);
    await page.getByLabel("Artikkel", { exact:true }).fill(article);
    expect(posted).toHaveLength(0);
    await page.getByRole("button", { name:"Send begge og finn innsikt" }).click();
    const card = page.getByRole("region", { name:"Én mulig innsikt" });
    if (scenario === "valid") {
      await expect(card).toContainText(result.insight);
      await expect(card).toContainText(note);
      await expect(card).toContainText(article);
      await page.getByRole("button", { name:"Forkast" }).click();
      await expect(card).toBeHidden();
    } else {
      await expect(page.getByRole("status")).toContainText({
        empty:"Ingen godt nok underbygd innsikt",
        unsupported:"Finn ett relevant utdrag fra hver kilde",
        "wrong-label":"Kunne ikke verifisere kildesitatene",
        "provider-error":"Modellen svarte ikke"
      }[scenario]);
      await expect(card).toBeHidden();
      if (scenario === "unsupported") await expect(page.getByRole("status")).not.toContainText("candidate:");
    }
    expect(posted).toHaveLength(1);
    expect(posted[0].source_pair).toEqual(source_pair);
    expect(posted[0].text).toBeUndefined();
    expect(posted[0].context.cost_control.synthesis_validation_attempt_limit).toBe(1);
  });
}

test("a changed note withdraws the old room advice before a supported replacement is shown", async ({ page }) => {
  const { createSemanticModelHandler } = await import("../../server/ahaSemanticModelEndpoint.js");
  const day="12. september 2029",event="Designøkten";
  const sourceArticle=`${event} ${day} får sal D hvis kursleder møter før klokken 16:30. Ellers brukes rom T.`;
  const noteAt=time=>`Kursleder til ${event} 2029-09-12 har bekreftet oppmøte klokken ${time}.`;
  let room="sal D", sourceNote=noteAt("16:26");
  const advice=()=>`Jeg ville valgt ${room} til ${event} ${day}.`;
  const posted=[];
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fake-model",openai:{responses:{async create(){
    const candidate={...result,insight:advice(),abstraction:"Oppmøtet avgjør rommet.",
      why_it_matters:"Velg rom før programmet deles.",uncertainty:"",
      evidence:[sourceNote,sourceArticle].map(quote=>({quote,role:"supports"}))};
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[candidate]}};
  }}}});
  await page.route(provider,async route=>{
    const body=route.request().postDataJSON();
    posted.push(body.source_pair);
    let status=200;
    await handler({body},{status(code){status=code;return this;},async json(json){
      await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
    }});
  });
  await page.goto(path+"?modell=1");
  const noteField=page.getByLabel("Notat",{exact:true});
  const articleField=page.getByLabel("Artikkel",{exact:true});
  const submit=page.getByRole("button",{name:"Send begge og finn innsikt"});
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  await noteField.fill(sourceNote);
  await articleField.fill(sourceArticle);
  await submit.click();
  await expect(card).toContainText(advice());
  await expect(card).toContainText(sourceNote);
  await expect(card).toContainText(sourceArticle);
  sourceNote=noteAt("16:37");
  // Replace the draft as one input event, then verify exactly what will be sent.
  await noteField.evaluate((field, value)=>{ field.value=value; field.dispatchEvent(new Event("input",{bubbles:true})); },sourceNote);
  await expect(noteField).toHaveValue(sourceNote);
  await submit.click();
  await expect(card).toBeHidden();
  await expect(page.getByRole("status")).toContainText("Sjekk fristen");
  await expect(page.getByRole("status")).not.toContainText("candidate:");
  room="rom T";
  await submit.click();
  await expect(card).toContainText(advice());
  await expect(card).toContainText(sourceNote);
  await expect(card).not.toContainText("16:26");
  expect(posted).toEqual([
    {note:noteAt("16:26"),article:sourceArticle},
    {note:noteAt("16:37"),article:sourceArticle},
    {note:noteAt("16:37"),article:sourceArticle}
  ]);
});

test("the pilot explains a reversed wait-time direction without exposing diagnostics", async ({ page }) => {
  const { createSemanticModelHandler } = await import("../../server/ahaSemanticModelEndpoint.js");
  const sourcePair={note:"Antallet besøk på bibliotekets servicetorg økte i mai.",article:"Ventetiden ved bibliotekets servicetorg ble lengre i mai."};
  const wrong={...result,insight:"Flere besøk og kortere ventetid er ulike mål på bibliotekets servicetorg.",
    why_it_matters:"Mål besøk og ventetid separat.",uncertainty:"",
    evidence:[sourcePair.note,sourcePair.article].map(quote=>({quote,role:"supports"}))};
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fake-model",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[wrong]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},async json(json){
      await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
    }});
  });
  await page.goto(path+"?modell=1");
  await page.getByLabel("Notat",{exact:true}).fill(sourcePair.note);
  await page.getByLabel("Artikkel",{exact:true}).fill(sourcePair.article);
  await page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  await expect(page.getByRole("status")).toContainText("Sjekk om kilden sier at ventetiden ble kortere eller lengre");
  await expect(page.getByRole("status")).not.toContainText("paired_wait_direction_conflicts");
  await expect(page.getByRole("region",{name:"Én mulig innsikt"})).toBeHidden();
});

const gateNote="Tre av fire leveranser til skolen kom før klokken åtte den første uken.";
const gateArticle="I den samme uken var skoleporten åpen før klokken åtte.";
const seatNote="Til Lesekvelden 5. mars 2032 trengs 26 sitteplasser i sal A.";
const seatArticle="Til Lesekvelden 5. mars 2032 har sal A 28 sitteplasser.";
const meetNote="Fagleder til Formiddagsøkten 2032-03-05 har bekreftet oppmøte klokken 10:10.";
const meetArticle="Formiddagsøkten 5. mars 2032 får sal A hvis fagleder møter innen klokken 10:20. Ellers brukes møterom B.";
const checks=[
  ["portstatus",gateNote,gateArticle,gateArticle,"Tre av fire leveranser kom før åtte, da skoleporten var stengt.","Sjekk om porten faktisk var åpen eller stengt"],
  ["sitteplasser",seatNote,seatArticle+" "+seatArticle.replace("28","23"),seatArticle,"Sal A har nok sitteplasser til Lesekvelden 5. mars 2032.","ulike sitteplasstall for samme sal og dato"],
  ["oppmøtetid",meetNote,meetArticle+" "+meetNote.replace("10:10","10:30"),meetArticle,"Bruk sal A til Formiddagsøkten 5. mars 2032.","ulike oppmøtetider eller frister"]
];
for (const [label,note,article,quote,insight,message] of checks) {
  test("the pilot explains blocked advice: "+label,async({page})=>{
    const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
    const wrong={...result,insight,abstraction:"Et grunnlag for et praktisk råd.",
      why_it_matters:"Avklar hva som faktisk gjelder.",uncertainty:"",
      evidence:[note,quote].map(quote=>({quote,role:"supports"}))};
    const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
      return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[wrong]}};
    }}}});
    await page.route(provider,async route=>{
      let status=200;
      await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},async json(json){
        await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
      }});
    });
    await page.goto(path+"?modell=1");
    await page.getByLabel("Notat",{exact:true}).fill(note);
    await page.getByLabel("Artikkel",{exact:true}).fill(article);
    await page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
    await expect(page.getByRole("status")).toContainText(message);
    await expect(page.getByRole("status")).not.toContainText(/candidate:|paired_/u);
    await expect(page.getByRole("region",{name:"Én mulig innsikt"})).toBeHidden();
  });
}

test("transport pilot follows a changed doorway rule without borrowing another event's route", async ({ page }) => {
  const { createSemanticModelHandler } = await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Talerstolen til Vårkonserten er 76 cm bred.";
  const rule=limit=>`Glassdøra til Vårkonserten tar gjenstander opptil ${limit} cm brede. Brede gjenstander skal via bakinngangen.`;
  const unrelated="Glassdøra til Høstmessen tar gjenstander opptil 61 cm brede. Brede gjenstander skal via lasteslusa.";
  let limit=80, entrance="glassdøra";
  const article=()=>unrelated+"\n\n"+rule(limit);
  const proposed=()=>`Bruk ${entrance} til talerstolen på Vårkonserten.`;
  const requests=[];
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    const item={...result,insight:proposed(),abstraction:"Sammenlign målet med grensen.",
      why_it_matters:"Sjekk transportveien før den avtales.",uncertainty:"",
      evidence:[note,rule(limit)].map(quote=>({quote,role:"supports"}))};
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[item]}};
  }}}});
  await page.route(provider,async route=>{
    const body=route.request().postDataJSON();
    requests.push(body.source_pair);
    let status=200;
    await handler({body},{status(code){status=code;return this;},async json(json){
      await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
    }});
  });
  await page.goto(path+"?modell=1");
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  const check=page.getByRole("button",{name:"Send begge og finn innsikt"});
  const articleInput=page.getByLabel("Artikkel",{exact:true});
  const replaceArticle=async()=>{
    await articleInput.evaluate((field,value)=>{
      field.value=value;
      field.dispatchEvent(new Event("input",{bubbles:true}));
    },article());
    await expect(articleInput).toHaveValue(article());
  };
  await page.getByLabel("Notat",{exact:true}).fill(note);
  await replaceArticle();
  await check.click();
  await expect(card).toContainText(proposed());
  await expect(card).toContainText(note);
  await expect(card).toContainText(rule(80));
  await expect(card).not.toContainText("Høstmessen");

  limit=74;
  await replaceArticle();
  await check.click();
  await expect(card).toBeHidden();
  await expect(page.getByRole("status")).toContainText("Sammenlign gjenstandens bredde");
  await expect(page.getByRole("status")).not.toContainText(/candidate:|paired_/u);

  entrance="bakinngangen";
  await check.click();
  await expect(card).toContainText(proposed());
  await expect(card).toContainText(rule(74));
  await expect(card).not.toContainText(/lasteslusa|80 cm/u);
  expect(requests).toEqual([80,74,74].map(n=>({note,article:unrelated+"\n\n"+rule(n)})));
});

test("a later correction withdraws an outdated common weekend in the pilot", async ({ page }) => {
  const { createSemanticModelHandler } = await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Nordre hagefest arrangeres første helgen i juni hvert år.";
  const original="Søndre hagefest arrangeres første helgen i juni hvert år.";
  const correction="Søndre hagefest arrangeres andre helgen i juni hvert år.";
  const jointWeek="Nordre hagefest og søndre hagefest finner sted samtidig første helgen i juni.";
  const jointMonth="Nordre hagefest og søndre hagefest har et felles sesongmønster i juni.";
  const why="Kontroller helgene før programmet deles.";
  let quote=original, insight=jointWeek, whyText=why;
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    const candidate={...result,insight,abstraction:"Sammenlign de faste datoene.",why_it_matters:whyText,
      uncertainty:"",evidence:[note,quote].map(quote=>({quote,role:"supports"}))};
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[candidate]}};
  }}}});
  const posted=[];
  await page.route(provider,async route=>{
    let status=200;
    const body=route.request().postDataJSON();
    posted.push(body.source_pair.article);
    await handler({body},{status(code){status=code;return this;},async json(json){
      await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
    }});
  });
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  const submit=async article=>{
    await page.goto(path+"?modell=1");
    await page.getByLabel("Notat",{exact:true}).fill(note);
    const box=page.getByLabel("Artikkel",{exact:true});
    await box.evaluate((field,value)=>{field.value=value;field.dispatchEvent(new Event("input",{bubbles:true}));},article);
    await expect(box).toHaveValue(article);
    await page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  };
  await submit(original);
  await expect(card).toContainText(jointWeek);

  const both=original+" Rettelse: "+correction;
  await submit(both);
  await expect(page.getByRole("status")).toContainText("Ingen innsikt vises");
  await expect(card).toBeHidden();

  quote=correction;
  insight=jointMonth;
  whyText=jointWeek;
  await submit(both);
  await expect(page.getByRole("status")).toContainText("Ingen innsikt vises");
  await expect(card).toBeHidden();

  whyText=why;
  await submit(both);
  await expect(card).toContainText(jointMonth);
  await expect(card).toContainText(correction);
  await expect(card).not.toContainText(jointWeek);
  quote="Nordre hagefest finner sted første helgen i juni hvert år.";
  await submit(quote);
  await expect(page.getByRole("status")).toContainText("Ingen innsikt vises");
  await expect(card).toBeHidden();
  expect(posted).toEqual([original,both,both,both,quote]);
});

test("the pilot asks for an independent observation when the article only repeats the field note", async ({ page }) => {
  const { createSemanticModelHandler } = await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Feltnotatet dokumenterer kø ved vestinngangen under lørdagsmarkedet.";
  const original="Artikkelens egne observasjoner viser kø ved vestinngangen under lørdagsmarkedet.";
  const repeat="Artikkelen omtaler kø ved vestinngangen under lørdagsmarkedet.";
  const dependent=repeat+" Artikkelen bygger kun på feltnotatet.";
  const insight="To uavhengige observasjoner bekrefter kø ved vestinngangen under lørdagsmarkedet.";
  let quote=original;
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    const candidate={...result,insight,abstraction:"Kildegrunnlaget kan sammenlignes.",
      why_it_matters:"Kontroller køen før neste marked.",uncertainty:"",
      evidence:[note,quote].map(quote=>({quote,role:"supports"}))};
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[candidate]}};
  }}}});
  const posted=[];
  await page.route(provider,async route=>{
    const body=route.request().postDataJSON();
    posted.push(body.source_pair.article);
    let status=200;
    await handler({body},{status(code){status=code;return this;},async json(json){
      await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
    }});
  });
  const submit=async text=>{
    await page.goto(path+"?modell=1");
    await page.getByLabel("Notat",{exact:true}).fill(note);
    const box=page.getByLabel("Artikkel",{exact:true});
    await box.evaluate((field,value)=>{field.value=value;field.dispatchEvent(new Event("input",{bubbles:true}));},text);
    await expect(box).toHaveValue(text);
    await page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  };
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  await submit(original);
  await expect(card).toContainText(insight);

  quote=repeat;
  await submit(dependent);
  await expect(page.getByRole("status")).toContainText("Finn en kilde med en egen observasjon");
  await expect(page.getByRole("status")).not.toContainText(/candidate:|paired_/u);
  await expect(card).toBeHidden();
  expect(posted).toEqual([original,dependent]);
});

test("a subgroup result does not turn into a result for everyone", async ({ page }) => {
  const { createSemanticModelHandler } = await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Skoleprosjektet omfatter elever med og uten spesialundervisning.";
  const restricted="I prosjektet falt fraværet bare blant elever uten spesialundervisning.";
  const broad="Fraværet falt for alle elever i prosjektet.";
  const scoped="Fraværet falt blant elever uten spesialundervisning i prosjektet.";
  let insight=scoped;
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    const candidate={...result,insight,abstraction:"Kildegrunnlaget kan sammenlignes.",
      why_it_matters:"Undersøk den andre gruppen separat.",uncertainty:"",
      evidence:[note,restricted].map(quote=>({quote,role:"supports"}))};
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[candidate]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},async json(json){
      await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
    }});
  });
  const submit=async ()=>{
    await page.goto(path+"?modell=1");
    await page.getByLabel("Notat",{exact:true}).fill(note);
    const box=page.getByLabel("Artikkel",{exact:true});
    await box.evaluate((input,value)=>{input.value=value;input.dispatchEvent(new Event("input",{bubbles:true}));},restricted);
    await page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  };
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  await submit();
  await expect(card).toContainText(scoped);
  insight=broad;
  await submit();
  await expect(page.getByRole("status")).toContainText(/gjelder bare.*gruppe/iu);
  await expect(card).toBeHidden();
});

test("the pilot separates scheduled work from completed work", async ({ page }) => {
  const { createSemanticModelHandler } = await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Havn verksted i Åsbyen registrerte fire ferdige servicejobber i april.";
  const plan="Ved Havn verksted i Åsbyen skal ni servicejobber fullføres i mai.";
  const log=plan+" Driftsloggen viser at Havn verksted i Åsbyen fullførte ni servicejobber i mai.";
  const insight="Havn verksted i Åsbyen fullførte ni servicejobber i mai, som er fem flere enn i april.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    const candidate={...result,insight,abstraction:"Kildegrunnlaget kan sammenlignes.",
      why_it_matters:"Sjekk om nivået holder seg.",uncertainty:"",
      evidence:[note,currentArticle].map(quote=>({quote,role:"supports"}))};
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[candidate]}};
  }}}});
  let currentArticle;
  await page.route(provider,async route=>{
    const body=route.request().postDataJSON();
    currentArticle=body.source_pair.article;
    let status=200;
    await handler({body},{status(code){status=code;return this;},async json(json){
      await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
    }});
  });
  const submit=async article=>{
    await page.goto(path+"?modell=1");
    await page.getByLabel("Notat",{exact:true}).fill(note);
    const box=page.getByLabel("Artikkel",{exact:true});
    await box.evaluate((input,value)=>{input.value=value;input.dispatchEvent(new Event("input",{bubbles:true}));},article);
    await expect(box).toHaveValue(article);
    await page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  };
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  await submit(log);
  await expect(card).toContainText(insight);
  await submit(plan);
  await expect(page.getByRole("status")).toContainText("planlagt, ikke at det ble gjennomført");
  await expect(card).toBeHidden();
});

test("the pilot keeps a survey percentage scoped to respondents", async ({ page }) => {
  const { createSemanticModelHandler } = await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Av 200 bibliotekbrukere svarte 80 på en undersøkelse om søndagsåpent.";
  const article="Av de 80 som svarte, ønsket 48 søndagsåpent bibliotek.";
  const scoped="60 prosent av dem som svarte ønsker søndagsåpent bibliotek.";
  const broad="60 prosent av alle bibliotekbrukere ønsker søndagsåpent bibliotek.";
  let insight=scoped;
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    const candidate={...result,insight,abstraction:"Kildegrunnlaget kan sammenlignes.",
      why_it_matters:"Sjekk om synet er delt utenfor svargruppen.",uncertainty:"",
      evidence:[note,article].map(quote=>({quote,role:"supports"}))};
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[candidate]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},async json(json){
      await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
    }});
  });
  const submit=async ()=>{
    await page.goto(path+"?modell=1");
    await page.getByLabel("Notat",{exact:true}).fill(note);
    const box=page.getByLabel("Artikkel",{exact:true});
    await box.evaluate((input,value)=>{input.value=value;input.dispatchEvent(new Event("input",{bubbles:true}));},article);
    await expect(box).toHaveValue(article);
    await page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  };
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  await submit();
  await expect(card).toContainText(scoped);
  insight=broad;
  await submit();
  await expect(page.getByRole("status")).toContainText("Prosenten gjelder bare dem som svarte.");
  await expect(card).toBeHidden();
});

test("the pilot uses coincident counts and topic to keep a valid respondent result", async ({ page }) => {
  const { createSemanticModelHandler } = await import("../../server/ahaSemanticModelEndpoint.js");
  const note="12 av 48 borettslagsmedlemmer deltok i en spørreundersøkelse om sykkelparkering.";
  const article="Av de 12 som svarte, ønsket 9 et sykkelstativ under tak.";
  const correct="75 prosent av respondentene ønsker et sykkelstativ under tak.";
  let insight=correct;
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    const candidate={...result,insight,abstraction:"Kildegrunnlaget kan sammenlignes.",
      why_it_matters:"Avgrens resultatet til dem som svarte.",uncertainty:"",
      evidence:[note,article].map(quote=>({quote,role:"supports"}))};
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[candidate]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},async json(json){
      await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});
    }});
  });
  const submit=async ()=>{
    await page.goto(path+"?modell=1");
    await page.getByLabel("Notat",{exact:true}).fill(note);
    const box=page.getByLabel("Artikkel",{exact:true});
    await box.evaluate((input,value)=>{input.value=value;input.dispatchEvent(new Event("input",{bubbles:true}));},article);
    await expect(box).toHaveValue(article);
    await page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  };
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  await submit();
  await expect(card).toContainText(correct);
  insight=correct.replace("75","85");
  await submit();
  await expect(page.getByRole("status")).toContainText("Prosenten stemmer ikke med svarene.");
  await expect(card).toBeHidden();
});

test("dated room correction withdraws a stale recommendation and allows the measured shortage", async ({page})=>{
  const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Nabolagsmøtet har 26 deltakere i Sal C 14. mai.";
  const initial="Sal C har 30 seter 14. mai.";
  const correction="Korrigert romplan: Sal C har 22 seter 14. mai.";
  const revised=initial+" "+correction;
  let article=initial;
  let insight="Sal C har 30 seter og nok plass til alle 26 14. mai.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[{...result,insight,
      abstraction:"Sammenlign de to tallene.",why_it_matters:"Sjekk før du velger sal.",uncertainty:"",
      evidence:[note,article===initial ? initial : correction].map(quote=>({quote,role:"supports"}))}]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},
      async json(json){await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});}});
  });
  await page.goto(path+"?modell=1");
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  const click=()=>page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  const articleInput=page.getByLabel("Artikkel",{exact:true});
  await page.getByLabel("Notat",{exact:true}).fill(note);
  await articleInput.evaluate((field,value)=>{
    field.value=value;
    field.dispatchEvent(new Event("input",{bubbles:true}));
  },article);
  await expect(articleInput).toHaveValue(article);
  await click();
  await expect(card).toContainText(insight);
  article=revised;
  await articleInput.evaluate((field,value)=>{
    field.value=value;
    field.dispatchEvent(new Event("input",{bubbles:true}));
  },article);
  await expect(articleInput).toHaveValue(article);
  await click();
  await expect(card).toBeHidden();
  await expect(page.getByRole("status")).toContainText("hvert av de nyeste tallene");
  insight="Det mangler fire seter til de 26 deltakerne i Sal C 14. mai.";
  await click();
  await expect(card).toContainText(insight);
  await expect(card).toContainText("Sal C har 22 seter");
});

test("an attributed work plan needs a completion log for the same work and period", async ({page})=>{
  const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Vaktloggen viser at Sør verksted monterte seks rekkverk i april.";
  const plan="Månedsplanen sier at tolv rekkverk skal monteres i mai ved Sør verksted.";
  const log="Arbeidsloggen bekrefter at tolv rekkverk ble montert i mai ved Sør verksted.";
  let current=plan, cited=plan;
  const insight="Sør verksted monterte tolv rekkverk i mai og doblet apriltallet.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[{...result,insight,
      abstraction:"Plan og faktisk utført arbeid er forskjellige opplysninger.",
      why_it_matters:"Bruk arbeidsloggen for driftsresultatet.",uncertainty:"",
      evidence:[note,cited].map(quote=>({quote,role:"supports"}))}]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},
      async json(json){await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});}});
  });
  await page.goto(path+"?modell=1");
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  const click=()=>page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  const articleInput=page.getByLabel("Artikkel",{exact:true});
  const updateArticle=async()=>{
    await articleInput.evaluate((field,value)=>{
      field.value=value;
      field.dispatchEvent(new Event("input",{bubbles:true}));
    },current);
    await expect(articleInput).toHaveValue(current);
  };
  await page.getByLabel("Notat",{exact:true}).fill(note);
  await updateArticle();
  await click();
  await expect(page.getByRole("status")).toContainText("arbeidet var planlagt");
  await expect(card).toBeHidden();
  current=plan+" "+log; cited=log;
  await updateArticle();
  await click();
  await expect(card).toContainText(insight);
  await expect(card).toContainText(log);
});

test("unknown driver membership asks one booking question, not an unsupported recommendation", async ({page})=>{
  const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Reiselaget består av ni personer.";
  const article="Bilen har ni seter inkludert førersetet, men bestillingen sier ikke om føreren er en av de ni.";
  const clarification="Avklar om føreren er medregnet i reisefølget før bilen reserveres.";
  let insight="Reiselaget på ni får plass i bilen med ni seter.";
  let reason="Reserver bilen nå.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[{...result,insight,
      abstraction:"Sammenlign antall personer med antall seter.",why_it_matters:reason,uncertainty:"",
      evidence:[note,article].map(quote=>({quote,role:"supports"}))}]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},
      async json(json){await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});}});
  });
  await page.goto(path+"?modell=1");
  await page.getByLabel("Notat",{exact:true}).fill(note);
  await page.getByLabel("Artikkel",{exact:true}).fill(article);
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  const click=()=>page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  await click();
  await expect(page.getByRole("status")).toContainText("Sjekk om føreren er medregnet i gruppen");
  await expect(card).toBeHidden();
  insight=clarification; reason="Ellers kan én av de ni mangle sete.";
  await click();
  await expect(card).toContainText(clarification);
  await expect(card).toContainText(note);
  await expect(card).toContainText(article);
});

test("a comparison stops when the second source switches from loans to reservations",async({page})=>{
  const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Nord filial registrerte 32 utlån mandag i uke 20.";
  const matched="Nord filial registrerte 44 utlån tirsdag i uke 20.";
  const switched="Nord filial registrerte 44 bestillinger tirsdag i uke 20.";
  let article=matched;
  const insight="Nord filial hadde tolv flere utlån tirsdag enn mandag i uke 20.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[{...result,insight,
      abstraction:"Sammenlign samme måling begge dager.",why_it_matters:"Kontroller flere ukedager før du endrer bemanningen.",uncertainty:"",
      evidence:[note,article].map(quote=>({quote,role:"supports"}))}]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},
      async json(json){await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});}});
  });
  await page.goto(path+"?modell=1");
  await page.getByLabel("Notat",{exact:true}).fill(note);
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  const articleField=page.getByLabel("Artikkel",{exact:true});
  const submit=async(value)=>{
    article=value;
    await articleField.evaluate((field,value)=>{
      field.value=value;
      field.dispatchEvent(new Event("input",{bubbles:true}));
    },value);
    await page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  };
  await submit(matched);
  await expect(card).toContainText(insight);
  await submit(switched);
  await expect(card).toBeHidden();
  await expect(page.getByRole("status")).toContainText("måler det samme");
});

test("a newsletter only counts as independent when its separate observation is cited",async({page})=>{
  const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Feltnotatet registrerte seks sykler ved sørporten.";
  const retelling="Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.";
  const independent="Nyhetsbrevet registrerte seks sykler ved sørporten i en separat opptelling.";
  let cited=retelling;
  const insight="To uavhengige opptellinger fant seks sykler ved sørporten.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[{...result,insight,
      abstraction:"Sjekk om kildene bygger på samme observasjon.",why_it_matters:"Bruk bare selvstendig telte opplysninger.",uncertainty:"",
      evidence:[note,cited].map(quote=>({quote,role:"supports"}))}]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},
      async json(json){await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});}});
  });
  await page.goto(path+"?modell=1");
  await page.getByLabel("Notat",{exact:true}).fill(note);
  await page.getByLabel("Artikkel",{exact:true}).fill(independent+" "+retelling);
  const click=()=>page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  await click();
  await expect(card).toBeHidden();
  await expect(page.getByRole("status")).toContainText("Finn en kilde med en egen observasjon");
  cited=independent;
  await click();
  await expect(card).toContainText(insight);
  await expect(card).toContainText(independent);
  await expect(card).not.toContainText(retelling);
});

test("a past head count is not the capacity for a later room booking",async({page})=>{
  const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
  const earlier="Glassrommet tok 18 personer i august.";
  const current="Glassrommet har plass til 18 personer i hele september.";
  const register="Møtenotatet oppgir 16 påmeldte i Glassrommet 4. september.";
  let capacity=earlier;
  const insight="Det er akkurat to ledige plasser i Glassrommet 4. september.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[{...result,insight,
      abstraction:"Kapasiteten må gjelde møtedatoen.",why_it_matters:"Kontroller endringer før rommet bestilles.",uncertainty:"",
      evidence:[capacity,register].map(quote=>({quote,role:"supports"}))}]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},
      async json(json){await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});}});
  });
  await page.goto(path+"?modell=1");
  await page.getByLabel("Artikkel",{exact:true}).fill(register);
  const note=page.getByLabel("Notat",{exact:true});
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  const submit=async(value)=>{
    capacity=value;
    await note.evaluate((field,value)=>{
      field.value=value;
      field.dispatchEvent(new Event("input",{bubbles:true}));
    },value);
    await page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  };
  await submit(earlier);
  await expect(card).toBeHidden();
  await expect(page.getByRole("status")).toContainText("Et tidligere deltakertall er ikke en kapasitetsgrense");
  await submit(current);
  await expect(card).toContainText(insight);
  await expect(card).toContainText(current);
});

test("a volunteer percentage stays with the people who actually answered",async({page})=>{
  const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Ved Østbadet ble 15 svar registrert fredag.";
  const article="På Østbadet svarte ni av 15 frivillige at dusjene føltes kalde.";
  const supported="60 prosent av de frivillige som svarte ved Østbadet syntes dusjene var kalde.";
  let insight="60 prosent av alle badegjestene på Østbadet syntes dusjene var kalde.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[{...result,insight,
      abstraction:"Utvalget består av frivillige som svarte.",why_it_matters:"Sjekk dusjtemperaturen før tiltak.",uncertainty:"",
      evidence:[note,article].map(quote=>({quote,role:"supports"}))}]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},
      async json(json){await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});}});
  });
  await page.goto(path+"?modell=1");
  await page.getByLabel("Notat",{exact:true}).fill(note);
  await page.getByLabel("Artikkel",{exact:true}).fill(article);
  const click=()=>page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  await click();
  await expect(card).toBeHidden();
  await expect(page.getByRole("status")).toContainText("Prosenten gjelder bare dem som svarte");
  insight=supported;
  await click();
  await expect(card).toContainText(supported);
});

test("a delivery finding follows the dated door state without inventing an opening",async({page})=>{
  const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
  const note="I uke 23 ble fem av sju pakker levert før klokken ni ved Bekk skole.";
  const closed="I uke 23 var sidedøren til Bekk skole låst fram til klokken ni.";
  const unlocked="I uke 23 var sidedøren til Bekk skole ulåst fra klokken sju.";
  let article=closed;
  let insight="Fem av sju pakker kom før ni i uke 23 selv om sidedøren på Bekk skole var låst fram til klokken ni.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[{...result,insight,
      abstraction:"Bruk klokkeslettet fra begge kildene.",why_it_matters:"Finn ut hvilken dør budene faktisk brukte.",uncertainty:"",
      evidence:[note,article].map(quote=>({quote,role:"supports"}))}]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},
      async json(json){await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});}});
  });
  await page.goto(path+"?modell=1");
  await page.getByLabel("Notat",{exact:true}).fill(note);
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  const articleField=page.getByLabel("Artikkel",{exact:true});
  const submit=async(value)=>{
    article=value;
    await articleField.evaluate((field,value)=>{
      field.value=value;
      field.dispatchEvent(new Event("input",{bubbles:true}));
    },value);
    await page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  };
  await submit(closed);
  await expect(card).toContainText(insight);
  await submit(unlocked);
  await expect(card).toBeHidden();
  await expect(page.getByRole("status")).toContainText("Sjekk om porten faktisk var åpen eller stengt");
  insight="Fem av sju pakker kom før ni i uke 23 selv om sidedøren på Bekk skole først ble åpnet klokken ni.";
  await submit(closed);
  await expect(page.getByRole("status")).toContainText("Sjekk om porten faktisk var åpen eller stengt");
  await expect(card).toBeHidden();
});

test("verified simultaneous changes retain the measured rise but not the causal leap",async({page})=>{
  const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Det daglige salget av billetter økte fra ti til femten.";
  const article="Hallen byttet inngangsskilt samme uke.";
  const supported="Billettsalget økte med fem per dag i uken hallen byttet inngangsskilt.";
  let insight="Det nye inngangsskiltet økte billettsalget med fem per dag.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[{...result,insight,
      abstraction:"Begge endringene ble observert i samme uke.",why_it_matters:"Kontroller andre endringer i samme uke.",uncertainty:"",
      evidence:[note,article].map(quote=>({quote,role:"supports"}))}]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},
      async json(json){await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});}});
  });
  await page.goto(path+"?modell=1");
  await page.getByLabel("Notat",{exact:true}).fill(note);
  await page.getByLabel("Artikkel",{exact:true}).fill(article);
  const click=()=>page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  await click();
  await expect(page.getByRole("status")).toContainText("Ingen innsikt vises");
  await expect(card).toBeHidden();
  insight=supported;
  await click();
  await expect(card).toContainText(supported);
  await expect(card).toContainText(note);
});

test("reading test instructions does not make the second group a tested group",async({page})=>{
  const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Ni av tolv oppgaver ble løst i en prøve med erfarne teknikere.";
  const article="Fire nybegynnere vurderte instruksjonen, men prøvde ikke å løse oppgavene.";
  const grounded="75 prosent av oppgavene ble løst i gruppen med erfarne teknikere. Nybegynnerne vurderte bare instruksjonen.";
  let insight="75 prosent av oppgavene ble løst også av nybegynnere.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[{...result,insight,
      abstraction:"Skille mellom lesing og testing.",why_it_matters:"La begge gruppene gjøre samme prøve før de sammenlignes.",uncertainty:"",
      evidence:[note,article].map(quote=>({quote,role:"supports"}))}]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},
      async json(json){await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});}});
  });
  await page.goto(path+"?modell=1");
  await page.getByLabel("Notat",{exact:true}).fill(note);
  await page.getByLabel("Artikkel",{exact:true}).fill(article);
  const click=()=>page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  await click();
  await expect(card).toBeHidden();
  await expect(page.getByRole("status")).toContainText("Bare én gruppe gjennomførte selve testen");
  insight=grounded;
  await click();
  await expect(card).toContainText(grounded);
});

test("document deferral keeps planned sending separate from actual receipt",async({page})=>{
  const {createSemanticModelHandler}=await import("../../server/ahaSemanticModelEndpoint.js");
  const note="Notatet sier at møtet ble utsatt fordi budsjettvedlegget ikke var ferdig.";
  const article="Møtereferatet oppgir at budsjettvedlegget skulle ettersendes i uke 17.";
  const insight="Utsettelsen gjaldt et vedlegg som ifølge møtereferatet skulle komme i uke 17.";
  let reason="Budsjettvedlegget ble mottatt i uke 17.";
  const handler=createSemanticModelHandler({hasOpenAIKey:true,model:"fixture",openai:{responses:{async create(){
    return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates:[{...result,insight,
      abstraction:"Skillet mellom plan og levering.",why_it_matters:reason,uncertainty:"",
      evidence:[note,article].map(quote=>({quote,role:"supports"}))}]}};
  }}}});
  await page.route(provider,async route=>{
    let status=200;
    await handler({body:route.request().postDataJSON()},{status(code){status=code;return this;},
      async json(json){await route.fulfill({status,json,headers:{"access-control-allow-origin":"*"}});}});
  });
  await page.goto(path+"?modell=1");
  await page.getByLabel("Notat",{exact:true}).fill(note);
  await page.getByLabel("Artikkel",{exact:true}).fill(article);
  const click=()=>page.getByRole("button",{name:"Send begge og finn innsikt"}).click();
  const card=page.getByRole("region",{name:"Én mulig innsikt"});
  await click();
  await expect(card).toBeHidden();
  await expect(page.getByRole("status")).toContainText("En varslet frist er ikke en bekreftelse");
  reason="Sjekk om dokumentet faktisk ble mottatt.";
  await click();
  await expect(card).toContainText(insight);
  await expect(card).toContainText(note);
});
