const {test,expect}=require("@playwright/test");
test("Klisjétidslinjen V34: originaltekst og datokontroll er synlige",async({page})=>{
 await page.goto("/klisjeverksted.html#tidslinje");await expect(page.locator("#timeline-status")).toContainText("1000 historiske punkter");
 await page.locator("#timeline-query").fill("Smi mens jernet er varmt");const text=page.locator("#timeline-results article").filter({hasText:"time-251"});await expect(text).toBeVisible();await text.getByText("Tekststed etterkontrollert",{exact:false}).click();await expect(text).toContainText("Gammeldansk");await expect(text.getByRole("link",{name:"Kontrollert tekststed"})).toHaveAttribute("href",/^https:\/\/tekstnet\.dk\//);
 await page.locator("#timeline-query").fill("Med et tastetrykk");const date=page.locator("#timeline-results article").filter({hasText:"time-944"});await expect(date).toBeVisible();await date.getByText("Dokumentdato etterkontrollert",{exact:false}).click();await expect(date).toContainText("Tidligere datering:");await expect(date.getByRole("link",{name:"Kilde til dokumentdato"})).toBeVisible();
});
