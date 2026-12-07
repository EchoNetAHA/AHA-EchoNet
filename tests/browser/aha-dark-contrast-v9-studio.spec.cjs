const { test, expect } = require("@playwright/test");

for (const [width, height] of [[390, 844], [834, 1180], [1180, 820]]) {
  test("Dark Contrast V9 compact studio at " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.route("**/*", route => new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort());
    await page.goto("/kunstrommet.html", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toHaveClass(/aha-route-kunstrommet/);
    await expect(page.locator("#main")).toHaveAttribute("data-studio-layout", "compact");
    await expect(page.locator("#main")).toHaveCSS("background-color", "rgb(8, 8, 8)");
    const canvas = page.locator("#kv2-canvas");
    const before = await canvas.evaluate(c => ({ width: c.width, height: c.height, pixel: [...c.getContext("2d").getImageData(600,400,1,1).data] }));
    await expect(page.locator("#kv2-studio-photo svg")).toHaveCSS("color", "rgb(255, 152, 125)");
    await page.locator("#kv2-studio-brush").click();
    await expect(page.locator("#kv2-studio-brush")).toHaveCSS("background-color", "rgb(244, 200, 74)");
    await page.locator("#kv2-swatch-korall").click();
    await expect(page.locator("#kv2-color")).toHaveValue("#d15c4d");
    const after = await canvas.evaluate(c => ({ width: c.width, height: c.height, pixel: [...c.getContext("2d").getImageData(600,400,1,1).data] }));
    expect(after).toEqual(before);
    if (width < 1000 || height >= width) await page.locator("#kv2-studio-close").click();
    else await page.locator("#kv2-studio-layers").click();
    expect((await canvas.boundingBox()).height).toBeGreaterThan(100);
    for (const id of ["kv2-undo","kv2-redo","kv2-zoom-in","kv2-zoom-out"]) {
      const box = await page.locator("#" + id).boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
  });
}
