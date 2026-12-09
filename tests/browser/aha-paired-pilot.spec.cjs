const { test, expect } = require("@playwright/test");

const path = "/aha-innsikt-pilot.html";
const provider = /\/api\/aha-agent\/semantic-document$/;

test("demo labels the evidence and never requests analysis", async ({ page }, testInfo) => {
  const sends = [];
  await page.route(provider, route => { sends.push(route.request().url()); return route.abort(); });
  await page.goto(path);
  await page.getByRole("button", { name: "Vis et eksempel" }).click();
  const result = page.getByRole("region", { name: "Én mulig innsikt" });
  await expect(result).toContainText("Demonstrasjon");
  await expect(result).toContainText("Notat");
  await expect(result).toContainText("Artikkel");
  await expect(result).toContainText("Hva kildene ikke viser");
  await expect(result).toContainText("Undersøk videre");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(sends).toHaveLength(0);
  if (testInfo.project.name.startsWith("ipad-")) await page.screenshot({ path: testInfo.outputPath("aha-ipad-pilot.png"), fullPage: true });
  await expect(page.getByLabel("Notat", { exact: true })).toHaveAttribute("readonly", "");
});

const note = "Feltnotatet beskriver køen ved vestinngangen.";
const article = "Artikkelen dokumenterer at forhåndssalget økte.";
const result = {
  insight: "Oppgangen i forhåndssalget var forenlig med at køen fortsatt samlet seg ved vestinngangen.",
  type: "pattern",
  abstraction: "Digitalt salg og lokal kø er ulike mål.",
  evidence: [note, article].map(quote => ({ role:"supports", quote })),
  why_it_matters: "Ikke bruk forhåndssalg alene som mål på kø.",
  uncertainty: "Det er ikke kjent om forhåndssalget påvirket køen.",
  confidence: "medium",
  causal_status: "not_causal"
};
const source_pair = { note, article };

for (const scenario of ["valid", "empty", "unsupported", "wrong-label", "provider-error"]) {
  test("pilot separates sources and handles " + scenario, async ({ page }) => {
    const { createSemanticModelHandler } = await import("../../server/ahaSemanticModelEndpoint.js");
    const handler = createSemanticModelHandler({ hasOpenAIKey:true, model:"fake-model",
      openai:{ responses:{ async create() {
        if (scenario === "provider-error") throw Object.assign(new Error("quota"), { status:429, code:"insufficient_quota" });
        return { output_parsed:{ schema:"aha_insight_synthesis_output_v2", candidates:scenario === "empty" ? [] : scenario === "unsupported" ? [{...result,evidence:[result.evidence[0],{...result.evidence[1],role:"limits"}]}] : [result] } };
      } } }
    });
    const posted = [];
    await page.route(provider, async route => {
      const body = route.request().postDataJSON();
      posted.push(body);
      let status = 200;
      await handler({ body }, { status(code) { status = code; return this; }, async json(json) {
        if (scenario === "wrong-label" && json.evidence_sources) json.evidence_sources = [["article","note"]];
        await route.fulfill({ status, json,
          headers: { "access-control-allow-origin":"*" } });
      } });
    });
    await page.goto(path + "?modell=1");
    await page.getByLabel("Notat", { exact:true }).fill(note);
    await page.getByLabel("Artikkel", { exact:true }).fill(article);
    expect(posted).toHaveLength(0);
    await page.getByRole("button", { name:"Send begge og finn innsikt" }).click();
    const card = page.getByRole("region", { name:"Én mulig innsikt" });
    if (scenario === "valid") {
      await expect(card).toContainText(result.insight);
      await expect(card).toContainText(note);
      await expect(card).toContainText(article);
      await page.getByRole("button", { name:"Forkast" }).click();
      await expect(card).toBeHidden();
    } else {
      await expect(page.getByRole("status")).toContainText({
        empty:"Ingen godt nok underbygd innsikt",
        unsupported:"Finn ett relevant utdrag fra hver kilde",
        "wrong-label":"Kunne ikke verifisere kildesitatene",
        "provider-error":"Modellen svarte ikke"
      }[scenario]);
      await expect(card).toBeHidden();
      if (scenario === "unsupported") await expect(page.getByRole("status")).not.toContainText("candidate:");
    }
    expect(posted).toHaveLength(1);
    expect(posted[0].source_pair).toEqual(source_pair);
    expect(posted[0].text).toBeUndefined();
    expect(posted[0].context.cost_control.synthesis_validation_attempt_limit).toBe(1);
  });
}
