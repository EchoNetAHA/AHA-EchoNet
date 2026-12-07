(function () {
  "use strict";
  const key = "aha_kildeverksted_draft_v1";
  const roles = { supports: "Støtter", limits: "Avgrenser eller motsier", context: "Bare bakgrunn" };
  const names = { note: "Bare notatet", article: "Bare artikkelen", both: "Begge kildene" };
  const sides = ["note", "article"];
  const variants = [...sides, "both"];
  const emptySource = () => ({ title: "", text: "", quote: "", role: "" });
  const emptyScope = () => ({ target: "", group: "", quote: "", decision: "" });
  const scopeFields = ["target", "group", "quote"];
  const scopeDecisions = ["same", "narrower", "unclear"];
  const empty = () => ({ note: emptySource(), article: { ...emptySource(), url: "" }, question: "", answers: { note: "", article: "", both: "" }, verdict: "", next: "", scope: emptyScope() });
  const str = (value, n) => typeof value === "string" ? value.slice(0, n) : "";
  const lines = (value) => value.replace(/\r\n?/g, "\n").trim();
  const normalizedAnswer = (value) => value.trim().toLocaleLowerCase("nb").replace(/\s+/g, " ");
  const exact = (source) => Boolean(lines(source.quote)) && lines(source.text).includes(lines(source.quote));
  const evidence = (source) => exact(source) && (source.role === "supports" || source.role === "limits");
  const canReviewBoth = (draft) => Boolean(draft.question.trim()) &&
    sides.every((side) => evidence(draft[side])) && lines(draft.note.text) !== lines(draft.article.text) &&
    variants.every((v) => draft.answers[v].trim()) &&
    sides.every((side) => normalizedAnswer(draft.answers[side]) !== normalizedAnswer(draft.answers.both));

  function quoteContext(source, limit = 600) {
    const text = lines(source.text);
    const quote = lines(source.quote);
    const at = quote ? text.indexOf(quote) : -1;
    if (at < 0 || at !== text.lastIndexOf(quote)) return null;
    const finish = at + quote.length;
    const before = [], after = [];
    for (const gap of text.matchAll(/\n[^\S\n]*\n(?:[^\S\n]*\n)*/g)) {
      const end = gap.index + gap[0].length;
      if (end <= at) before.push(end);
      if (gap.index >= finish) after.push(gap.index);
    }
    const start = Math.max(before.at(-2) ?? 0, at - limit);
    const end = Math.min(after[1] ?? text.length, finish + limit);
    return { before: text.slice(start, at), quote, after: text.slice(finish, end), cutStart: start > 0, cutEnd: end < text.length };
  }

  function scopeQuoteMatch(draft) {
    const quote = lines(draft.scope.quote);
    const source = lines(draft.article.text);
    if (quote.length < 12) return false;
    const at = source.indexOf(quote);
    return at !== -1 && at === source.lastIndexOf(quote);
  }

  function canMarkScope(draft, decision) {
    if (!scopeDecisions.includes(decision) || !draft.question.trim() || !draft.answers.both.trim()
      || !draft.article.text.trim() || !draft.scope.target.trim()) return false;
    return decision === "unclear" || Boolean(draft.scope.group.trim() && scopeQuoteMatch(draft));
  }

  function scopeStatus(draft) {
    if (draft.scope.decision === "same") return "Du har merket gruppene som like. Det sier ikke at utvalget er representativt.";
    if (draft.scope.decision === "narrower") return "Ikke bruk dette tallet for hele gruppen i påstanden. Avgrens svaret til dem artikkelen faktisk dekker.";
    if (draft.scope.decision === "unclear") return "Ikke bruk tallet for gruppen i påstanden før du har avklart hvem som er med.";
    if (!draft.question.trim() || !draft.answers.both.trim()) return "Skriv påstanden og svaret med begge kildene først.";
    if (!draft.article.text.trim()) return "Legg inn artikkelutdraget først.";
    if (draft.scope.quote.trim() && !scopeQuoteMatch(draft)) return "Setningen må finnes ordrett én gang i artikkelutdraget. Ta med litt mer tekst hvis den gjentas.";
    if (!draft.scope.target.trim()) return "Skriv hvem påstanden gjelder.";
    if (!draft.scope.group.trim() || !scopeQuoteMatch(draft)) return "Skriv hvem artikkelen dekker, og legg ved en ordrett setning. Velg «Uklart» dersom du ikke kan finne det ut.";
    return "Gruppene er ikke vurdert for dette svaret ennå.";
  }

  function sanitize(raw) {
    const base = empty();
    for (const side of sides) {
      const input = raw?.[side];
      base[side] = {
        title: str(input?.title, 200), text: str(input?.text, 24000), quote: str(input?.quote, 1200),
        role: Object.hasOwn(roles, input?.role) ? input.role : ""
      };
    }
    base.article.url = str(raw?.article?.url, 2000);
    base.question = str(raw?.question, 400);
    base.next = str(raw?.next, 2500);
    for (const v of variants) base.answers[v] = str(raw?.answers?.[v], 2500);
    if (raw?.verdict === "weak" || raw?.verdict === "one" || (raw?.verdict === "both" && canReviewBoth(base))) base.verdict = raw.verdict;
    for (const field of scopeFields) base.scope[field] = str(raw?.scope?.[field], field === "quote" ? 1200 : 240);
    if (canMarkScope(base, raw?.scope?.decision)) base.scope.decision = raw.scope.decision;
    return base;
  }

  function check(draft) {
    if (!draft.question.trim()) return "Skriv spørsmålet eller påstanden du undersøker.";
    if (!sides.every((side) => evidence(draft[side]))) return "For svakt belegg for en slutning som trenger begge: hvert sitat må finnes ordrett og støtte eller avgrense påstanden.";
    if (lines(draft.note.text) === lines(draft.article.text)) return "Kildetekstene er like. Det er ikke to forskjellige belegg.";
    if (!variants.every((v) => draft.answers[v].trim())) return "Skriv et svar i hver av de tre visningene, også når grunnlaget er for svakt.";
    if (!canReviewBoth(draft)) return "Svaret med begge kildene er likt et svar med én kilde. Si hva den andre kilden tilfører, eller velg «Én kilde er nok».";
    return "Svarene er forskjellige. Sjekk om forskjellen i konklusjon faktisk trenger begge kildene, ikke bare om ordlyden er ny.";
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { exact, canReviewBoth, check, sanitize, canMarkScope, scopeStatus, quoteContext };
  if (typeof document === "undefined") return;
  const el = (id) => document.getElementById("kw-" + id);
  const create = (name, text) => {
    const node = document.createElement(name);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const sourceFields = { note: ["title", "text", "quote", "role"], article: ["title", "url", "text", "quote", "role"] };
  let draft = empty(), view = "note", notes = [];
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      draft = sanitize(JSON.parse(raw));
      el("status").textContent = "Lokalt utkast åpnet.";
    }
  } catch {
    el("status").textContent = "Det lokale utkastet kunne ikke leses.";
  }

  function renderExcerpts() {
    const box = el("excerpts");
    const cards = (view === "both" ? sides : [view]).map((side) => {
      const source = draft[side];
      const card = create("article");
      card.className = "kw-read";
      card.append(create("h3", (side === "note" ? "Notat" : "Artikkel") + (source.title ? ": " + source.title : "")));
      if (source.role) card.append(create("p", "Din merking: " + roles[source.role]));
      if (exact(source)) card.append(create("p", "«" + lines(source.quote) + "»"));
      else card.append(create("p", source.text ? "Ingen ordrette sitater valgt ennå." : "Ingen kildetekst lagt til."));
      if (source.text) {
        const details = create("details");
        details.append(create("summary", "Les hele utdraget"), create("p", source.text));
        card.append(details);
      }
      return card;
    });
    box.replaceChildren(...cards);
  }

  let contextText, contextQuote;
  function renderArticleContext() {
    const { text, quote } = draft.article;
    if (contextText === text && contextQuote === quote) return;
    contextText = text;
    contextQuote = quote;
    const context = quoteContext(draft.article);
    const excerpt = el("article-context");
    const hint = el("article-context-hint");
    excerpt.hidden = !context;
    if (!context) {
      excerpt.replaceChildren();
      hint.textContent = quote.trim()
        ? "Velg et lengre eller mer presist artikkelsitat hvis det ikke finnes ordrett én gang."
        : "Legg inn et ordrett artikkelsitat under «Notat og artikkel» for å se teksten rundt det her.";
      return;
    }
    excerpt.replaceChildren(
      (context.cutStart ? "…\n" : "") + context.before,
      create("mark", context.quote),
      context.after + (context.cutEnd ? "\n…" : "")
    );
    hint.textContent = "Les også før og etter sitatet. Flere forbehold kan stå andre steder i artikkelen.";
  }

  function renderScope() {
    renderArticleContext();
    const decision = el("scope-decision");
    for (const value of scopeDecisions) decision.querySelector('[value="' + value + '"]').disabled = !canMarkScope(draft, value);
    decision.value = draft.scope.decision;
    el("scope-status").dataset.match = draft.scope.decision === "narrower" || draft.scope.decision === "unclear" ? "no" : "";
    el("scope-status").textContent = scopeStatus(draft);
    const warning = el("scope-warning");
    warning.hidden = !["narrower", "unclear"].includes(draft.scope.decision);
    warning.textContent = draft.scope.decision === "narrower"
      ? "Snevrere utvalg: avgrens svaret før du bruker tallet."
      : "Uavklart utvalg: vent med å bruke tallet i påstanden.";
  }

  function renderReview() {
    if (el("review-panel").hidden) return;
    const entries = variants.map((v) => {
      const card = create("article");
      card.className = "kw-read";
      card.append(create("h3", names[v]), create("p", draft.answers[v].trim() || "Ikke skrevet ennå"));
      return card;
    });
    el("answer-summary").replaceChildren(...entries);
    el("check").textContent = check(draft);
    el("verdict").querySelector('[value="both"]').disabled = !canReviewBoth(draft);
    el("verdict").value = draft.verdict;
    renderScope();
  }

  function renderProof(side) {
    const node = el(side + "-proof");
    const value = draft[side];
    node.dataset.match = !value.quote.trim() ? "" : exact(value) ? "yes" : "no";
    node.textContent = !value.quote.trim() ? "Legg inn et kort, ordrett sitat." : exact(value)
      ? "Sitatet finnes ordrett i teksten. Du vurderer om det er relevant."
      : "Sitatet finnes ikke ordrett i denne teksten.";
  }

  function renderAll() {
    for (const side of sides) {
      for (const field of sourceFields[side]) el(side + "-" + field).value = draft[side][field];
      renderProof(side);
    }
    el("question").value = draft.question;
    el("next").value = draft.next;
    for (const field of scopeFields) el("scope-" + field).value = draft.scope[field];
    document.querySelectorAll('[name="kw-view"]').forEach((radio) => { radio.checked = radio.value === view; });
    el("answer-label").textContent = "Hva kan du si med " + names[view].toLocaleLowerCase("nb") + "?";
    el("answer").value = draft.answers[view];
    renderExcerpts();
    renderReview();
  }

  const dirty = () => { el("status").textContent = "Endringene er ikke lagret."; };
  function changed() {
    draft.verdict = "";
    draft.scope.decision = "";
    dirty();
    renderReview();
  }

  for (const side of sides) {
    for (const field of sourceFields[side]) {
      el(side + "-" + field).addEventListener("input", (event) => {
        draft[side][field] = event.target.value;
        renderProof(side);
        renderExcerpts();
        changed();
      });
    }
  }
  el("question").addEventListener("input", (event) => { draft.question = event.target.value; changed(); });
  el("next").addEventListener("input", (event) => { draft.next = event.target.value; dirty(); });
  el("answer").addEventListener("focus", () => { el("source-editor").open = false; });
  el("answer").addEventListener("input", (event) => { draft.answers[view] = event.target.value; changed(); });
  document.querySelectorAll('[name="kw-view"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      view = radio.value;
      el("source-editor").open = false;
      el("review-panel").hidden = true;
      el("review").setAttribute("aria-expanded", "false");
      renderAll();
    });
  });
  el("review").addEventListener("click", () => {
    const panel = el("review-panel");
    panel.hidden = !panel.hidden;
    el("review").setAttribute("aria-expanded", String(!panel.hidden));
    renderReview();
  });
  for (const field of scopeFields) {
    el("scope-" + field).addEventListener("input", (event) => {
      draft.scope[field] = event.target.value;
      draft.scope.decision = "";
      dirty();
      renderScope();
    });
  }
  el("scope-decision").addEventListener("change", (event) => {
    const decision = event.target.value;
    draft.scope.decision = canMarkScope(draft, decision) ? decision : "";
    dirty();
    renderScope();
  });
  el("verdict").addEventListener("change", (event) => {
    draft.verdict = event.target.value;
    dirty();
  });
  el("open-notes").addEventListener("click", () => {
    try {
      const stored = JSON.parse(localStorage.getItem("aha_notes_v1") || "[]");
      notes = Array.isArray(stored) ? stored.filter((note) => !note?.deleted_at && typeof note?.text === "string").slice(0, 250) : [];
      const select = el("note-select");
      const options = notes.map((note, i) => {
        const option = create("option", str(note.title, 200) || "Notat uten tittel");
        option.value = String(i);
        return option;
      });
      select.replaceChildren(new Option(options.length ? "Velg notat …" : "Ingen lokale notater funnet", ""), ...options);
      el("note-picker").hidden = false;
      select.focus();
    } catch {
      el("status").textContent = "Lokale notater kunne ikke leses.";
    }
  });
  el("note-select").addEventListener("change", (event) => {
    if (event.target.value === "") return;
    const note = notes[Number(event.target.value)];
    event.target.value = "";
    if (!note) return;
    if (draft.note.text.trim() && !confirm("Bytte ut notatet og merkingene i arbeidsflaten?")) return;
    draft.note = { ...emptySource(), title: str(note.title, 200), text: str(note.text, 24000) };
    draft.answers = empty().answers;
    draft.scope = emptyScope();
    changed();
    renderAll();
  });

  el("example").addEventListener("click", () => {
    if (JSON.stringify(draft) !== JSON.stringify(empty()) && !confirm("Bytte ut arbeidsflaten med køeksemplet? Lagrede utkast endres ikke før du lagrer på nytt.")) return;
    draft = sanitize({
      note: { title: "Frivillignotat (eksempel)", text: "Vestinngangen hadde omtrent 20 minutters kø. Ved østinngangen tok det omtrent fire minutter. Notatet sier ikke hvem som hadde billett.", quote: "Vestinngangen hadde omtrent 20 minutters kø.", role: "supports" },
      article: { title: "Arrangementsrapport (eksempel)", text: "Ved samme tidspunkt hadde alle i vestkøen gyldig billett fra før. Det ble ikke solgt billetter i køen.", quote: "Ved samme tidspunkt hadde alle i vestkøen gyldig billett fra før.", role: "limits" },
      question: "Kan billettkjøp i vestkøen forklare den lange ventetiden?"
    });
    view = "note";
    el("scope-panel").open = false;
    el("source-editor").open = false;
    el("review-panel").hidden = true;
    el("review").setAttribute("aria-expanded", "false");
    renderAll();
    el("answer").focus();
    dirty();
  });

  el("save").addEventListener("click", () => {
    try {
      if (JSON.stringify(draft) === JSON.stringify(empty())) {
        el("status").textContent = "Det er ikke noe å lagre ennå.";
        return;
      }
      localStorage.setItem(key, JSON.stringify(sanitize(draft)));
      el("status").textContent = "Utkastet er lagret i denne nettleseren.";
    } catch {
      el("status").textContent = "Kunne ikke lagre utkastet. Arbeidet er fortsatt åpent på siden.";
    }
  });
  el("remove").addEventListener("click", () => {
    if (!confirm("Slette utkastet fra nettleseren og tømme arbeidsflaten?")) return;
    try {
      localStorage.removeItem(key);
      draft = empty();
      view = "note";
      el("scope-panel").open = false;
      el("source-editor").open = true;
      el("review-panel").hidden = true;
      el("review").setAttribute("aria-expanded", "false");
      renderAll();
      el("status").textContent = "Lokalt utkast slettet.";
    } catch {
      el("status").textContent = "Utkastet kunne ikke slettes.";
    }
  });
  renderAll();
})();
