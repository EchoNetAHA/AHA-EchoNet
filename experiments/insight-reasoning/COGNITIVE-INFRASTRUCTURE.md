# AHA: Innsiktsmotoren som kognitiv infrastruktur

Beslutning 2026-12-14: AHA AI står for faglig resonnement. Innsiktsmotoren er ikke en konkurrerende KI. Kunnskapsgeneratoren forvalter innhenting og foreslåtte oppdateringer til registrerte kunnskapsflater.

## Gjenbruk og ansvar

| Eksisterende komponent | Ansvar |
|---|---|
| association-bridge, graph-signals, tankekraft-work-register | Semantisk oppdagelse, kunnskapshull, arbeidskø |
| premise-register, investigation-catalog, reasoning-contract, quantity-check | Belegg, premisser, avgrensninger og strukturell etterprøving |
| mechanism-register, investigation-followup | Hypoteser og undersøkelser; ingen automatisk bekreftelse |
| research-agenda, research-worker-journal | Vedvarende forskningsarbeid og kontrollert innhenting |
| hosted-catalog-proposal | AHA AI som resonnerende tjeneste via eksisterende chat |
| generator-research-handoff, generator-review-bridge | Kunnskapsgeneratorens eksisterende redaksjonelle grensesnitt |
| core, legacy-v2, historiske forsøk | Bevares for sammenligning, ingen automatisk produksjonsaktivering |

## Første fungerende kobling

cognitive-cycle.mjs samordner eksisterende moduler uten en ny resonneringsalgoritme eller et nytt register.

1. planCognitiveCycle utfører et lokalt, avgrenset oppdagelsespass og avstemmer arbeidsregister og forskningsagenda. Graf- og likhetssignaler er ikke belegg.
2. Eksisterende beginWork og premissredaktør velger og kuraterer kilder.
3. delegateToHostedAha delegerer ett resonnement til eksisterende AHA chat. Krever eksplisitt opt-in og offentlig godkjente kilder. delegateCognitiveResearch er alternativt et injiserbart grensesnitt for AHA AI.
4. Eksisterende katalogkontroll gjenkjøres på oppdatert kontekst. Endrede kilder, tilbaketrukket samtykke, endret agenda eller ugyldig grunnlag blokkerer nye oppgaver. Ingen automatisk modellretry. Godkjent struktur er ikke faglig bekreftelse.
5. Gyldige forslag registreres som proposed i eksisterende forskningsagenda. Utilstrekkelig grunnlag gir ingen ny oppgave. Ingen automatisk publisering.
6. approveCognitiveResearch krever egen redaksjonell godkjenning og validerer faktiske målflater før agendaen oppdateres til queued. Bruk eksisterende generator-review-bridge og research-worker-journal videre.

## Neste integrasjonsgrense

Dette er første avgrensede integrasjon på forsøksgrenen, ikke en produksjonsutrulling. En faktisk planlagt prosess trenger en autoritativ snapshot-leser, vedvarende lagring med atomisk revisjonskontroll, låsing mot parallelle kjøringer, gjenopptak uten duplikate betalte kall og eksplisitt budsjett. Bruk eksisterende register og journal der de dekker behovet. Ikke aktiver automatisk ekstern behandling eller publisering. Ikke påstå at faglig merverdi er målt før uavhengig evaluering.

Test: node --test tests/aha-cognitive-cycle.test.mjs. Testfilen bruker den eksisterende testløperen. Hosted-testen simulerer HTTP; ingen modellkall i testene.


## V2 – vedvarende kognitiv arbeidsprosess

`cognitive-worker.mjs` lagrer den eksisterende arbeidskøen og forskningsagendaen i én atomisk checkpoint på en betrodd POSIX-vert. Ingen ny resonneringsmotor. Hver kjøring krever en komplett, autoritativ snapshot med eksplisitt offentlig/redaksjonell godkjenning for dokumenter og grafnoder. Ved tilbakekalt tillatelse fjernes avhengige poster; endret kilderevisjon gjør gamle arbeidsoppgaver stale, og endret tekst uten ny revisjon blokkerer kjøringen. Ingen kildeutdrag lagres.

Operatøren kan gjenoppta oppdagelse, åpne kuratering, registrere et kontrollert AI-forslag og godkjenne ruting til Kunnskapsgeneratoren. Redaksjonelle operasjoner krever gjeldende checkpoint-revisjon. En eksklusiv låsefil hindrer samtidige skrivinger. Etter prosesskrasj må en betrodd operatør verifisere at prosessen er stoppet før en gjenværende lås fjernes. Ikke bruk delte nettverksdisker eller flere verter. Kildesnapshot-leseren er ansvarlig for autoritativ tilgang og må levere komplette data; denne kontrakten er ikke en distribuert transaksjon.

