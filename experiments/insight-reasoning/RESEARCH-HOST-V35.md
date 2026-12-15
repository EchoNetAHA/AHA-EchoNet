# V35 – vedvarende, avgrenset forskningsvert

V35 bruker den eksisterende V32-køen, V33-rekursjon, V35-grafanalyse i Kunnskapsgeneratoren, V25 kognitiv discovery, V30-historikk, V31 levende organisering og V34-driftsrunde. Ingen ny kø, ingen ny agenda eller kunnskapsdatabase. readPersistentResearchAgenda leser faktisk cognitive.json med eksisterende validator og privat filkontroll; ingen separat agenda-eksport som kan bli utdatert.

## Forutsetninger

- Betrodd Node 22-checkout av samlet gren, utenfor privat state.
- Eksisterende V31-cycle med faktiske kildekvitteringer (de tre første trinnene), egen privat mappe.
- Privat host-config.json (0600), privat foreldremappe (0700), faktisk V25 godkjenningsobjekt bundet til dette checkpointet. Eksplisitt tom entries-liste er tillatt, men gir ingen godkjente dokumenter.
- Disjunkte private state- og cycle-mapper utenfor webcheckout. En eventuell leveransefil ligger i egen privat mappe utenfor begge. Ingen lagring i GitHub Pages eller offentlig dokumentrot.
- Kjøres som dedikert lokal operatør; betrodd config og filsystem. Ikke flerbruker- eller ubeskyttet server-API.

Konfigurasjonsskjema aha_research_host_v1: stateDirectory, generatorRoot, cycleDirectory (absolutte stier), maxSourceRequests (0–3, velg 0 som utgangspunkt), publicAcquisitionApproved (boolean), sourceBudget (1–12, V26-budsjett per forespørsel), approvals (eksakt V25-objekt), subscriptions (aha_living_collections_v1), conceptBindings (V31-objekter), og valgfritt delivery {file,ownerId,deliveryApproved:true}. Bruk faktiske verdier og revisjoner, ikke genererte hashverdier. Registry leses fra det innlemmede data/kunnskapsgenerator/registry.v1.json og valideres med generatorens faktiske validateRegistry. Ruten er eksisterende innsiktsmotor/forskningsspørsmål. Ingen private brukerkilder.

## En runde

1. Eksklusiv host-lås og vedvarende running-status.
2. Les og valider eksisterende generatorrapport og godkjenninger.
3. Bare med både publicAcquisitionApproved og AHA_PUBLIC_ACQUISITION_OPT_IN=yes: maksimalt tre enkeltreservasjoner totalt på tvers av første og andre nivå. Ingen nye vilkårlige URL-er. Dette er ordinær generatorinnhenting innen eksisterende katalog, ikke automatisk V26-mappinggodkjenning. Runden sjekker konfigurasjon før og etter hver reservasjon. Endring stopper videre bestillinger; allerede fullført HTTP kan ikke reverseres. Feilede og reserverte jobber blir ikke forsøkt på nytt av verten.
4. Kjør eksisterende kognitive arbeider på godkjente utdrag med ny aktuell snapshot; behold faktisk arbeidsregister og agenda. Ingen automatisk registrering av godkjente hypoteser eller modellkall.
5. Les faktisk agenda, eksisterende historikk og levende visning. Når første nivå er komplett, oppdater grafbeholdning og rekursiv status gjennom eksisterende generator. Grafbeholdningen er forslag, ikke nye premisser.
6. Valgfri eksplisitt V33-eierleveranse; testdata avvises. Skriv kun avgrenset forskningsbilde, aldri den private historikken. Ikke en live transaksjon mellom alle modulene.
7. Atomisk helsestatus; aggregater, forsøk, blokkerte og avbrutte runder. Helsetilstand healthy betyr vellykket kjøring, ikke at alle kilder, forskningsspørsmål eller fakta er godkjent. Kildeaktualitet er ikke vurdert. En blokkert runde kan allerede ha utført en avgrenset innhenting eller lagret et worker-checkpoint. Ingen skjult retry.

## Kjøring og planlagt drift

    node experiments/insight-reasoning/research-host.mjs run /private/host.json
    node experiments/insight-reasoning/research-host.mjs status /private/host.json

Deployment-eksemplene i deployment/ gir én systemd-oneshot og timer hvert 30. minutt. De er maler, ikke installert eller aktivert. Tilpass faktisk bruker, Node-sti, private mapper, eier, nettverkstilgang og host. EnvironmentFile kan gi eksplisitt opt-in, men config må også tillate nettverk. Kontrollér først statusrunde med null innhenting; aldri legg owner-snapshot eller godkjenninger i offentlig repo. Etter krasj må operatør kontrollere og eventuelt fjerne faktisk foreldreløs lås; aldri automatisk låssletting. Runden kan ikke fullføre uavhengig holdout-evaluering på egen hånd.

Testen bruker faktisk V31/V32/rekursiv SQLite, faktisk kognitiv worker, faktisk registry og syntetisk HTTP. Kontrollerer tom status, oppstart, omstart, eksplisitt opt-in, avbrutt innhentingspulje ved policyendring, gjenopptak uten duplikat, tidsgrense og parallell lås. Ingen ekte kildeinnhenting i host-testen. Full CI, sikkerhetsgjennomgang, driftsvert, reell eierinnlogging og uavhengig faglig evaluering gjenstår. Ikke merge/deploy før fastsatte porter.
