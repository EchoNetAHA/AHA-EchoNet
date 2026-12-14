# V18 – eksplisitt kjøreinngang og fulltekstkontroll

Node 22. V18 bygger på V17. Ingen betalt kjøring i CI eller automatisk serverdrift.

1. Bevar V16 sin komplette report.json. Kjør med umask 077:
   node scripts/knowledge-generator-review-entry.cjs prepare /path/report.json > /path/review.json
   To faste RFC-tekster hentes via eksisterende HTTPS-grenser. Råbytes må matche opprinnelig SHA-256 og størrelse; avvik stopper forsøket. Pakken inneholder lesbar fulltekst, råbytes og V13-premisser. Gjennomgå begge kildene og premissene.
2. En betrodd operatør oppretter approval.json først etter reell faglig og økonomisk godkjenning. Felter: reviewPacketDigest, evidenceDigest og dossierDigest kopieres fra review.json; fullTextReview = reviewed-against-premises; factualReview = approved-for-draft-only; costApproval = approved-single-call; reviewerId, model og budgetId fylles med faktisk godkjente verdier. Dette er attestasjon, ikke autentisering eller en håndhevet pengegrense.
3. Kostnadsfri lokal kontroll:
   node scripts/knowledge-generator-review-entry.cjs check /path/review.json /path/approval.json --no-call
4. Kun etter godkjent modell og kostnadsramme, med OPENAI_API_KEY sikkert tilgjengelig i prosessmiljøet, eksplisitt AHA_KG_ENABLE_PAID_MODEL=1 og samme absolutte vedvarende SQLite-fil hver gang:
   node scripts/knowledge-generator-review-entry.cjs execute /path/review.json /path/approval.json /persistent/kg.sqlite --execute-paid-once
   Svar går til stdout. V17 reserverer ett forsøk før I/O og sperrer automatisk retry. Bruk ikke en ny database for å omgå sperren. Ikke bruk midlertidig GitHub-runner som permanent modellledger. Feil krever manuell avstemming.
   
Fulltekstpakken er for operatørens kontroll; modellen mottar fortsatt bare avgrensede V13-premisser og V16-kvitteringer, ikke fulltekst. Modellresultatet er et utkast, ikke et faglig godkjent eller publiserbart resultat. Review-pakken kan ikke bevise hvem som har lest den. V18 innfører ikke et generelt forsknings- eller publiseringssystem, autentiserte godkjennere, leverandørbudsjett eller kontinuerlig drift. Ingen hemmeligheter i filer eller GitHub.

Testene bruker syntetiske kildebytes og mock-leverandør. Live fulltekstkontroll og faktisk modellprøve gjenstår.
