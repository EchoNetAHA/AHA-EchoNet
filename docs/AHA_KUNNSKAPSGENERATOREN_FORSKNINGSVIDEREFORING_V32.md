# V32 – videreføring av forskningskøen

V31-liveprøven fullførte syv trinn, fem originaldokumenter (to baseline og tre oppfølging), 15 oppdagede kandidater, 12 utsatte. V32 leser validert checkpoint 3 fra V31s database i read-only-transaksjon. Opprinnelig V23-plan og tre kvitteringer valideres via V24. Egen continuation.sqlite gjenbruker disse og oppretter én jobb per øvrig kandidat, bundet til plan og checkpoint. V31-databasen endres ikke.

Kjør node scripts/knowledge-generator-research-continuation.cjs ABSOLUTE_CYCLE_DIRECTORY [0–3]. 0 viser status uten nettverkskall; 1–3 reserverer inntil dette antallet nye dokumenter per kjøring. Fast RFC Editor-GET og V23s byte-, identitets- og hashkontroll gjenbrukes. Parallelle arbeidere kan ta forskjellige jobber. Reservasjon før I/O; feil og avbrutte reservasjoner gjentas ikke automatisk. Etter ferdig arbeid gir ny kjøring identisk rapport. Begrensningen gjelder per kjøring, ikke global nettverkskvote. Lokal hash beskytter ikke mot full omskriving av databasen.

Alle innhentede kandidater får V24-liknende leksikalske utdrag og gapkoblinger. Ingen faglig godkjenning; aktualitet og sikkerhetsegnethet uvurdert. Dette er et separat utvidet vurderingsgrunnlag, ikke aktivt V25/V27-dossier. Eksisterende V24–V31-format for første pulje er uendret. Ny rekursiv oppdagelse fra oppfølgingskilder, utvidet premisshistorikk og generell søkemotor gjenstår.

Live CI prøver hele første kandidatsett med maksimalt tre nye forespørsler per pulje og rapporterer faktiske feil. Syntetisk test prøver åtte kandidater, bevarte kvitteringer, replay og integritetsfeil. Ingen modellkall, publisering eller kontinuerlig serverdrift. CI runneren er midlertidig.
