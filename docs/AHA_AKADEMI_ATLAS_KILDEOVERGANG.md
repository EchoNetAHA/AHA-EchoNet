# Dikotomiatlas – siste import og videre AHA-produksjon

Status: V13 er samlet aktiveringskandidat; endelig eierskap avventer full CI, merge og eksakt produksjonsbevis.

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
