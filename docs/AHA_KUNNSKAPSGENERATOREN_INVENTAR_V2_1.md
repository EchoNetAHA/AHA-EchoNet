# Kunnskapsgeneratoren V2.1 – utvidet inventar

Status: leseorientert pilot. Bygger på V2 (#1476) uten å endre eksisterende rapport eller teste tidligere PR på nytt. Seks nye flater, totalt ni av 18. Rapporten er frosset ved eksakte kildecommits og blob-ID-er. Ingen private notater, rå kildetekster eller oppslagsord kopiert. Kildeinnhentingen i denne puljen ble utført via GitHub; ingen autonom runtime.

- akademi-skrivekunst: {"importManifestFiles":168,"importStatus":"unreviewed-source-snapshot","importSource":"Paradispartiet/Skrivekunstakademiet","importSourceCommit":"2e3e7d7a6206a0bb3a803ab947df9101579dd5e1","courseCount":null,"learningObjectiveCoverage":null}
- atlas-dikotomi: {"registeredArticles":1434,"registeredQuestions":1299,"articleStatusCounts":{"editorial_draft":1434},"previewStatus":"editorial_preview","fullTextReviewCount":null}
- sprakbibliotek: {"registeredEntries":1420,"statusCounts":{"kandidat":29,"kildekontrollert":1391},"entriesWithRecordedVerifiedSource":1391,"entriesWithoutRecordedVerifiedSource":29,"independentReviewCount":null,"candidateCount":29,"checkedMeaningStatusCount":1391,"entriesWithRecordedVerifiedEtymologySource":861}
- klisjebibliotek: {"registeredEntries":1100,"statusCounts":{"utkast":1100},"entriesWithRecordedVerifiedSource":1047,"entriesWithoutRecordedVerifiedSource":53,"independentReviewCount":null,"variantOccurrences":969,"draftCount":1100}
- hg-place: {"registeredManifestFiles":1552,"placeCount":null,"completedPlaceCards":null}
- nyhetsstats: {"registeredAtlases":4,"registeredEntryOccurrences":25,"approvedKnowledgeCount":null}

Skrivekunstakademiet: importmanifestets 168 filer er ikke antall kurs eller bevis på læringsmåldekning. Dikotomiatlas: aktiv V17-peker ble identifisert via eksisterende test, men her telles innholdet i filen, ikke produksjonsstatus. Språkbiblioteket og Klisjébiblioteket: registrert kildeverifikasjon er ikke ny faglig kildekontroll; etymologi og betydning er separate mål. PlaceCard: manifestfiler er ikke antall unike steder eller ferdige stedskort. Nyhetsstats: kategoriatlasenes oppføringer er ikke nødvendigvis godkjente kunnskapsobjekter.

Alle funn er til avstemming, ingen produksjonsjobber. Ukjente størrelser beholdes som null. Nye flater kartlegges videre før en prioriteringsmotor får lov å foreslå oppgaver. Kjør node scripts/knowledge-generator-inventory-extended.cjs for status og node tests/aha-kunnskapsgenerator-inventory-v2-1.test.cjs for 26 kontroller. Direkte JS-kontroll utført ved opprettelse; full CI gjenstår.
