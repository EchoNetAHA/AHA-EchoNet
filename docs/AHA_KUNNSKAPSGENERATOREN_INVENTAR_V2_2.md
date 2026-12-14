# Kunnskapsgeneratoren V2.2 – alle startflater observert

Status: lesebasert inventarpilot, ikke komplett faglig kartlegging. Bygger på V2.1 (#1479). Alle 18 startflater har minst ett kildebundet inventar. Ni nye observasjoner på eksakte commits og blob-ID-er. Tidligere ni observasjoner er bevart uendret og kan være fra eldre revisjoner. Ikke et samtidig øyeblikksbilde av hele universet.

- hg-stories: {"manifestReferences":290,"uniqueFilePaths":262,"referencesWithoutEntityId":1,"storyCount":null}
- hg-people: {"manifestReferences":795,"uniqueFilePaths":795,"personCount":null}
- hg-quiz: {"setReferences":1131,"uniqueTargetIds":584,"uniqueSetFilePaths":473,"standaloneFileReferences":17,"subjectPackageReferences":5,"questionCount":null}
- hg-knowledge: {"reviewQueueItems":434,"reasonCounts":{"missing_emne_link":434},"knowledgeUnitCount":null}
- hg-nature: {"groups":2,"shardFileReferences":4,"speciesCount":null}
- hg-culture: {"artEpochs":7,"parallelArtEpochs":2,"scope":"art-epochs-only","culturalHeritageObjectCount":null}
- paradisavisa: {"newsIndexReferences":36,"uniqueArticleUrls":36,"totalArticleCount":null,"approvedBackgroundKnowledgeCount":null}
- regjeringsbibliotek: {"measurementPlanRows":49,"sourceCatalogEntries":4,"rowsWithUnfilledResultFields":49,"scope":"R091-measurement-plan-only","verifiedResultCount":null}
- innsiktsmotor: {"evaluationCases":6,"scope":"semantic-review-gold-v2-only","approvedInsightCount":null}

Story- og quizmanifestene inneholder gjentatte filhenvisninger; de er ikke duplikatbevis. Manglende entity_id kan være tilsiktet batchreferanse. Personmanifestet teller filer, ikke personer. Knowledge teller eksisterende redaksjonell emne-review-kø, ikke private brukeres minnekammer eller alle kunnskapsenheter. Natur teller runtime-shards, ikke arter. Kulturarv er her avgrenset til kunsthistoriske epoker. Paradisavisa teller Nyhetshjul-indeksen, ikke hele artikkelarkivet. Regjeringsbiblioteket teller én historisk måleplan, ikke alle resultater; nyere arbeid må avstemmes. Innsiktsmotoren teller én versjonert faglig testfixture, ikke godkjente innsikter. Ingen privat data eller råtekster lagres.

Totalt 10 avstemmingsfunn, null produksjonsjobber. Funn er forslag om kontroll, ikke automatisk bestilling. All faglig dekning er fortsatt ukjent. Kildeinnhenting utført manuelt via GitHub; ingen aktiv serverworker. V3 skal ta imot avstemmingsoppgaver med stable ID-er, sporbarhet, eier og avhengigheter, og deduplisere mot eksisterende arbeid før produksjon. Kjør node scripts/knowledge-generator-inventory-remaining.cjs for status og node tests/aha-kunnskapsgenerator-inventory-v2-2.test.cjs for 25 kontroller. Full CI gjenstår.
