# Kunstrommet 10.2 – beskyttet kandidat-preview

Kandidat: `84b24b8d2726044f0e0419f57e21de8f33d99ead`, [PR #1184](https://github.com/EchoNetAHA/AHA-EchoNet/pull/1184), samlet 10.2c med siste visuelle rettelse. Slutt-CI må bestå før deploy. Produksjon 10.1c holdes uendret.

Dette er en separat, manuelt godkjent deployjobb, ikke en åpning av den ordinære main-sperren. Den bruker en fast kandidat, eksisterende Cloudflare-prosjekt og et eget preview-alias. Ingen nye prosjekter, DNS, DB, Auth-konfigurasjon eller KI-runtime distribueres. Eksisterende preview-bygger og kontroll av kostnadssperre, lokal lagring og read-only Data API brukes uten endring.

## Godkjenningsport
1. PR kjører pakkekontroll uten Cloudflare-hemmeligheter og uten deploy. Godkjenn først arbeidsflyten. Den manuelle deployjobben kontrollerer alle sju nyeste PR-arbeidsflyter på den fastlåste kandidat-SHA-en via GitHub API og stopper dersom noen mangler eller ikke er grønne.
2. Kontoeier bekrefter i Cloudflare at Access-policyen dekker alle preview-hostnavn, inkl. hash-baserte adresser, i eksisterende prosjekt `aha-echonet-preview`. Kontroller at `main` er prosjektets produksjonsgren. Ikke legg til nye secrets.
3. Etter godkjent merge av **kun arbeidsflyten og denne veiledningen** til main, kjør Actions → Kunstrommet 10.2 protected candidate preview → Run workflow fra main, med `protected-synthetic-only`. Eksisterende Pages-pipeline kan publisere samme 10.1c-kode på nytt med ny build-SHA.
4. Deployjobben krever en faktisk uautentisert HTTPS-redirect til Cloudflare Access på måladressen **før** upload. Hvis et ennå ikke opprettet alias returnerer 404 eller en annen respons, stopper jobben. Ikke slakk på sperren; kontoeier må først verifisere/klargjøre beskyttet alias i Cloudflare. Samme kontroll etter deploy. En redirect er en praktisk kontroll, ikke fullstendig bevis for tilgangspolicyen på alle adresser.
5. Etter vellykket deploy og Access-verifikasjon, åpne [kandidat-URL](https://kunstrommet-10-2.aha-echonet-preview.pages.dev/kunstrommet.html) på iPad. Adressen er planlagt, ikke publisert før vellykket kjøring. Kontroller revisjonen via `/kunstrommet-preview-revision.txt` etter Access-innlogging.

## Praktisk test
Bruk kun nye syntetiske kunstverk. Cloudflare Access-innlogging er ikke det samme som AHA/Supabase-innlogging. Ikke logg inn i AHA på den nye origin, ikke endre OAuth/redirect-adresser og ikke importer private prosjekter; lagring på den nye origin er separat. Test i Safari stående/liggende: trykk/penn, lagminiatyr/lås, fargepalett, penselinnstillinger, markering, retusj, zoom, angre/gjør om og lagring/eksport/reimport. Lokal KI-modell er ikke inkludert. Dokumenter #1058 og #1184. Ikke tøm nettsteddata.

Tilbakerulling: ikke bruk kandidat-aliaset; dagens GitHub Pages og aha-preview er ikke erstattet. Eventuell sletting av testdeploy gjøres av kontoeier i Cloudflare etter test, ikke ved å slette produksjonsdata.
