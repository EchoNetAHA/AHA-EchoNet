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
