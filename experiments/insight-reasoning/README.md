# Innsiktsmotor: modellstyrt kjerne – isolert forsøk

Dette er ikke V3 i produksjon. Ingen eksisterende ruter, biblioteker, personvernvalg,
innsiktsarkiv eller PR #1183 endres. Utgangspunkt er main 72a5c2f.

## Hypotese
En modell som leser begge kilder, formulerer en ny slutning, og får en separat
kritisk vurdering kan gi bedre innsikter enn en voksende katalog med særregler.
Dette er en hypotese, ikke et resultat. Eksakte sitater er nødvendige, ikke
tilstrekkelige. Modellens egen vurdering er ikke uavhengig faglig fasit.

## Forsøk
- Samme kildepar, spørsmål og konfigurerte modell i begge armer.
- Baseline: enkelt direkte svar. Ikke det faktiske ChatGPT-produktet.
- Forsøksarm: modellstyrt kandidat, eksakt kilde-ID/sitat, separat modellkritikk.
- Ingen temaspesifikke regexer, forhåndsproduserte svar eller automatisk omforsøk.
- Maks tre providerkall per sak, inkludert baseline. Ingen SDK-retries.
- Ingen automatisk lagring i AHA. store:false på modellforespørsler er ikke
  en garanti om leverandørens øvrige datahåndtering. Kun offentlige kilder.

## Måling før integrasjon
Frys 100 kildepar med URL, hentet dato, problemstilling og faglig vurderingsgrunnlag.
Fordel over eksempelvis historie, samfunn, økonomi, natur, språk, utdanning og
tverrfaglige problemstillinger. Inkluder irrelevante, motstridende og ufullstendige
par, og bytt én kilde i utvalgte kontrasttilfeller.
Hold minst 40 saker utilgjengelige for promptjustering.
Blind vurdering av begge arms svar, uten etiketter og i randomisert rekkefølge:
nyhetsverdi relativt til kildene, faktisk kildeavhengighet, faglig korrekthet,
avgrensning/usikkerhet og praktisk eller intellektuell betydning.
Gi hvert kriterium 0–2 og registrer alvorlige feil separat.
Avståelse på meningsløse par er positiv; på gode par er det tapt nytte.
Forslag til port: minst 80 % nyttige, korrekte på positive holdout-par,
ingen alvorlig ubegrunnet påstand, og minst 15 prosentpoeng mer nyttige svar
enn baseline. Rapporter også alle feil, antall avståelser, kostnad og ventetid.
Terskler er forslag, ikke målt resultat. Sammenlign også eksisterende V2 som egen arm
før erstatning, med samme kilder og modell der det er mulig.
Hvis hypotesen faller, behold eksisterende system og undersøk annen arkitektur.

## Kjøring
Offline kontrakt: node --test experiments/insight-reasoning/core.test.mjs
Reell modell: installer repoets avhengigheter, konfigurer AHA_RESEARCH_MODEL og
OPENAI_API_KEY uten å committe nøkkelen, sett AHA_PUBLIC_RESEARCH_OPT_IN=yes,
og kjør node experiments/insight-reasoning/run.mjs <corpus.json>.
Format: array av {id, public_sources:true, question, sources:[{id:"A",text,url},{id:"B",text,url}]}.
Utdata går til stdout for separat blind vurdering; ikke publiser rålogger.
Ingen modellkall eller faglig benchmark utført ved opprettelse.

## Fire sammenligningsarmer
Vanlig faglig KI-instruksjon, rå modellstyrt kandidat, kontrollert kandidat og
den faktiske eldre V2-handleren (PR #1183, låst til a2c7fd5f325d06b07d08d054c852b5a65191da9b).
Opprett separat ren checkout med `git worktree add --detach <v2-sti> a2c7fd5f325d06b07d08d054c852b5a65191da9b`
(etter å ha hentet den revisjonen). Sett AHA_V2_WORKTREE til denne stien før
run.mjs. Installer eventuelle avhengigheter i den separate checkouten.
V2 får samme modell, kilder og spørsmål (spørsmålet i context); den opprinnelige
V2-prompten trenger ikke vektlegge spørsmålet likt. Semantisk kontekst består av
ordrette utdrag, ikke en full Chat-analyse. V2s eksisterende deterministiske
snarveier beholdes. V2 får maksimalt to ekstra modellkall; hele forsøket maksimalt
fem per sak, uten automatisk SDK-retry. Manglende V2-resultat regnes som ufullstendig,
ikke avståelse. Dette er en sammenligning av syntesehandlerne, ikke hele AHA-produktet.
Kjør review.mjs pack-four results.jsonl corpus.json reviewer.json private-key.json
for å skjule alle fire armer. Behold nøkkelen lokalt. Gjeldende kalibrering
inneholder 16 parafraserte kildepar, ikke et urørt holdout. Ingen reelle modellsvar
er målt. Testene for adapteren benytter simulert handler, og kan ikke bevise at
den separate V2-checkouten fungerer med valgt modell eller leverandør.

## Start første liveprøve fra GitHub på iPad
Forsøksgrenen inneholder en separat pull_request-workflow som bare kjører når
en person med skrivetilgang setter etiketten `aha-live-research-opt-in` på PR #1442.
Etiketten kan opprettes under repository Issues > Labels om den ikke finnes.
Kontroller før start at repository-secret OPENAI_API_KEY er tilgjengelig for
Actions; ikke legg nøkkelen i kode, kommentarer eller Chat. Valgfri repository-
variabel AHA_RESEARCH_MODEL velger modellen; standard er gpt-4.1-mini, som i
server.js. Etiketten er eksplisitt godkjenning av en potensielt fakturerbar kjøring.
Ikke sett etiketten automatisk. Fjern og legg til på nytt bare for en ny godkjent prøve.
Kjøringen velger P01 og P05 (en positiv og en negativ kontroll), utfører offline
tester, laster låst V2-checkout, og gjør høyst ti SDK-kall totalt, maksimalt fem
per problemstilling. Ingen automatisk retry i SDK eller ny workflow-kjøring.
V2 kan gjøre null, ett eller to kall, den nye kjernen ett eller to, og baseline ett.
Modellens tilgjengelighet og Responses API-kompatibilitet må først verifiseres.
Det offentlige repoets Actions-artefakter kan være tilgjengelige for andre;
ingen private kilder eller brukerdata er tillatt. Råresultater/armnøkkel ligger
separat fra vurderingsmateriale, men dette er ikke tilgangskontroll mot en
vurderer som oppsøker nøkkelen. Artefakter slettes etter tre dager.
En teknisk grønn prøve er ikke faglig merverdi. Manglende resultater eller
providerfeil skal ikke tolkes som vellykket avståelse. Workflowen er ikke kjørt
med ekte nøkkel ved implementering.
