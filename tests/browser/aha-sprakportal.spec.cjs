const { test, expect } = require("@playwright/test");

test("Bibliotek: felles språkflate beholder aktive moduler og viser atlasets status", async ({ page }) => {
  await page.goto("/search.html");
  const language = page.getByRole("region", { name: "Språk", exact: true });
  await expect(language).toBeVisible();
  await expect(language.getByRole("link", { name: "Språkbiblioteket", exact: true })).toHaveAttribute("href", "sprakbibliotek.html");
  await expect(language.getByRole("link", { name: "Klisjébiblioteket", exact: true })).toHaveAttribute("href", "klisjebibliotek.html");
  const atlas = language.locator("#language-atlas-status");
  await expect(atlas.getByRole("heading", { name: "Dikotomiatlaset" })).toBeVisible();
  await expect(atlas).toContainText("ikke tilgjengelig i AHA ennå");
  await expect(atlas.getByRole("link")).toHaveCount(0);
  await expect(page.locator("#search-refresh")).toBeVisible();
  await language.getByRole("link", { name: "Språkbiblioteket", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Språkbiblioteket", exact: true })).toBeVisible();
  await page.goto("/search.html#sprak");
  await language.getByRole("link", { name: "Klisjébiblioteket", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Klisjébiblioteket", exact: true })).toBeVisible();
});

test("Skrivekunstakademiet: fagbiblioteker og undervisning samlet under AHA", async ({ page }) => {
  await page.goto("/search.html");
  await page.getByRole("link", {name:"Skrivekunstakademiet",exact:true}).click();
  await expect(page.getByRole("heading", {name:"Skrivekunstakademiet",exact:true})).toBeVisible();
  const library=page.getByRole("region",{name:"Fagbiblioteker",exact:true});
  await expect(library.getByRole("link",{name:"Åpne Språkbiblioteket"})).toHaveAttribute("href","sprakbibliotek.html");
  await expect(library.getByRole("link",{name:"Åpne Klisjébiblioteket"})).toHaveAttribute("href","klisjebibliotek.html");
  await expect(library.getByRole("heading",{name:"Dikotomiatlaset"})).toBeVisible();
  await expect(page.getByRole("region",{name:"Undervisning og verksteder"})).toContainText("Fagstoff under overføring");
});
