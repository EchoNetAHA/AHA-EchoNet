# V20 – måltilpasset forhåndsvisning

Første mål er History Go sitt eksisterende vitenskapskapittel om etterprøvbar kunnskap, digital-seksjon vit1-digital-2. V20 lagrer den observerte main-revisjonen og GitHub-oppgitte blob-ID-er for ni moduler og påstandsregisteret. De ti blob-ID-ene samsvarer med V14/V15-observasjonene. Dette er et avgrenset kapittelkorpus, ikke alle fagverk eller alt innhold i History Go.

buildTargetPreview(packet,result,review,snapshot) regenererer V19-vurderingen, krever samtlige ti filer med rå UTF-8 og Git-blob-hash, og sammenligner artikkelseksjoner, begreper, quiz og begrensninger med tekstfeltene i målkapittelet og tidligere utkastpunkter. Treff rapporteres med fil, JSON-peker, tekst og likhet. Normalisert eksakt treff eller Jaccard-likhet på minst 0,5 gir et redaksjonelt varsel. Ingen treff betyr ikke at innholdet er nytt eller semantisk forskjellig. Metoden kan både overse og overvurdere overlapp; den er ikke en påstandssjekk.

Koden kontrollerer bytes mot oppgitte blob-ID-er, men beviser ikke at de tilhører oppgitt commit. En betrodd integreringsvert må hente commitbundet manifest og filer og verifisere gjeldende main på nytt før eventuell integrering. V20 gir foreslått plassering og sporbarhet til premisser, kilder og vurdering. Ingen kanonisk patch eller skrivetilgang; ingen gamle V15-påstands-ID-er gjenbrukes for nye modellresultater. Ingen faktiske modellresultater, godkjenninger eller publisering. Tester bruker syntetiske mål- og kildefiler.

Neste: betrodd read-only snapshot-innhenting og faktisk forhåndsvisning fra modellutkast, deretter semantisk duplikatkontroll, målskjema og eiergodkjenning. Andre kunnskapsflater trenger egne måladaptere.
