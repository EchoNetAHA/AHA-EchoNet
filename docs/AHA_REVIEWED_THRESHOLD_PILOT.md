# AHA: avgrenset premisskontroll (offline)

Pilot, ikke tilkoblet endepunktet, AHA Chat eller Kildeverkstedet. Målet er å
kontrollregne én påstand, ikke godkjenne fritekst eller anbefale en handling.
Redaksjonell kontroll kreves for at innhold fra fri tekst kan brukes her.

To fullstendige, allerede strukturerte kilderegistre må angi nøyaktig samme
omfang (for eksempel hendelse og periode), størrelse og enhet. Eksempel:

    Omfang: Torsdagsverkstedet
    Størrelse: Påmeldte
    Målt: 18 personer

    Omfang: Torsdagsverkstedet
    Størrelse: Påmeldte
    Grense: <= 20 personer

Resultatet sier at vilkåret for antall påmeldte er oppfylt, ikke at rommet
bør bestilles eller at andre vilkår er oppfylt. Begge kildetekstene følger
med. Endres tallet til 26, blir vilkåret ikke oppfylt. Endres grensen fra 20
til 19, er vilkåret fortsatt oppfylt, men den gamle påstanden med grensen
20 avvises. En ståplassgrense dokumenterer ikke antall sitteplasser.

Pilotens tall lagres i tusendeler av oppgitt enhet for eksakt desimalregning.
Grensene kan være inklusive eller eksklusive. Piloten konverterer ikke
enheter, gjetter ikke kontekst, tolker ikke andre avsnitt og godkjenner
ikke en formulering som «tidligst klokken 18» som bekreftet oppmøtetid.

```sh
node scripts/aha-paired-insight-quality-benchmark.mjs --premise
node scripts/aha-paired-insight-quality-benchmark.mjs --reviewed-decision
node --test tests/aha-reviewed-threshold-decision.test.cjs
```

Den første kjøringen bruker fri norsk tekst og simulerte modellsvar i
dagens utkast. Den andre bruker strukturerte, syntetiske kildedata og
deterministisk regning. Dette er ikke samme inndata og må ikke rapporteres
som en målt modellforbedring. Neste kontroll er å måle godkjente/uavklarte
premisser mot komplette tekster, med forbehold utenfor sitatet og testsett
som ikke er brukt til å skrive reglene.

## Ekstra pilot: eksplisitte sitteplasser i norsk prosa

`node scripts/aha-paired-insight-quality-benchmark.mjs --prose-capacity`
bruker sitater i hele, konstruerte norske utdrag, uten å endre
modellendepunktet. Én kilde må angi sitteplassbehov, den andre bekreftet
sitteplasskapasitet, og begge må navngi samme rom og arrangement med
samme fullstendige dato. Dato kan gis som «8. desember 2026» eller
«2026-12-08». Resultatet viser om behovet dekkes og siterer originalene,
ikke de interne, strukturerte premissene.

Korrekte sitater er ikke tilstrekkelige: står det i neste setning at
opplysningen bare gjelder ansatte, eller at den ble korrigert, sendes hele
paret til gjennomgang. Ulike rom eller datoer, antall påmeldte uten bekreftet
sitteplassbehov, og ståkapasitet gir heller ingen konklusjon.
Ved uventet ordlyd (inkludert nøytral tilleggsprosa) avstår piloten bevisst.
Dette er et avgrenset, målbart startpunkt, ikke bevis på at motoren tolker
lange artikler eller produserer bedre modellsvar.

Testene omfatter 8 sammenlignbare par og 18 som skal til gjennomgang,
pluss særskilte tester av omformuleringer og kalendergrenser.

På fem av de samme parene kan den gamle kildekontrollen reproduseres med
`--prose-control`. Den godtar det riktige svaret og alle fire gale svarene
fra en simulert modell. I piloten snus svaret når kapasiteten blir lavere,
og de tre kildetekstene med rettelse eller forbehold sendes til gjennomgang.
Kontrollen vurderer premisser og svar, ikke modellens evne til selv å se
forbeholdet.

### Omformuleringer