En kjørbar lokal oppdagelsesrunde:

`node experiments/insight-reasoning/run-cognitive-cycle.mjs /private/state /private/snapshot.json`

Snapshot-format: {documents, graph:{nodes,edges}, completeSnapshot:true, completeGraph:true}. Dokumenter og grafnoder følger eksisterende skjema og må ha approved_for_local_analysis:true og public_research_approved:true. Ikke bruk en tom eller delvis snapshot som erstatning for utilgjengelig kilde. Planlagt drift og automatisk betalt delegering er ikke aktivert. CLI skriver kun aggregerte tall til stdout.

Dedikert offline CI: `node --test tests/aha-cognitive-cycle.test.mjs tests/aha-cognitive-worker.test.mjs`.


## V3 – videreføring og Kunnskapsgeneratorens kildekvitteringer

Oppdagelsesrunden gir nå en avledet prioriteringsliste for aktuelle undersøkelser: fortsett kildekuratering, vurder hypoteser, sjekk generatorens innsamlingsarbeid og vurder belegg. Eldste arbeid først; et aktivt forskningsforslag erstatter foreldresignalet i denne visningen. Ingen ny kø eller automatisk sannhetsvurdering.

`generator-receipt-snapshot.mjs` adapterer V16-generatorens ferdige kildekvitteringer og bruker generatorens egen validReceipt, en fast katalog og eksplisitt godkjente SHA-256-verdier. Bare kvitteringens faktiske utdrag blir kildegrunnlag; ingen syntetiske forbindelser, autentisitetsbevis eller faglig godkjenning. Inkomplett rapport blokkeres, ikke behandles som en tom snapshot. Testtransport er sperret med mindre testmodus velges uttrykkelig via API. Ingen ny innhenting eller modellkostnad.

Kjør på betrodd persistent vert med Node 22:

`node experiments/insight-reasoning/run-generator-cognitive-cycle.mjs /private/state /private/generator-report.json /private/approved-hashes.json /trusted/generator-checkout`

Godkjenningsfilen er et objekt med kilde-ID til eksplisitt vurdert hash; oppdateres bare etter ny redaksjonell vurdering. Bruk V16-rapport fra generatorens egen runner. Egen tilstand under generator-v16, ikke en komplett snapshot av alle AHA-flater. Manglende godkjenning blokkerer kjøringen; en operatør må fjerne eller erstatte tidligere godkjent snapshot ved tilbaketrekking. Ingen automatisk gjenbruk av en gammel rapport dersom den aktuelle rapporten mangler.

En operatørstyrt timer kan kalle kommandoen hver halvtime. For faktisk drift må betrodd vert, absolutte filstier, rapportleveranse med atomisk erstatning, godkjenningsforvaltning og varsling ved feil etableres. Ingen timer er installert eller aktivert. CI bruker generatorens faktiske kode fra pin f083da18d7529e02abaf500cedd846fd71ad5441 med syntetisk HTTP-transport og lokal SQLite; ikke et nytt live kilde- eller modellforsøk.

## V4 – levende kunnskapsorganisering

Gjenbruker association-bridge, living-collections og normalisering i
organization-delta, ikke nye liste-, sti- eller tankekartmotorer. Den
vedvarende kognitive arbeidsprosessen kan motta completeOrganization:true,
insights og subscriptions (eksisterende aha_living_collections_v1).
Hver innsiktsoppføring krever egen revisjon, eksplisitt offentlig
analysesamtykke og organization_source_refs med gjeldende dokument-ID,
revisjon og URL. Provisoriske forslag utelates; gamle kvalitetsporter
brukes fortsatt. Medlemskap er organisering, ikke faglig godkjenning.
Eksisterende fullstendige dokument- og grafsnapshots uten dette valgfrie
organisasjonsgrunnlaget kjører som før. Manglende organisasjonsgrunnlag
betyr utilgjengelig, ikke sletting. Generatorkvitteringer alene er ikke
godkjente innsikter og leverer ikke automatisk slike oppføringer.
Checkpoint lagrer bare SHA-256 av normaliserte identiteter, innhold og
medlemskap, ikke liste-/stititler eller kildeutdrag. Gjeldende visning
beregnes fra nytt snapshot. Endringer i samlinger og projeksjoner
rapporteres aggregert i CLI. Ingen automatisk produktoppdatering eller
bruk av private data. Fire nye restart- og revisjonstester dekker reelle
legacy-projeksjoner med syntetiske innsikter. Produksjonsgrensesnitt,
autoritativ snapshot-leverandør og planlagt kjøring gjenstår.

