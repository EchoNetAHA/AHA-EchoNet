const { test, expect } = require("@playwright/test");

const pages = ["/index.html", "/chat.html", "/feed.html", "/insta.html", "/lists.html"];
for (const width of [360, 834, 1194]) {
  test(`shared AHA header and working navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1194 ? 834 : 1194 });
    await page.route("**/*", (route) => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    let reference;
    for (const path of pages) {
      await page.goto(path);
      const header = page.locator("header[data-aha-global-nav]");
      await expect(header).toHaveCount(1);
      await expect(header).toBeVisible();
      await expect(header.getByRole("link", { name: "AHA Start" })).toBeVisible();
      const more = header.getByRole("button", { name: "Mer" });
      await expect(more).toBeVisible();
      const bar = await header.evaluate(el => {
        const rect = el.getBoundingClientRect(), style = getComputedStyle(el);
        return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, background: style.backgroundColor, position: style.position };
      });
      if (!reference) reference = bar;
      else expect(bar).toEqual(reference);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
      expect((await more.boundingBox()).height).toBeGreaterThanOrEqual(44);
      if (path === "/index.html") await expect(page.locator(".aha-fixed-header")).toBeHidden();
    }
    const tabs = page.getByRole("navigation", { name: "Personlig arbeidsflate" });
    await expect(tabs.getByRole("link", { name: "Samlinger" })).toHaveAttribute("aria-current", "page");
    await tabs.getByRole("link", { name: "Feed" }).click();
    await expect(tabs.getByRole("link", { name: "Feed" })).toHaveAttribute("aria-current", "page");
    await tabs.getByRole("link", { name: "Insta" }).click();
    await expect(tabs.getByRole("link", { name: "Insta" })).toHaveAttribute("aria-current", "page");
    await page.locator("#aha-global-nav-toggle").click();
    const menu = page.getByRole("dialog", { name: "Utforsk AHA" });
    await expect(menu).toBeVisible();
    await menu.getByRole("button", { name: "Lukk meny" }).click();
    await expect(menu).toBeHidden();
    await expect(page.locator("#aha-global-nav-toggle")).toBeFocused();
  });
}
