// Explicit, ephemeral read-only preview of the current Chat draft.
// No submit handler, no persistence, no engine/agent request.
(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const draft = $("msg"), trigger = $("kl-chat-check"), panel = $("kl-chat-preview");
  if (!draft || !trigger || !panel) return;
  const status = $("kl-chat-status"), results = $("kl-chat-results");
  const api = window.AHAModuleApi.get("knowledge.klisjebibliotek", {version:1, required:true});
  const base = "knowledge/klisjebibliotek/";
  const names = ["nb.json","mechanisms.nb.json","depth-tests.nb.json","clarity-tests.nb.json","media-tests.nb.json","culture-tests.nb.json","logic-tests.nb.json"];
  let catalog = null, generation = 0;
  function el(tag, text) { const n = document.createElement(tag); n.textContent = text; return n; }
  function clear() { generation++; panel.hidden = true; results.replaceChildren(); status.textContent = ""; }
  draft.addEventListener("input", clear);
  $("kl-chat-close").addEventListener("click", clear);
  $("btn-send")?.addEventListener("click", clear);
  async function load() {
    if (!catalog) catalog = Promise.all(names.map(name => fetch(base+name,{credentials:"same-origin"}).then(r => {
      if (!r.ok) throw Error("Register unavailable"); return r.json();
    }))).then(([book,...models]) => {
      const entries = new Map(book.entries.map(e => [e.id,e]));
      const questions = new Map();
      for (const model of models) for (const m of model.mappings) {
        const q = questions.get(m.entry_id) || [];
        q.push(model.types[m.test_type || m.possible_function]); questions.set(m.entry_id,q);
      }
      return {entries,questions,match:api.createMatcher(book.entries)};
    }).catch(error => { catalog = null; throw error; });
    return catalog;
  }
  trigger.addEventListener("click", async () => {
    const ticket = ++generation, input = draft.value;
    panel.hidden = false; results.replaceChildren();
    if (!input.trim()) { status.textContent = "Skriv inn tekst først."; return; }
    if (input.length > 30000) { status.textContent = "Bruk en tekst på høyst 30 000 tegn."; return; }
    status.textContent = "Leser fagregisteret …";
    try {
      const c = await load();
      if (ticket !== generation || draft.value !== input) return;
      const hits = c.match(input);
      const groups = new Map();
      for (const h of hits) {
        const g = groups.get(h.entry_id) || []; g.push(h); groups.set(h.entry_id,g);
      }
      status.textContent = hits.length + " mulige frasetreff · " + groups.size + " ulike uttrykk" + (groups.size > 20 ? " – viser 20" : "");
      for (const [id, matches] of [...groups].slice(0,20)) {
        const e = c.entries.get(id), card = el("article","");
        card.className = "aha-panel";
        card.append(el("strong",e.expression),el("p",matches.length+" treff · "+e.category+" · "+e.status),
          el("p",matches[0].context),el("p",e.critical_analysis));
        for (const q of c.questions.get(id) || []) card.append(el("p",q));
        const a = el("a","Åpne i Klisjébiblioteket");
        a.href = "klisjebibliotek.html#"+encodeURIComponent(id); card.append(a); results.append(card);
      }
    } catch {
      if (ticket === generation) status.textContent = "Fagregisteret kunne ikke lastes. Prøv igjen.";
    }
  });
})();
