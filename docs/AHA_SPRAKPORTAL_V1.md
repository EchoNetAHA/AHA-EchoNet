# Felles språkportal – flyt og bevaringskrav

## V1 – AHA Bibliotek → Språk

Språkbiblioteket og Klisjébiblioteket beholder sine eksisterende sider, registre, ID-er, søk og krysslenker. Bibliotekets språkseksjon samler inngangene og viser Dikotomiatlaset som under utvikling, ikke som en publisert funksjon. Ingen automatisk synkronisering, ingest, backend eller eksterne nettverkskall innføres.

| Fagmodul | Kanonisk register nå | Visning |
| --- | --- | --- |
| Språkbiblioteket | knowledge/sprakbibliotek/intake.nb.json | sprakbibliotek.html |
| Klisjébiblioteket | knowledge/klisjebibliotek/nb.json og tilhørende registre | klisjebibliotek.html |
| Dikotomiatlaset | History Go, uferdig PR #7801 | Ikke overført |

## V2 – planlagt overføring, ikke godkjent ennå

Kilde: [History Go PR #7801](https://github.com/Paradispartiet/History-Go/pull/7801).
Kontrollert revisjon: [da5ba6bd212ef9da96a9621a967ac5416ec24687](https://github.com/Paradispartiet/History-Go/tree/da5ba6bd212ef9da96a9621a967ac5416ec24687).
PR-en er åpen og i utkaststatus. Tall nedenfor kommer fra PR-beskrivelsen, ikke uavhengig validering.

- Bevar 14 330 forekomster, 3 326 ordlyder, 3 302 leksikalske kandidatpar, fire flerleddede kandidater, 57 konflikt-ID-er, 58 kildekoblinger og åtte meta-utkast.
- Ta med alle dokumenterte rekonstruksjoner og pilotregistre i docs/sprakleksikon, det avledede preview-registeret og eventuelle tilhørende kilde- og bevaringsregistre. Innhent siste revisjon på overføringstidspunktet; ikke overskriv senere arbeid med dette øyeblikksbildet.
- Lag en manifestert, etterprøvbar filinventarliste med kilde-SHA, filhash, ID-er, antall og status. Sammenlign før og etter; ingen sletting eller normalisering av usikre originalformer.
- De 16 opprinnelige kategoriene er ikke fullstendig gjenfunnet. Rekonstruksjoner og uklassifiserte kandidater merkes som slike. Ingen automatisk oppgradering av kilde- eller fagstatus.
- Foreslått mål: knowledge/dikotomiatlas/ i AHA, med selvstendig lokal søkeflate. Tilpass History Go-spesifikk kode til AHA uten å endre originalregistrene. Bruk eksisterende modul-API-kontrakter hvis kryssmodulfunksjoner introduseres.
- Opprett ikke fiktive steder i History Go; bevar eksisterende stedbundet språkmanifest og loader. History Go og Paradisavisa kan lenke til en ferdig AHA-visning etter produksjonsverifikasjon. Ingen uavhengig redigering av duplikatregistre.
- Krav før bytte av kanonisk eier: dokumentert kilde- og strukturkontroll, test av søk/filter/paginering, mobil/iPad-nettleser, full CI og verifisert produksjon. Ingen fjerning av originalmateriale før hele overføringen er kontrollert og eksplisitt godkjent.

V1 endrer bare inngangen til språkmodulene. V2 krever en separat integrasjonspakke.