## V5 – revisjonskontinuitet ved utilgjengelig organisering

Midlertidig utilgjengelig organisasjonsgrunnlag beholder siste kjente
innsiktsfingeravtrykk i checkpointet, men brukes aldri til å rekonstruere
eller vise gamle innsikter. Ved neste komplette snapshot kontrolleres
revisjonsintegriteten før nye visninger beregnes. Fullstendig snapshot
erstatter de beholdte fingeravtrykkene; tilbakekalte eller foreldede
innsikter faller da ut. To regresjonstester dekker flere utilgjengelige
kjøringer, endring uten revisjon, og tilbakekalt kilde ved gjenoppretting.
Ingen nye modeller, lagringsregistre eller produksjonskoblinger.

## V6 – videreføring av grafundersøkelser

Åpnede grafundersøkelser inngår nå i den eksisterende avledede
Tankekraft-prioriteringen, med egne handlinger for videre undersøkelse
og gjennomgang. En pågående undersøkelse kan åpnes igjen uten å
opprette en ny oppgave eller endre tidspunktet for siste statusendring.
Signalet må fortsatt observeres og alle refererte noder må være godkjente
og ha samme revisjon. Midlertidig fravær av signalet suspenderer oppgaven;
endret revisjon eller tilbakekalling håndteres av eksisterende register.
Grafrelasjoner er fortsatt ikke kildebelegg og gir ikke modelltilgang.
Tre nye regresjonstester bruker en deterministisk grafdiagnostikk.

## V7 – forskningshukommelse fra eksisterende agenda

Den kognitive arbeideren gir nå en avledet forskningshukommelse fra
aktuelle, offentlig godkjente kilder og eksisterende forskningsagenda.
Åpne og avsluttede arbeidsstatuser telles separat; spørsmål, hypoteser,
begrensninger, alternativer og gjeldende kildereferanser kan gjenfinnes.
En uttrykkelig redaksjonell avvisning av et foreslått arbeid bruker
agendaens eksisterende dismissed-status under samme lås og revisjonskrav.
Avvisning betyr ikke faglig motbevis; lukking betyr ikke verifisert sannhet.
Visningen lagres ikke separat, og tilbakekalte kilder fjernes av eksisterende
avstemming. CLI rapporterer bare statustall. Tre regresjonstester dekker
omstart, avvisning og tilbakekalling. Forskningsgrenens nyere hypotesehistorikk
må samordnes før full faglig revisjonshistorikk kan kobles til denne visningen.

## V8 – samordnet hypotesehistorikk

De to utviklingslinjene er samlet på en isolert integrasjonsgren.
Eksisterende hypotesehistorikk er gjenbrukt direkte: med eksplisitt
completeHypothesisHistory:true og hypothesisHistories fra en betrodd
redaksjonell snapshot-leverandør kan forskningshukommelsen vise en
hashvalidert tidslinje med tidligere hypoteser, status og begrunnelser.
Alle kildereferanser i hele linjen må fortsatt matche godkjente offentlige
kilders revisjon, URL og utdragsfingeravtrykk. Ved ugyldig grunnlag skjules
hele linjen, også senere begrunnelser som kan inneholde eldre materiale.
Ingen historikk eller utdrag kopieres inn i kognitiv checkpoint. Endringer
under kjøringen blokkerer lagring. Hashkjeden er integritetskontroll, ikke
signatur eller uavhengig faglig verifikasjon. Tre nye regresjonstester.

## V9 – planlagt offline bakgrunnsdrift

`run-scheduled-cognitive-round.mjs` er et avgrenset scheduler-grensesnitt
for samme kognitive arbeider. Input er en atomisk levert JSON-konvolutt:
`{schema:"aha_cognitive_schedule_input_v1",generated_at:<UTC epoch ms>,snapshot:<komplett eksisterende snapshot>}`.
En betrodd kildeleverandør må sette generated_at etter faktisk innhenting
og godkjenningskontroll, ikke bare oppdatere et gammelt tidsstempel.
Standard maksimal alder er 45 minutter; fremtidige, manglende, ufullstendige
eller endrede snapshots avvises. Den samme eksisterende arbeidslåsen og
checkpointet hindrer samtidige skrivinger og dupliserte oppgaver.
Ingen modellkall, nettinnhenting eller automatisk publisering.

