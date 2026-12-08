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

const scopeText = "Alle som svarte, var allerede medlem i en sykkelklubb.";
const sourceText = "40 prosent i alderen 30–39 år oppga at de syklet til jobb.\n\n" + scopeText;
async function scopeReview(page) {
  await page.goto("/kildeverksted.html");
  await page.getByLabel("Notattekst").fill("Utkastet bruker 40 prosent for alle 30–39-åringer.");
  await page.getByLabel("Artikkelutdrag").fill(sourceText);
  await page.getByLabel("Spørsmål eller påstand du undersøker").fill("Gjelder tallet alle 30–39-åringer?");
  await page.getByRole("radio", { name: "Begge", exact: true }).check();
  await page.locator("#kw-answer").fill("Ikke uten å avklare hvem som svarte.");
  await page.getByRole("button", { name: "Sammenlign de tre svarene" }).click();
  await page.getByText("Vurder hvem artikkelen dekker", { exact: true }).click();
  await page.getByLabel("Hvem gjelder påstanden?").fill("Alle 30–39-åringer");
  await page.getByLabel("Hvem dekker artikkelen?").fill("Sykkelklubbmedlemmer som svarte");
}
test("group finding is local, requires literal context and is reset on a changed conclusion", async ({ page }) => {
  await page.setViewportSize({ width: 834, height: 1140 });
  await scopeReview(page);
  const decision = page.getByLabel("Forholdet mellom gruppene");
  await page.getByLabel("Ordrett setning om utvalget").fill("Alle voksne svarte.");
  await expect(page.locator("#kw-scope-status")).toContainText("må finnes ordrett én gang");
  await expect(decision.locator('[value="narrower"]')).toHaveJSProperty("disabled", true);
  await page.getByLabel("Ordrett setning om utvalget").fill(scopeText);
  await decision.selectOption("narrower");
  await expect(page.locator("#kw-scope-status")).toContainText("Ikke bruk dette tallet for hele gruppen");
  await expect(page.locator("#kw-scope-warning")).toContainText("Snevrere utvalg");
  expect(await page.evaluate(() => localStorage.getItem("aha_kildeverksted_draft_v1"))).toBeNull();
  if (process.env.AHA_SCOPE_SCREENSHOT) await page.locator("#kw-scope-panel").screenshot({path:process.env.AHA_SCOPE_SCREENSHOT,animations:"disabled"});
  await page.getByRole("button", { name: "Lagre utkast lokalt" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Sammenlign de tre svarene" }).click();
  await page.getByText("Vurder hvem artikkelen dekker", { exact: true }).click();
  await expect(decision).toHaveValue("narrower");
  await page.getByRole("radio", { name: "Begge", exact: true }).check();
  await page.locator("#kw-answer").fill("Tallet gjelder respondentene i sykkelklubben.");
  await page.getByRole("button", { name: "Sammenlign de tre svarene" }).click();
  await expect(decision).toHaveValue("");
});
test("editing the excerpt invalidates the group review; uncertainty is usable on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 810 });
  await scopeReview(page);
  const decision = page.getByLabel("Forholdet mellom gruppene");
  await decision.selectOption("unclear");
  await expect(page.locator("#kw-scope-status")).toContainText("før du har avklart");
  await page.locator("#kw-source-editor > summary").click();
  await page.getByLabel("Artikkelutdrag").fill(sourceText + "\n\nIntervjuerne kontaktet bare medlemmer i Oslo.");
  await expect(decision).toHaveValue("");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(362);
});

test("context highlights the exact article quote and exposes the sampling caveat next to it", async ({ page }) => {
  await page.setViewportSize({ width: 834, height: 1140 });
  await page.goto("/kildeverksted.html");
  const quote = "40 prosent oppga at de syklet til jobb.";
  const article = ["Fjern bakgrunnstekst.", "Undersøkelsen sammenlignet to år.", quote, scopeText, "Deltakerne fikk et nyhetsbrev."].join("\n\n");
  await page.getByLabel("Artikkelutdrag").fill(article);
  await page.getByLabel("Sitat fra artikkelen").fill(quote);
  await expect(page.locator("#kw-excerpts")).not.toContainText(quote);
  await page.getByRole("radio", { name: "Begge", exact: true }).check();
  await page.getByRole("button", { name: "Sammenlign de tre svarene" }).click();
  await page.getByText("Vurder hvem artikkelen dekker", { exact: true }).click();
  await page.getByText("Les rundt artikkelsitatet", { exact: true }).click();
  const context = page.locator("#kw-article-context");
  await expect(context.locator("mark")).toHaveText(quote);
  await expect(context).toContainText(scopeText);
  await expect(context).not.toContainText("Fjern bakgrunnstekst");
  if (process.env.AHA_CONTEXT_SCREENSHOT) await page.locator(".kw-context").screenshot({path:process.env.AHA_CONTEXT_SCREENSHOT,animations:"disabled"});
  await page.locator("#kw-source-editor > summary").click();
  await page.getByLabel("Artikkelutdrag").fill(article + "\n\n" + quote);
  await expect(context).toBeHidden();
  await expect(page.locator("#kw-article-context-hint")).toContainText("ordrett én gang");
});

test("room check separates correction scope and removes stale answers and citations", async ({ page }) => {
  await page.goto("/kildeverksted.html");
  const requests = [];
  page.on("request", req => {
    if (new URL(req.url()).origin !== "http://127.0.0.1:4177" ||
        !["document", "stylesheet", "script", "image", "font"].includes(req.resourceType())) requests.push(req.url());
  });
  const savedState = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).sort()));
  const before = await savedState();
  const note = "Til Møte 2026-12-08 trengs 18 sitteplasser i sal A.";
  const capacity = "Til Møte 2026-12-08 har sal A 20 sitteplasser.";
  const smaller = capacity.replace("20 sitteplasser", "15 sitteplasser");
  const result = page.locator("#kw-room-result");
  const evidence = page.locator("#kw-room-evidence");
  const articleText = page.getByLabel("Artikkelutdrag");
  await page.getByLabel("Notattekst").fill(note);
  await page.getByLabel("Sitat fra notatet").fill(note);
  await articleText.fill(capacity);
  await page.getByLabel("Sitat fra artikkelen").fill(capacity);
  await page.locator("#kw-room-preview summary").click();
  const review = async () => {
    await page.locator("#kw-room-note-review").selectOption("no_effect");
    await page.locator("#kw-room-article-review").selectOption("no_effect");
    await page.getByRole("button", { name: "Sjekk sitteplasser" }).click();
  };
  await review();
  await expect(result).toContainText("2 sitteplasser til overs");
  await expect(evidence.locator("blockquote")).toHaveText([note, capacity]);

  const correction = "Rettelse: 8. desember 2026 har sal A bare 15 plasser.";
  await articleText.fill(capacity + "\n\n" + correction);
  await expect(result).toContainText("Vurder begge på nytt");
  await expect(evidence.locator("blockquote")).toHaveCount(0);
  await review();
  await expect(result).toContainText(correction);
  await expect(evidence).toBeHidden();

  await articleText.fill(capacity + "\n\nRettelse: Sal B har bare 15 plasser.");
  await review();
  await expect(result).toContainText("2 sitteplasser til overs");

  await articleText.fill(smaller);
  await page.getByLabel("Sitat fra artikkelen").fill(smaller);
  await review();
  await expect(result).toContainText("Det mangler 3 sitteplasser");
  await expect(evidence.locator("blockquote")).toHaveText([note, smaller]);
  expect(await savedState()).toBe(before);
  expect(requests).toEqual([]);
});
