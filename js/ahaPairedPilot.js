(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const form = $("sources");
  const status = message => { $("status").textContent = message; };
  const format = "aha_insight_synthesis_output_v2";
  const live = new URLSearchParams(location.search).get("modell") === "1";
  const labels = { note: "Notat", article: "Artikkel" };
  const demo = {
    note: "Køen samlet seg ved vestinngangen, der frivillige også solgte billetter.",
    article: "Forhåndssalget økte, men samlet oppmøte var omtrent uendret."
  };
  const example = {
    insight: "Kø kan være et problem med flyt, ikke med oppmøte. Mål billettkjøpere i døra og dem som allerede har billett, hver for seg.",
    uncertainty: "Kildene sier ikke hvem som ventet eller hvor mye tid hvert kjøp tok.",
    why_it_matters: "Registrer ventetid for de to gruppene før du velger mellom egen salgskø og økt bemanning."
  };
  let generation = 0;
  let controller;
  function clear() {
    generation++;
    controller?.abort();
    controller = null;
    $("analyze").disabled = false;
    $("result").hidden = true;
    $("evidence").replaceChildren();
    for (const id of ["result-origin", "insight", "limit", "next"]) $(id).textContent = "";
    status("");
  }
  function render(candidate, evidence, simulated) {
    $("result-origin").textContent = simulated ? "Demonstrasjon · ikke et modellsvar" : "Modellsvar · ikke lagret";
    $("insight").textContent = candidate.insight;
    $("limit").textContent = candidate.uncertainty || "";
    $("limit-title").hidden = $("limit").hidden = !candidate.uncertainty;
    $("next-title").textContent = simulated ? "Undersøk videre" : "Hva du kan bruke innsikten til";
    $("next").textContent = candidate.why_it_matters;
    $("evidence").replaceChildren();
    for (const item of evidence) {
      const entry = document.createElement("blockquote");
      const label = document.createElement("cite");
      label.textContent = labels[item.source] + (item.role === "limits" ? " · forbehold" : "");
      entry.append(label, document.createTextNode(item.quote));
      $("evidence").append(entry);
    }
    $("result").hidden = false;
  }
  function abstentionMessage(payload) {
    if (payload.validation_status !== "blocked") return "Ingen godt nok underbygd innsikt fra begge kildene.";
    // Translate known error codes, never show raw diagnostics or model text.
    const codes = new Set((Array.isArray(payload.validation_errors) ? payload.validation_errors : [])
      .filter(error => typeof error === "string")
      .map(error => error.replace(/^candidate:\d+:/u, "")));
    if (["paired_typed_annual_visible_qualification", "paired_typed_annual_scope_unclear",
         "paired_sample_ratio_cannot_scale_population"].some(code => codes.has(code))) {
      return "Kildene gir ikke grunnlag for sammenligningen. Sjekk om tallene gjelder samme gruppe og tidsrom.";
    }
    if (codes.has("paired_vehicle_driver_seat_unproven") || codes.has("paired_vehicle_driver_question_not_supported")) {
      return "Sjekk om føreren er medregnet i gruppen, og om tallet gjelder passasjerseter eller alle setene.";
    }
    if (codes.has("paired_seat_values_conflict")) {
      return "Det er oppgitt ulike sitteplasstall for samme sal og dato. Bekreft hvilket tall som gjelder før du velger rom.";
    }
    if (codes.has("paired_room_period_not_supported")) {
      return "Finn bekreftet kapasitet for akkurat dette rommet og datoen. Et tidligere deltakertall er ikke en kapasitetsgrense.";
    }
    if (codes.has("paired_seat_decision_counts") || codes.has("paired_seat_decision_wrong")) {
      return "Sammenlign sitteplassbehov med oppgitt kapasitet. Knytt hvert av de nyeste tallene til riktig kilde.";
    }
    if (codes.has("paired_deadline_values_conflict")) {
      return "Det er oppgitt ulike oppmøtetider eller frister for samme person eller rolle. Bekreft gjeldende tidspunkt før du velger rom.";
    }
    if (codes.has("paired_delivery_gate_observation_not_supported")) {
      return "Sjekk om porten faktisk var åpen eller stengt i samme uke og før samme klokkeslett som leveransene. Finn ett relevant utdrag fra hver kilde.";
    }
    if (codes.has("paired_document_deferral_not_supported") || codes.has("paired_document_filing_not_confirmed")) {
      return "Knytt utsettelsen til riktig dokument. En varslet frist er ikke en bekreftelse på at dokumentet kom.";
    }
    if (codes.has("paired_planned_work_not_completed")) {
      return "Kilden sier at arbeidet var planlagt, ikke at det ble gjennomført. Finn en logg eller rapport som bekrefter gjennomføringen.";
    }
    if (codes.has("paired_reported_cooccurrence_scope")) {
      return "Finn belegg for at endringene gjaldt samme uke. At de skjedde samtidig, viser ikke hva som forårsaket den ene.";
    }
    if (codes.has("paired_daily_count_scope_not_supported")) {
      return "Sjekk at tallene måler det samme, på samme sted og i samme uke.";
    }
    if (codes.has("paired_daily_count_difference_wrong")) {
      return "Regn ut forskjellen på nytt, og sjekk hvilken dag som hadde flest.";
    }
    if (codes.has("paired_respondent_rate_wrong")) {
      return "Prosenten stemmer ikke med svarene. Del antallet som ga dette svaret på antallet som svarte.";
    }
    if (codes.has("paired_volunteer_scope_not_supported")) {
      return "Sjekk at prosenttallet gjelder samme sted og det samme spørsmålet som de frivillige svarte på.";
    }
    if (codes.has("paired_respondent_rate_not_population")) {
      return "Prosenten gjelder bare dem som svarte. Avgrens påstanden til svargruppen, eller finn en kilde som dekker hele gruppen.";
    }
    if (codes.has("paired_group_did_not_perform_test")) {
      return "Bare én gruppe gjennomførte selve testen. Finn en egen måling før du sammenligner gruppene.";
    }
    if (codes.has("paired_explicit_subgroup_not_population")) {
      return "Resultatet gjelder bare gruppen kilden beskriver. Avgrens påstanden til den gruppen, eller finn belegg for hele gruppen.";
    }
    if (codes.has("paired_field_note_not_independent")) {
      return "Artikkelen gjengir bare det samme feltnotatet. Finn en kilde med en egen observasjon før du omtaler det som en uavhengig bekreftelse.";
    }
    if (["paired_support_missing:note", "paired_support_missing:article"].some(code => codes.has(code))) {
      return "Påstanden mangler støtte fra begge kildene. Finn ett relevant utdrag fra hver kilde.";
    }
    if (codes.has("paired_timing_premises_not_cited") || codes.has("paired_timing_difference_incorrect")) {
      return "Tidskonklusjonen kunne ikke bekreftes. Sjekk klokkeslett, dato og sted for leveringen og åpningen.";
    }
    const nextSteps = [
      [["paired_deadline_decision_arrival_not_confirmed"], "Tidligst mulig oppmøte er ikke bekreftet oppmøte. Be om bekreftet oppmøtetid før du velger rom."],
      [["paired_deadline_decision_wrong_room"], "Sjekk fristen: «innen» inkluderer selve klokkeslettet, mens «før» ikke gjør det. Bruk bare romalternativet som kilden oppgir."],
      [["paired_deadline_decision_needs_review"], "Sjekk oppmøte og frist for samme arrangement, dato og person eller rolle. Bruk den gjeldende fristen."],
      [["paired_width_decision_wrong_route"], "Sammenlign gjenstandens bredde med grensen for inngangen. Se etter et alternativ som kilden faktisk oppgir."],
      [["paired_width_decision_needs_review"], "Finn gjeldende bredde og grense for samme inngang og oppgave. Sjekk om kilden har en rettelse eller et forbehold."],
      [["paired_seat_decision_needs_review"], "Sjekk sitteplassene for samme arrangement, dato og sal. Avklar eventuelle reserverte plasser."],
      [["paired_wait_direction_conflicts"], "Sjekk om kilden sier at ventetiden ble kortere eller lengre, for samme sted og tidsrom."],
      [["paired_causal_premise_corrected"], "Se etter en rettelse til forklaringen i kilden. Ikke bruk det gamle sitatet som belegg."],
      [["paired_typed_annual_test_result_not_cited"], "Finn en kilde som oppgir resultatet av den statistiske testen for samme gruppe. At en forskjell ikke er signifikant, betyr ikke at gruppene er like."],
      [["paired_typed_annual_equality_precision_unclear"], "Like avrundede tall betyr ikke nødvendigvis at målingen er uendret. Si at de oppgitte tallene er like, eller finn uavrundede tall."],
      [["paired_visit_followup_scope_not_proven"], "Finn belegg fra samme servicested og sjekk hvem som ble målt, før du foreslår å sammenligne dem med og uten timebestilling."],
      [["paired_followup_scope_not_proven"], "Sjekk at kildene gjelder samme rom, og finn belegg for begge tidspunktene før du foreslår en sammenligning."],
      [["paired_visit_group_outside_measurement_scope", "paired_visit_group_gap_not_proven"], "Sjekk hvem som faktisk ble målt. Sammenlign ventetiden for dem med og uten timebestilling hver for seg."],
      [["paired_observation_outside_daypart_scope"], "Sjekk om målingen gjelder samme tidspunkt som situasjonen folk beskriver."],
      [["paired_measurement_daypart_gap_not_proven"], "Finn utdrag fra begge kildene som viser både sted og tidspunkt før du slår fast at målingen gjaldt en annen del av dagen."],
      [["paired_observation_outside_measurement_scope"], "Sjekk om været under målingen samsvarer med situasjonen folk beskriver. Bruk ikke målingen til å avfeie et annet værforhold."],
      [["paired_measurement_weather_not_supported"], "Sjekk hvilket vær kilden oppgir for kontrollen på samme sted og i samme rom, hvis et rom er nevnt."],
      [["paired_measurement_scope_gap_not_proven"], "Sjekk hvilket vær begge kildene beskriver før du konkluderer med at målingen ikke dekket situasjonen."],
      [["paired_typed_annual_visible_correction"], "Kilden har en rettelse. Bruk den korrigerte verdien i stedet for det eldre tallet."],
      [["paired_annual_coverage_unclear", "paired_annual_coverage_not_supported"], "Sjekk om fritidsboliger er med i begge tallene. Bruk samme avgrensning."],
      [["paired_energy_measure_not_supported"], "Sjekk om begge kildene måler strøm eller samlet energi. Ikke bland målene."],
      [["paired_annual_denominator_not_supported", "paired_energy_population_not_supported"], "Sjekk at begge tallene gjelder samme gruppe og enhet, for eksempel per husholdning."],
      [["paired_bus_gap_not_supported"], "Finn reiser per innbygger for begge fylkene i begge årene. Bruk bare fylkeskommunale bussruter."],
      [["paired_bus_annual_values_not_supported"], "Sjekk at begge årene gjelder samme fylke og samme type bussruter."],
      [["paired_typed_annual_change_incorrect", "paired_annual_change_incorrect"], "Sjekk verdien for hvert år, og beregn forskjellen på nytt."],
      [["paired_annual_values_not_supported", "paired_typed_annual_values_not_cited", "paired_typed_annual_sources_not_independent"], "Finn et kildeutdrag som viser verdi og år for hvert tall. Sjekk at tallene kommer fra samme serie."]
    ];
    for (const [keys, message] of nextSteps) {
      if (keys.some(key => codes.has(key))) return message;
    }
    if (codes.has("paired_summary_only")) {
      return "Kildene ble bare oppsummert. Se etter hva den ene kilden endrer i hvordan du leser den andre.";
    }
    return "Forslaget besto ikke kildekontrollen. Ingen innsikt vises.";
  }
  function validateEvidence(payload, pair) {
    const candidate = payload.synthesis.candidates[0];
    const entries = candidate?.evidence;
    const mapping = payload.evidence_sources?.[0];
    if (!Array.isArray(entries) || !Array.isArray(mapping) || mapping.length !== entries.length) return null;
    const support = new Set();
    const evidence = [];
    for (const [index, item] of entries.entries()) {
      const quote = item?.quote;
      const source = mapping[index];
      if (!Object.hasOwn(labels, source) || typeof quote !== "string" || !quote.trim()) return null;
      if (!pair[source].includes(quote) || Object.keys(labels).some(other => other !== source && pair[other].includes(quote))) return null;
      if (item.role === "supports") support.add(source);
      evidence.push({ quote, source, role: item.role });
    }
    return support.size === 2 ? evidence : null;
  }
  function excerpts(text) {
    return (text.match(/[^.!?\n]+(?:[.!?]+|$)/gu) || [text]).map(line => line.trim().slice(0, 400)).filter(Boolean).slice(0, 5);
  }
  form.addEventListener("input", clear);
  $("discard").addEventListener("click", () => { clear(); status("Forslaget ble forkastet."); $("example").focus(); });
  $("example").addEventListener("click", () => {
    clear();
    $("note").value = demo.note;
    $("article").value = demo.article;
    render(example, Object.entries(demo).map(([source, quote]) => ({ source, quote })), true);
    status("Eksempel vises. Ingenting er sendt.");
  });
  if (!live) for (const source of Object.keys(labels)) $(source).readOnly = true;
  if (live) {
    $("mode").textContent = "Avgrenset modellpilot";
    $("analyze").hidden = false;
    $("privacy").textContent = "Først når du trykker Send, går begge tekstene til AHA-motoren for ett modellforsøk. Ikke bruk fortrolig tekst i piloten. AHA lagrer ikke innsikten her.";
  }
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!live || $("analyze").disabled) return;
    clear();
    const id = generation;
    const pair = { note: $("note").value.trim(), article: $("article").value.trim() };
    if (!pair.note || !pair.article || Object.values(pair).some(text => /^https?:\/\/\S+$/i.test(text))) {
      status("Legg inn tekst fra begge kildene, ikke bare en lenke.");
      return;
    }
    if (pair.note.length + pair.article.length > 7998) {
      status("Bruk kortere utdrag. Til sammen kan de ha inntil 7 998 tegn.");
      return;
    }
    const base = String(window.AHA_AGENT_API || "").replace(/\/+$/, "");
    if (!base || !/^https:\/\//.test(base)) {
      status("Modellpiloten har ingen tilkoblet AHA-motor.");
      return;
    }
    const endpoint = (base.endsWith("/api/aha-agent") ? base : base + "/api/aha-agent") + "/semantic-document";
    controller = new AbortController();
    $("analyze").disabled = true;
    status("Leter etter én underbygd kobling …");
    try {
      const response = await fetch(endpoint, { method:"POST", cache:"no-store", credentials:"omit",
        signal:controller.signal, headers:{ "Content-Type":"application/json" },
        body:JSON.stringify({
          format, source_pair:pair,
          semantic_context:{ entities:[], concepts:[], relations:[],
            source_claims:[...excerpts(pair.note), ...excerpts(pair.article)].map(text => ({ text })) },
          context:{ cost_control:{ schema:"aha_insight_synthesis_cost_control_v1", mode:"live_smoke",
            budget_id:"aha-paired-pilot", synthesis_validation_attempt_limit:1 } }
        })
      });
      if (id !== generation) return;
      if (!response.ok) { status("Modellen svarte ikke. Ingen innsikt er laget."); return; }
      const data = await response.json();
      if (id !== generation) return;
      const candidates = data?.synthesis?.candidates;
      if (data?.ok !== true || !Array.isArray(candidates) || data.policy?.persistent_write !== false
        || data.policy?.canonical_write !== false || data.policy?.chamber_write !== false || data.policy?.meta_write !== false) {
        status("Kunne ikke verifisere kildesitatene. Ingen innsikt vises."); return;
      }
      if (!candidates.length) { status(abstentionMessage(data)); return; }
      const evidence = validateEvidence(data, pair);
      const candidate = candidates[0];
      if (!evidence || typeof candidate.insight !== "string" || typeof candidate.why_it_matters !== "string") {
        status("Kunne ikke verifisere kildesitatene. Ingen innsikt vises."); return;
      }
      render(candidate, evidence, false);
      status("Én innsikt funnet. Ikke lagret.");
    } catch (error) {
      if (id === generation) status("Modellen svarte ikke. Ingen innsikt er laget.");
    } finally {
      if (id === generation) { $("analyze").disabled = false; controller = null; }
    }
  });
})();
