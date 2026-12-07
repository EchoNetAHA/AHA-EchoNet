const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const host = { module: { exports: {} } };
vm.runInNewContext(fs.readFileSync("js/ahaKildeverksted.js", "utf8"), host);
const { exact, canReviewBoth, check, sanitize } = host.module.exports;
const fixture = () => sanitize({
  note: { title: "Kønotat", text: "Vestinngangen hadde 20 minutters kø.", quote: "20 minutters kø.", role: "supports" },
  article: { title: "Adgangsrapport", text: "Alle i vestkøen hadde billett fra før.", quote: "Alle i vestkøen hadde billett fra før.", role: "limits" },
  question: "Forklarer billettkjøp køen?",
  answers: {
    note: "Køen var lang, men notatet sier ikke hva som skjedde i køen.",
    article: "Ingen trengte å kjøpe billett, men vi kjenner ikke ventetiden.",
    both: "Vestkøen tok 20 minutter selv om alle hadde billett. Sjekk om skanning eller bemanning skapte flaskehalsen."
  },
  verdict: "both"
});

test("source-bounded quote check normalizes line breaks but rejects modified or nonlocal wording", () => {
  assert.equal(exact({ text: "A.\r\nB.", quote: "A.\nB." }), true);
  for (const quote of ["Motsatt.", "a.", " ", "A. B."]) assert.equal(exact({ text: "A.\nB.", quote }), false);
});

test("counter-evidence is accepted for a human assessment, never as automatically proven causality", () => {
  const draft = fixture();
  assert.equal(canReviewBoth(draft), true);
  assert.equal(draft.verdict, "both");
  assert.match(check(draft), /Sjekk om forskjellen/);
});

test("identical sources, unrelated context, unsupported quotes and one-source answers cannot pass the structural check", () => {
  const cases = [
    d => { d.article = { ...d.note }; },
    d => { d.article.role = "context"; },
    d => { d.article.quote = d.note.quote; },
    d => { d.answers.both = " " + d.answers.note.toUpperCase(); },
    d => { d.answers.article = ""; },
    d => { d.question = ""; }
  ];
  for (const edit of cases) {
    const changed = fixture();
    edit(changed);
    assert.equal(canReviewBoth(changed), false);
    assert.equal(sanitize(changed).verdict, "");
  }
});

test("a manual weak verdict is retained with weak material", () => {
  const draft = fixture();
  draft.note.role = "context";
  draft.verdict = "weak";
  assert.equal(sanitize(draft).verdict, "weak");
});

const { canMarkScope, scopeStatus } = host.module.exports;
const scopeClause = "Alle som svarte, var allerede medlem i en sykkelklubb.";
const scoped = () => sanitize({
  article: { text: "40 prosent syklet til jobb.\n\n" + scopeClause },
  question: "Gjelder tallet alle 30–39-åringer?",
  answers: { both: "40 prosent syklet til jobb." },
  scope: { target: "Alle 30–39-åringer", group: "Sykkelklubbmedlemmer", quote: scopeClause }
});

test("a narrower sample is a manual warning even with a correctly quoted number", () => {
  const draft = scoped();
  assert.equal(canMarkScope(draft, "narrower"), true);
  draft.scope.decision = "narrower";
  assert.match(scopeStatus(sanitize(draft)), /Ikke bruk dette tallet for hele gruppen/);
});

test("scope evidence must be unique and literal in the article, not just in the note", () => {
  const draft = scoped();
  draft.note.text = scopeClause;
  draft.article.text = "40 prosent syklet til jobb.";
  assert.equal(canMarkScope(draft, "same"), false);
  assert.equal(canMarkScope(draft, "unclear"), true);
  draft.article.text = scopeClause + " " + scopeClause;
  assert.equal(canMarkScope(draft, "narrower"), false);
  draft.scope.decision = "narrower";
  assert.equal(sanitize(draft).scope.decision, "");
});

test("legacy drafts and evidence-free uncertainty remain usable", () => {
  assert.deepEqual({ ...sanitize({}).scope }, { target: "", group: "", quote: "", decision: "" });
  const draft = scoped();
  draft.scope.group = "";
  draft.scope.quote = "";
  assert.equal(canMarkScope(draft, "same"), false);
  assert.equal(canMarkScope(draft, "unclear"), true);
  draft.answers.both = "";
  assert.equal(canMarkScope(draft, "unclear"), false);
});

const { quoteContext } = host.module.exports;
test("context retains the original neighboring paragraphs around one quote", () => {
  const source = { text: "Ikke dette.\r\n\r\nFør.\r\n \r\nHer står tallet. Tekst.\r\n\r\nDette gjelder bare klubbmedlemmer.\r\n\r\nIkke dette heller.", quote: "Her står tallet." };
  const ctx = quoteContext(source);
  assert.equal(ctx.before, "Før.\n \n");
  assert.equal(ctx.quote, "Her står tallet.");
  assert.equal(ctx.after, " Tekst.\n\nDette gjelder bare klubbmedlemmer.");
  assert.equal(ctx.cutStart, true);
  assert.equal(ctx.cutEnd, true);
});

test("unknown or repeated quote does not get an arbitrarily picked context", () => {
  assert.equal(quoteContext({text:"Gjentatt.\n\nGjentatt.",quote:"Gjentatt."}),null);
  assert.equal(quoteContext({text:"Dette er kilden.",quote:"Et endret sitat."}),null);
  assert.equal(quoteContext({text:"abc",quote:" "}),null);
});

test("a long paragraph is bounded and a quote spanning paragraphs stays unchanged", () => {
  const q = "Dette var målingen.\n\nMerk resultatet.";
  const r = quoteContext({text:"x".repeat(800)+q+"y".repeat(800),quote:q});
  assert.equal(r.before.length,600);
  assert.equal(r.after.length,600);
  assert.equal(r.quote,q);
  assert.equal(r.cutStart,true);
  assert.equal(r.cutEnd,true);
});
