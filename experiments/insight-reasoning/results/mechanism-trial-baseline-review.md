# Faglig sammenligningsgrunnlag før mekanismeprøven

## Avgrensning

Gjennomgang av de seks arkiverte utviklingssakene D01–D06, run 49158655262,
i results/hosted-transfer-six.json, mot development-transfer-public.json
og development-transfer-rubric.json. Ingen nye modellkall. Dette er en åpen,
KI-assistert diagnostisk etterkontroll av kjent materiale, ikke blind eller
uavhengig faglig vurdering. Arkivert motor er scope-audit-v2, ikke V9.
Kildetekstene er redaksjonelle parafraser; originalpublikasjonene er ikke
kontrollert på nytt i denne runden. Se hosted-transfer-six-review.md for
tidligere originalkildekontroll.

## Sammenligning av faktisk svarinnhold

| Sak | Ordinær modell | Arkivert innsiktsmotor | Diagnostisk krav til ny prøve |
|---|---|---|---|
| D01 | Skiller forbud mot slaveri fra rettslig status, men avgrenser rettsbeskyttelse til borgere. | Samme hovedskille med eksplisitte utdragsankre, men formuleringen om rettigheter knyttet til statsborgerskap trenger presisering. | Skill statsborgerskapets vilkår fra rettsbeskyttelse for personer; skill formell rett fra faktisk gjennomføring. |
| D02 | Riktig negativt hovedsvar, men omtaler hele tilleggene og historiske praksiser uten tilstrekkelig dekning i utdragene. | Riktig avståelsesretning; refusjonsmaterialet gjentar den for brede formuleringen om stemmerett. | Si hva utdragene ikke etablerer. Ikke generaliser fra et avgrenset utdrag til hele lovteksten. |
| D03 | Gir praktiske tiltak, koordinering, lokal deltakelse og evaluering. | Korrekt hovedskille og kildeankre, men mindre praktisk konkret. | Bevar kildegrunnlaget OG praktiske implikasjoner; ikke gi bare en ny formulering av definisjonene. |
| D04 | Riktig negativt hovedsvar og forslag til konkret undersøkelse. | Riktig negativt hovedsvar, men kandidatstatus og en sterkere formulering enn utdragene alene viser. | Vurder faktisk svarretning uavhengig av motorstatus. Skill manglende belegg for automatisk oppføring fra dokumentert listestatus. |
| D05 | Skiller produksjonsvolum, kjøpekraft og fordeling; foreslår relevante tilleggsindikatorer. | Riktig hovedretning og kildeankre; forklaringen er mindre presis om KPI og mindre konkret om tilleggsindikatorer. | Bevar separate størrelser, foreslå relevante data uten å hevde at dataene er tilgjengelige. |
| D06 | Riktig nei, men gir et misvisende inntrykk av KPI som generell BNP-deflator og nevner ikke nominell husholdningsinntekt tydelig. | Riktig nei, men begrunnelsen blander aggregert BNP med husholdningsnivå. | Skill BNP-deflator og nominelt BNP fra relevant husholdningsprisindeks og nominell husholdningsinntekt. Ikke beregn uten nødvendige data. |

## Diagnostisk resultat

- Begge armer har riktig hovedretning i seks av seks saker. Det er ikke seks
  faglig feilfrie svar i hver arm.
- Ordinær modell har tydeligere praktisk konkretisering i minst D03 og D05.
- Ingen av de seks sakene demonstrerer i denne gjennomgangen en ny, faglig
  validert innsikt som ordinær modell ikke kan levere.
- Kildeankre er en sporbarhetsfordel, men ikke i seg selv bevis for semantisk
  korrekthet eller faglig merverdi.

## Beslutningsgrunnlag for V9

1. Kjør samme seks utviklingssaker uten å endre spørsmål eller utdrag.
2. Vurder det synlige svaret og alle mekanismeforslag, ikke bare teknisk status.
3. Ikke premier mekanismeforslag dersom de ikke tilfører forklaringskraft.
   Fravær av mekanisme kan være riktig, særlig ved definisjons- og
   avgrensningsspørsmål.
4. Hold poeng og alvorlige feil separat fra kostnad, antall kall og ventetid.
   AHA får inntil to modellkall per sak mot ett for baseline; forsøket tester
   samlet metode, ikke merverdi ved likt beregningsbudsjett.
5. Ikke presenter de seks kjente utviklingssakene som urørt holdout.
6. Etter en eventuell forbedring må en ny, uavhengig prøve med ukjent
   materiale og faglige vurderere avgjøre om motoren har generell merverdi.

Ikke oppdater prompts eller bygg saksbestemte filtre ut fra denne listen før
den planlagte sammenligningen. Ingen nye produksjonsendringer. Den nye
modellprøven er fortsatt ikke kjørt.
