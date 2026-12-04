const {test,expect}=require("@playwright/test");
test("Klisjébibliotek: navigasjon, søk, relasjoner og lokal fraseanalyse",async({page})=>{
  await page.goto("/search.html");
  await page.locator('a[href="klisjebibliotek.html"]').click();
  await expect(page.locator("#kl-status")).toContainText(/\d+ uttrykk/);
  await expect(page.locator("#kl-results button")).toHaveCount(12);
  await page.locator("#kl-next").click();
  await expect(page.locator("#kl-page")).toContainText("Side 2");
  await page.locator("#kl-query").fill("Hastverk er lastverk");
  await page.locator("#kl-results").getByRole("button",{name:"Hastverk er lastverk",exact:true}).click();
  await expect(page.locator("#kl-detail")).toContainText("Kritisk analyse");
  await page.locator("#kl-detail").getByRole("button",{name:"Smi mens jernet er varmt",exact:true}).click();
  await expect(page.locator("#kl-detail h2")).toHaveText("Smi mens jernet er varmt");
  await page.locator("#kl-query").fill("Skape synergier");
  await page.locator("#kl-category").selectOption("arbeidsliv");
  await page.locator("#kl-results").getByRole("button",{name:"Skape synergier",exact:true}).click();
  await expect(page.locator("#kl-detail")).toContainText("Presisjonsprøven");
  await page.locator("#kl-query").fill("xyzingenresultaterzz");
  await expect(page.locator("#kl-count")).toHaveText("0 treff");
  await page.locator("#kl-tab-catcher").click();
  const marker="PRIVAT_TEST_KLISJE_9621";
  const outbound=[];
  page.on("request",req=>{if(req.url().includes(marker)||(req.postData()||"").includes(marker))outbound.push(req.url());});
  await page.locator("#kl-text").fill(marker+" Ingen røyk uten ild. <img src=x onerror=alert(1)>");
  await page.locator("#kl-analyze").click();
  await expect(page.locator("#kl-matches").getByRole("button",{name:"Ingen røyk uten ild",exact:true})).toBeVisible();
  await expect(page.locator("#kl-matches img")).toHaveCount(0);
  await page.locator("#kl-matches").getByRole("button",{name:"Ingen røyk uten ild",exact:true}).click();
  await expect(page.locator("#kl-detail h2")).toHaveText("Ingen røyk uten ild");
  await page.locator("#kl-tab-catcher").click();
  await page.locator("#kl-text").fill("Ny tekst");
  await expect(page.locator("#kl-matches article")).toHaveCount(0);
  await page.locator("#kl-clear").click();
  await expect(page.locator("#kl-text")).toHaveValue("");
  const persisted=await page.evaluate(m=>[localStorage,sessionStorage].some(store=>Object.keys(store).some(k=>String(store.getItem(k)).includes(m))),marker);
  expect(persisted).toBe(false);
  expect(outbound).toEqual([]);
});
test("Klisjébibliotek: synlig feil ved manglende register",async({page})=>{
  await page.route("**/knowledge/klisjebibliotek/nb.json",route=>route.abort());
  await page.goto("/klisjebibliotek.html");
  await expect(page.locator("#kl-status")).toContainText("kunne ikke lastes");
  await page.locator("#kl-tab-catcher").click();
  await expect(page.locator("#kl-analyze")).toBeDisabled();
});

test("Klisjébibliotek: kilder har riktig status og er lesbare",async({page})=>{
  await page.route("**/knowledge/klisjebibliotek/nb.json",async route=>{
    const response=await route.fetch();
    const record=await response.json();
    record.entries.find(e=>e.id==="kl-00079").sources.push({
      title:"Ubekreftet testkilde",url:"urn:test:pending",verification:"pending"
    });
    await route.fulfill({response,json:record});
  });
  await page.goto("/klisjebibliotek.html");
  await expect(page.locator("#kl-status")).toContainText(/\d+ uttrykk/);
  await page.locator("#kl-query").fill("vi er alle i samme båt");
  await page.locator("#kl-results").getByRole("button",{name:"Vi er alle i samme båt",exact:true}).click();
  const detail=page.locator("#kl-detail");
  await expect(detail).toContainText("utkast");
  await expect(detail.getByRole("link",{name:"Bokmålsordboka – i samme båt"})).toHaveAttribute("href","https://ordbokene.no/bm/101302");
  await expect(detail.getByRole("listitem").filter({hasText:"Kilde kontrollert"})).toHaveCount(4);
  await expect(detail.getByRole("listitem").filter({hasText:"Brukseksempel"})).toHaveCount(2);
  await expect(detail.getByRole("listitem").filter({hasText:"Ubekreftet testkilde"})).toContainText("Må etterkontrolleres");
  await expect(detail.getByRole("link",{name:"Ubekreftet testkilde"})).toHaveCount(0);
});
