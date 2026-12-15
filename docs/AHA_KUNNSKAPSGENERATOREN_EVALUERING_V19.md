# V19 – faglig evalueringskø og tilbakekobling

V19 bygger på V18 og bruker V13-validering av utkast samt V18-validering av fulltekst og V16-kvitteringer. Den gamle V14-fagkontrollen er en separat referansepilot og beholdes uendret. Den nye køen er tilpasset vilkårlige strukturelt gyldige utkast fra den avgrensede V13-piloten.

- buildEvaluation(packet,result) lager ett granskningspunkt for tittelen, hvert artikkelavsnitt, begrep, quiz og begrensning. Innhold, premisser, kildekvitteringer og resultat bindes med SHA-256.
- assessEvaluation(packet,result,review) krever én vurdering per punkt med riktig digest, begrunnelse og status: supported-for-draft, needs-revision eller unsupported. Kildeutdrag kontrolleres som eksakte delstrenger av hashverifisert fulltekst. Premissreferanser må tilhøre oppgitt kilde. Positive vurderinger må ha utdrag for alle punktets premisser.
- Tittel og begrensninger har ikke eksplisitte premiss-ID-er i V13-formatet; de krever fortsatt redaksjonell vurdering, men ingen automatisk premissdekning hevdes.
- Eksakt utdrag beviser ikke at en påstand følger semantisk av utdraget. Oppgitt locator og faglig vurdering er redaksjonelle attestasjoner; identitet, uavhengighet, kildens autentisitet og sannhet verifiseres ikke av denne koden.
- Revisjonsbehov, manglende kildebelegg og uvaliderte metodeforslag blir egne foreslåtte forskningsspørsmål. QA-referanser følger den avgrensede, skrivebeskyttede V9-broens prinsipp. Dette er ikke direkte innskriving i Innsiktsmotorens runtime, treningsdata eller produksjonskø.
- Ingen modellkall, uavhengige godkjenninger, publisering eller nye produksjonsjobber. Testene bruker syntetisk tekst og et mock-resultat, ikke et ekte leverandørsvar eller faktisk fagkontroll.

Neste steg: koble køen til kontrollpanelet og en eksplisitt gjennomgang av faktisk modellutkast; deretter måltilpasset duplikatkontroll og integreringsforhåndsvisning. Ikke bruk V15 sin gamle referansepakke som godkjenning av et nytt modellutkast.
