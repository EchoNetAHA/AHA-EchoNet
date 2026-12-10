# Psyko 4.0.3 — innsiktenes utviklingshistorie

Lesebeskyttet visning av brukerens eksplisitt lagrede forbindelser i det ordinære, lokale AHA-kammeret. Ingen tilgang til Psykos eller AHAs private notatarkiv. Velg en innsikt, vis dens forfedre og videreføringer (ikke alle søskenforgreninger), og naviger mellom dem. Maksimalt 24 noder og seks ledd i hver retning; avgrensning vises. Opprettelsesdato i AHA brukes til rekkefølge, ikke tidspunktet for erfaring eller bevis på utvikling. Ukjent dato markeres. Koblingene uttrykker brukerens egen vurdering, ikke kausalitet eller faglig godkjenning.

Det er en visning av nåværende tilgjengelige tekster og referanser, ikke et append-only revisjonsarkiv. Tilbaketrukne, avviste og dupliserte ID-er gir generiske utilgjengelighetsmeldinger uten tidligere innhold. Ugyldige referanser avvises; sykliske kanter i den viste grafen utelates. Ingen historiske tekstkopier, nye lagringsnøkler eller automatisk analyse. Ingen endring i innsiktsmotorens canonical kontrakt. Koblinger i Innsikter åpner historien med valgt ID i URL-fragment (ikke serverparameter).

Tester: node tests/aha-psyko-insight-history.test.cjs og node tests/aha-psychology-private-bridge.test.cjs. Målrettet CI. Fysisk iPad-test og selvstendig brukertest gjenstår. Ingen produksjonspublisering i denne fasen.

Nettleserregresjon i begge eksisterende Playwright-prosjekter (Chromium og iPad-WebKit), med syntetiske data og blokkerte eksterne nettverkskall. Sjekker direkte navigasjon fra Innsikter, fokus, fire noder, kronologi, tilbakekalling, uendrede notater og fravær av eksterne POST-forsøk. Testen er ikke en fysisk iPad-test.
