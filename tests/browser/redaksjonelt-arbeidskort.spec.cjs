const {test,expect}=require("@playwright/test");
test("redaksjonelt arbeidskort can plan, reject duplicate genres and invalidate stale text",async({page})=>{
 await page.goto("/akademi/skrivekunst/redaksjonelt-formvalg.html#arbeidskort");
 await expect(page.locator("#sjanger-arbeidskort")).toBeVisible();
 for(const key of ["tema","sporsmal","kilder","motprove","behovA","behovB"])await page.locator("#kort-"+key).fill("Test "+key);
 await page.locator("#kort-sjangerA").selectOption("reportasje");await page.locator("#kort-sjangerB").selectOption("reportasje");
 await page.locator("#kort-modellA").selectOption("modell-reportasje");await page.locator("#kort-modellB").selectOption("modell-historisk-guide");
 await page.getByRole("button",{name:"Lag arbeidskort"}).click();await expect(page.locator("#kort-status")).toContainText("forskjellige sjangre");
 await page.locator("#kort-sjangerB").selectOption("historisk-guide");await page.getByRole("button",{name:"Lag arbeidskort"}).click();
 await expect(page.locator("#kort-resultat")).toHaveValue(/historisk-guide/);
 await page.locator("#kort-marker").click();await expect(page.locator("#kort-status")).toContainText("markert");
 await page.locator("#kort-sporsmal").fill("Endret spørsmål");await expect(page.locator("#kort-resultat")).toHaveValue("");await expect(page.locator("#kort-marker")).toBeDisabled();
});
