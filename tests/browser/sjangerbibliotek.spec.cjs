const {test,expect}=require("@playwright/test");
test("Sjangerbibliotek V2 is reachable from the history library and searches all 22 forms",async({page})=>{
  await page.goto("/akademi/skrivekunst/aha.html#doc/fag/historieskriving/fagbibliotek.md");
  const history=page.locator("#aha-genre-resources");
  await expect(history).toBeVisible();
  await expect(history.locator("a")).toHaveAttribute("href","sjangerbibliotek.html#sjangerhistorie");
  await history.locator("a").click();
  await expect(page).toHaveURL(/sjangerbibliotek\.html#sjangerhistorie$/);
  await expect(page.locator(".genre:visible")).toHaveCount(22);
  await expect(page.locator("#treff")).toHaveText("22 av 22 oppføringer");
  await page.locator("#sjangersok").fill("Frankfurterskolen");
  await expect(page.locator("#systemkritikk")).toBeVisible();
  await expect(page.locator("#kunstessay")).toBeHidden();
  await page.evaluate(()=>{location.hash="#kunstessay";});
  await expect(page.locator("#kunstessay")).toBeVisible();
  await expect(page.locator("#treff")).toHaveText("22 av 22 oppføringer");
  await page.locator("#sjangersok").fill("xyz123ingenresultat");
  await expect(page.locator("#treff")).toHaveText("0 av 22 oppføringer");
  await page.locator("#nullstill").click();
  await expect(page.locator(".genre:visible")).toHaveCount(22);
  await expect(page.locator("#sjangerhistorie a[href='#forklarende-nyhetsartikkel']")).toHaveCount(1);
});

test("V3 family and hybrid navigation reveals the linked form even after search",async({page})=>{
  await page.goto("/akademi/skrivekunst/sjangerbibliotek.html#sjangerfamilier");
  await expect(page.locator(".genre-family")).toHaveCount(6);
  await expect(page.locator(".genre-hybrid")).toHaveCount(7);
  await page.locator("#sjangersok").fill("xyz123ingenresultat");
  await expect(page.locator("#treff")).toHaveText("0 av 22 oppføringer");
  await page.locator("#familie-observasjon-mote a[href='#reportasje']").click();
  await expect(page.locator("#reportasje")).toBeVisible();
  await expect(page.locator("#treff")).toHaveText("22 av 22 oppføringer");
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
