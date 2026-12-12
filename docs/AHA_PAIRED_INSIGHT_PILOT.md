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

## Nettleserpiloten

Åpne `aha-innsikt-pilot.html` i testbygget. «Vis et eksempel» er en tydelig
merket demonstrasjon uten nettverkskall. For en forhåndsgodkjent modelltest
mot en AHA-server som har parkontrakten, kan testmiljøet åpne siden med
`?modell=1`. Bruk syntetiske tekster. Ett trykk sender begge utdragene som
hver sin kilde og tillater ett modellforsøk. Resultatet lagres ikke og kan
forkastes. En endring i kildene fjerner forrige resultat.

I parmodus returnerer motoren høyst én innsikt, ikke en kvote. En lokal
årsak i én av kildene kan ikke registreres som en kildebekreftet årsak til
sammenstillingen. «Hva du kan bruke innsikten til» viser modellens begrunnelse,
ikke et automatisk lagret tiltak.

## Skill mellom port og innsiktskvalitet

Kjør `node scripts/aha-paired-insight-quality-benchmark.mjs` på gammel og ny
revisjon med samme testfil. `--strict` er ment som et senere kvalitetskrav:
det feiler så lenge en håndmerket svak respons blir vist. Rapporter aksepterte
gode eksempler og avviste svake eksempler separat. Testen bruker simulerte
modellsvar i den ekte serverkoden. Den forteller hva porten slipper gjennom,
ikke hvor ofte modellen produserer gode svar.

Før en pilot med ekte modellsvar: behold samme kildepar, modell og oppsett
på tvers av versjoner. Vurder svar uten å se hvilken versjon de kom fra:
(1) bruker svaret en nødvendig opplysning fra hver kilde,
(2) gir sammenstillingen noe nytt og en konkret neste undersøkelse,
(3) er omfang, usikkerhet og årsak behandlet riktig,
(4) avstår motoren der kildene ikke kan kobles meningsfullt?
Et grammatisk velformulert sammendrag teller ikke som nyttig innsikt.

## Samme påstand før og etter bytte av kilde

Den utvidede kontrollen sammenligner eksplisitt sted, år, måleenhet og
nevner i de siterte premissene. Hver årsverdi må kunne knyttes til en
egen kilde, og forskjellen regnes med heltallsaritmetikk (tusendeler).
En eksplisitt rettelse rett etter det siterte tallet kan stoppe svaret;
koden dikter ikke opp en ny verdi. Særregelen gjelder gjenkjente
setningsformer, ikke fritekst generelt.

Kjør disse med samme testfiler på begge revisjonene. Tallene nedenfor
sammenligner med `54dab4a2`. Alle bruker simulerte kandidater mot den
ordinære, skrivebeskyttede par-ruten.

| Datasett | Gode vist før → etter | Svake stoppet før → etter |
| --- | ---: | ---: |
| `--frozen-pair-probe` (brukt til feilretting) | 8/10 → 9/10 | 5/13 → 13/13 |
| `--fresh-pair-holdout` (målt først, deretter brukt til feilretting) | 4/6 → 6/6 | 3/10 → 10/10 |
| `--unseen-source-swaps` (urørt etter måling) | 6/6 → 5/6 | 0/6 → 4/6 |

Ikke bruk siste datasett som grønt produksjonskrav. Det slapp gjennom
en utvalgsavgrensning uten eksplisitt rettelsesord og et befolkningsanslag
fra en smal spørregruppe med annen ordlyd. Det avviste også en riktig
ventetidssammenligning. Første datasett har fortsatt én avvist
sammenstilling om leveranser ved en stengt skoleport.

### Oppfølging: forbehold ved selve målingen

Kontrollen knytter et uttrykk som «verdien omfatter kun …» i påfølgende
setning til den siterte målingen så lenge begge er i samme avsnitt. Den
viser ikke en ubetinget sammenligning i slike tilfeller. Dette gjelder
ikke et forbehold om et annet tiltak. Både «ventetid» og «ventetiden»
tolkes som samme tidsmål; sted, gruppe, år og retning må fortsatt matche.
Anslag fra en uttrykkelig liten respondentgruppe prøves også når gruppens
størrelse står i en sideordnet setning.

