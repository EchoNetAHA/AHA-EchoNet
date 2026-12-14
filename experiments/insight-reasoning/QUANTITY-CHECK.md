# Separat matematisk kontroll – utviklingsbeslutning

Koden i quantity-check.mjs er en isolert, deterministisk regnekjerne for eksplisitte
uttrykk. Ingen HTTP-kall eller nye modellkall. Den forsøker ikke å gjenkjenne
matematiske påstander i fritekst med særregler.

## To dokumenterte kalibreringsproblemer

P13: 700 GW og 700 GWh har ulike dimensjoner. 700 GW i 0,5 timer tilsvarer
350 GWh, og 700 GW i 2 timer tilsvarer 1400 GWh, ved konstant effekt.
Dette er hypotetiske moteksempler, ikke faktisk produksjon. Uten tidsforløp og
utnyttelse er den faktiske energimengden ukjent. Ingen generell 1:1-ulikhet kan
utledes.

P02: 15 660 til 15 277 kWh per husholdning er 383 kWh ned, eller 2,4457 prosent.
Oppgitt samlet strømforbruk falt 1,2 prosent. Differansen i endringsratene er
omtrent 1,25 prosentpoeng. Dette identifiserer ikke årsaken eller husholdningstallet:
serienes populasjon, avgrensning og datadefinisjon må først sammenlignes.

## Kontrakt

- calculate: calculated, unknown, invalid.
- compareQuantities: holds, does_not_hold, unknown, invalid.
- Uttrykk er avgrensede trær med referanser, literaler og regneoperasjoner.
- Enhetsskala, dimensjon og eksplisitt toleranse kontrolleres maskinelt.
- Ukjente enheter, manglende input og nullnevner gir ikke konstruerte resultater.
- Ingen automatisk uthenting, tolkning eller godkjenning av faktapåstander.

Dimensjonslikhet er nødvendig, ikke tilstrekkelig: to tall kan ha samme enhet
og likevel gjelde ulike år, geografier, nevnere eller definisjoner. Inputene må
derfor ha separat kildebelegg og faglig sammenlignbarhet før beregningen kan
brukes som innsikt. En matematisk riktig beregning beviser heller ikke kausalitet.

## Neste port

Test den eksplisitte uttrykkskontrakten og deretter et separat kildebundet
tallregister (eksakte utdrag, periode, populasjon, måleenhet). Før en modell
foreslår uttrykk, må hver operand kunne kobles til et dokumentert input eller
en tydelig merket hypotetisk verdi. Bruk ikke gamle diagnoseeksempler som bevis
på generell språkforståelse. Ikke integrer i produksjon før denne porten er testet.

## Kildebundet register – implementert som eget forsøkslag

quantity-register.mjs krever redaksjonelt mappede observasjoner med eksakt
utdrag, talltoken, enhetstoken og posisjon. Verdien leses fra tallet i teksten,
ikke en separat modellgenerert verdi. Forkortede tall, tvetydige utdrag,
feil kilde og enhetsbytte avvises. Metadata for mål, geografi, populasjon,
definisjon, nevner, aggregering, statistikk og årsperiode er eksplisitte.
Ulike eller ufullstendige kontekster stanser direkte nivå-/endringsberegning.
Bare nivåobservasjoner støttes i sammenligningsfunksjonene; prosentvis
endring avledes fra to kompatible nivåer. Et kildetall som sier «reduksjon
på 1,2 prosent» lagres som den bokstavelige positive størrelsen 1,2, ikke
som en automatisk tolket signert vekstrate.

Dette er ikke en semantisk verifikasjon av redaksjonelle metadata. F.eks. kan
feil år eller populasjon i en ellers gyldig mapping fortsatt passere
registreringen. Registeret er heller ikke en full parser for tabeller,
desimaltall i andre språk eller sammensatte enheter. Ingen produksjonsrute
er endret, og ingen modellkall er utført. De tolv nye testene verifiserer
kontrakten, ikke automatisk kunnskapsforståelse.
