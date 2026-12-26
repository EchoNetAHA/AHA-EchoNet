# AHA Notes – privat lagringsrepetisjon V1
Dato 25.12.2026. **Utkast. Ikke aktivert i staging eller produksjon.**

Eksisterende `public.aha_notes` og RLS er uendret. Canonical AHA-schema har ikke aktivert notater. Denne separate kandidatskripten er ikke en automatisk migrering. Den foreslår et avgrenset arbeidsområdesnapshot for den eksisterende versjonerte dokumentmotoren, med 16 MiB-grense og serverautoritativ revisjon/CAS. Det er ikke en ferdig stor-skala dokumentlagring; vedlegg og per-dokument-samtidighet er egne fremtidige trinn. Lokal editor må senere kobles til det autoriserte adapteret; ingen skjult migrering.

- `js/ahaNotebookCloudStore.mjs` bruker AHA-auth og faktisk Supabase auth-bruker, krever samme eieridentitet ved start og slutt, validerer plass/mapper/privat innhold, og utfører compare-and-swap uten upsert. Manglende rad returnerer et tomt arbeidsområde, ikke skjult synk. Ved konflikt returneres en eksplisitt feil; ingen automatisk overskrivning.
- `supabase/aha-notebook-workspace-staging-v1.sql`: RLS eierbinding, begrensede kolonnegrants, ingen direkte sletting eller revisjonsskriving. Privat triggerfunksjon tar foregående autoritative snapshot i samme transaksjon; SECURITY DEFINER ligger bare i intern schema, har låst search_path og eksplisitt auth.uid-kontroll. Ingen offentlig RPC eller grants til anon.
- `readLegacyNotes` er et eksplisitt, eierbegrenset, skrivefritt skyggelesegrunnlag. Den kalles ikke av eksisterende runtime. Testen bruker bare syntetiske notater, og den opprinnelige teksten forblir urørt.

## Reproduksjon (isolert, syntetisk)
```sh
node tests/aha-notebook-cloud-store-v1.test.mjs
npm install --prefix /tmp/aha-pglite --ignore-scripts @electric-sql/pglite@0.6.4
AHA_PGLITE_MODULE=file:///tmp/aha-pglite/node_modules/@electric-sql/pglite/dist/index.js node supabase/tests/aha-notebook-workspace-local-rehearsal.mjs
```
Lokal faktisk PostgreSQL-kompatibel PGlite 0.6.4: 7/7 grupper (eier, CAS, arkiv, fremmede/ugyldige data, to brukere, anon, originalnotat). JS adapter: eier og kontrakt, opprinnelig tekst, CAS konflikt, kontobytte, ingen legacy-skriving bestått.
Staging-tilkobling 25.12: metadata SELECT ga connection timeout. Ingen SQL er kjørt mot staging/produksjon utover metadataforsøket; ingen reelle notater lest. Før aktivering: nåværende schema- og grant/RLS-revisjon, separat godkjenning for eventuell staging-migrering, to autentiserte syntetiske stagingbrukere, backup og rollback, real editor/History Go ingress og eksplisitt skyggemigrering; deretter produksjonsport.