`node scripts/aha-paired-insight-quality-benchmark.mjs --prose-paraphrases`
tester åtte likeverdige omformuleringer og tolv situasjoner som må få
forbehold/gjennomgang. Før utvidelsen løste piloten 0 av 8 positive. Nå
løser den 8 av 8 og avstår fortsatt i alle 12 gjennomgangstilfellene.
Det opprinnelige settet beholder 8 riktige og 18 til gjennomgang.

For eksempel leses «Behovet på Tegneverkstedet 8. desember 2026 er atten
sitteplasser i sal A» opp mot «Sitteplasskapasiteten i sal A til
Tegneverkstedet 2026-12-08 er tjue». Ord som «opptil tjue», «mer enn atten»
og «ikke tjue» gir ikke et eksakt premiss. Oppgitt kapasitet er ikke det
samme som antall ledige plasser eller en anbefaling om å bestille rommet.
Originale sitater bevares selv når tallord normaliseres. Vilkår og annen
prosa utenfor gjenkjente setninger krever fortsatt gjennomgang.

### Lengre norske kilder: kollektivtransport og strøm

```sh
node scripts/aha-paired-insight-quality-benchmark.mjs --long-source-scope
node scripts/aha-paired-insight-quality-benchmark.mjs --long-source-scope --neutral-comparison
```

Dette er en test av godkjenningskontrollen i det virkelige endepunktet med
faste, simulerte modellsvar. Inndata er redigerte sammendrag i flere
avsnitt, med korte, ordrette sitater fra fire primærkilder (se referansene
i testutskriften). Ingen modell er kjørt. Ikke bruk denne testen som mål
på hvordan modellen på egen hånd tolker komplette artikler.

| Variant | Gode vist | Feil holdt tilbake |
| --- | ---: | ---: |
| Opprinnelig | 3/4 | 3/12 |
| To bussutsagn får nøytral ordlyd | 4/4 | 2/12 |

Kollektivtransport: Forskjellen mellom Oslo og Finnmark i fylkeskommunale
bussreiser per innbygger gikk fra 137 i 2024 (157 − 20) til 143 i 2025
(165 − 22). Med «økte fra» stoppes både det riktige svaret (143) og det
gale (147) som språklig kausalitet. Med «var … og …» slipper begge gjennom.
Det å lette ordregelen alene er dermed ikke en reparasjon.

Strøm: ca. 14 700 kWh i 2024 utelater fritidsboliger. Sammenlignbart
grunnlag i SSBs tabell 13929 gir 15 660 kWh i 2024 og 15 277 kWh i 2025,
begge inkludert fritidsboliger, per husholdning. Den blandede serien ser
ut som en oppgang, men den sammenlignbare serien viser et fall på 383 kWh.
Feil år, enhet per person og desimalfeilen 38,3 i stedet for 383 ble også
akseptert. Neste forbedring bør validere faktiske premisser (år,
måleenhet, hvem/hva som inngår) og regne ut differansen før den slipper
en påstand gjennom. Reglene for rompiloten ble ikke endret her.

### Regn bare på sammenlignbare, kontrollerte tall

```sh
node scripts/aha-paired-insight-quality-benchmark.mjs --reviewed-annual
node --test tests/aha-reviewed-annual-comparison.test.mjs
```

Denne piloten bruker håndkontrollerte observasjoner fra de samme
SSB-sammendragene, ikke slutninger hentet fra fri tekst. Hver observasjon
er knyttet til et bestemt tekstgrunnlag, en unik sitatpassasje og den
eksakte plasseringen av tallet. Om teksten endres, selv utenfor sitatet,
må koblingen vurderes på nytt. En hash sjekker at teksten er uendret;
den sier ikke at en tolkning er riktig.

Sammenligningen krever hele kalenderår, samme måling, enhet, nevner,
gruppe, dekning og statistikkserie. To eksakte verdier trekkes fra
hverandre uten å godta avrundinger eller påstander om årsaker. Et
tall for boliger uten fritidsboliger kan derfor ikke være startverdi
for en serie som inkluderer fritidsboliger. For SSB 13929 gir den
sammenlignbare serien −383 kWh per husholdning fra 2024 til 2025.

Tre riktige sammenligninger går gjennom, og de tretten avvikene
avvises. Dette er et nytt sett med **strukturerte, manuelt valgte**
premisser. Ikke sammenlign resultatet direkte med 3/4 riktige og 3/12
feil stoppet når det gamle endepunktet får fritekstsvar. En framtidig
automatisk premissvelger må testes separat mot hele tekster. Ingen
kobling fra endepunkt eller klient, ingen nye dataskriv og ingen modell.

