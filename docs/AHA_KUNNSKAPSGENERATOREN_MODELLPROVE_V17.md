# V17 – kildekvitteringer til avgrenset modellprøve

V16 stopper med kildekvitteringer. V17 klargjør en modellforespørsel fra komplett live V16-rapport og eksisterende V13-premisser. Dette er en separat, ikke aktivert pilot, ikke en ny modellmotor eller en generell kildeparser.

- Kildeidentitet, kontrollsum, bytes, anker og begrensninger valideres og følger med forespørselen. Kildekvitteringer er ikke kildeautentisering eller bevis for alle premisser; V16 lagrer ikke full kildebytes.
- En betrodd operatør må faglig gjennomgå originaltekstene og godkjenne nøyaktig kilde-/dossierdigest, modell og kostnadsramme før bruk. Godkjenningsobjektet er en attestasjon, ikke verifisert identitet, ekstern budsjettkontroll eller en priskalkyle.
- Maks 2400 outputtokens, ingen verktøy, store:false, ingen SDK-retries. En SQLite-fil reserverer ett forsøk før I/O. Ved feil eller prosesskrasj kreves manuell avstemming; ingen automatisk retry. Samme ferdige jobb returnerer lagret resultat. Dette hindrer dobbeltkall i samme vedvarende database, ikke på tvers av slettede/ulike databaser og ikke en leverandørgaranti om eksakt én fakturering.
- Modellutkast beholder V13-validering og kildekvitteringer. Uavhengig fagkontroll, måltilpasset duplikatsjekk, eiergodkjenning og CI gjenstår før publisering.
- Ingen CLI, serverrute, cron, hemmelighetsendring, produksjonsaktivering eller faktisk API-kall innføres. Testene bruker mock-leverandør og syntetiske kvitteringer.

Neste driftstrinn: bekreft faktisk fagkontroll og godkjent kostnadsramme, velg en vedvarende database og integrer en eksplisitt betrodd kjøreinngang. Først da kan en reell modellprøve gjennomføres.
