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
