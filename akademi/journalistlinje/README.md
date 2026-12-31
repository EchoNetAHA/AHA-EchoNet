# Journalistlinjen i Skrivekunstakademiet

[Åpne journalistlinjen](../../journalistlinje.html). Bygger på akademiets eksisterende [journalistikkmodul](../skrivekunst/aha.html#fag/journalistikk) og spesialisering i nyhetsjournalistikk. Dette er en faglig utvidelse i AHA, ikke et nytt parallelt akademi eller et formelt akkreditert studium.

## Fagkartet

Fagregisteret i `knowledge/journalistlinje.json` kartlegger 36 saksfelt, 30 sakstyper, 12 sjangergrupper, åtte metoder og fire forløp. Dette er akademiets egen arbeidsinndeling, ikke en etablert universell standard eller en påstand om at alle mulige saksfelt er uttømt. Nye områder legges til med stabile ID-er og begrunnet avgrensning. Hvert felt inneholder temaer, et sentralt undersøkelsesspørsmål, relevant kildegrunnlag og forslag til oppfølging. En sak kan ha flere felt.

| Dimensjon | Spørsmål | Eksempel |
| --- | --- | --- |
| Saksfelt | Hvilken del av samfunnet handler saken om? | Bolig, helse, musikk |
| Sakstype | Hva skjer eller undersøkes? | Forslag, gransking, trend, konflikt |
| Sjanger | Hvordan formidles arbeidet? | Nyhetsartikkel, reportasje, analyse |
| Metode | Hvordan undersøkes spørsmålet? | Dokumentarbeid, intervju, observasjon |
| Forløp | Hvordan skal saken følges over tid? | Enkeltsak, løpende sak, føljetong, periodisk oppfølging |

## Undervisningsløp

1. **Saksfelt:** Kartlegg aktører, makt, institusjoner og dokumenter. Lever en feltoversikt med åpne spørsmål.
2. **Sakstype:** Avgrens hva som undersøkes. Lever en problemstilling og avklar hva som kunne endre konklusjonen.
3. **Sjanger og metode:** Velg form ut fra oppgaven. Lever to ulike artikkelideer om samme sak med selvstendige bidrag.
4. **Sakstre:** Bygg minst fire artikkelplaner med forgrening og en oppfølging som bygger på flere forgjengere.
5. **Kildeopphav:** Skill gjenfortelling fra selvstendig bekreftelse. Lever en kildelogg med opphav, uavhengighet, usikkerhet og svar fra berørte.
6. **Oppfølging:** Angi neste spørsmål, ansvarlig rolle, kontrolldato og avslutningskriterium.
7. **Historikk:** Skill hendelse, publisering, rettelse og ny oppdatering. Lever en rettelsesnote og en oppdateringsnote med oversikt over berørte etterfølgere.
8. **Redaksjonell mappe:** Lever tre artikkelutkast, sakstre, kildegrunnlag og begrunnet valg av neste oppfølging eller avslutning.

De utdypede oppgavene ligger i fagregisteret og kan leses i journalistlinjens undervisningsvisning. Vurder problemstilling, dokumentasjon, selvstendige bidrag, redelig attribusjon, meningsfulle koblinger og begrunnet oppfølging. Gjennomføring her gir ikke automatisk et kursbevis og endrer ikke eksisterende prøvekrav.

## Sakstreverksted

Seks malfamilier dekker hendelse/etterspill, beslutning/gjennomføring, funn/etterprøving, konflikt/utfall, utvikling over tid og person/miljø/verk. Alle 30 sakstypene er koblet til en mal. Malene er redaksjonelle spørsmål og planlagte artikkelbidrag, ikke påstander om hva som vil skje. Fjern en malnode som ikke er relevant. Det er ikke et mål å produsere flest mulig oppfølginger.

En pil betyr **bygger på**. Den betyr ikke at den tidligere artikkelen er riktig, at en påstand er bekreftet, eller at hendelsene står i årsaksforhold. Et senere svar eller et motstridende funn kan bygge på spørsmålet i en tidligere artikkel. En rettelse må ikke skjules ved å lage en ny artikkel; den opprinnelige publiseringen og berørte avledede visninger må også gjennomgås.

Enkeltsaker kan stå alene. Føljetonger krever en redaksjonell plan for delene. Løpende saker følger faktiske nye opplysninger, og periodisk oppfølging gjentar en avgrenset undersøkelse med sammenlignbart grunnlag. En mal gir ingen grunn til å fremstille en planlagt utvikling som gjennomført.

Verkstedet lar studenten lage et tre, redigere titler, bidrag og koblinger, legge til oppfølginger, fjerne bladnoder, og fylle ut neste oppfølging. Grafer og tekstliste viser samme artikkelplaner. Sirkler og manglende foreldre avvises. Planen kan eksporteres/importeres som JSON eller lagres etter et eksplisitt valg i nettleseren. Ingen data sendes til en redaksjon eller publiseres. Nettleserlagring er ikke et beskyttet kildearkiv; bruk ikke fortrolige kildeopplysninger.

## Samarbeid med Paradisavisa og nyhetsbyråene

[Paradisavisa PR #645](https://github.com/Paradispartiet/Paradisavisa/pull/645) inneholder første forslag til et publisert saksregister og leserens sakshistorie. Journalistlinjen er opplæring og planlegging. Den eksporterte arbeidsplanen bruker eget skjema (`aha.journalistlinje.case-plan.v1`) og kan ikke regnes som en pakke med publiserte artikler.

Ved redaksjonell overføring må artikkelplaner knyttes til kontrollerte artikkel-ID-er, byrå/opphav, faktiske URL-er, publiseringsdatoer og bidrag. Uavklarte ideer blir i arbeidsplanen. Forholdet mellom plan og publisert artikkel må registreres eksplisitt. Integrering med privat redaksjonsrom og automatisk overføring er ikke aktivert her.

## Forvaltning

Fagdata vedlikeholdes i AHA. Importerte historiske akademifiler og manifestet endres ikke av denne utvidelsen. Journalistlinjen lenkes fra akademiets felles inngang. Nye saksfelt registreres etter gjennomgang av overlapp, manglende temaer og nødvendige underfelt. Dekningskartet må utvides og revideres gjennom faktisk redaksjonelt arbeid.

Kontroll: `node --test tests/aha-journalistlinje.test.mjs`. Nettleserprøven dekker fagfiltrering, sakstre, forgrening, eksport/import, lokal lagring, feil og små skjermer.

## Gjennomarbeidede øvingssaker

[Seks øvingssaker med sakstrær](../../journalistlinje-eksempler.html) supplerer fagkartet med kommunale vedtak, ulykkesoppfølging, tallkontroll, konsertdrift, forskningsomtale og portrettarbeid. Hver sak har et skjematisk tre med tekstalternativ, kildeplan, neste kontroll, avslutningskriterium, rettelsesvurdering og to flervalgsoppgaver med begrunnelse. Materialet er originalskrevet og oppdiktet. Det er formativ støtte til eksisterende utdanning, uten endring av prøver, progresjon eller tidligere bevis.
