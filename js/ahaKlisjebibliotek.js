// Pure, read-only catalogue functions. No storage, network or AI calls.
(function (root) {
  "use strict";
  const normalize = value => String(value ?? "").normalize("NFC").toLocaleLowerCase("nb-NO").trim();
  const tokenRx = /[\p{L}\p{N}\p{M}]+/gu;
  const tokens = text => Array.from(String(text).matchAll(tokenRx), m => ({
    word: normalize(m[0]), start: m.index, end: m.index + m[0].length
  }));
  const phraseKey = text => tokens(text).map(t => t.word).join(" ");
  function search(entries, query = "", category = "", assessment = "") {
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    return entries.filter(e => (!category || e.category === category) &&
      (!assessment || e.assessment === assessment) &&
      terms.every(t => normalize([e.expression, ...(e.variants || []), e.meaning, e.critical_analysis].join(" ")).includes(t)));
  }
  function createMatcher(entries) {
    const index = new Map();
    for (const entry of entries) {
      for (const phrase of [entry.expression, ...(entry.variants || [])]) {
        const words = phraseKey(phrase).split(" ").filter(Boolean);
        if (!words.length) continue;
        const group = index.get(words[0]) || [];
        group.push({entry, words});
        index.set(words[0], group);
      }
    }
    return function match(text) {
      const input = String(text ?? "");
      const parts = tokens(input);
      const result = [], seen = new Set();
      for (let i = 0; i < parts.length; i++) {
        for (const {entry, words} of index.get(parts[i].word) || []) {
          if (!words.every((word, j) => parts[i+j]?.word === word)) continue;
          const start = parts[i].start, end = parts[i+words.length-1].end;
          // Punctuation within a phrase may vary, but do not cross sentence boundaries.
          if (/[.!?\n]/u.test(input.slice(start,end))) continue;
          const key = entry.id + ":" + start + ":" + end;
          if (seen.has(key)) continue;
          seen.add(key);
          result.push({entry_id:entry.id,start,end,text:input.slice(start,end),
            context:input.slice(Math.max(0,start-70),Math.min(input.length,end+70))});
        }
      }
      // Nested variants of the same entry are one occurrence; distinct entry IDs remain candidates.
      const ordered = result.sort((a,b)=>a.start-b.start || b.end-a.end || a.entry_id.localeCompare(b.entry_id));
      const endByEntry = new Map();
      return ordered.filter(hit => {
        if ((endByEntry.get(hit.entry_id) ?? -1) >= hit.end) return false;
        endByEntry.set(hit.entry_id, hit.end);
        return true;
      });
    };
  }
  function related(entryId, relations) {
    return relations.filter(r => r.entry_ids.includes(entryId));
  }
  const api = Object.freeze({search,createMatcher,related});
  if (root.AHAModuleApi) root.AHAModuleApi.register("knowledge.klisjebibliotek",api,{version:1,exports:Object.keys(api)});
  root.AHAKlisjebibliotek = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
