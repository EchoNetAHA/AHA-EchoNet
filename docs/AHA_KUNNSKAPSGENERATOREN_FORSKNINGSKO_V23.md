# V23 – prioritert, avgrenset forskningskø

V22-livekjøring 49274436238 oppdaget 15 RFC-kandidater. Målinnhenting 49274436068 hentet 10 filer og 292 911 bytes; ingen blobendringer mot V20.

V23 regenererer V22 fra en validert V18-pakke. Prioriteringen bruker avgrensede engelske emneord rundt referansene, nye gapkoblinger, dokumentantall og eksplisitt nedprioritering av generiske RFC-referanser. Dette er en gjennomsiktig pilotsortering, ikke målt relevans, kunnskapstilvekst, kildestyrke eller sannsynligheter. Ingen generell søkemotor.

Maks tre nye dokumenter per planbundet SQLite-ledger. Bare faste RFC Editor-HTTPS-lenker med GET, ingen redirects, bytegrense 256 KiB og tidsgrense. Validerer UTF-8, dokumentnummer, bytehash og lagrer originalbytes i kvitteringen. En jobb reserveres før I/O. Ferdige jobber gjenbrukes; feil eller avbrutt reservasjon gjentas ikke automatisk. Parallelle arbeidere kan dele samme database. Nye planer, databasebytte og utsatte kandidater krever separat avstemming; ingen varig global budsjettgrense. Kandidatene forblir uavhengig uvurdert og ikke publiserbare.

CI henter tre nye RFC-er og sammenligner første resultat med gjenopptakelsen. GitHub-runneren er midlertidig, så dette er vedvarende gjenopptak innen kjøringen, ikke kontinuerlig drift. Mock-tester og live prøve skilles. Ingen betalte modellkall, målskriving eller faglig godkjenning. Neste steg er faktisk kildevurdering av de nye dokumentene og utvidelse av dossieret.