- `--unseen-source-swaps`: tidligere 5/6 gode og 4/6 svake stoppet;
  etter retting av de målte feilene 6/6 på begge.
- `--scope-context-probe`: ny, uendret prøve mot `d7b4b7d`;
  gode svar 4/5 → 5/5, svake stoppet 4/7 → 5/7.
  Begrensning etter en mellomsetning og utelatelse av fritidsboliger
  uten «gjelder bare» blir fortsatt ikke fanget. Ingen modellsvar målt.

Neste arbeid: knytt forbehold til målingen ut fra kilde, avsnitt,
år/gruppe og henvisning i stedet for å telle avstand i setninger alene.
Legg inn kontrast der samme avsnitt omtaler to forskjellige målinger;
det riktige svaret må ikke stoppes på grunn av den andre målingens
forbehold. Frys et nytt sett før rutegodkjenning. For AHA Chat må en egen
lokal kontroll vise både hvorfor et svar holdes tilbake og hva brukeren
kan undersøke videre, uten å publisere et svakt svar eller lagre kildene.

### Forbehold etter en mellomsetning

Avgrensningen bindes til selve målepunktet. Den kan følge etter en kort,
eksplisitt merknad om avrunding i samme avsnitt. Når teksten sier at
noe er utelatt fra tallet for et bestemt år, må året stemme med kilden.
Avsnittsskille, nytt målepunkt eller uklar sammenheng bryter bindingen.
Dette er en kontroll av utsagn, ikke automatisk tolkning av hele artikler.

Tidligere `--scope-context-probe`: 5/5 gode, 7/7 svake stoppet etter
retting (mot 5/5 og 5/7 på `86014bd`). Ny uendret
`--paragraph-probe`: 5/5 gode før og etter, svake stoppet 0/4 → 2/4.
Neste robuste kontroll bør skille en metodesetning fra et nytt emne og
knytte også muntlige avgrensninger til korrekt mål, uten å arve dem fra
andre målinger. Ingen ekte modellkall i disse målingene.

I nettleserpiloten får kildeavvisning et neste steg: finn et relevant
utdrag fra hver kilde, sjekk at tallene gjelder samme gruppe og tidsrom,
eller se hva én kilde faktisk endrer ved lesningen av den andre.
Piloten viser ikke rå valideringskoder eller kandidaten som ble avvist.
Tomt, godkjent modellsvar er fortsatt forskjellig fra en avvisning
og fra at leverandøren ikke svarte. Piloten lagrer ikke kildetekstene.

### Test av ny konklusjon ved bytte av én kilde

En avgrenset tidskontroll kan etterprøve hvor mange minutter en planlagt
levering er før eller etter at en port åpner. Begge klokkeslettene må
komme fra hvert sitt sitat om samme sted og dato. Hvis tidspunktet i
én kilde endres, må retning og differanse regnes på nytt. Motstridende
tidspunkt andre steder i teksten stopper konklusjonen. Åpningstid er
ikke det samme som bekreftet bemanning eller faktisk levering.

På `--timing-probe` (nye, faste prøver med simulert modell og ekte
serverrute) ble alle fire gode svar beholdt. Svake svar som ble
stoppet: 0/6 → 5/6. Dato på ISO-form og eksplisitte klokkeslett er
avgrensningen. Et feil svar med en annen setningsstruktur slapp
fortsatt gjennom; testen viser ikke generell forståelse av tid.

Tidskontrollen bruker nå samme datonøkkel for «den 2027-06-30» og
«30. juni 2027», og sjekker at datoen finnes. Den normaliserer hvem som
kommer først, også når svaret begynner med porten i stedet for
leveringen. «En halvtime» og «en time» regnes som henholdsvis 30 og 60
minutter; det gjør ikke fritekst generelt etterprøvbar.

`--timing-probe` (nå brukt til feilretting) består 4/4 gode og 6/6 svake.
Ny, urørt `--local-day-probe`: 4/4 gode bevart, svake stoppet 0/5 → 4/5.
«Et kvarter» var fortsatt utenfor kontrollen. Alle vurderinger brukte
simulerte kandidater. Før bredere bruk bør tid og varighet normaliseres
som egne, siterte premisser, uavhengig av formuleringen i svaret.

