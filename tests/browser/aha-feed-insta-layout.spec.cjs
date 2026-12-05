const { test, expect } = require("@playwright/test");

const localOnly = (page) => page.route("**/*", (route) =>
  new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort()
);

for (const size of [{ width: 360, height: 780 }, { width: 834, height: 1194 }, { width: 1194, height: 834 }]) {
  test(`Feed and Insta fit ${size.width}px and keep local actions reachable`, async ({ page }) => {
    await page.setViewportSize(size);
    await localOnly(page);
    await page.goto("/feed.html");
    const nav = page.getByRole("navigation", { name: "Personlig arbeidsflate" });
    await expect(nav.getByRole("link", { name: "Feed" })).toHaveAttribute("aria-current", "page");
    const write = page.getByRole("region", { name: "Ny post" });
    const read = page.getByRole("region", { name: "Dine innlegg" });
    const w = await write.boundingBox();
    const r = await read.boundingBox();
    if (size.width >= 760) {
      expect(r.x).toBeGreaterThan(w.x + w.width);
    } else {
      expect(r.y).toBeGreaterThan(w.y + w.height);
    }

    const post = "En lokal prøvepost " + "langtekst".repeat(32);
    await page.getByRole("textbox", { name: "Innleggstekst" }).fill(post);
    await write.getByRole("button", { name: "Lagre lokalt" }).click();
    await expect(read).toContainText(post);
    await page.reload();
    await expect(read).toContainText(post);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width + 2);

    await nav.getByRole("link", { name: "Insta" }).click();
    await expect(nav.getByRole("link", { name: "Insta" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: "Dine bilder" })).toBeVisible();
    const newPost = page.getByRole("button", { name: "+ Ny post" });
    expect((await newPost.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await newPost.click();
    await expect(page.locator("#insta-file")).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width + 2);
    await page.getByRole("button", { name: "Lukk ny post" }).click();
    await expect(newPost).toHaveAttribute("aria-expanded", "false");
  });
}
