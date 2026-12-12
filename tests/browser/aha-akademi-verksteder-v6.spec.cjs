const {test,expect}=require("@playwright/test");
test("Akademiet V6: språkverksted, lokal progresjon og adskilt arkiv",async({page})=>{
 await page.setViewportSize({width:834,height:1194});await page.goto("/skrivekunstakademiet.html");await page.getByRole("link",{name:"Åpne språkverkstedene",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Språkverksteder",exact:true})).toBeVisible();await expect(page.locator("body")).toHaveCSS("color-scheme","dark");await expect(page.locator("#workshop-done")).toBeDisabled();
 for(const k of ["original","analysis","counter","revision"])await page.locator("#workshop-"+k).fill("Prøve "+k);
 await page.locator("#workshop-score-0").selectOption("2");await page.locator("#workshop-done").check();await expect(page.locator("#workshop-progress")).toContainText("1 av 6");await expect(page.locator("#workshop-progress-bar")).toHaveJSProperty("value",1);
 await page.locator("#workshop-choice").selectOption("dybde");await expect(page.locator("#workshop-original")).toHaveValue("");await page.reload();await expect(page.locator("#workshop-original")).toHaveValue("Prøve original");await expect(page.locator("#workshop-score")).toContainText("2 / 10");
 await page.locator("#workshop-revision").fill("Endret etter gjennomføring");await expect(page.locator("#workshop-done")).not.toBeChecked();await page.locator("#workshop-counter").fill("");await expect(page.locator("#workshop-progress")).toContainText("0 av 6");await expect(page.locator("#workshop-done")).toBeDisabled();
 await expect(page.getByRole("region",{name:"Redaksjonelt arbeidsarkiv"})).toContainText("ikke godkjent undervisning");for(const width of [834,390]){await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+2)}
 await page.getByRole("link",{name:"Les opprinnelig fagmodul og analysemetode"}).click();await expect(page.locator("#app")).toContainText("språkets skjulte tankemønstre");
});
