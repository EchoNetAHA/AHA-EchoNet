const { test, expect } = require("@playwright/test");

const answers = {
  note: "Vestkøen tok omtrent 20 minutter. Notatet gir ikke belegg for hvorfor.",
  article: "Billettkjøp foregikk ikke i vestkøen. Artikkelen sier ikke hvor lenge folk ventet.",
  both: "Det var omtrent 20 minutters kø ved vestinngangen uten billettkjøp i køen. Mål tid per skanner og bemanning før vi forklarer køen."
};

test.beforeEach(async ({ page }) => {
  await page.route("**/*", route => {
    const req = route.request();
    return new URL(req.url()).origin === "http://127.0.0.1:4177" && req.method() === "GET" ? route.continue() : route.abort();
  });
});

test("from Innsikter, isolate sources, compare conclusions and restore a local draft", async ({ page }) => {
  const requests = [];
  await page.goto("/insights.html");
  page.on("request", request => {
    if (new URL(request.url()).origin !== "http://127.0.0.1:4177" || !["document", "stylesheet", "script", "image", "font"].includes(request.resourceType())) requests.push(request.url());
  });
  await page.getByRole("link", { name: "Kildeverkstedet" }).click();
  await page.getByRole("button", { name: "Prøv køeksemplet" }).click();
  const excerpts = page.locator("#kw-excerpts");
  const response = page.locator("#kw-answer");
  await expect(excerpts).toContainText("20 minutters kø");
  await expect(excerpts).not.toContainText("arrangementsrapport");
  await expect(page.locator("#kw-article-text")).toBeHidden();
  await response.fill(answers.note);
  await page.getByRole("radio", { name: "Bare artikkelen" }).check();
  await expect(response).toHaveValue("");
  await expect(excerpts).toContainText("billett fra før");
  await expect(excerpts).not.toContainText("20 minutters kø");
  await response.fill(answers.article);
  await page.getByRole("radio", { name: "Begge", exact: true }).check();
  await expect(excerpts.locator("article")).toHaveCount(2);
  await response.fill(answers.both);
  await page.getByRole("button", { name: "Sammenlign de tre svarene" }).click();
  for (const answer of Object.values(answers)) await expect(page.locator("#kw-answer-summary")).toContainText(answer);
  await expect(page.locator("#kw-check")).toContainText("ikke bare om ordlyden er ny");
  await page.getByLabel("Din vurdering").selectOption("both");
  await page.getByLabel("Hva er fortsatt usikkert, og hva vil du sjekke?").fill("Årsaken er fortsatt ukjent. Tell aktive skannere og mål skannetiden.");
  expect(await page.evaluate(() => localStorage.getItem("aha_kildeverksted_draft_v1"))).toBeNull();
  await page.getByRole("button", { name: "Lagre utkast lokalt" }).click();
  await expect(page.locator("#kw-status")).toContainText("Utkastet er lagret");
  expect(requests).toEqual([]);
  await page.reload();
  await expect(response).toHaveValue(answers.note);
  await page.getByRole("button", { name: "Sammenlign de tre svarene" }).click();
  await expect(page.getByLabel("Din vurdering")).toHaveValue("both");
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Slett lokalt utkast" }).click();
  await expect(page.locator("#kw-status")).toContainText("Lokalt utkast slettet");
  expect(await page.evaluate(() => localStorage.getItem("aha_kildeverksted_draft_v1"))).toBeNull();
});

test("read a browser note explicitly; prevent a misquoted article from passing", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("aha_notes_v1", JSON.stringify([
    { title: "Tørr bru", text: "Det regnet ikke på brua." },
    { title: "Slettet", text: "Skal ikke vises.", deleted_at: "2026-12-06" }
  ])));
  await page.goto("/kildeverksted.html");
  await expect(page.getByLabel("Notattekst")).toHaveValue("");
  await page.getByRole("button", { name: "Velg et lagret notat" }).click();
  await expect(page.getByLabel("Lagrede notater").locator("option")).toHaveCount(2);
  await page.getByLabel("Lagrede notater").selectOption({ label: "Tørr bru" });
  await expect(page.getByLabel("Notattekst")).toHaveValue("Det regnet ikke på brua.");
  await page.getByLabel("Artikkelutdrag").fill("Kommunen byttet gatelys sist torsdag.");
  await page.getByLabel("Sitat fra artikkelen").fill("Det regnet ikke på brua.");
  await expect(page.locator("#kw-article-proof")).toContainText("finnes ikke ordrett");
  await page.getByLabel("Spørsmål eller påstand du undersøker").fill("Skapte regnet kø?");
  await page.getByRole("button", { name: "Sammenlign de tre svarene" }).click();
  await expect(page.locator("#kw-check")).toContainText("For svakt belegg");
  await expect(page.locator('#kw-verdict option[value="both"]')).toHaveJSProperty("disabled", true);
  await page.getByLabel("Din vurdering").selectOption("weak");
  const originals = await page.evaluate(() => JSON.parse(localStorage.getItem("aha_notes_v1")));
  expect(originals).toHaveLength(2);
  expect(originals[0].text).toBe("Det regnet ikke på brua.");
});

for (const width of [360, 834, 1194]) {
  test(`fits ${width}px and lays out source cards appropriately`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1194 ? 834 : 1050 });
    await page.goto("/kildeverksted.html");
    await expect(page.getByRole("heading", { name: "Kildeverkstedet", level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 2);
    expect((await page.getByRole("radio", { name: "Bare notatet" }).boundingBox()).width).toBeLessThan(24);
    const note = await page.locator("#kw-note").boundingBox();
    const article = await page.locator("#kw-article").boundingBox();
    if (width >= 760) { expect(article.x).toBeGreaterThan(note.x); expect(article.y).toBe(note.y); }
    else { expect(article.y).toBeGreaterThan(note.y + note.height - 1); }
  });
}