I `deployment/systemd/` ligger eksempel på brukertjeneste og halvtimes-timer
for en betrodd Linux-vert med vedvarende lokal disk, Node 22 og checkout
under ~/aha-checkout. Tilpass absolutte stier og Node-binær før eventuell
installasjon. Konvolutten må produseres eksternt; dette er ikke en
autoritativ kildeleverandør. Test først en manuell kjøring. For kontinuerlig
drift uten brukerinnlogging må vertens user manager/linger være konfigurert
av operatøren. Loggene inneholder bare statustall eller kontrollerte
feilkoder. Ved avbrutt prosess og gjenværende lås gjelder V2s manuelle
gjenoppretting; ingen automatisk sletting av lås eller replay.
Eksempelkonfigurasjon er ikke installert eller aktivert i produksjon.
Fire regresjonstester bruker eksisterende offline-arbeider.

## V10 – planlagt arbeid fra Kunnskapsgeneratorens kvitteringer

Den eksisterende generatorbroen støtter nå `--scheduled`, som bruker V9s
bakgrunnsarbeider med generatorens faktiske kvitteringsvalidator og eksplisitte
kildehash-godkjenninger. Ferskhet beregnes fra eldste retrievedAt i hele
katalogen, aldri filens endringstid eller ny kjøringstid. Fremtidige
kvitteringer, ufullstendig katalog, utdaterte kvitteringer og manglende
godkjenning blokkerer hele arbeidsrunden. Begge inputfiler inngår i
schedulerens uendret-kontroll. Arbeidsdata forblir i generator-v16, adskilt
fra AHAs generelle checkpoint. Ingen nye nettverks- eller modellkall.

`node experiments/insight-reasoning/run-generator-cognitive-cycle.mjs --scheduled /private/state /private/report.json /private/approved-hashes.json /trusted/generator-checkout`

Den betrodde checkouten må levere V16-kontrakten; nyere generatorversjoner
må valideres separat. En faktisk planlagt kildeinnhenting må levere ferske
rapporter og oppdaterte godkjenninger. Ikke installer tjenesten før dette
er etablert. Tre nye integrasjonstester benytter generatorens faktiske
V16-kode med syntetisk transport. Ingen produksjonsdrift er aktivert.

## V11 – forskningshukommelse i eksisterende AHA AI-resonnement

Den eksisterende hosted katalogruten kan nå få et avgrenset minne som
kontekst ved eksplisitt researchMemoryOptIn:true i tillegg til offentlig
forskningsopt-in. Bare samme kildepar og revisjoner kan gjenbrukes;
agendaoppgaver må også ha samme parent_task_id. Hypotesehistorikk må
passere eksisterende kjede- og kildekontroll. Maks fire agendapunkter
og tre historikklinjer med fire revisjoner, korte tekstfelt, ingen
reviewer-identiteter, ekstra kildeutdrag eller nye basis-ID-er.
Modellens katalog og utdata-validering er uendret. Historikk er data,
ikke instruksjoner eller faglig belegg. Før og etter delegasjonen
kontrolleres samme kontekst; endringer blokkerer registrering. Ingen
nytt modellendepunkt, automatisk betalt drift eller publisering. Fire
regresjonstester med injisert transport. Dette er forskningsrutens
integrasjon, ikke aktivering i alle AHA AI-produktflater.

## V12 – integrasjon mot gjeldende main

V11 og main 943e93b0bc608c0162c5a37230c6ea0d7414eae6 er samlet på isolert
forsøksgren via #1533. Begge opprinnelige historikker er bevart. Den
kognitive CI kjører samme generatorbro-testpakke både mot den integrerte
Kunnskapsgeneratoren og mot låst V16-referanse. Dagens generator har samme
V16-cycle-blob som referansen, men en endret kildeinnhentingsmodul; faktisk
kompatibilitet skal derfor testes, ikke antas. Syntetisk HTTP-transport i
begge kjøringer, ingen nye live-kilde- eller modellkall.

Faglig publiseringsport beholdes fra forskningskjernens README og #1442:
100 kildepar, minst 40 urørte holdout-saker, blind uavhengig faglig vurdering
og sammenligning med baseline og eksisterende V2. Eksisterende korpus har
16 kalibreringssaker og seks utviklingsoverføringssaker, ikke 22 holdout-saker.
Ingen påstand om faglig merverdi, ingen merge til main eller deploy. Før
kontinuerlig drift trengs også en betrodd persistent vert, aktuell autoritativ
snapshot-leveranse og verifisert operatørstyrt kjøring.

## V13 – faglig utviklingsprøvebank

