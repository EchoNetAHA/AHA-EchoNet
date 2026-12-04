# Innsikt eller gjenfortelling?

Revidert motor: `552b00051b8db275313d6a6f8c6c538001ce26a5`, utkast #1183.
Kjør `node scripts/aha-paired-insight-novelty-probe.mjs`. Håndskrevne kilder
og svar, faktisk serverkontroll, ingen livekall. Tallene er diagnostikk,
ikke et estimat av modellens treffsikkerhet.

## Funn

Den eksisterende testen viser at 3 av 3 gode og 5 av 8 svake utfall kommer
gjennom. De to gjenfortellingene har begge ekte sitater, relevante ord og
gode feltformater. Kontrakten avviser et bokstavelig utdrag fra én kilde,
men ikke en sammenføyning av to utsagn. Instruksen ber om en ny relasjon;
serveren har ingen tilsvarende prøve av *hva som faktisk kan utledes*.

I en ekstra øvelse med seks kildepar og ett godt og ett flatt svar per par
slapp serveren gjennom fire gode og tre flate. To gode falt av formmessige
grunner, ikke fordi slutningen var dårlig:

- En observasjon med «økte» ble flagget som årsak. Samme forslag med
  «oppgangen i forhåndssalget» passerte.
- «Ventetid» matchet ikke «ventetiden» i kilden. Samme observasjon med
  «ventetiden» passerte.

Bare det å kreve et handlingsord gjorde ingen forskjell. Å avvise «og»,
«mens» og «samtidig som» stoppet alle seks flate, men tok også ett godt
svar som hadde passert. En terskel på 40–50 % nye innholdsord stoppet fem
flate og beholdt fire gode i dette utvalget. Den er lett å lure:
«organisatorisk paradigmeskifte» og «tverrfaglig veikart» ga den samme
gjenfortellingen 62 % nye ord. Ingen av disse reglene bør bli produksjonsport.

## Anbefalt neste eksperiment

Mål *kildeavhengighet*, ikke nye ord. Label ett nødvendig premiss fra
notatet og ett fra artikkelen. Formuler den nye forskjellen i én setning.
Skjul så én kilde om gangen: mister setningen belegg eller må den endres
vesentlig i begge prøvene? Et flatt referat kan også miste et premiss; det
må i tillegg endre en beslutning, tolkning eller neste undersøkelse på en
konkret måte. Skill «kildene motsier hverandre» fra «kildene måler ulike
ting eller tidspunkter».

Prøv dette med blind vurdering av genererte svar før automatiske avslag.
Mål separat (a) hvor mange gode sjeldne innsikter som forsvinner,
(b) hvor mange flate eller overtolkede som blir vist, og (c) om en kilde uten
relevant kobling får tomt svar. Ikke løft terskelen for ordlikhet som første
tiltak. Ingen atferdsendring i denne undersøkelsen.
