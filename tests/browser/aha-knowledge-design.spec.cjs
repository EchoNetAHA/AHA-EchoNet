const { test, expect } = require("@playwright/test");

const sections = [
  ["search", "Bibliotek"],
  ["notes", "Notater"],
  ["insights", "Innsikter"],
  ["profile", "Mitt AHA"]
];

test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) => new URL(route.request().url()).origin === "http://127.0.0.1:4177" ? route.continue() : route.abort());
});

for (const width of [360, 834, 1194]) {
  test(`shared knowledge surfaces fit and keep their main controls at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1194 ? 834 : 1194 });
    let baseline;
    for (const [path, name] of sections) {
      await page.goto(`/${path}.html`);
      const header = page.locator("header[data-aha-global-nav]");
      await expect(header).toBeVisible();
      const title = page.getByRole("heading", { level: 1, name, exact: true });
      await expect(title).toBeVisible();
      const style = await title.evaluate((el) => {
        const css = getComputedStyle(el);
        return { x: el.getBoundingClientRect().x, size: css.fontSize, weight: css.fontWeight, color: css.color };
      });
      if (!baseline) baseline = style;
      else expect(style).toEqual(baseline);
      expect((await title.boundingBox()).y).toBeGreaterThanOrEqual((await header.boundingBox()).height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
      if (path !== "profile") {
        const tabs = page.getByRole("navigation", { name: "Kunnskapsarbeid" });
        await expect(tabs.getByRole("link", { name, exact: true })).toHaveAttribute("aria-current", "page");
        expect((await tabs.getByRole("link", { name, exact: true }).boundingBox()).height).toBeGreaterThanOrEqual(44);
      } else {
        await expect(page.getByRole("button", { name: "Kontroller privat datatilgang" })).toBeVisible();
        await expect(page.getByRole("heading", { name: "Lokal oversikt" })).toBeVisible();
      }
      if (path === "notes") {
        const a = await page.getByRole("heading", { name: "Nytt notat" }).boundingBox();
        const b = await page.getByRole("heading", { name: "Lagrede notater" }).boundingBox();
        if (width >= 760) {
          expect(b.x).toBeGreaterThan(a.x);
          expect(Math.abs(a.y - b.y)).toBeLessThan(24);
        } else {
          expect(b.y).toBeGreaterThan(a.y + 100);
        }
      }
    }
  });
}

test("write a local note, reload it, and find it directly below the library search", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/notes.html");
  await page.getByRole("textbox", { name: "Tittel" }).fill("Fjordblikk");
  await page.getByRole("textbox", { name: "Notattekst" }).fill("Observerte lyset mellom fjellene.");
  await page.getByRole("button", { name: "Lagre notat" }).click();
  await expect(page.locator("#notes-list").getByRole("heading", { name: "Fjordblikk" })).toBeVisible();
  await page.reload();
  await expect(page.locator("#notes-list").getByRole("heading", { name: "Fjordblikk" })).toBeVisible();

  const tabs = page.getByRole("navigation", { name: "Kunnskapsarbeid" });
  await tabs.getByRole("link", { name: "Bibliotek" }).click();
  const query = page.getByRole("searchbox", { name: "Hva leter du etter?" });
  await query.fill("Fjordblikk");
  const results = page.getByRole("region", { name: "Søkeresultater" });
  await expect(results.getByRole("heading", { name: "Fjordblikk" })).toBeVisible();
  expect((await results.boundingBox()).y).toBeGreaterThan((await query.boundingBox()).y);
  expect((await results.boundingBox()).y).toBeLessThan((await page.getByRole("heading", { name: "Bla i det du allerede har i AHA" }).boundingBox()).y);
  await tabs.getByRole("link", { name: "Innsikter" }).click();
  await expect(page.getByRole("heading", { name: "Innsikter", exact: true, level: 1 })).toBeVisible();
});

test("insight search and source filter preserve the distinction between with and without a source", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("aha_insight_chamber_v1", JSON.stringify({ insights: [
      { id: "archive-sourced", title: "Sikring ved fjorden", summary: "Målinger fra våren viser at vannstanden varierer.", source_event_id: "event-fjord" },
      { id: "archive-unsourced", title: "Parkstier om vinteren", summary: "Vinterruter trenger egne skiltingstiltak." }
    ] }));
    localStorage.setItem("aha_source_events_v1", JSON.stringify([
      { id: "event-fjord", title: "Målelogg", text: "Vannstanden ble målt gjentatte ganger." }
    ]));
  });
  await page.goto("/insights.html");
  const list = page.locator("#insights-list");
  await expect(list.getByRole("heading", { name: "Sikring ved fjorden" })).toBeVisible();
  await expect(list.getByRole("heading", { name: "Parkstier om vinteren" })).toBeVisible();
  await page.getByRole("combobox", { name: "Filter" }).selectOption("with_source");
  await expect(list.getByRole("heading", { name: "Parkstier om vinteren" })).toHaveCount(0);
  await page.getByRole("combobox", { name: "Filter" }).selectOption("all");
  await page.getByRole("searchbox", { name: "Søk", exact: true }).fill("vinteren");
  await expect(list.getByRole("heading", { name: "Sikring ved fjorden" })).toHaveCount(0);
  await expect(list.getByRole("heading", { name: "Parkstier om vinteren" })).toBeVisible();
});
