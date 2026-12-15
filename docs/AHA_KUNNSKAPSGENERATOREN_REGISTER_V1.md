# Kunnskapsgeneratoren – register V1

Status: første lesbare register, ingen produksjonsaktivering.

Registeret har 18 startflater fordelt på fire verifiserte repositorier. Kildebaner er kartlagt som innganger, ikke som ferdig godkjente skjemaer eller kanonisk eierskap til alle underprodukter. PlaceCard og andre stedsflater beholder History Go-eierskapet; generelt Dikotomiatlas ligger i AHA. Videre akademier og atlas kan registreres med stabile ID-er etter egen kartlegging. Registeret er utvidbart, ikke en uttømmende katalog.

- `data/kunnskapsgenerator/registry.v1.json`: register med mål, eier, kildestier, produkter, kildekrav og publiseringsport.
- `node scripts/knowledge-generator-registry.cjs`: lokal, skrivefri statusrapport.
- `node tests/aha-kunnskapsgenerator-registry-v1.test.cjs`: 18 positive og negative kontroller, inkludert ukjent dekning og fail-closed aktivering.

Alle flater har ukjent dekning og opptelling (null), ingen aktiv adapter og eksplisitt blokkering mot skriving. Ingen kilder leses automatisk fra andre repoer i V1. Kildestier må avstemmes mot eksakte revisjoner og faktiske skjemaer i neste fase. Ingen private data, modelltrening, synkronisering eller nettverkskall. Eksisterende manuell Knowledge Pipeline og runtime forblir uendret.

Neste fase: verifiser kildeskjemaer, bygg lesebaserte inventaradaptere og dokumenter kunnskapshull mot reelle fagmål. Ukjent eller utilgjengelig data må ikke telles som manglende kunnskap.