Tolv nye utviklingssaker D07–D18, seks forskjellige kildesett med positive synteseoppgaver og negative kontrollspørsmål. Offentlige kildesider gjennomgått 14. desember 2026; norske parafraser, ikke ordrette originalsitater. Separat vurderingsrubrikk. Korpus utvidet fra 22 til 34 problemstillinger, ikke 34 uavhengige kildesett. Ingen av de nye sakene er urørt holdout; kontrastpar må holdes i samme datasplitt. Faglig uavhengig vurdering og live sammenligning gjenstår. Ingen modellkall. CI kontrollerer datastruktur og case-kontrakt, ikke semantisk kvalitet.

## V14 – videre faglig prøvebank

Tolv nye utviklingsspørsmål D19–D30 fra seks nye kildesett: epidemiologi, internasjonal beskyttelse, immaterielle rettigheter, astronomi, naturvern og grunnvann. Offentlige nettbaserte kildetekster kontrollert 14. desember 2026 og representert som norske parafraser. Separate vurderingsrubrikker; kontrastspørsmål deler kilder og skal holdes i samme datasplitt. Samlet 46 utviklingsspørsmål, ikke 46 uavhengige kildesett. Maks 60 utviklingsspørsmål ved målet 100 spørsmål, minst 40 urørte holdout-saker. Hvis publiseringsporten tolkes bokstavelig som 100 forskjellige kildepar, må unike sett telles særskilt. Ingen modellkall, uavhengig fagvurdering eller holdout-resultater i denne pakken.

## V15 – 60 utviklingsspørsmål

D31–D44: 14 nye spørsmål med syv nye URL-par. Samlet 60 utviklingsspørsmål, 34 forskjellige URL-par og 56 forskjellige URL-er (eksakt URL-identitet, ikke garanti for faglig uavhengighet). Kilder gjennomgått 14. desember 2026, norske parafraser. Det opprinnelige målet er 100 kildepar, ikke bare 100 spørsmål; ved bokstavelig partelling gjenstår 66 forskjellige par, hvorav minst 40 må være urørte holdout-par. Ikke lag holdout i offentlig utviklingsgren. Ingen nye modellkall, blind uavhengig vurdering eller produksjonsaktivering. CI kontrollerer struktur, ikke faglig merverdi.

## V16 – forskjellige utviklingskildepar

D45–D52: åtte nye, forskjellige URL-par med ett spørsmål per par, fire synteseoppgaver og fire avståelseskontroller. Offentlige kildesider åpnet eller kontrollert via tilgjengelig kildetekst 14. desember 2026; norske parafraser. Samlet 68 spørsmål og 42 forskjellige URL-par, 72 forskjellige URL-er. Dette er utviklingsdata, ikke holdout. Minst 40 urørte holdout-par må etableres separat av en uavhengig evaluator. Ingen modellkall eller faglige resultater; CI måler struktur og kildeidentitet, ikke faglig korrekthet. Antall URL-par er ikke garanti for statistisk uavhengighet.

## V17 – 50 forskjellige utviklingskildepar

D53–D60: åtte nye par, 76 utviklingsspørsmål og 50 forskjellige URL-par, 88 forskjellige URL-er. Norske parafraser basert på offentlig tilgjengelige kildetekster eller søkeutdrag kontrollert 14. desember 2026. BLS-sakens beregningsgrunnlag er eksplisitt avgrenset til tabell A-1, november 2026 er foreløpig; dynamisk URL kan senere vise ny måned. Ingen ny modellkjøring eller uavhengig fagvurdering. Strukturell CI er ikke semantisk verifikasjon. Ti utviklingspar og minst 40 separat innhentede holdout-par gjenstår. URL-identitet er ikke statistisk uavhengighet.

## V18 – utviklingsbanken på 60 kildepar

D61–D70: ti nye par, 86 spørsmål, 60 forskjellige URL-par og 106 forskjellige URL-er. Fem syntese-/beregningsoppgaver og fem avståelseskontroller i denne pakken. Kildetekster kontrollert mot offentlig nettindeks 14. desember 2026; norske parafraser av tilgjengelige utdrag, ikke fulltekstverifisering eller ordrette originalsitater. Den hypotetiske diagnostikksaken er en regneoppgave. Regresjonstesten kontrollerer alle korpusfiler mot separate rubrikker. Utviklingsbanken er nå ved planlagt 60-parsgrense, men minst 40 urørte par må leveres og vurderes separat av en uavhengig evaluator. Ingen modellkall eller faglig merverdi dokumentert. Eksakt URL-partelling er ikke garanti for uavhengighet mellom kilder eller problemstillinger. Publiseringsporten beholdes.

## V19 – frosset utviklingsgrunnlag og ekstern holdout-preflight

