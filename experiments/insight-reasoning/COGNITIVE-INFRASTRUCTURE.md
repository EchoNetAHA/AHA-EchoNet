# AHA: Innsiktsmotoren som kognitiv infrastruktur

Beslutning 2026-12-14: AHA AI står for faglig resonnement. Innsiktsmotoren er ikke en konkurrerende KI. Kunnskapsgeneratoren forvalter innhenting og foreslåtte oppdateringer til registrerte kunnskapsflater.

## Gjenbruk og ansvar

| Eksisterende komponent | Ansvar |
|---|---|
| association-bridge, graph-signals, tankekraft-work-register | Semantisk oppdagelse, kunnskapshull, arbeidskø |
| premise-register, investigation-catalog, reasoning-contract, quantity-check | Belegg, premisser, avgrensninger og strukturell etterprøving |
| mechanism-register, investigation-followup | Hypoteser og undersøkelser; ingen automatisk bekreftelse |
| research-agenda, research-worker-journal | Vedvarende forskningsarbeid og kontrollert innhenting |
| hosted-catalog-proposal | AHA AI som resonnerende tjeneste via eksisterende chat |
| generator-research-handoff, generator-review-bridge | Kunnskapsgeneratorens eksisterende redaksjonelle grensesnitt |
| core, legacy-v2, historiske forsøk | Bevares for sammenligning, ingen automatisk produksjonsaktivering |

## Første fungerende kobling

cognitive-cycle.mjs samordner eksisterende moduler uten en ny resonneringsalgoritme eller et nytt register.

1. planCognitiveCycle utfører et lokalt, avgrenset oppdagelsespass og avstemmer arbeidsregister og forskningsagenda. Graf- og likhetssignaler er ikke belegg.
2. Eksisterende beginWork og premissredaktør velger og kuraterer kilder.
3. delegateToHostedAha delegerer ett resonnement til eksisterende AHA chat. Krever eksplisitt opt-in og offentlig godkjente kilder. delegateCognitiveResearch er alternativt et injiserbart grensesnitt for AHA AI.
4. Eksisterende katalogkontroll gjenkjøres på oppdatert kontekst. Endrede kilder, tilbaketrukket samtykke, endret agenda eller ugyldig grunnlag blokkerer nye oppgaver. Ingen automatisk modellretry. Godkjent struktur er ikke faglig bekreftelse.
5. Gyldige forslag registreres som proposed i eksisterende forskningsagenda. Utilstrekkelig grunnlag gir ingen ny oppgave. Ingen automatisk publisering.
6. approveCognitiveResearch krever egen redaksjonell godkjenning og validerer faktiske målflater før agendaen oppdateres til queued. Bruk eksisterende generator-review-bridge og research-worker-journal videre.

## Neste integrasjonsgrense

Dette er første avgrensede integrasjon på forsøksgrenen, ikke en produksjonsutrulling. En faktisk planlagt prosess trenger en autoritativ snapshot-leser, vedvarende lagring med atomisk revisjonskontroll, låsing mot parallelle kjøringer, gjenopptak uten duplikate betalte kall og eksplisitt budsjett. Bruk eksisterende register og journal der de dekker behovet. Ikke aktiver automatisk ekstern behandling eller publisering. Ikke påstå at faglig merverdi er målt før uavhengig evaluering.

Test: node --test tests/aha-cognitive-cycle.test.mjs. Testfilen bruker den eksisterende testløperen. Hosted-testen simulerer HTTP; ingen modellkall i testene.


## V2 – vedvarende kognitiv arbeidsprosess

`cognitive-worker.mjs` lagrer den eksisterende arbeidskøen og forskningsagendaen i én atomisk checkpoint på en betrodd POSIX-vert. Ingen ny resonneringsmotor. Hver kjøring krever en komplett, autoritativ snapshot med eksplisitt offentlig/redaksjonell godkjenning for dokumenter og grafnoder. Ved tilbakekalt tillatelse fjernes avhengige poster; endret kilderevisjon gjør gamle arbeidsoppgaver stale, og endret tekst uten ny revisjon blokkerer kjøringen. Ingen kildeutdrag lagres.

Operatøren kan gjenoppta oppdagelse, åpne kuratering, registrere et kontrollert AI-forslag og godkjenne ruting til Kunnskapsgeneratoren. Redaksjonelle operasjoner krever gjeldende checkpoint-revisjon. En eksklusiv låsefil hindrer samtidige skrivinger. Etter prosesskrasj må en betrodd operatør verifisere at prosessen er stoppet før en gjenværende lås fjernes. Ikke bruk delte nettverksdisker eller flere verter. Kildesnapshot-leseren er ansvarlig for autoritativ tilgang og må levere komplette data; denne kontrakten er ikke en distribuert transaksjon.

En kjørbar lokal oppdagelsesrunde:

`node experiments/insight-reasoning/run-cognitive-cycle.mjs /private/state /private/snapshot.json`

Snapshot-format: {documents, graph:{nodes,edges}, completeSnapshot:true, completeGraph:true}. Dokumenter og grafnoder følger eksisterende skjema og må ha approved_for_local_analysis:true og public_research_approved:true. Ikke bruk en tom eller delvis snapshot som erstatning for utilgjengelig kilde. Planlagt drift og automatisk betalt delegering er ikke aktivert. CLI skriver kun aggregerte tall til stdout.

Dedikert offline CI: `node --test tests/aha-cognitive-cycle.test.mjs tests/aha-cognitive-worker.test.mjs`.
