const { test, expect } = require("@playwright/test");

for (const width of [360, 834, 1194]) {
  test("Graphic Home sections on black at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    await page.goto("/index.html");
    await expect(page.locator("body")).toHaveClass(/aha-route-index/);
    const sections = [
      ["insight", "Siste innsikt", "rgb(244, 200, 74)"],
      ["work", "Fortsett arbeidet", "rgb(116, 173, 255)"],
      ["mine", "Mine ting", "rgb(88, 217, 199)"]
    ];
    for (const [id, title, accent] of sections) {
      const section = page.locator(".aha-home-app-card-" + id);
      await expect(section).toHaveCSS("background-color", "rgb(8, 8, 8)");
      await expect(section).toHaveCSS("border-top-color", accent);
      await expect(section.getByRole("heading", { name: title, exact: true })).toBeVisible();
      const graphic = await section.locator(".aha-home-card-head > div:first-child").evaluate(el => {
        const style = getComputedStyle(el, "::before");
        return { width: parseFloat(style.width), image: style.backgroundImage };
      });
      expect(graphic.width).toBeGreaterThanOrEqual(48);
      expect(graphic.image).toContain("data:image/svg+xml");
    }
    const action = page.getByRole("link", { name: "Se innsikter", exact: true });
    await expect(action).toHaveAttribute("href", "insights.html");
    await expect(action).toHaveCSS("background-color", "rgb(242, 240, 236)");
    expect((await action.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(page.locator("#btn-import-hg-secondary")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
  });
}