16 korpus-/rubrikkfiler låses med eksakte Git blob-identiteter fra V18. 86 spørsmål, 60 forskjellige URL-par. `evaluation-preflight.mjs` tar tre absolutte filstier utenfor checkout: ekstern corpus-JSON (40 H01–H99-ID-er, to offentlige kilder per sak), separat rubrikk (id, expected, basis; 20 insight og 20 abstain), og en erklæring (schema: aha_external_holdout_attestation_v1, independentSelection, noPromptTuning, originalSourcesReviewed, publicSourcesOnly alle true, evaluatorReference). Balanseringen er en fast designbeslutning før svar foreligger. Ingen gjenbruk av normaliserte URL-er, spørsmål eller kildeutdrag mot utviklingsbanken eller internt i holdout. URL-normaliseringen ser konservativt bort fra query og fragment. Semantiske duplikater, speil, indirekte overlapp og faglig uavhengighet krever fortsatt menneskelig kontroll. En erklæring er ikke autentisert bevis.

`node experiments/insight-reasoning/evaluation-preflight.mjs /private/holdout.json /private/rubric.json /private/attestation.json`

Kun aggregert kvittering med SHA-256 for corpus, rubrikk og erklæring; ingen rå holdout i repo eller CI. Fem offline tester med syntetiske data. Eksisterende blind.mjs og review.mjs gjenbrukes i senere vurdering; denne pakken kjører verken modell, blind vurdering eller publiseringsport. Den eksisterende run.mjs sammenligner forskningskjernen, ikke hele V11-kretsløpet; rettferdig evaluering av forskningshukommelse og V11 må etableres særskilt. Ingen påstand om at ekte holdout er levert eller godkjent.

## V20 – paret prøve av forskningshukommelsen

Ny memory-comparison.mjs gjenbruker V11s prepareCognitiveResearchContext,
prepareInvestigationCatalog, checkInvestigationDraft og runCatalogCase.
To armer med samme modell, kilder, kuraterte premisser, instruksjoner og
svarskjema; kontrollen får samme minnestruktur uten tidligere arbeid eller
hypoteser. Kun minneinnholdet varierer. Krever eksisterende aktuelt,
ikke-tomt forskningsminne, offentlig godkjente kilder, eksplisitt dobbelt
opt-in, innsprøytet transport og privat nøkkel til kjørerekkefølge.
Maks to modellforespørsler per sak, ingen omforsøk, ingen lagring av
forslag. Kontekst kontrolleres før og etter hver arm; ved endring eller
providerfeil returneres ingen delvis sammenligning. Blindet vurderingsark
bindes til faktisk input-hash og viser kildegrunnlag og kuraterte premisser;
armnøkkel holdes separat. Hash er integritetskontroll, ikke signatur.

Dette måler inkrementell verdi av minnekontekst i en kuratert forskningsrute,
ikke hele AHA AI eller verdien av å opparbeide minnet. Eksisterende minne
må være fryst før svarinnhenting, uten kjennskap til fasit; en uavhengig
evaluator må kontrollere eventuell lekkasje. Samme instruksjoner i begge
armer er en kontrollert forsøksbeslutning, ikke sammenligning med helt
ordinær chat. Fire offline regresjonstester bruker syntetiske modellsvar.
Ingen ekte modellkall, holdout-resultater eller produksjonsaktivering.

## V21 – blind vurdering av forskningshukommelsens merverdi

memory-review.mjs pakker planlagte saker til blind vurdering ved hjelp av eksisterende blindMemoryComparison, og bruker score fra blind.mjs med kontroll som baseline og minnearm som reasoning. Fem eksisterende kriterier, 0–2 per kriterium, alvorlige feil og faglig begrunnet avståelse. Hele saklisten må registreres før svarinnhenting; pakkens planhash beskytter mot utilsiktede endringer etter pakking, ikke mot etterfølgende valg av plan før pakking. Manglende eller blokkerte sammenligninger beholdes som manglende, og ufullstendige vurderinger gir ingen forbedringsrater. To ulike vurdererreferanser med erklært uavhengighet og blindhet; dette er ikke autentisert identitet. Vurderingsark og privat nøkkel holdes adskilt. Begge vurderernes resultater og uenighet rapporteres separat; ingen automatisk faglig godkjenning, gjennomsnitt som skjuler alvorlige feil eller publisering. Fire syntetiske offline tester. Faktiske holdout-data, uavhengige fagvurderere og reelle modellresultater gjenstår.

## V22 – registrert lokal evalueringsløype

