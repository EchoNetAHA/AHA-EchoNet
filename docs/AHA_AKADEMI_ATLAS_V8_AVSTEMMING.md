# V8 – separat avstemming av puljer 90–94

Eksakt History Go #7801 commit 4c20bb26138b30e06d827a0cd73ea96dc2043211. Seks byteidentiske kildeblobber, 1158 artikler og 1023 spørsmål. Alle 5379 tidligere V7-objekter bevart; 60 nye artikler og spørsmål. Ingen faglig status oppgradert. V7 integreres uavhengig av V8. V8 avventer eksakt kilde-CI, V7-integrasjon, samordning med main, full AHA-CI og produksjonsbevis. Ingen endring eller sletting i History Go. Nye generelle atlaspuljer hører hjemme i AHA.

## Samlet godkjenningskandidat V6–V8

Eksakt V8-kilde 4c20bb26138b30e06d827a0cd73ea96dc2043211: 17/17 CI bestått. V7-kilde: 17/17; AHA V7 38b6a1f: 5/5. V8 inkluderer V6 og V7 med historiske tester. Samlet kandidat erstatter separat V7-mellomutgivelse, ikke krav om full CI mot main og faktisk produksjonsbevis. V7 og V6 PR beholdes åpne til samlet integrasjon er bekreftet. Nyere History Go commit 16719feb3ab825aa69eae2bdc90e62319b883627 med puljer 95–100 er separat restanse og inngår ikke i godkjent snapshot. Ingen aktivering av eierskap før avstemming. Ingen kildegrener slettes.

## Produksjonsport for frosset V8

- Full AHA Node, Engine, syntax, launch gate og offline Chromium/WebKit på samme kandidat mot main. Retarget av #1385 fra utviklingsgren ga bare Engine-kjøring; denne dokumentasjonscommit utløser ny pull_request synchronize mot main. Ingen workflow endres eller omgås.
- Ved godkjent CI: merge med eksakt forventet head, behold samtidige main-endringer, og kontroller Pages-deploy samt academy-pages-live-verification for den faktiske merge-revisjonen. Aktivt atlas må være V8 med 1158 artikler og 1023 spørsmål; den aktive tidslinjeversjonen bestemmes fra main. Produksjonsbevis skal dekke de ti filene definert i scripts/verify-academy-pages-live.mjs.
- Ikke lukk eldre AHA-kandidater før merge og produksjonsbevis er bekreftet. History Go-grenen og alle nyere kildepuljer beholdes. Den dokumenterte restansen 95–100 (72 artikler og 72 spørsmål) er ikke et krav for publisering av det allerede kildegodkjente V8-snapshotet, men avstemming kreves før endelig eierskap.
