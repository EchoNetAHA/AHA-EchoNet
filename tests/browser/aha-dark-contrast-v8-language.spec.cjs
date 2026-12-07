const { test, expect } = require("@playwright/test");

for (const width of [360, 834, 1194]) {
  test("Dark Contrast V8 language libraries at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    await page.goto("/klisjebibliotek.html");
    await expect(page.locator("body")).toHaveClass(/aha-product-shell/);
    await expect(page.locator("#kl-status")).toContainText(/\d+ uttrykk/);
    await expect(page.locator("main.kl-page")).toHaveCSS("background-color", "rgb(8, 8, 8)");
    await expect(page.locator("#kl-tab-library")).toHaveCSS("background-color", "rgb(255, 152, 125)");
    await page.locator("#kl-query").fill("Hastverk er lastverk");
    const entry = page.locator("#kl-results").getByRole("button", { name: "Hastverk er lastverk", exact: true });
    await entry.click();
    await expect(entry).toHaveAttribute("aria-current", "true");
    await expect(page.locator("#kl-detail h2")).toHaveText("Hastverk er lastverk");
    await expect(page.locator("#kl-detail")).toHaveCSS("background-color", "rgb(8, 8, 8)");
    await page.locator("#kl-tab-catcher").click();
    await expect(page.locator("#kl-analyze")).toHaveCSS("background-color", "rgb(242, 240, 236)");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
    await page.goto("/sprakbibliotek.html");
    await expect(page.locator("body")).toHaveClass(/aha-product-shell/);
    await expect(page.locator("#sp-query")).toBeEnabled();
    await expect(page.locator("main.sp-page")).toHaveCSS("background-color", "rgb(8, 8, 8)");
    await expect(page.locator("#sp-alphabet").getByRole("button", { name: "Alle", exact: true })).toHaveCSS("background-color", "rgb(88, 217, 199)");
    await page.locator("#sp-query").fill("a capella");
    await page.locator("#sp-results button").first().click();
    await expect(page.locator("#sp-detail h2")).toHaveText("a cappella");
    await expect(page.locator("#sp-detail a[href='https://ordbokene.no/bm/104']")).toBeVisible();
    await expect(page.locator("#sp-detail")).toHaveCSS("background-color", "rgb(8, 8, 8)");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
  });
}
