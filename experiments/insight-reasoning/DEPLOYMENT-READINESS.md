# Samlet driftsklarering – V1–V45

V45 opprinnelig head f4dc6c03cf60f082727f1f74c8953da9b7c90a22 besto 3/3 CI-workflower. Denne ferdigstillingen fortsetter på samme V45-gren, ikke en ny funksjonsversjon.

## Preflight (ingen ny kildebestilling)

    node experiments/insight-reasoning/research-host.mjs preflight /etc/aha-research/host.json

Preflight krever faktisk eksisterende privat state-mappe og initialisert V31/V32-ledger, samme generatorcheckout som arbeidsmappen, gyldig konfigurasjon og godkjenningsomfang, faktisk registry, gyldige temabindinger og eventuelle godkjente målrettede mappinger. Den leser SQLite i readOnly-modus gjennom generatorens eksisterende receipt- og bindingkontroller. Ingen SQL-skriving, nye worker-checkpoints, reservasjoner, modellkall eller eierleveranse. SQLite kan bruke WAL-sidefiler. Ikke en full sikkerhetsrevisjon eller garanti mot samtidige endringer. Fem kjente vert-, integrerings-, historikk-, worker- og vurderingslåser blokkerer preflight og krever operatørkontroll, aldri automatisk sletting. Reserverte/feilede kilder i første nivå og i eksisterende andre nivå (når første nivå er komplett) samt uavklart running-status gir operator_review_required og CLI-exit 1, slik at systemd ExecStartPre ikke starter runden. Operatør må kontrollere faktiske låser og ledgere. En manuelt autorisert gjenopptakelse etter kontroll følger eksisterende run-funksjon; ingen automatisk retry eller reparasjon. Utdaterte bindinger er rapportert, ikke automatisk fornyet. Preflight kan ikke vurdere kildeaktualitet.

## Driftsrekkefølge og stoppunkter

1. Samlet CI på eksakt head og uavhengig faglig evalueringsport #1442. Ikke slå sammen til main eller publiser før de fastsatte portene er oppfylt. Revider avhengigheter/sikkerhet før aktivering. Ingen holdout-resultater eller sikkerhetsklarering skapes av preflight.
2. Klargjør en dedikert Node 22 Linux-vert med checkout av godkjent kode, privat state/cycle, operatørkonfigurasjon og faktisk V31-kildecheckpoint. Ingen produksjonsvert er opprettet i denne PR-en. Bevar eksisterende arkiver. Bruk faktisk initialiserte ledgere, ikke syntetiske identiteter. En eventuelt nødvendig V32-initialisering med maxRequests=0 er en separat eksplisitt lokal handling, den skal ikke utføres av preflight.
3. Bruk maxSourceRequests=0, publicAcquisitionApproved:false, ingen delivery og ingen modelltilgang som første konfigurasjon. Bruk faktiske V25-godkjenninger, eventuelt uttrykkelig tom liste. Kjør preflight og inspiser aggregert status. Stopp ved feil eller uavklart operatørbehov.
4. Kjør en eksplisitt lokal runde med null innhenting. Kontroller faktisk worker-revisjon, status og kildeomfang. Valgfri V45-historikk må godkjennes eksplisitt. Gjenta preflight og kontroller at gjenopptak ikke gir duplikater.
5. Installér de eksisterende systemd-malene først etter godkjenning. Service kjører nå ExecStartPre med preflight før hver runde. Timer er hvert 30. minutt, men ikke installert. Privilegier, paths, tilgang og faktisk Node-versjon må kontrolleres på verten. Ved feil skal ingen planlagt kjøring starte gjennom denne serviceinstansen. Timer kan deaktiveres uten sletting av arkiver.
6. Aktiver eventuell kildeinnhenting separat med eksisterende doble opt-in og maks tre bestillinger. V39-resonnering holdes separat med eksplisitt kuratering og reservasjon. Ingen automatisk modellkall gjennom verten.
7. Eierleveranse krever separat godkjenning, faktiske private filer og eierkonfigurasjon, reell autentiserings- og revokeringstest. Bruk ikke testdata. Ingen offentlig publisering av historikk. Stopp ved utdatert/ugyldig snapshot.

## Verifikasjon

Utvidet eksisterende faktiske SQLite-test med preflight før/etter worker-initialisering, manglende state, manglende nettverks-opt-in, ugyldig binding, uendret status, og eksisterende lås. Testtransport er syntetisk. Hostens run-funksjon kontrollerer også temabindinger før kildeinnhenting. Ingen faktisk produksjonsvert eller reell eierinnlogging testet. Samlet CI på ferdigstillingshead gjenstår.
