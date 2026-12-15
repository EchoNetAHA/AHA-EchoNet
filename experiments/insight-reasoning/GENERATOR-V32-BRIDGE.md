# V25 – Kunnskapsgeneratorens V32-forskningskø til kognitiv drift

Bygger på V24 og de faktiske V31/V32-modulene fra main, samordnet i PR #1558. Ny bro, ikke ny kildekatalog. Ingen modellkall, premissgodkjenning eller publisering.

generator-v32-bridge.mjs leser eksisterende V32-kø via continueResearch({maxRequests:0}). V32 kontrollerer SQLite-binding, kvitteringsbytes og jobber. Statuslesing kan initialisere continuation-ledger, men henter ingen nye kilder. Broen kontrollerer rapportdigest, kilde-/jobbidentitet, item- og utdragshash, og krever eksplisitt lokal godkjenning. Bare ett sammenhengende utdrag per kilde. Ingen automatisk godkjenning ved innhenting, ingen påstand om faglig relevans, sannhet, aktualitet eller uavhengighet.

Godkjenningsfilen bruker schema aha_v32_discovery_approval_v1, checkpointDigest og planDigest fra faktisk V32-rapport, allowPublicResearchDiscovery: true, entries med sourceId, sourceSha256, itemDigest og excerptDigests (nøyaktig ett excerptDigest per kilde). Ingen gjetning av identiteter. Tom entries er eksplisitt tilbakekalling i denne banen. Nye bølger kan øke antallet kandidater uten å endre tidligere godkjente utdrag. Endret godkjent utdrag gir ny revisjon. Rapport og godkjenning kontrolleres på nytt før commit. Checkpoint isoleres i state/generator-v32/<V31-checkpointDigest>; V16 og global AHA-state berøres ikke. Hashes og lokal godkjenning er ikke autentisert fagfellevurdering.

Node 22, privat state-mappe (0700), absolutte stier og betrodde checkouts:

    node experiments/insight-reasoning/generator-v32-bridge.mjs /private/state /private/v32-approval.json /trusted/generator-checkout /private/v31-cycle

Valgfri femte parameter 1–3 aktiverer en begrenset V32-innhentingspulje, med AHA_PUBLIC_ACQUISITION_OPT_IN=yes og gyldig eksisterende godkjenning. Ingen ny godkjenning gis automatisk. V32-rapporten har ikke innhentingstidspunkt; ferskhet er ikke vurdert. Broen erstatter ikke V23/V24s ferskhetsmonitor. V32s reservasjoner, feil og grenser beholdes; per-kjøring-grensen er ikke en global nettverkskvote.

## Tester

    node --test tests/aha-cognitive-v32-bridge.test.mjs
    AHA_GENERATOR_ROOT=. node --test tests/aha-cognitive-v32-bridge.test.mjs

Syv kontrakttester og én faktisk V31/V32/arbeider-integrasjonstest med reelle SQLite-moduler og syntetisk HTTP. Sistnevnte inkludert i kognitiv CI mot samordnet checkout. Ingen nettverks- eller modellkall i testene. Ingen kontinuerlig produksjonsdrift eller faglig sluttevaluering.
