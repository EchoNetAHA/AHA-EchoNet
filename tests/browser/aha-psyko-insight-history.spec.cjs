const {test,expect}=require("@playwright/test");
test("Psyko lineage follows real insight links, hides withdrawn records and never writes history",async({page})=>{
  const outside=[];
  await page.route("**/*",route=>{
    const url=new URL(route.request().url());
    if(url.origin!=="http://127.0.0.1:4177"){outside.push(route.request().method()+" "+url.origin);return route.abort();}
    return route.continue();
  });
  await page.addInitScript(()=>{
    if(sessionStorage.getItem("psyko-history-fixture"))return;
    sessionStorage.setItem("psyko-history-fixture","1");
    const node=(id,title,summary,day,parents)=>({id,title,summary,created_at:"2026-12-"+day+"T12:00:00Z",status:"draft",claim_kind:"personal_reflection",source_app:"aha_psychology_room",local_only:true,published_external:false,echonet_shared:false,sync_enabled:false,meta:{manual_promotion:true,...(parents?{user_dialectic:{schema:"psyko_user_dialectic_v1",relation:"qualifies",parent_ids:parents}}:{})}});
    const a=node("history-a","Forventning i en ny situasjon","Jeg antok først at forventninger alene forklarte hvordan en ny situasjon ble oppfattet.","01");
    const b=node("history-b","Kontekst for forståelsen","Ny informasjon om kontekst kan gi en alternativ forståelse av samme situasjon.","02");
    const c=node("history-c","En mer avgrenset forståelse","Jeg vil skille mellom hva jeg forventet og det jeg faktisk observerte i situasjonen.","03",["history-a","history-b"]);
    const d=node("history-d","Videre undersøkelse","Flere observasjoner over tid kan bidra til å undersøke om forklaringen holder.","04",["history-c","history-b"]);
    localStorage.setItem("aha_insight_chamber_v1",JSON.stringify({insights:[a,b,c,d]}));
    localStorage.setItem("aha_psychology_private_reflections_v1",JSON.stringify([{id:"private",text:"PRIVAT TESTTEKST SOM IKKE ER DELT",created_at:"2026-12-05T12:00:00Z"}]));
  });
  await page.goto("/insights.html");
  const card=page.locator("#insight-history-c");
  await expect(card).toBeVisible();
  const keys=["aha_insight_chamber_v1","aha_psychology_private_reflections_v1"];
  const snapshot=await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys);
  await card.getByRole("link",{name:"Følg utviklingshistorien"}).click();
  await expect(page).toHaveURL(/psykologi\.html#insight-history=history-c$/);
  const root=page.locator("#aha-psych-history-root"),history=page.locator("#aha-psych-history-results");
  await expect(root).toHaveValue("history-c");
  await expect(root).toBeFocused();
  await expect(history.locator("article")).toHaveCount(4);
  await expect(history.locator(".is-selected")).toContainText("En mer avgrenset forståelse");
  await expect(history).not.toContainText("PRIVAT TESTTEKST");
  await expect(page.locator("#aha-psych-history-status")).toContainText("4 selvvalgte forbindelser");
  await expect(history.locator("article").first()).toContainText("2026-12-01");
  await history.locator(".is-selected").getByRole("button",{name:"Forventning i en ny situasjon · Avgrenser"}).click();
  await expect(root).toHaveValue("history-a");
  await root.selectOption("history-c");
  await expect(history.locator("article")).toHaveCount(4);
  expect(await page.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),keys)).toEqual(snapshot);
  // Same-page synthetic archive mutation represents a withdrawal from another tab.
  await page.evaluate(()=>{
    const k="aha_insight_chamber_v1",data=JSON.parse(localStorage.getItem(k));
    data.insights.find(x=>x.id==="history-a").status="archived";
    localStorage.setItem(k,JSON.stringify(data));window.dispatchEvent(new StorageEvent("storage",{key:k}));
  });
  await expect(history.locator("article")).toHaveCount(3);
  await expect(history).not.toContainText("Forventning i en ny situasjon");
  await expect(page.locator("#aha-psych-history-status")).toContainText("1 utilgjengelige referanser");
  await expect(root.locator('option[value="history-a"]')).toHaveCount(0);
  await expect(history.locator(".is-selected").getByRole("link",{name:"Åpne i Innsikter"})).toHaveAttribute("href","insights.html#insight-history-c");
  expect(await page.evaluate(k=>localStorage.getItem(k),keys[1])).toEqual(snapshot[1]);
  expect(outside.filter(x=>x.startsWith("POST "))).toEqual([]);
});


