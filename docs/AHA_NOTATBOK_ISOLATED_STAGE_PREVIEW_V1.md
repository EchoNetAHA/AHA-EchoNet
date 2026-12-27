# AHA Notatbok – avgrenset staging-overlay (utkast)

Dette er en separat, manuelt valgt testpakking; dagens GitHub Pages, vanlige Cloudflare-preview og alle andre AHA-sider forblir uendret. Ingen produksjonsaktivering, ingen endring av prosjektets eksisterende globale read-only Data API-sperre.

## Grense

- Bygg eksisterende Cloudflare-preview først. Overlayen erstatter bare den syntetiske entry-markøren i **kopien** av notes-workbench.html og legger til to nye filer i kopien: en eksplisitt staging-konfigurasjon og en byteverifisert lokal Supabase SDK 2.121.0. Ny login-modul må være i kopien fra den vanlige allowlisten.
- Eksakt staging-prosjekt sstuzwppsheivczyqrim og bare origin https://aha-preview.aha-echonet-preview.pages.dev/notes-workbench.html. To særskilte syntetiske eier-ID-er og SHA-256 av to test-e-postadresser leveres som eksplisitte build inputs; ikke lagre e-post, passord eller tokens i repo.
- Isolert Supabase-klient, persistSession=false, detectSessionInUrl=false, ingen produksjonskonfig eller delt AHA-localStorage. Testkontoens e-posthash, serverens verifiserte Auth-ID og matchende stage-profil må stemme. Ingen andre tester kan åpne workbench; passordfeltet tømmes.
- Login bruker vanlig passord for **de to allerede bekreftede syntetiske staging-kontoene**, ikke personlig GitHub/Google. Supabase RLS er den faktiske tilgangsporten. Ingen global autentiseringsinnstilling endres. Ingen produksjon, ingen ekte brukerdata.

## Lokal pakke

Kjør eksisterende preview-bygger og kontroll, deretter den nye overlayen på kopien med eksplisitt AHA_NOTEBOOK_STAGE_TEST_ENABLED=1, AHA_NOTEBOOK_STAGING_PROJECT_URL, AHA_NOTEBOOK_STAGING_PUBLISHABLE_KEY, AHA_NOTEBOOK_STAGING_OWNER_IDS (to UUID-er, komma), AHA_NOTEBOOK_STAGING_EMAIL_HASHES (to lowercase SHA-256, komma). Publishable key er offentlig klientnøkkel, aldri service-role.

Kommando: node scripts/prepare-notebook-stage-preview.mjs .cloudflare-preview-dist <eksakt SDK 2.121.0 dist/umd/supabase.js>. SDK SHA-384 er hardkodet for reproduksjon; ingen uverifisert CDN-runtime. Ikke kjør overlay på repoets rot eller produksjonsbygg.

Eksisterende Cloudflare-workflow krever manuell deploy fra main og beskyttet miljø. Denne utkastspakken endrer ikke workflow, deployer ikke og omgår ikke kravet. Før ekstern testpublisering: kontroll av Cloudflare Access, full eksakt bygg, separat autorisert preview-workflow eller godkjent oppdatert manuell port. Ingen bred åpning av Data API-sperren.

## Verifisering av utkast (26.12.2026)

8/8 lokale Node-grupper og 6/6 faktisk Chromium143 390×844 på lokalt oppfylt eksakt virtuell preview-origin; ekte staging HTTPS gjennom TLS-verifiserende testrelay. Pakket innloggingsskjema, uautorisert e-post blokkert før nettverkskall, begge faktiske testidentiteter, eget persistert dokument, ingen delt auth-localStorage, utlogging tømmer editor, B ser kun B. Ingen eksterne origins eller pageerrors. Ikke live Cloudflare-deploy. Eksisterende preview-read-only guard og annen side var byteidentiske i lokalt overlay-fixture; komplett hovedrepo-byggekontroll og nåværende Access-konfigurasjon gjenstår.

Reproduser lokale enhetstester: installer SDK 2.121.0 i separat testmappe, sett AHA_NOTEBOOK_TEST_SDK_PATH til den lokale UMD-filen og kjør node --test tests/staging-preview/*.test.mjs. Bruk repoets egen notes-workbench.html (valgfri AHA_NOTEBOOK_TEST_HTML peker til eksakt kildefil i isolert fixture). Testene kjøres separat fra ordinær Node-suite fordi SDK-filen er en eksplisitt lokal input.
