const {test,expect}=require("@playwright/test");
test("Sjangerbibliotek V2 is reachable from the history library and searches all 23 forms",async({page})=>{
  await page.goto("/akademi/skrivekunst/aha.html#doc/fag/historieskriving/fagbibliotek.md");
  const history=page.locator("#aha-genre-resources");
  await expect(history).toBeVisible();
  await expect(history.locator("a")).toHaveAttribute("href","sjangerbibliotek.html#sjangerhistorie");
  await history.locator("a").click();
  await expect(page).toHaveURL(/sjangerbibliotek\.html#sjangerhistorie$/);
  await expect(page.locator(".genre:visible")).toHaveCount(23);
  await expect(page.locator("#treff")).toHaveText("23 av 23 oppføringer");
  await page.locator("#sjangersok").fill("Frankfurterskolen");
  await expect(page.locator("#systemkritikk")).toBeVisible();
  await expect(page.locator("#kunstessay")).toBeHidden();
  await page.evaluate(()=>{location.hash="#kunstessay";});
  await expect(page.locator("#kunstessay")).toBeVisible();
  await expect(page.locator("#treff")).toHaveText("23 av 23 oppføringer");
  await page.locator("#sjangersok").fill("xyz123ingenresultat");
  await expect(page.locator("#treff")).toHaveText("0 av 23 oppføringer");
  await page.locator("#nullstill").click();
  await expect(page.locator(".genre:visible")).toHaveCount(23);
  await expect(page.locator("#sjangerhistorie a[href='#forklarende-nyhetsartikkel']")).toHaveCount(1);
});

test("V3 family and hybrid navigation reveals the linked form even after search",async({page})=>{
  await page.goto("/akademi/skrivekunst/sjangerbibliotek.html#sjangerfamilier");
  await expect(page.locator(".genre-family")).toHaveCount(6);
  await expect(page.locator(".genre-hybrid")).toHaveCount(7);
  await page.locator("#sjangersok").fill("xyz123ingenresultat");
  await expect(page.locator("#treff")).toHaveText("0 av 23 oppføringer");
  await page.locator("#familie-observasjon-mote a[href='#reportasje']").click();
  await expect(page.locator("#reportasje")).toBeVisible();
  await expect(page.locator("#treff")).toHaveText("23 av 23 oppføringer");
  await page.locator("#reportasje a[href='#oversikt']").click();
  await page.locator("#oversikt a[href='#blandingsformer']").click();
  await expect(page.locator("#blandingsformer")).toBeVisible();
  await page.locator(".genre-hybrid[data-primary='essay'] a[href='#historisk-parallell']").click();
  await expect(page.locator("#historisk-parallell")).toBeVisible();
});

test("V4 devices link to genres and historical-method exercise on the history route",async({page})=>{
  await page.goto("/akademi/skrivekunst/sjangerbibliotek.html#sjangerhistorie");
  await page.locator("#sjangerhistorie a[href='virkemiddelbibliotek.html#historisk-metode']").click();
  await expect(page).toHaveURL(/virkemiddelbibliotek\.html#historisk-metode$/);
  await expect(page.locator("#historisk-metode")).toBeVisible();
  await expect(page.locator(".device")).toHaveCount(18);
  await page.locator("#grep-scene a[href='sjangerbibliotek.html#reportasje']").click();
  await expect(page).toHaveURL(/sjangerbibliotek\.html#reportasje$/);
  await expect(page.locator("#reportasje")).toBeVisible();
});

test("V5 composition models connect history, genres and devices",async({page})=>{
 await page.goto("/akademi/skrivekunst/sjangerbibliotek.html#sjangerhistorie");
 await page.locator("#sjangerhistorie a[href='komposisjonsbibliotek.html#historisk-komposisjon']").click();
 await expect(page).toHaveURL(/komposisjonsbibliotek\.html#historisk-komposisjon$/);
 await expect(page.locator("#historisk-komposisjon")).toBeVisible();
 await expect(page.locator(".composition")).toHaveCount(13);
 await page.locator("#modell-reportasje a[href='virkemiddelbibliotek.html#grep-scene']").click();
 await expect(page).toHaveURL(/virkemiddelbibliotek\.html#grep-scene$/);
 await page.locator("#grep-scene a[href='sjangerbibliotek.html#reportasje']").click();
 await expect(page.locator("#reportasje")).toBeVisible();
});

test("V6 journalistlinje links to the form crosswalk and back to its existing planner",async({page})=>{
 await page.goto("/journalistlinje.html");
 await page.locator("nav a[href='akademi/skrivekunst/redaksjonelt-formvalg.html']").click();
 await expect(page).toHaveURL(/redaksjonelt-formvalg\.html$/);
 await expect(page.locator(".form-map")).toHaveCount(12);
 await page.locator(".form-map[data-journalist-genre='Reportasje'] a[href='sjangerbibliotek.html#reportasje']").click();
 await expect(page.locator("#reportasje")).toBeVisible();
 await page.locator("#oversikt a[href='redaksjonelt-formvalg.html']").click();
 await page.locator("#oversikt a[href='../../journalistlinje.html#sakstre']").click();
 await expect(page).toHaveURL(/journalistlinje\.html#sakstre$/);
 await expect(page.locator("#plan-genre")).toBeVisible();
});

test("V7 historical guide and composition are reachable from history",async({page})=>{
 await page.goto("/akademi/skrivekunst/sjangerbibliotek.html#sjangerhistorie");
 await page.locator("#sjangerhistorie a[href='#historisk-guide']").click();
 await expect(page.locator("#historisk-guide")).toBeVisible();
 await page.locator("#historisk-guide a[href='komposisjonsbibliotek.html#modell-historisk-guide']").click();
 await expect(page.locator("#modell-historisk-guide")).toBeVisible();
 await page.locator("#modell-historisk-guide a[href='sjangerbibliotek.html#historisk-guide']").click();
 await expect(page.locator("#historisk-guide")).toBeVisible();
});

test("V8 historical text readings connect the history route and the genre cards",async({page})=>{
 await page.goto("/akademi/skrivekunst/sjangerbibliotek.html#sjangerhistorie");
 await page.locator("#sjangerhistorie a[href='#historiske-tekstanalyser']").click();
 await expect(page.locator(".historical-reading")).toHaveCount(9);
 await page.locator("#historiske-tekstanalyser a[href='#analyse-holberg-343']").click();
 await expect(page.locator("#analyse-holberg-343")).toBeVisible();
 await page.locator("#analyse-holberg-343 a[href='#forklarende-nyhetsartikkel']").click();
 await expect(page.locator("#forklarende-nyhetsartikkel")).toBeVisible();
});

test("V9 Vinje reading links to reportorial composition",async({page})=>{
 await page.goto("/akademi/skrivekunst/sjangerbibliotek.html#historiske-tekstanalyser");
 await page.locator("#historiske-tekstanalyser a[href='#analyse-vinje-ferdaminni-1']").click();
 await expect(page.locator("#analyse-vinje-ferdaminni-1")).toBeVisible();
 await page.locator("#analyse-vinje-ferdaminni-1 a[href='komposisjonsbibliotek.html#modell-reportasje']").click();
 await expect(page.locator("#modell-reportasje")).toBeVisible();
});

test("V10 Brandes reading links to diagnostic genre",async({page})=>{
 await page.goto("/akademi/skrivekunst/sjangerbibliotek.html#historiske-tekstanalyser");
 await page.locator("#historiske-tekstanalyser a[href='#analyse-brandes-hovedstromninger']").click();
 await expect(page.locator("#analyse-brandes-hovedstromninger")).toBeVisible();
 await page.locator("#analyse-brandes-hovedstromninger a[href='#samtidsdiagnose']").click();
 await expect(page.locator("#samtidsdiagnose")).toBeVisible();
});