test("Psyko dialogue handoff previews explicit selection without sending",async({page})=>{
  const posts=[];
  await page.route("**/*",route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()==="POST"){posts.push(url.pathname);return route.abort();}
    return url.origin==="http://127.0.0.1:4177"?route.continue():route.abort();
  });
  await page.addInitScript(()=>{
    if(sessionStorage.getItem("psyko-dialogue-fixture"))return;
    sessionStorage.setItem("psyko-dialogue-fixture","1");
    const node=(id,summary,parents)=>({id,title:summary,summary,status:"draft",claim_kind:"personal_reflection",source_app:"aha_psychology_room",local_only:true,created_at:"2026-12-01T00:00:00Z",meta:{manual_promotion:true,...(parents?{user_dialectic:{schema:"psyko_user_dialectic_v1",relation:"qualifies",parent_ids:parents}}:{})}});
    localStorage.setItem("aha_insight_chamber_v1",JSON.stringify({insights:[node("a","Fiktiv tidligere forståelse"),node("b","Fiktivt annet perspektiv"),node("c","Fiktiv ny syntese",["a","b"])]}));
    localStorage.setItem("aha_psychology_private_reflections_v1",JSON.stringify([{id:"private",text:"HELT PRIVAT TESTTEKST",created_at:"2026-12-01T00:00:00Z"}]));
  });
  await page.goto("/psykologi.html#insight-history=c");
  const selection=page.locator("#aha-psych-history-results");
  await selection.locator('input[value="a"]').check();
  await selection.locator('input[value="c"]').check();
  await expect(page.locator("#aha-psych-history-chat-count")).toHaveText("2 av 3 innsikter valgt");
  await page.locator("#aha-psych-history-chat").click();
  await expect(page.locator("#psyko-chat-draft")).toBeVisible();
  await expect(page).toHaveURL(/psyko-samtale\.html$/);
  await expect(page.locator("#psyko-chat-preview-text")).toBeHidden();
  await expect(page.locator("#msg")).toHaveCount(0);
  await page.locator("#psyko-chat-preview").click();
  const preview=page.locator("#psyko-chat-preview-message");
  await expect(preview).toHaveValue(/Fiktiv tidligere forståelse/);
  await expect(preview).toHaveValue(/Fiktiv ny syntese/);
  expect(await preview.inputValue()).not.toContain("Fiktivt annet perspektiv");
  expect(await preview.inputValue()).not.toContain("HELT PRIVAT TESTTEKST");
  await expect(page.locator("#psyko-chat-insert")).toBeDisabled();
  await page.locator("#psyko-chat-purpose").selectOption("evidence");
  await expect(preview).toHaveValue(/Hvilke opplysninger mangler/);
  await page.locator("#psyko-chat-consent").check();
  const expected=await preview.inputValue();
  await page.evaluate(()=>{Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:async text=>{window.__copiedForTest=text;}}});});
  await page.locator("#psyko-chat-insert").click();
  await expect(page.locator("#psyko-chat-status")).toContainText("kopiert til utklippstavlen");
  expect(await page.evaluate(()=>window.__copiedForTest)).toBe(expected);
  await expect(page.locator("#psyko-chat-preview-text")).toBeHidden();
  expect(posts).toEqual([]);
});
