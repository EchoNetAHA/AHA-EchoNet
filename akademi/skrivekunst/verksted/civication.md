# Civication – sammenhengende spillfortellinger

Arbeidsstandard for fiktive, realistiske scenarioer. Verdier i denne øvelsen er oppdiktede testdata, ikke verifiserte norske priser, lønninger eller spillets faktiske datastruktur.

## Oppgave C01: en vakt, en utgift og et valg

**Før – svak episode**

> Du har hatt en utfordrende dag. Sjefen vil snakke med deg, og du tenker over livet. Det er viktig å ta gode valg.
>
> A: Ta ansvar (+500 kroner).
> B: Prioriter deg selv (−300 kroner).

**Diagnose:** Konflikten er udefinert. Valgene har moralske merkelapper, mens beløpene mangler en hendelse som forklarer dem. Karakterens følelser og konsekvenser er påtvunget.

**Etter – fiktiv episode**

> Det er torsdag. Du er ferdig på jobb klokken fire da butikksjefen spør om du kan ta kveldsvakten fredag. En kollega er syk.
>
> – Fire timer, sier hun. – Jeg trenger svar før du går.
>
> Du har allerede avtalt å hjelpe en venn med flytting fredag. Vennen har leid varebil til klokken åtte. Du kan ta vakten, holde avtalen eller spørre om sjefen kan finne en annen løsning.

**Valg og virkninger (konstruert):**

| Valg | Umiddelbar hendelse | Senere konsekvens |
|---|---|---|
| Ta vakten | Fredag 16–20 reserveres til jobb | 4 timer registreres ved gjennomført vakt; lønn ved ordinært lønnsoppgjør; flytteavtalen må avklares |
| Hold avtalen | Fredag 16–20 forblir reservert | Ingen ekstra lønn; avtalen kan gjennomføres |
| Spør om deling | Ny dialog om bemanning | Ingen automatisk lønn eller vakt før avtale er bekreftet |

Ingen av alternativene gir eller trekker penger ved selve valget. Dersom vakt bekreftes, må timene gjennomføres og bare betales én gang. Konsekvenser skal følge av hendelser, ikke av forfatterens vurdering av spilleren.

## Tilstandskontrakt – pedagogisk modell

| Felt | Regel |
|---|---|
| startdag, tidspunkt | Skal passe foregående scene |
| karakter, arbeidsforhold | Skal finnes i scenarioet |
| avtaler | Ingen uvarslet dobbeltbooking |
| valgkrav | Kontroller tilgjengelighet og nødvendige ressurser |
| tilstandsendring | Skille bekreftet avtale fra gjennomført handling |
| økonomisk virkning | Skill opptjent lønn, utbetaling og utgift |
| videre scene | Må lese faktisk valgt utfall |
| idempotens | Samme hendelse kan ikke utløse dobbelt utbetaling |

Dette er ikke et forslag til å erstatte eksisterende kodekontrakt. Bruk spillets faktiske økonomi- og tidsmodell ved integrasjon.

## Oppgave C02: kontinuitet og dialog

**Svak:** På dag 8 sier kollegaen at dere aldri har møttes, selv om dag 3 etablerte at dere jobbet sammen.

**Bedre:** «Vi hadde stengevakten sammen på mandag, ikke sant?» Bare vis replikken dersom scenarioet faktisk har registrert det møtet. Ellers bruk en nøytral presentasjon. Ikke trekk inn et minne som spilleren aldri har opplevd.

## Praktisk sjangermal

Situasjon → konkret behov eller konflikt → karakterenes mål → realistiske alternativer → synlig umiddelbar respons → registrert tilstand → senere konsekvens. Varier rytme og form; ikke gjør alle episoder til samme mekaniske beslutning.

Bruk M02 og M14 til meningsfulle vendinger, M08 til miljø som påvirker handlingsrom, M15 til perspektiv og M07 til å skille uttalte forventninger fra faktiske hendelser.

**Stopp:** selvmotsigende tidslinje, umulig valg, ubegrunnet økonomisk effekt, dobbeltbelønning eller videre dialog som overser spillerens valg. Kvalitetsvurdering omfatter både litterær troverdighet og funksjonell sammenheng. Ingen av øvelsene er kjørt mot Civications faktiske spillmotor.
