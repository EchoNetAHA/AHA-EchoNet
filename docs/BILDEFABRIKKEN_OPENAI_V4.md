# Bildefabrikken V4 — OpenAI-adapter og originalarkiv

Server-only adapter for den dokumenterte Image API-ruten POST https://api.openai.com/v1/images/generations. Støtter gpt-image-2.5-flare og gpt-image-2.5-sunburst med de eksisterende planparametrene (PNG, 1024 × 1024, én fil, transparent eller ugjennomsiktig bakgrunn).

Adapteren er ikke aktivert eller koblet til en offentlig rute. Den krever eksplisitt enabled, servernøkkel, privat arkivsti og en betrodd serverfunksjon som autoriserer den konkrete bestillingen. Den sender kun tillatte felter til fast HTTPS-endepunkt, avviser redirect, begrenser svartid og responsstørrelse og gjør ingen automatiske forsøk på nytt. HTTP-feil og tvetydige resultater må behandles som uncertain av workeren. Et klient-request-ID er til sporing, ikke en garanti for idempotens.

Originalfil og metadata (motiv-ID, oppgave-ID, modell, request-ID, SHA-256, filstørrelse, tid og pending-review) lagres i en separat privat mappe per oppgave, uten overskriving. Delvis lagring ved feil beholdes for kontroll. PNG-signatur, IHDR-dimensjoner og IEND-markør sjekkes. Dette er ikke full dekoding, CRC-kontroll eller visuell kvalitetskontroll. Arkivet må ligge på privat vedvarende serverlagring som ikke kan endres av ubetrodde brukere.

Før aktivering kreves autentisert server-API, serververifisert pris- og godkjenningsbinding, samlet kontobudsjett, sikre hemmeligheter og arkiv, verifisert inventar, faktisk leverandørtilgang og staging-test. Ingen ekte API-kall er utført. Testene benytter syntetisk PNG-header og mock HTTP-responser, ikke fullverdige bilder. Runway-adapter, filkonvertering og brukerpanel gjenstår.

Test: `node --test tests/bildefabrikken-openai.test.mjs`.

Referanse: https://developers.openai.com/api/reference/resources/images/methods/generate
