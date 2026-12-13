# Dikotomiatlas – siste import og videre AHA-produksjon

Status: V13 er samlet aktiveringskandidat; endelig eierskap avventer full CI, merge og eksakt produksjonsbevis.

## Avgrensning

Pulje 113 er siste ordinære History Go-import. Kilde-PR: Paradispartiet/History-Go#7801, eksakt revisjon 56a13ca1df644b4326198127769affe7f638cd25 (17/17 kildearbeidsflyter bestått). De fire V13-kildeblobene er kontrollert mot History Go med identiske SHA-er og byteantall. De tre arkivmanifestene beskriver til sammen 11 kildeblobber; integritetstester skal bekrefte alle ved CI. V10-publisering og separat produksjonsbevis: https://github.com/EchoNetAHA/AHA-EchoNet/actions/runs/49100281090 og https://github.com/EchoNetAHA/AHA-EchoNet/actions/runs/49100320926.

V13 har 1386 artikler og 1251 øvingsspørsmål. V11–V13-arkivene beholdes, med originalstatus editorial_draft. Nye generelle puljer fra 114 produseres i AHA med egne kilder, ID-kontroll og regresjonstester; nye AHA-revisjoner skal ikke endre historiske kildeblobber. Stedbundet språkinnhold og øvrige akademier forblir i sine eksisterende løp.

## Aktiveringsport

1. Full AHA-CI for samlet PR mot main, inkludert Node, motor, syntaks, launch gate og Chromium/WebKit.
2. Squash-merge etter godkjenning og ny kontroll av History Go-kildehead og samtidige endringer.
3. GitHub Pages-publisering og separat SHA-256-basert produksjonsverifisering av integrert revisjon og aktiv V13-fil.
4. Dokumenter resultatet i begge repoer, deretter marker endelig kildeeierskap aktivt. Ingen sletting eller lukking av History Go-kildegrenen som del av denne pakken.
