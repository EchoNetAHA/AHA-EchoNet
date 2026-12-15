# Kunnskapsgeneratoren V2 – første reelle inventar

Status: lesebasert pilot, ikke produksjonsaktivering. Bygger på register V1 (#1471).

Tre av 18 registrerte flater kartlagt på eksakte kildecommits med Git blob-identitet per manifest. Andre flater er ikke undersøkt, ikke tomme. Rapporten i data/kunnskapsgenerator/inventory.v2.json er en frosset avledning; ingen rå kildearkiv, nettverkskall eller runtime-skriving. Kildeinnhenting i denne puljen var manuell via GitHub. En fremtidig runner må verifisere commit/blob mot faktisk kilde; formatkontroll alene er ikke innholdsverifisering.

- Fagverk: 19 fag, 191 registrerte kapitler. 6 eksplisitte kapittelmål/-intervaller, 6 innenfor intervallet. Antall er ikke faglig fullføring. Domenemål og avledede kapitler er ikke eksplisitte kapittelkvoter.
- Religion: tom kapittelliste, men eksisterende mapper under data/fagverk/religion ved samme History Go-commit. Avstemmingsbehov, ikke bevis på manglende faginnhold. Ikke produser duplikater.
- Leksikon: 175 manifestfiler, ikke artikkelantall. Én atypisk filbane er registrert for avstemming, ikke automatisk rettet. Artikkeldekning ukjent.
- AHA AI: 8 eksplisitt runtime-aktive fag og 98 registrerte runtime-kapitler i manifestet. Ikke full fagverksdekning eller produksjonsbevis. Eksisterende aktiveringsporter gjelder.

Alle funn krever avstemming. Ukjent mål gir ikke mangel, manglende data gir ikke null, og malformede kilder avvises. Ingen produksjonsjobber opprettes. Kjør node scripts/knowledge-generator-inventory.cjs for status og node tests/aha-kunnskapsgenerator-inventory-v2.test.cjs for 26 kontroller. Neste: flere kildeskjemaer, faktisk innhold og eksplisitte fagmål før V3 prioriterer oppgaver.
