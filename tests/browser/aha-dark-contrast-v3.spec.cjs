const { test, expect } = require("@playwright/test");

const surfaces = [
  ["/feed.html", "Feed", "rgb(88, 217, 199)", "#feed-form button[type=submit]"],
  ["/insta.html", "Insta", "rgb(170, 145, 247)", "#insta-new-post"],
  ["/lists.html", "Samlinger", "rgb(116, 173, 255)", ".aha-collections-actions .aha-tile-btn-primary"]
];

for (const width of [360, 834, 1194]) {
  test("Dark Contrast V3: readable black workspaces and graphic tabs at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    for (const [path, name, accent, action] of surfaces) {
      await page.goto(path);
      await expect(page.locator("body")).toHaveClass(/aha-product-shell/);
      const main = page.locator("main.aha-dashboard");
      await expect(main).toHaveCSS("background-color", "rgb(8, 8, 8)");
      const tabs = page.getByRole("navigation", { name: "Personlig arbeidsflate" });
      const active = tabs.getByRole("link", { name, exact: true });
      await expect(active).toHaveAttribute("aria-current", "page");
      await expect(active).toHaveCSS("background-color", accent);
      for (const label of ["Feed", "Insta", "Samlinger"]) {
        const link = tabs.getByRole("link", { name: label, exact: true });
        await expect(link).toBeVisible();
        expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
        const icon = await link.evaluate(el => {
          const style = getComputedStyle(el, "::before");
          return { width: parseFloat(style.width), mask: style.getPropertyValue("mask-image") || style.getPropertyValue("-webkit-mask-image") };
        });
        expect(icon.width).toBeGreaterThanOrEqual(16);
        expect(icon.mask).toContain("data:image/svg+xml");
      }
      await expect(page.locator(action)).toHaveCSS("background-color", "rgb(242, 240, 236)");
      await expect(page.locator(action)).toHaveCSS("color", "rgb(21, 21, 21)");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
    }
  });
}
