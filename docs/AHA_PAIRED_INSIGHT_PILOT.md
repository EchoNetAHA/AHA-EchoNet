# AHA: kildepar i syntese V2

Dette er en valgfri, skrivebeskyttet pilotkontrakt for den eksisterende
semantiske ruten. Énkildekall med `text` er uendret.

- Bruk `format: "aha_insight_synthesis_output_v2"` og
  `source_pair: { note: "<notat>", article: "<artikkeltekst>" }` i stedet for
  `text`. Samlet lengde følger eksisterende grense. Identiske kilder avvises.
- Send eksisterende `semantic_context`. Et kildeutsagn der må passe ordrett i
  minst én av kildene; konteksten er en lesestøtte, ikke belegg.
- På parresponsen angir `evidence_sources[i][j]` opphavet (`note` eller
  `article`) til `synthesis.candidates[i].evidence[j]`. Serveren bestemmer dette
  fra sitatet. Ingen sitater godtas på tvers av grensen eller fra begge på én
  gang. Hver kandidat trenger positivt belegg i begge kildene. Et forbehold
  alene teller ikke.
- Tom kandidatliste betyr at motoren ikke fant et resultat som kan vises.
  Ved `validation_status: "blocked"` ble alle forsøk avvist. Ikke gjør et nytt
  automatisk kall eller vis en avvist kandidat. Kildene lagres ikke av denne
  flyten, og kildeparet returneres ikke som heltekst.

Ordankeret er en nedre kvalitetsgrense, ikke en faglig garanti. En tolkning
kan fortsatt være feil selv om de siterte ordene er relevante. Den ordinære
klienten sender fortsatt enkeltkilder. Neste prøving er å velge to kilder
eksplisitt, vise hvert kildesitat ved riktig etikett og teste det på iPad.

Offline: `node --test tests/aha-synthesis-source-pair.test.cjs` bruker den
vanlige format-rutingen med syntetiske tekster og simulert modellsvar.
