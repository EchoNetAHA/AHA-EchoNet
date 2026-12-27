# AHA Notes – staging-preflight før egen migreringsport

**Utkast; ingen staging- eller produksjonsaktivering.** Den separate, kontrollerte staging-instansen er **AHA Staging** med prosjektref `sstuzwppsheivczyqrim`. Før forespørsel: bekreft denne eksakte referansen i valgt Supabase-prosjekt, ikke produksjon eller Fysen. Ikke bruk realdata eller be om hemmelig nøkkel. Dersom metadataforespørselen ikke kan kjøres på staging, er resultatet ukjent; ikke gjenta uten endret tilgang eller ny teknisk evidens.

## Ett read-only katalogsteg

Kjør `supabase/audits/aha_notebook_staging_readonly_preflight.sql` i stagingens SQL Editor når tilgang er gjenopprettet. Den bruker en read-only transaksjon, lokal `search_path=pg_catalog`, kun PostgreSQL-systemkataloger og privilege-metadata. Ingen `aha_notes`- eller profilrader, eier-ID-er, tokens, policydefinisjoner eller datafelter returneres. Bare faste kontrollnavn og PASS/BLOCK. Katalogen gir objektstatus; prosjektets identitet må kontrolleres separat før spørring, et databasenavn er ikke tilstrekkelig.

Kontrollene bruker aktuell repo-kontrakt: `aha_profiles.id` UUID primærnøkkel, `aha_notes` tekst-ID, UUID profilreferanse, tekstfelt, JSONB tags, timestamptz; profil-FK, RLS, authenticated SELECT, ingen anon SELECT (også kolonnegrants), én kjent enkel eierbundet SELECT-policy og ingen anon/public policies. `auth.uid()` må eksistere og authenticated må ha schema-/funksjonstilgang. Uventede eller ekstra SELECT-policyer vurderes manuelt, ikke automatisk reparasjon. Ingen nye notebook-tabeller eller private schema kan eksistere før denne førstegangsporten; delvis eller allerede gjennomført migrering gir BLOCK slik at man ikke kjører DDL på nytt. Dette er ikke en post-migration audit.

- `READY_FOR_SEPARATE_REVIEW` betyr kun at katalog-forutsetningene er gjenkjennelige og klare for separat gjennomgang.
- `BLOCKED` betyr ingen migrering. Undersøk den angitte kontrollen; ikke endre eksisterende grants/RLS for å tvinge PASS.
- Timeout eller 429 betyr uverifisert, ikke at database eller policy sikkert er feil.

## Neste avgrensede port (ikke utført)

1. Bekreft staging-identitet, resultat, backup/rollback og faktisk tillatelse til den additive staging-migreringen; ikke produksjon. Ikke bruk `aha_notes`-rader fra reelle brukere i prøve.
2. Ved eksplisitt godkjent staging-arbeid: verifiser ny schema/kolonnegrants/RLS/privat trigger og Data API eksponering, deretter to separate syntetiske autentiserte staging-kontoer. A kan lese/skrive egen snapshot, ikke B; anon avvist; forkert/avvist CAS bevarer revisjoner. Historikk kan ikke skrives direkte av klient; legacy-kilde uendret.
3. Kontroller ekte preview-auth/callback, separat staging URL og eksplisitt runtime gate iht. `AHA_NOTATBOK_STAGING_ENTRY_V1.md`. Test kontobytte/utlogging, offline/konflikt og eksplisitt History Go-kontekst. Ingen produksjonsaktivering eller auto-import før egne porter.

## Lokal evidens

PGlite 0.6.4, faktisk PostgreSQL-kompatibel, 9/9 kataloggrupper: manglende roller/tabeller, eksakt canonical repo-DDL/policy med JSONB tags, audit-rolle uten direkte datatilgang, uendret search_path/syntetisk data, auth schema-/FK-feil, manglende tabell/kolonne, feil datatype, RLS/grant, ekstra/public policy, anon kolonnegrant, delvis og ferdig kandidat. Eksakt staging SQL uendret. Eier-session-repetisjonen bruker nå canonical JSONB tags i stedet for tidligere text[] forenkling, 8/8 gruppe tester bestått på faktisk isolert PGlite. Ingen SQL kjørt mot ekte staging/produksjon.

Offisielle referanser: [RLS og eierpolicy](https://supabase.com/docs/guides/database/postgres/row-level-security), [Data API exposure og grants](https://supabase.com/docs/guides/api/securing-your-api).