registered-memory-trial.mjs kobler V19, V20 og V21 sammen. En privat POSIX-mappe utenfor repo (0700) inneholder corpus.json, rubric.json, attestation.json og contexts.json (array med {id,context}, eksisterende V11-kontekst for alle 40 saker). Hver kontekst må ha nøyaktig samme spørsmål og to kilder som holdout-saken, gyldig kuratering og eksisterende aktuelt ikke-tomt forskningsminne. Attestasjonen må også erklære memoryFrozenBeforeResponses og memoryCuratedWithoutRubric. Dette er erklæringer, ikke uavhengighetsbevis. Registrering låser innhold, katalog, minne og begge randomiseringsnøklene før svarinnhenting. Koordinatoren må oppbevare registreringshash separat.

Fra en betrodd checkout, med privat mappe etablert av operatøren:

```sh
node experiments/insight-reasoning/registered-memory-trial.mjs register /private/trial
AHA_PUBLIC_RESEARCH_OPT_IN=yes AHA_MEMORY_TRIAL_OPT_IN=yes node experiments/insight-reasoning/registered-memory-trial.mjs run-one /private/trial REGISTRATION_SHA256 H01
node experiments/insight-reasoning/registered-memory-trial.mjs finalize /private/trial REGISTRATION_SHA256
node experiments/insight-reasoning/registered-memory-trial.mjs report /private/trial REGISTRATION_SHA256
```

run-one er en potensielt fakturerbar operasjon, maks to forespørsler per sak og 80 for 40 saker i én registrering. Ingen automatiske omforsøk. Eksklusiv forsøksfil reserveres før transport; en prosess som avbrytes med reservasjon kan ikke kjøres om i samme mappe. Eksklusiv mappelås hindrer parallell kjøring/finalisering. Etter prosesskrasj må operatør verifisere at ingen kjøring pågår før eventuell manuell fjerning av låsen; ikke slett forsøksfilene. Filskriving er ikke en garanti mot strømbrudd eller ondartet lokal administrator. Ikke start ny mappe for å omgå prøveplanen.

Finalisering er bevisst irreversibel i programmet; manglende saker beholdes som manglende. Den skriver reviewer-sheet.json og separat privat reviewer-key.json. Bare arket og arkhashen sendes til fagvurdererne. review-a.json og review-b.json følger V21-formatet; report skriver evaluation-report.json uten automatisk publiseringsgodkjenning. Logg viser aggregater, ikke råtekst eller nøkler. Ved feil under filskriving kreves manuell kontroll, ikke automatisk omforsøk.

Tre offline integrasjonstester med 40 syntetiske kontekster, én gjennomført toarmsprøve med injisert transport, 39 manglende saker i rapport, omkjøringsvern og endringsvern. Ingen ekte holdout eller vurderere levert; ingen reelle modellkall. Kjøringen bruker et frosset, eksternlevert datagrunnlag, ikke en live autoritativ produksjonssnapshot. Den måler V11s minnebidrag innen kuratert forskningsrute, ikke hele AHA AI. Ingen produksjonsaktivering.

## V23 – fersk kildeinnhenting og vedvarende kognitiv runde

run-fresh-generator-round.mjs gjenbruker Kunnskapsgeneratorens V16 runCycle, faktiske kildevalidator og den eksisterende planlagte kognitive arbeideren. Hver kjøring oppretter en separat midlertidig SQLite-kø, slik at ferdige kildejobber fra en eldre runde ikke behandles som nye kvitteringer. Kun den dedikerte generator-v16 kognitive checkpointen beholdes. Midlertidige kjørefiler slettes etter runden, ikke den vedvarende checkpointen. Eksplisitt offentlig innhentingsopt-in og forhåndsgodkjent SHA-256 for alle kilder kreves. Godkjenningen kontrolleres før nettverk og gjennom arbeiderens eksisterende dobbelkontroll; endrede eller ikke-godkjente hashes blokkerer ny checkpoint. Ingen automatisk godkjenning, modellkall eller publisering. Dette er fortsatt V16s to faste offentlige RFC-kilder, ikke generell automatisk kildeoppdagelse.

`AHA_PUBLIC_ACQUISITION_OPT_IN=yes node experiments/insight-reasoning/run-fresh-generator-round.mjs /private/state /private/approved-hashes.json /trusted/generator-checkout`