Tidskontrollen skiller nå en gjenkjent sammenligning fra tolkningen av
varighet. «Et kvarter» og «én time og 15 minutter» behandles som
henholdsvis 15 og 75 minutter. Ukjent, omtrentlig eller negert varighet
i den avgrensede sammenligningen gir ingen bekreftet konklusjon.
Gyldige ISO-datoer kan belegge år skrevet med norsk datoform; den
spesifikke tidskontrollen krever fortsatt samme dag og sted.

Fast `--duration-probe`, samme tilfeller før og etter: gode 0/4 → 4/4,
svake stoppet 4/7 → 6/7. Forrige prøve `--local-day-probe` beholder 4/4
gode og stopper 5/5 svake. Nytt eksempel med leddsetningen først slapp
fortsatt gjennom. Dette er simulerte modellkandidater gjennom serverruten,
ikke et mål på modellens egen kvalitet eller generell språkforståelse.

Tidskontrollen leser nå ut rolle, sted, dato og klokkeslett fra kildene
før den leser tidskonklusjonen. Det hindrer en gjenkjent, datert
sammenligning av levering og portåpning i å gå gjennom bare fordi
setningen har friere ordstilling. Når AHA ikke kan sjekke utsagnet,
holdes det tilbake; den forsøker ikke å godkjenne en ny formulering
på egen hånd. Rene råd om mottak og planlegging testes separat.

I faste `--timing-proof` (serverrute, simulert modell) ble 5/5 gode
svar beholdt, og svake stoppet økte fra 1/4 til 4/4. Forrige
`--duration-probe` beholder 4/4 gode og stopper 7/7 svake. Dette
dekker bare daterte sammenligninger om gjenkjente leverings- og
portopplysninger. Manglende eller indirekte språksignaler kan fortsatt
slippe forbi; korrekt, men fri formulering kan bli sendt til ny vurdering.

### AHA Chat: respekter avskrudd lagring ved lenkelesing

Lenkeleseren kunne skrive både den innlimte lenken og kildeopplysninger
til den lokale kildeloggen selv om lagring var slått av. Begge veier
følger nå lagringsvalget, også når det slås av mens lenken leses.
Resultatet kan fortsatt brukes i den aktive analysen. Statusen skiller
en midlertidig lesing fra at kildeopplysninger ble lagret. Kontrollene
bruker ekte klientmoduler, en simulert nettleserlagring og et simulert
svar fra lenketjenesten; de dekker ikke alle lagringsveier i Chat.

### Tidsopplysninger inne i råd og senere kildeforbehold

Et råd med en påstand om tidspunkt i begrunnelsen må sjekkes som en
påstand. Et åpent spørsmål om rekkefølgen får fortsatt stå. Et planlagt
tidspunkt dokumenterer ikke hva sjåføren faktisk gjorde; venting
er derfor ikke bekreftet. En ny nedre grense for portåpning i neste
setning kan gjøre det siterte klokkeslettet ubrukelig. Den gir ikke et
nytt eksakt klokkeslett; kilden må avklares. En rettelse om servering
er ikke en rettelse om porten.

`--timing-assertions` gjenskaper en uavhengig, fryst prøve med
simulert modell: 5/5 gode beholdt, svake stoppet 2/7 → 7/7.
`--timing-assertion-transfer` ble frosset før endringen: 5/6 gode
beholdt, 1/4 → 4/4 svake stoppet. Det riktige rådet med «fordi»
stoppes fortsatt av den separate årsakssperren. Prøvene tester
port/levering og de angitte kildeformene, ikke all tidsforståelse.

The timing guard also applies to the abstraction, explanation and uncertainty
delivered with the candidate. A sound headline cannot license a conflicting
clock comparison or a claim of observed waiting elsewhere in the answer.
Explicit open questions and statements that a source does not answer a
question remain eligible; distinct assertions after a semicolon or a
contrast such as “, men” are checked separately.
The endpoint replays in `tests/aha-paired-timing-visible-fields.test.cjs`
exercise this using fixed synthetic source pairs and no remote model.
This is bounded to the timing relationships and source forms supported by the
pilot, not a general verifier of every assertion in those fields.