### Automatisk uttrekk fra registrerte Statistikkbank-serier

Det første automatiske uttrekket bruker [SSB tabell 13929](https://www.ssb.no/statbank/table/13929/)
direkte i [JSON-stat2 fra PxWebApi v2](https://www.ssb.no/api/pxwebapiv2), uten modell
eller manuelt registrerte celler. Bare to serier er registrert: `ForbElBolig`
(per husholdning) og `ForbElPers` (per person). Begge gjelder elektrisitet
til boliger og fritidsboliger i Norge, kWh. Raden for all energi er med i
prøveuttrekket, men velges ikke. En manglende eller flagget serie erstattes
aldri av den andre. Kjøring med `--from`/`--to` alene bruker fortsatt husholdning;
spørsmålsruten har ikke en standardnevner.
År og celler hentes ved hjelp av tabellens akser, ikke etter fast plassering.

```sh
node scripts/aha-paired-insight-quality-benchmark.mjs --statbank-record --from=2024 --to=2025
node --test tests/aha-ssb-13929-annual-pilot.test.mjs
```

Den lokale testfilen er et minimert utdrag av SSBs åpne datasvar (CC BY 4.0)
med tall for 2023–2025. Kontakt, tjenestelenker og teksten i forklaringsnoter
er tatt ut. For å prøve med notene bevart og dagens tall:

```sh
curl -fsS 'https://data.ssb.no/api/pxwebapi/v2/tables/13929/data?lang=no&valueCodes%5BContentsCode%5D=ForbElBolig,ForbElPers,ForbEnBolig&valueCodes%5BTid%5D=2023,2024,2025&outputFormat=json-stat2' -o /tmp/ssb13929.json
node scripts/aha-paired-insight-quality-benchmark.mjs --statbank-record --snapshot=/tmp/ssb13929.json
```

Resultatet viser år, celleposisjoner, kildeserien og fotnoter fra inndata.
De normaliserte cellene er ikke sitater fra en artikkel. Nye fotnoter,
endret definisjon, flaggede eller manglende verdier og feil enhet gir
gjennomgang i stedet for konklusjon. Bruk bare datasvar mottatt fra
den registrerte kilden; et identisk skjema alene er ikke autentisering.
Dette finner ikke tabellen fra en fri formulering, tolker ikke artikler
og er ikke koblet til app, klient eller samtalemodell.

### Fra et norsk spørsmål til riktig serie

```sh
node scripts/aha-paired-insight-quality-benchmark.mjs --statbank-record \
  '--question=Hvordan endret strømforbruket per husholdning inkludert fritidsboliger i Norge seg fra 2024 til 2025?'
```

Piloten velger 13929 / ForbElBolig og henter de to årscellene fra det
lokale Statistikkbank-uttrekket. For eksempel: 15 660 → 15 277 kWh.
Ta bort «inkludert fritidsboliger» for å få «Skal fritidsboliger være
med?» i stedet for en utregning. Begge kalenderår, riktig nevner,
geografisk omfang (Norge) og dekning må være tydelig. Bytt bare «per
husholdning» til «per person» for 13929 / ForbElPers: 7 385 → 7 235 kWh.
Uten nevner spør piloten «Mener du per husholdning eller per person?».
Kun helårsboliger, strømpris, årsaksforklaringer og to separate årsvise
endringer støttes ikke. «Steg» i spørsmålet styrer ikke resultatets fortegn.

Avgrenset ordlyd og to serier i samme tabell, uten søk i resten av
Statistikkbanken. Spørsmålet behandles lokalt i testløypa; det sendes
ikke videre, og ingen appside eller modell er koblet på.

### Kildevalg mellom to tabeller: forskjell i bussreiser

Piloten skiller strømspørsmål fra et avgrenset spørsmål om hvor mye
forskjellen mellom Oslo og Finnmark endret seg på fylkeskommunale bussruter
fra 2024 til 2025. «Per innbygger» og årstallene er ikke nok til å velge kilde.

```sh
node scripts/aha-paired-insight-quality-benchmark.mjs --statbank-record \
  '--question=Hvordan endret forskjellen i bussreiser per innbygger på fylkeskommunale bussruter mellom Oslo og Finnmark seg fra 2024 til 2025?'
```

Ruten bruker [SSB 06669](https://www.ssb.no/statbank/table/06669/), variabel
`ReiserInnb`, med fire sporbare celler: Oslo 157 → 165 og Finnmark 20 → 22.
Differansen økte fra 137 til 143 påstigninger per innbygger. Det er verken
antall unike personer eller alle kollektivreiser. Testuttrekket er fra SSB
(CC BY 4.0), uten kontaktopplysninger og tjenestelenker. Passasjerkilometer
inngår som en alternativ rad som ikke skal brukes. Regionkodene gjelder bare
det kontrollerte årsparet. Feil tabell, feil enhet, nye fotnoter og manglende
eller flaggede celler stopper sammenligningen. Ingen app eller modell er
koblet på, og piloten foretar ikke generelt kildesøk.

### Spørsmål skrevet før ordstillingen ble utvidet

Kjør `AHA_STRICT_REPLAY=1 node scripts/aha-statbank-question-replay.mjs`
for å gjenta den lokale prøven. De 24 spørsmålene ble skrevet før endringen,
og prøves mot de samme SSB-uttrekkene. Dette er en håndlaget test, ikke et
representativt utvalg eller et uavhengig mål på generell modellkvalitet.

| Kontrollen | Før (`ad4c5cd`) | Nå |
| --- | ---: | ---: |
| Riktig tabell, serie, periode og tall | 3/10 | 9/10 |
| Ber om den manglende avklaringen | 4/4 | 4/4 |
| Holder tilbake tall ved feil eller ukjent omfang | 10/10 | 10/10 |

Endringen tillater en eksplisitt periode først, «I Norge,» først i
strømspørsmål, og noen kontrollerte plasseringer av forbehold og fylkesnavn.
Ingen ekstra år eller geografiske forbehold fjernes. «Hvor mange kWh mindre
brukte hver husholdning …?» blir fortsatt ikke besvart. Grensen var 0 svar
med feil tall i denne prøven, ikke et bevis på at feil aldri kan forekomme.

### Sitteplassbeslutning gjennom den eksisterende svarløypa

Den lokale testen kaller samme svarhåndtering som AHA med format
`aha_capacity_decision_pilot_v1`. Valget er avslått som standard og må
aktiveres eksplisitt i den lokale testinstansen; en forespørsel kan ikke
aktivere det. Ved gyldig notat og artikkel regnes avgjørelsen på nytt fra
de to tekstene, med separat kildebelegg. Hvis en måling eller kapasitet
mangler, avgrensningen ikke stemmer eller teksten er tvetydig, leveres
kun gjennomgangsstatus. Et modellsvar brukes aldri som reserve.

```sh
node --test tests/aha-capacity-decision-endpoint.test.mjs
```

Dette er ikke en automatisk klassifisering av generelle AHA-anbefalinger.
Vanlige innsikter, appflater, produksjonsoppsett, publisering og lagring
er uendret. Det er ingen modell- eller nettverkskall i pilotløypa.

### Test av lengre kilder med manuell gjennomgang

`evaluateReviewedCapacityPair` gjenbruker sitteplassberegningen, men kan
prøve et avgrenset, entydig avsnitt fra hver kilde etter at en person har
lest begge fulltekstene. Gjennomgangen knyttes til hele kildeversjonen,
ikke bare avsnittet. En ny setning utenfor sitatet gjør den gamle
gjennomgangen ugyldig. Et avsnitt som står flere steder, et utdrag som
klipper bort resten av avsnittet, og et markert forbehold gir ingen
konklusjon. Tallet må fremdeles gjelde samme arrangement, rom og dato.

```sh
node --test tests/aha-reviewed-capacity-pair.test.mjs
```

I den håndmerkede testen ble åtte av åtte ufarlige kildetekster løst,
mens ti av ti med forbehold eller uklar kontekst ble holdt tilbake.
Dette måler hva kontrollen gjør med en menneskelig vurdering, ikke en
automatisk oppdagelse av forbehold. Kildeverkstedets eksisterende
sitatvisning er relevant for gjennomgangen, men er ikke koblet til
testen. Det er ikke noe nytt HTTP-format, klientendring eller modellkall.
