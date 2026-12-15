# Faglig etterkontroll: seks faktiske kalibreringssaker

Kjøring 49152835582, 13. desember 2026. 30/30 isolerte tester; 24 HTTP-forespørsler.
Samme rapporterte modellversjon i alle armer: gpt-4.1-mini-2025-04-14.
Råresultater: hosted-calibration-six.json. Denne gjennomgangen er manuell,
ikke blind og ikke uavhengig av utviklingen. Ingen formell kvalitetspoengsum.

| Sak | Ny kjerne | Publisert syntese | Faglig observasjon |
|---|---|---|---|
| P01 | Godkjent kandidat | Blokkert | Ordinær KI gir mer konkret råd om forsinket vurdering. Ny kjerne har relevant syntese, men valgt utdrag dekker ikke påstanden om selvoppfattet hukommelse. |
| P02 | Godkjent kandidat | Godkjent kandidat | Alle svar overser den viktigste beregnede forskjellen: -2,45 % per husholdning mot -1,2 % samlet. Avklar avgrensning før årsak. |
| P03 | Godkjent kandidat | Blokkert | Ny kjerne skiller termisk og kjemisk belastning, men valgt B1 dekker ikke skallbyggingspremisset; B2 må inkluderes. Ordinær KI gir samme hovedinnsikt. |
| P05 | Begrunnet avståelse | Godkjent kandidat | Ny kjerne og ordinær KI avviser ubegrunnet årsak. Gammel syntese omtaler fravær av korrelasjon uten korrelasjonsdata i abstraksjonen. Ny kjerne bør også skille manglende dokumentasjon fra fravær av mekanisme. |
| P09 | Godkjent hypotese | Godkjent kandidat | Ny kjerne og ordinær KI skiller hypotese fra dokumentert effekt. Ingen av kildene viser effekt av kombinasjonstiltaket. Ordinær KI gir mer konkrete forslag til evaluering. |
| P12 | Begrunnet avståelse | Godkjent kandidat | Alle tre forklarer at aktivitetsdose ikke kvantifiserer ensomhetsendring. Ny kjerne klassifiserer dette tydelig som avståelse, ikke en ny positiv sammenheng. |

## Hva forsøket dokumenterer

- Ny motor: fire kandidater og to kildebelagte avståelser, alle godkjent av den samme modellens kritiske kontroll.
- Publisert enkelttekstmotor: to blokkeringer, fire godkjente kandidater.
- Alle seks svar fra ordinær KI foreligger. Vi har ikke dokumentert at ny kjerne er faglig bedre enn ordinær KI.
- Ingen av de fire positive kandidatene er uavhengig ekspertgodkjent.
- Utdragene er norske parafraser av offentlige kilder; «ordrett» gjelder forsøksmaterialet.
- Publisert enkelttekstsyntese er ikke den låste V2-kildeparhandleren.

## Neste prøve

Fullfør de ti gjenstående kalibreringssakene uten å endre motorens prompt eller
validering. Unngå å gjenkjøre allerede fullførte saker. Deretter må alle svar
vurderes med skjulte armidentiteter og samme rubrikk. Denne kalibreringen
inneholder kjente problemer; den må ikke brukes som urørt holdout.

To generelle hypoteser å undersøke i neste utviklingsrevisjon: behovet for flere
utdrag per kilde og eksplisitt beregning av relevante tallforskjeller.
Ikke bygg nye fagspesifikke regex-regler. Ikke endre motoren før vi har fullført
denne kalibreringsserien, slik at resultatene kan sammenlignes.