Privat state-mappe (0700), eksklusiv ytre rundelås og separat eksisterende checkpointlås. Ved prosesskrasj må operatør kontrollere låsen før manuell gjenoppretting; ingen automatisk sletting av en aktiv lås. Eksempel på systemd-brukertjeneste og halvtimestimer i deployment/systemd/aha-generator-cognitive.{service,timer}, med Node 22 og vedvarende disk. Installering av eksempeltimer er en eksplisitt operatørbeslutning. Ikke installert eller aktivert her. Tre nye integrasjonstester med faktisk V16 SQLite og injisert HTTP-transport, kjøres mot integrert generator og låst V16 i CI. Ingen live HTTP eller modellkall i testene. Autoritativ godkjenning, driftsvert, overvåking og faktisk nettverkskjøring må fremdeles etableres. Ikke endre eksisterende produksjonsgate.

## V24 – faktisk driftsstatus for V23

`generator-operations.mjs run` omslutter den eksisterende ferske Generator-runden. Skriver én avgrenset lokal statusfil atomisk (midlertidig fil, filsync og rename), med kumulative forsøk, fullførte, blokkerte og avbrutte runder, sammenhengende feil og siste fullførte checkpointrevisjon. Eksklusiv ytre operasjonslås hindrer parallelle runder. Status registreres før kjøring; ufullført status blir synlig som forsinket/avbrutt etter fem minutter. Ved manuell gjenoppretting med låser kontrollert kan neste runde telle den forrige som avbrutt. Ingen automatisk fjerning av etterlatte låser. Status er ikke en revisjonssikker historikk eller garanti mot maskinkrasj.

`node experiments/insight-reasoning/generator-operations.mjs status /private/state`

Standardvindu: halvtimeintervall, ti minutter toleranse. Skiller aldri-startet, pågående, forsinket, blokkert, klokkeavvik, kun-test og frisk live-innhenting. En blokkering skjuler ikke siste vellykkede runde. Frisk betyr kun nylig vellykket fast-katalogrunde, ikke generell oppetid, kunnskapsverifisering eller AI-kvalitet. Ingen rå kildetekster, godkjenningshashes, stier eller rå feil i status. Systemd-eksempelet bruker nå overvåket inngang. Tre integrasjonstester med faktiske generator- og checkpointmoduler og injisert transport kjøres mot begge generatorversjoner. Ingen ekstern monitor, live server eller timer er installert; faktisk kunnskapsleveranse er fortsatt avgrenset til de to faste kildene. Faglig publiseringsport er uendret.

## V25 – utvidet arkivert kunnskapstilførsel fra Generator V32

Gjenbruker Generatorens faktiske V31-checkpoint og V32 continuation.sqlite gjennom continueResearch(maxRequests:0), som validerer kvitteringene og rekonstruerer rapporten. Ingen nye kildeforespørsler; generatoren kan initialisere sin egen kø. Ingen ny innhentingsmotor eller duplisering av kildearkivet. Godkjenning er eksplisitt begrenset til kilde-ID, kildehash og valgte utdragshasher, bundet til plan og opprinnelig checkpoint. Bare de valgte utdragene inngår i separat generator-v32 kognitiv snapshot; ikke-godkjente nye dokumenter utelates. Tilbaketrukket godkjenning fjerner kilden fra denne avgrensede, komplette snapshoten. Revisjonen omfatter både kildehash og utvalgshash. Samme kilde kan ikke få endret utdrag under samme revisjon. Kunnskapsstatus forblir ikke vurdert; ingen premissgodkjenning, faglig slutning eller publisering. Kildene har ikke registrert ferskhetstidspunkt i V32, så de behandles som arkivert undersøkelsesgrunnlag, ikke som fersk live-runde. Operatør må kontrollere aktualitet, semantikk og uavhengighet. Ingen modellkall.

Godkjenningsfil: {schema:"aha_generator_v32_local_approval_v1",checkpointDigest,planDigest,documents:[{id,sha256,excerptDigests:[...]}]}. Tillatelsen gjelder lokal kandidatundersøkelse i eksperimentet, ikke videre ekstern prosessering eller faglig godkjenning; ikke koble denne snapshoten til betalte delegasjoner uten separat gjennomgang. CLI:

`node experiments/insight-reasoning/generator-continuation-bridge.mjs /private/cognitive-state /private/generator-cycle /private/approval.json /trusted/generator-checkout`

Tre nye integrasjonstester bruker faktisk Generator V31/V32 fra main-revisjon d8cb8758208556a53a26e2446118ab73e8ad6345 med injisert transport; syntetiske dokumenter skal ikke forveksles med ekte kilder. Referanse-checkout er isolert, ikke en sammenslåing av generatorgrenene. Tester omfatter 3 til 8 dokumenter, tilbakekalling, endrede hashes og avgrensning til godkjente kilder. Ingen live-innhenting eller installert tjeneste. Eksisterende V16-kretsløp og faglig publiseringsport bevares.
