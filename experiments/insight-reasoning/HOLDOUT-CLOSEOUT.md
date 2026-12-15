# Faglig sluttkontroll – opprinnelig forsøksport #1442

Dette er en offline, lokal sluttkontroll av eksisterende firearmsforsøk, ikke et nytt forsøk, ny modell eller en beslutning om å publisere. Den opprinnelige, frosne utviklingssamlingen har 86 spørsmål og 60 unike kildepar. Innholdets kildeaktualitet og faglige riktighet følger ikke av Git-hashene. Eksternt valgte 40 urørte holdout-par (20 positive/20 negative) må tilføres av en uavhengig koordinator. Originalkildene må gjennomgås; ingen nye holdout-spørsmål skal velges av utvikleren etter å ha sett resultatene.

Den tidligere ikke-blinde diagnostikken av 22 saker (results/pairwise-diagnostic-22.json) ga baseline 8, ny kjerne 6, uavgjort 8. Positive saker: baseline 7, ny kjerne 1, uavgjort 3. Negative saker: baseline 1, ny kjerne 5, uavgjort 5. Dette er en kvalitativ, modellassistert utviklingsdiagnose, ikke blind faglig evaluering og ikke en måling av terskeloppnåelse. Ingen ny kvalitetsmåling er utført her.

## Praktisk prosedyre

Bruk en privat 0700-mappe utenfor checkout, alle filer 0600. Hold kildeutvalg, rubric og holdout-identitet fast før modellkjøring. Koordinator legger inn holdout.json, rubric.json og attestation.json etter eksisterende evaluation-preflight-kontrakt. Kjør eksisterende evaluation-preflight.mjs med de tre absolutte stiene og lagre den komplette JSON-kvitteringen som preflight.json. Dette er en strukturell kontroll, ikke autentisering av evaluatorens erklæring.

Etter separat eksplisitt godkjenning av modellbruk og budsjett kan koordinator bruke eksisterende run.mjs på den frosne holdout-filen, med låst, ren V2-checkout (a2c7fd5f325d06b07d08d054c852b5a65191da9b), identisk modell, ingen retries og inntil fem deklarerte kall per sak. Lagre resultatet i results.jsonl privat. Manglende/feilede armer blokkerer closeout, ikke en godkjent avståelse. Runnerens oppgitte revisjon og kall er ikke uavhengig autentisert. Ikke aktiver gamle live-workflows automatisk, og ikke legg nøkler, holdout eller råresultater i repoet.

    node experiments/insight-reasoning/holdout-closeout.mjs pack ABSOLUTE_PRIVATE_DIRECTORY

Dette krever komplette 40 saker og alle fire armer, samme modell, registrert preflight og låst V2-revisjon. Oppretter reviewer.json (160 blindede svar med kilder) og coordinator.json (hemmelig nøkkel, eksakte identiteter). Kommandoen oppretter også review-form.json med 160 tomme vurderingsrader, arkets SHA256 og tre uavkryssede erklæringer. Send kun reviewer.json og en egen kopi av review-form.json til hver av to eksterne fagpersoner, sammen med vurderingsinstruksene under. Ikke send rubric, coordinator eller råresultater. Filene opprettes eksklusivt; ved avbrutt pakkegenerering må koordinator kontrollere eventuelle delvis opprettede filer før ny kjøring, ikke overskrive en eksisterende vurderingspakke. Blindet etikett er ingen garanti mot gjenkjennelig skrivestil. Koordinator dokumenterer faktisk uavhengighet og fører opplysninger om kostnad og ventetid separat; den opprinnelige run.mjs rapporterer ikke full tokenkostnad.

Hver reviewer leverer et JSON-objekt:
- schema: aha_independent_holdout_review_v1
- reviewerReference: unik, privat referanse
- sheetSha256: SHA256 av JSON.stringify(reviewer.json-parset objekt), allerede fylt ut i den tomme review-form.json
- independentReview, armKeyUnseen, rubricUnseen: true bare dersom faktisk korrekt
- ratings: alle 160 kombinasjoner av id og label (X/Y/Z/W), novelty, both_sources, correctness, scope, usefulness (0/1/2), serious og abstained (boolske).

Fyll inn alle tomme felter i review-form.json, inkludert egen referanse og erklæringer som faktisk er oppfylt. Ikke endre id, label eller sheetSha256. Bruk kriteriene i README. Vurder faktiske utsagn mot originalkildene; en kandidat er ikke riktig bare fordi den har sitater. Registrer alvorlige ubegrunnede påstander separat. Skill nyttig avståelse fra tom blokkering. Ikke del rubrikkens forventede klasse med vurdererne. De skal gjøre egne faglige vurderinger.

    node experiments/insight-reasoning/holdout-closeout.mjs assess ABSOLUTE_PRIVATE_DIRECTORY

Legg returene i reviewer-1.json og reviewer-2.json. Kommandoen gjenskaper det eksakte blindmaterialet fra de opprinnelige inputfilene og hemmeligheten, sjekker alle identiteter og komplette vurderinger, og skriver closeout.json med aggregater, uenighet, nyttige positive svar, informerte negative avståelser, alvorlige feil og sammenligning mot både baseline og V2. Ingen revieweridentiteter eller råsvar i closeout. Blokkerte/avståtte positive svar kan ikke telles som nyttig kandidat. Foreslåtte terskler: minst 16/20 nyttige positive, minst 3 flere nyttige positive enn baseline, ingen alvorlige feil for ny kjerne; hver vurderer må oppfylle dem. Negativ forskjell mot V2 flagges separat. Resultatene er ikke et statistisk generaliseringsbevis. Endelig vurdering av uavhengighet, uenighet, kildeintegritet, V2, kostnad og faglig merverdi er en ekstern beslutning. Både publicationAllowed og mergeAuthorized er alltid false. Syntetiske CI-data er kontrakttester, aldri faglige funn.

## Aktuell teknisk status

Samlet #1600, sikkerhetsrevisjon 298d7c60788495cf1e88ee75706ee62865f69b48: 18/19 CI ved kontroll, begge npm-revisjoner null funn i både produksjon og alle avhengigheter (run 49531845615). Samordning 5d9cf1f85a61880c98944c6e0d6f9092be6a78bc bevarer tre nyere main-commits. Ny CI på sluttkontrollens head må verifiseres. Ingen live-modellkjøring, uavhengig holdout, faktisk vert eller produksjonsaktivering utført i denne runden.
