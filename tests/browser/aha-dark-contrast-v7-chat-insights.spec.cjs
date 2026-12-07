const { test, expect } = require("@playwright/test");
for (const width of [360, 834, 1194]) {
  test("Dark Contrast V7 Chat and Insights at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    await page.goto("/chat.html");
    await expect(page.locator("body")).toHaveClass(/aha-route-chat/);
    await expect(page.locator("#msg")).toHaveCSS("background-color", "rgb(8, 8, 8)");
    await expect(page.locator("#btn-send")).toHaveCSS("background-color", "rgb(242, 240, 236)");
    expect((await page.locator("#btn-send").boundingBox()).height).toBeGreaterThanOrEqual(44);
    const sources = page.locator("#analysis-card-kilder");
    await expect(sources).toHaveCSS("background-color", "rgb(8, 8, 8)");
    await expect(sources.getByRole("heading", { name: "Kilder", exact: true })).toBeAttached();
    const mark = await sources.locator("h3").evaluate(el => getComputedStyle(el, "::before").backgroundColor);
    expect(mark).toBe("rgb(116, 173, 255)");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
    await page.goto("/insights.html");
    await expect(page.locator("body")).toHaveClass(/aha-route-insights/);
    await expect(page.locator("main.insights-page")).toHaveCSS("background-color", "rgb(8, 8, 8)");
    await expect(page.locator("#insights-refresh")).toHaveCSS("background-color", "rgb(242, 240, 236)");
    await expect(page.locator("#insights-filter option[value=with_source]")).toHaveCount(1);
    await expect(page.locator("#insights-filter option[value=without_source]")).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
  });
}
