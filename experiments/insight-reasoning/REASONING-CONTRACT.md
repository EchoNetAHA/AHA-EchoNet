# Eksplisitt resonnementskontrakt – forskningslag

reasoning-contract.mjs kobler premissregisteret og tallregisteret til en
avgrenset, retningsbestemt avhengighetsgraf. Begge registre bygges fra
samme kildegrunnlag i hver evaluering.

## Stegtyper og kunnskapsstatus

| Steg | Resultat ved bestått kontroll |
|---|---|
| premise | premise_supported (redaksjonelt mappet kildestøtte) |
| change | calculated (beregning av sammenlignbare registrerte nivåer) |
| comparison | comparison_holds (strukturert tallrelasjon) |
| conjunction | conjunction_supported (samling av støttede ledd, ingen ny entailment) |
| interpretation | needs_semantic_review |
| hypothesis | needs_semantic_review |

Et semantisk steg må inneholde konklusjonsforslag, forbindelsen mellom
premissene og konklusjonen, avgrensning og neste undersøkelse. At de
underliggende leddene er støttet, gjør ikke den foreslåtte forbindelsen
sann. Den verifiseres ikke automatisk, og kan ikke brukes som et godkjent
premiss for neste slutning. Ukjente eller blokkerte avhengigheter
propageres. Kildespor følger den valgte konklusjonens avhengigheter,
ikke frakoblede noder. Ulike URL-er er ikke bevis for kildeuavhengighet.

## Arkivert utviklingsprøve

P02 gir en beregnet endring per husholdning på ca. -2,45 prosent (A)
og en oppgitt endring i samlet forbruk på -1,2 prosent (B). En
tolkning av forskjellen kan bygges med begge som eksplisitte premisser.
Den er likevel ikke automatisk faglig godkjent. Definisjoner og
populasjoner må undersøkes før en årsaksforklaring kan fremsettes.
P08 kontrollerer at en ugyldig tilskrivning til begge kilder blokkerer
den videre kjeden. P04 kontrollerer at to separate premisser ikke
beviser en felles kvantifisert helsegevinst.

## Avgrensning

Alle mappinger i denne runden er redaksjonelt konstruerte fra
utviklingsmaterialet. Testene verifiserer kontrakt og feilpropagering,
ikke modellens evne til selv å finne relevante premisser eller innsikter.
Ingen produksjonsrute, kostnadspolicy eller tidligere forsøksresultat
endres. Neste port er å teste en konkret metode for faglig vurdering av
slutningsbroer og alternativforklaringer, med et nytt vurderingsgrunnlag
som ikke brukes til prompttilpasning.
