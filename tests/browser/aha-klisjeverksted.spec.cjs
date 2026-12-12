const {test,expect}=require("@playwright/test");
test("Klisjeverkstedet: direkte register, kontekstbekreftelse og tidslinje",async({page})=>{
 await page.goto("/skrivekunstakademiet.html");
 await page.getByRole("link",{name:"Åpne Klisjemeteret"}).click();
 await expect(page.locator("#meter-run")).toBeEnabled();
 await page.locator("#meter-text").fill("Tiden leger alle sår.");
 await page.locator("#meter-run").click();
 await expect(page.locator("#meter-results")).toContainText("Tiden leger alle sår");
 await page.locator("#meter-results input").first().check();
 await expect(page.locator("#meter-confirmed")).toContainText("1 bekreftet");
 await page.locator("#meter-clear").click();await expect(page.locator("#meter-text")).toHaveValue("");
 await expect(page.locator("#timeline-status")).toContainText("1000 historiske punkter");
 await expect(page.locator("#journey-status")).toContainText("187 betydningsvandringer");
 await page.locator("#timeline-next").click();await expect(page.locator("#timeline-page")).toHaveText("2 av 50");
 await page.locator("#timeline-query").fill("zzzz_no_such_phrase_zzzz");await expect(page.locator("#timeline-results")).toContainText("Ingen treff");
});
