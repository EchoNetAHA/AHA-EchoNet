const { test, expect } = require("@playwright/test");

const groups = [
  ["work", "rgb(244, 200, 74)", "rgb(75, 57, 23)"],
  ["organize", "rgb(116, 173, 255)", "rgb(32, 62, 96)"],
  ["create", "rgb(255, 152, 125)", "rgb(89, 51, 44)"],
  ["control", "rgb(88, 217, 199)", "rgb(27, 73, 66)"]
];

for (const width of [360, 834, 1194]) {
  test("Graphic product directory on black at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    await page.goto("/index.html");
    await expect(page.locator("body")).toHaveClass(/aha-route-index/);
    const toggle = page.getByRole("button", { name: "Mer", exact: true });
    await toggle.click();
    const menu = page.getByRole("dialog", { name: "Utforsk AHA" });
    await expect(menu).toBeVisible();
    await expect(menu.locator(".aha-global-nav-panel")).toHaveCSS("background-color", "rgb(8, 8, 8)");
    for (const [id, accent, background] of groups) {
      const group = menu.locator('[data-product-group="' + id + '"]');
      await expect(group).toHaveCSS("background-color", "rgb(8, 8, 8)");
      await expect(group.locator("h3")).toHaveCSS("color", accent);
      const item = group.locator(".aha-global-nav-item").first();
      await expect(item).toHaveCSS("background-color", "rgb(8, 8, 8)");
      const icon = item.locator(".aha-global-nav-item-icon");
      await expect(icon).toHaveCSS("background-color", background);
      await expect(icon).toHaveCSS("color", accent);
      await expect(icon).toHaveAttribute("aria-hidden", "true");
      await expect(icon.locator("svg")).toHaveCSS("width", "26px");
      expect((await item.boundingBox()).height).toBeGreaterThanOrEqual(60);
    }
    expect(await menu.locator(".aha-global-nav-panel").evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(2);
    const close = menu.getByRole("button", { name: "Lukk meny" });
    expect((await close.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await close.click();
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();
  });
}
