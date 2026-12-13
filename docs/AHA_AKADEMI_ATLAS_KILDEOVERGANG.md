# Dikotomiatlas – siste import og videre AHA-produksjon

**Status: V17 er integrert, produksjonsverifisert og endelig atlasarbeidsruting aktiv.** Se sluttbeviset nedenfor. Tidligere avstemminger er historikk.

## Avgrensning

Pulje 113 er siste ordinære History Go-import. Kilde-PR: Paradispartiet/History-Go#7801, eksakt revisjon 56a13ca1df644b4326198127769affe7f638cd25 (17/17 kildearbeidsflyter bestått). Alle 11 V11–V13-kildeblobber er kontrollert direkte mot sine respektive History Go-revisjoner med identiske Git SHA-er og byteantall. De permanente integritetstestene skal også bekrefte filene og ID-innholdet ved CI. V10-publisering og separat produksjonsbevis: https://github.com/EchoNetAHA/AHA-EchoNet/actions/runs/49100281090 og https://github.com/EchoNetAHA/AHA-EchoNet/actions/runs/49100320926.

V13 har 1386 artikler og 1251 øvingsspørsmål. V11–V13-arkivene beholdes, med originalstatus editorial_draft. Nye generelle puljer fra 114 produseres i AHA med egne kilder, ID-kontroll og regresjonstester; nye AHA-revisjoner skal ikke endre historiske kildeblobber. Stedbundet språkinnhold og øvrige akademier forblir i sine eksisterende løp.

## Aktiveringsport

1. Full AHA-CI for samlet PR mot main, inkludert Node, motor, syntaks, launch gate og Chromium/WebKit.
2. Squash-merge etter godkjenning og ny kontroll av History Go-kildehead og samtidige endringer.
3. GitHub Pages-publisering og separat SHA-256-basert produksjonsverifisering av integrert revisjon og aktiv V13-fil.
4. Dokumenter resultatet i begge repoer, deretter marker endelig kildeeierskap aktivt. Ingen sletting eller lukking av History Go-kildegrenen som del av denne pakken.

## Nyere kildecommit utenfor importgrensen

Under sluttavstemmingen flyttet History Go #7801 seg til 57f5d32c68b707527d9872050911febd7e489e2f (to commits: preview.json og pulje 114). Denne nyere puljen er ikke med i V13. Bevar originalen og avstem innholdet separat som første AHA-produksjonsoppgave, med eksplisitt kildeproveniens og uten duplikater. Ingen ny løpende migreringssløyfe. Overføringsporten forblir åpen inntil dette er avklart.

## Sluttavstemming 13. desember 2026

- V13: 5/5 CI før squash-merge i 64d4d3ed96fffcb2648bfef34bda34b7b4d5e445; publisering https://github.com/EchoNetAHA/AHA-EchoNet/actions/runs/49108020751 og separat produksjonsbevis https://github.com/EchoNetAHA/AHA-EchoNet/actions/runs/49108097276. Selve build-, deploy- og filverifikasjonsstegene er bestått.
- History Go-kildehead 9583ac89d54aeb92614add2e7eb28c0393941782 inneholder de tre restpuljene 114–116. De tre originale blobene er bevart i AHA med identiske SHA-er: 6031d230b9a2eda27035104b9f8daa965294ed35, f49c5f7de4bccd67075cd8dabdcb2c08f76348fa, b0a07c8ce95df97d7faec6e46bd1333de0ab4144. AHA-pulje 116 er selvstendig nyskrevet; den parallelle History Go-puljen 116 er avstemt til AHA-pulje 117 med 12 eksplisitte spørsmåls-ID-mappinger. Ingen kildeoriginal eller tidligere AHA-innhold er overskrevet.
- Samlet V17: 1434 artikler og 1299 spørsmål, redaksjonell utkaststatus beholdt. 25 samtidige Klisjétidslinjen-filer bevart i samordningen.
- Gjenstår før endelig eierskap: full CI på eksakt V17-head, merge, deploy, separat SHA-256-produksjonsbevis, kontroll av at kildehead fortsatt er avstemt. Dokumenter i begge repoer. Ingen sletting eller lukking av kildehistorikken. Ingen ny ordinær migrering eller nye fagpuljer i History Go.

## Endelig atlasoverføring – 13. desember 2026

**Aktiv arbeidsruting:** AHA er redigerbar hovedkilde for generelt Dikotomiatlas. Ordinær History Go-import ble avsluttet ved pulje 113. V17 er teknisk sluttpakke (1434 artikler, 1299 spørsmål); redaksjonell utkaststatus og behov for individuell fulltekstkontroll består.

- [AHA #1418](https://github.com/EchoNetAHA/AHA-EchoNet/pull/1418), squash-commit `e2f16e8df96d267b545307d7520db4fba168c6ab`: 5/5 før merge, 6/6 etter merge, inkludert [Pages](https://github.com/EchoNetAHA/AHA-EchoNet/actions/runs/49112291250).
- Uavhengig produksjonskontroll 10/10: [V17](https://github.com/EchoNetAHA/AHA-EchoNet/actions/runs/49112331286) og [nyere main e0bccdf](https://github.com/EchoNetAHA/AHA-EchoNet/actions/runs/49116372871). Begge verifiserer aktiv V17 preview.json med SHA-256 `62651fad4db055a3ce0c393e4a6e66f5843a61d98cf947cbff665c1f3c83193e`.
- [History Go #7801](https://github.com/Paradispartiet/History-Go/pull/7801), avstemt head `1eef1835975c2852ad2fba39f505403dae64a9d7`. Sju senere kildeoriginaler (117–123; 78 artikler og 78 spørsmål) bevart byteidentisk, uten aktivering, i [separat AHA-arkiv](https://github.com/EchoNetAHA/AHA-EchoNet/commit/5aa98a83d03cf15fde631543ccc6dd6a4d82231e), gren `archive/atlas-history-go-117-123-v17-closeout`. Ingen ny ordinær import eller V18.
- Sluttbevis i begge repoer: [AHA](https://github.com/EchoNetAHA/AHA-EchoNet/pull/1418#issuecomment-7673745498), [History Go](https://github.com/Paradispartiet/History-Go/pull/7801#issuecomment-7673746110).

Nye generelle atlaspuljer skal ikke produseres i History Go. Behold eksisterende kildegren, historikk, stedbundne språkdata, Knowledge, quiz og øvrige akademier. Ingen sletting, automatisk synkronisering eller endring i runtime. Ingen aktiv atlasautomatisering ble funnet ved sluttkontroll; stopp av eventuelle separate samtaletråder er ikke verifisert. Arkivmaterialet krever egen redaksjonell og ID-avstemming før eventuell fremtidig aktivering. Denne aktiveringen gjelder generelt Dikotomiatlas, ikke en blanket-godkjenning av andre felles fagdata.