Explicitly grouped annual comparisons in the explanation fields now use the
same typed evidence checks as the main claim. A change to the measured group
in adjacent source text invalidates the statement even if both quoted values
are unchanged. Open questions are not treated as comparisons; an independent
claim after a contrast is checked. This reuses the typed annual parser and
does not broaden its metric coverage or the separate SSB electricity/bus paths.

Bounded checks for the registered electricity comparison and regional bus
gap also cover secondary assertions. Regional figures need the cited,
verbatim year-and-place rows before they can support a gap, even if the gap
happens to be correct. Open uncertainty is retained; a separate numeric
assertion after a contrast is checked. No new table selection or general
statistical language parsing is implied.

A short timing comparison in a secondary field may omit the venue or date
only when the same explicit venue and day are stated together in the main
answer. The calculation still requires independent exact cited role/clock
premises. An omitted venue is not inferred when the two texts support
multiple venues; an omitted date is not inferred from multiple dates or
from a date mentioned for another matter in a different sentence.

A bare before/after assertion only checks order; it does not assert a
minute count. Coincident times do not satisfy it, and a modifier such as
“rett før” does not automatically reduce to the bare comparison.

In Chat, the active knowledge view and research brief read the same article-derived
evidence flag as the interpretation output does. Neither displays
processed article evidence as a direct quotation when the user switches
views; exact excerpts from pasted text retain quotation marks.

The active Chat renderer checks a readable link against only the processed
evidence handed off by that exact analysis run. The submit URL stays the
analysis identity, export key and cached reference. The in-memory evidence
handoff is never serialized; it cannot be reused after switching source,
starting another run with the same URL, or restoring a copied payload.

During a source switch, the Chat view clears stale text before any new
evidence has been displayed. A save action from an old afterwork card
cannot bind its analysis to a new run or URL, even when reopening the same
source. If the renderer refuses a mismatched result, the runtime does not
re-enable export; correctly bound diagnostic exports remain supported.
When a restored link analysis lacks that transient evidence, the research
brief directs the reader to submit the link again instead of reconstructing
or turning cached points into quotations.

The link reader returns each asynchronous read to its own caller. Only
the newest link submission may set the current status and article snapshot.
A subsequent submission without a link invalidates that display handoff;
it does not grant or revoke any existing saving permission.

A direct weather-coverage comparison now uses separate, exact reports and
measurements at a named site. A dry-weather test does not refute a problem
reported in rain. If the test was in rain or its method is unclear, the
same claim that rain was not covered is not accepted. An explicit nearby
correction can make an otherwise exact quotation insufficient. This is a
bounded weather-scope check, not a general way to resolve disagreement.
A weather condition that was explicitly not used, or only proposed, does
not count as a measured condition.

Reported and measured times of day are compared only for the same room
at the same named site. Explicit morning and end-of-day observations can
support a follow-up; a measurement moved to the reported time invalidates
the same scope-gap assertion. Another room or a correction cannot silently
replace the needed premise. Explicit afternoon/evening conditions are
grouped as later in the day, not treated as automatically disjoint.

The visit-group comparison keeps waiting-time measurements separate from
complaints and from other groups mentioned in neighboring clauses. Wait
times measured for people with appointments cannot settle the walk-in
queue. An explicit correction of the measured group can invalidate a
previous citation without changing the quoted sentence.

A short recap of each source does not become an insight merely by adding
a generic instruction to investigate. For concrete morning/later
remeasurement advice, the two cited premises must refer to the same room
and named site, and must establish distinct day-parts. A question asking
what was measured is still useful when the comparison is not supported.
A general “what should we investigate?” question is not enough for this
recap case; a question tied to the actual measurement, place and time can
remain eligible without claiming the answer is known.
Likewise, a request to measure booked and walk-in customers separately
must be grounded in the quoted customer groups and the same service
location. A mention of those groups without a wait-time measure is not a
basis for the comparison.

An explicit “unchanged” or “no difference” conclusion for an annual
measure needs two independent, matching values, one unit and population,
and the same site. The same displayed rounded numbers may be stated as
such but do not prove the underlying measure was unchanged. This check
does not infer statistical significance or compare unspecified populations.
For explicit statistical significance claims, quote a reported test
outcome for the same measure, site, group and years, with no conflicting
reported outcome elsewhere in context. Matching observed values do not
establish statistical non-significance, and reporting non-significance
does not establish equality.
