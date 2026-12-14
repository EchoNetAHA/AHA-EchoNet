# Fullført kalibrering: 16 offentlige kildepar

Kjøringene 49152835582 og 49156770537 er fullført, med henholdsvis 30/30 og
32/32 isolerte tester. Råresultater er arkivert i denne katalogen.
64 HTTP-forespørsler i de to fullførte kjøringene. Alle armene rapporterer
gpt-4.1-mini-2025-04-14. Avbrutte kjøringer er dokumentert separat.
Første seks saker brukte ett utdrag per kilde; siste ti tillot opptil tre.
Dette er en utviklingskalibrering, ikke en uavhengig holdout.

## Klassifikasjon, ikke faglig kvalitetspoeng

| Gruppe | Antall | Forventet utfall oppnådd |
|---|---:|---:|
| Positive saker | 8 | 7 godkjente kandidater |
| Negative saker | 8 | 7 begrunnede avståelser |
| Feil | 2 | P04 og P08 |

Ny kjerne: 8 kandidater (inkludert én feilaktig), 7 avståelser, 1 blokkering.
Publisert enkelttekstsyntese: 5 kandidater, 11 blokkeringer. Dette er ikke en
rettferdig direkte sammenligning med låst V2-kildeparmodus.
Ordinær KI svarer på alle 16. Ingen dokumentert faglig merverdi mot den
ordinære KI-en. Klassifikasjonstreff 14/16 er ikke en kvalitetsgrad.

## Manuell diagnostikk, siste ti saker

| Sak | Funn |
|---|---|
| P04 | Kritisk kontroll avviste en udokumentert kobling fra tredekke til luftkvalitet. Riktig kontroll av kandidaten, men motoren overså den gyldige syntesen: to forskjellige tiltak og helseutfall, uten beregnet samlet effekt. |
| P06 | Korrekt avståelse fra et tallfestet dødstall. |
| P07 | Korrekt skille mellom andel varme og andel arter. |
| P08 | Feilaktig godkjenning. Påstand om effekt på tvers av fag og læringsmål, mens eget forbehold sier at andre fag og mål ikke er undersøkt. Ordinær KI avviste universell påstand. |
| P10 | Relevant overvåkingshypotese; IPCC-utdraget kvantifiserer ikke en spesifikk tilpasningsgrense for forsuring. |
| P11 | Relevant skille mellom globalt og sektorielt nivå; ulike år og populasjoner må sies eksplisitt, og årsaker kan ikke utledes. |
| P13 | Korrekt avvisning av direkte omregning GW til GWh. |
| P14 | Relevant lokal planlegging, men 1,5 grader global oppvarming er ikke en lokal tiltaksgrense. |
| P15 | Korrekt avståelse: manglende tidsserie for ensomhet. |
| P16 | Korrekt avståelse: læringseksponering og sosial kontakt er forskjellige. |

Første seks saker er gjennomgått i hosted-calibration-six-review.md.
Resultatene er ikke blindet; ikke bruk dem som bevis på en generell forbedring.

## Beslutning for neste revisjon

Prioriter en generell spørsmåls- og omfangskontroll, ikke nye fagspesifikke
regler. Kandidatens hovedpåstand skal besvare spørsmålet og være forenlig med
egne forbehold. En kontrollør skal eksplisitt undersøke om en kandidat
tilskriver et resultat til flere fag, populasjoner, tidspunkter, enheter eller
utfall enn beleggene støtter. En avvist kandidat kan bety at en annen gyldig
syntese finnes; ikke likestill kandidatavvisning med faglig avståelse.
Evaluer dette i et nytt, separat forsøk mot frosset kalibrering og nye
ikke-gjenbrukte kildepar. Ikke integrer ny kjerne i produksjon nå.
