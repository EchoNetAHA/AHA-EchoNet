const { test, expect } = require("@playwright/test");
for (const width of [360, 834, 1194]) {
  test("Dark Contrast V10 profile at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    await page.goto("/profile.html");
    await expect(page.locator("body")).toHaveClass(/aha-route-profile/);
    const main = page.locator("main.aha-profile-page");
    await expect(main).toHaveCSS("background-color", "rgb(8, 8, 8)");
    for (const cls of ["aha-profile-account-panel","aha-profile-local-panel","aha-profile-card-privacy"]) {
      await expect(main.locator("." + cls)).toHaveCSS("background-color", "rgb(8, 8, 8)");
    }
    const action = page.locator("#aha-check-data-api-rls");
    await expect(action).toHaveCSS("background-color", "rgb(242, 240, 236)");
    expect((await action.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(page.locator("#aha-data-api-rls-result")).toContainText("Ikke kontrollert");
    await expect(page.locator("#aha-supabase-profile-result")).toBeVisible();
    await expect(page.getByRole("link", { name: "Eksporter lokale data", exact: true })).toHaveAttribute("href","privacy.html");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
  });
}
