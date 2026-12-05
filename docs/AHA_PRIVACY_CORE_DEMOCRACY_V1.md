# AHA Privacy Core – demokratisk deltakelse V1

Status: arkitekturforslag og lanseringskrav, ikke implementert eller sikkerhetsgodkjent. Ingen ekte stemmer skal mottas som følge av dette dokumentet.

## Produktkontrakt

- Alle kvalifiserte, innloggede AHA-kontoer skal kunne gi én aktiv støtte per godkjent forslag, og trekke den tilbake. Én konto er ikke det samme som én verifisert person. Dette er en uformell støtteordning, ikke et offentlig valg eller partimedlemskap.
- Mitt AHA får Mine stemmer, Mine saker og Mitt personvern. Stemmehistorikk, fulgte saker, utkast og privat innhold er private som standard. Eksplisitt publisering av egne forslag er en separat handling med forhåndsvisning.
- Offentlige kort viser bare godkjente, publiserte forslag og personvernkontrollerte samlede resultater. Ingen navn, deltakerlister, bruker-ID-er, segmenter eller individuelle tidsserier. Ingen kobling til kandidatregisteret før et forslag er legitimt publisert.
- Ingen stemme eller politisk interesse inngår i AHA Feed, Personal AI, innsiktsmotor, anbefalinger, reklame, kollektiv læring eller andre produkters brukerprofiler. Et generelt samtykke overstyrer ikke denne grensen.

## Tre adskilte sikkerhetsdomener

| Domene | Nødvendige data | Skal ikke motta |
| --- | --- | --- |
| Identitet | Minste nødvendige konto- og sesjonsdata, kvalifikasjon, begrenset utstedelsesstatus | Valg, stemmekvitteringer eller lesbar privat historikk |
| Stemme | Offentlig forslag-ID, anonymt gyldighetsbevis, forslagsspesifikk duplikatbeskyttelse, aktiv tilstand | Konto-ID, e-post, Auth-token, stabil deltaker-ID, identitetslogg |
| Privat hvelv | Autentisert kryptert konvolutt og nødvendige lagringsmetadata; nøkkel hos brukeren | Dekrypteringsnøkler, passord, lesbar stemmehistorikk og lesbare private saker |

Offentlig resultatlesing er et separat minstetilgangsgrensesnitt. Paradispartiet får ikke AHA-sesjon, autentiseringsbevis eller private data. Flyt mellom domener må utformes slik at verken forespørsler, cookies, referrer, IP-adresser, tidsstempel, utstedelseslogger eller felles korrelasjons-ID kan brukes til å koble person og stemme innenfor den godkjente trusselmodellen. Brukeren skal ikke autorisere en tredjepart til å lese sin politiske historikk.

Ikke anta at et tilfeldig bruker-ID, hashing, RLS, to tabeller i samme database, TLS eller kryptering med serverstyrt nøkkel gir anonymitet. Et kompromittert eller ondsinnet klientprogram, administrator med mulighet til å distribuere slik kode, en kompromittert enhet, samarbeidende tjenester og trafikkobservasjon er viktige resttrusler. Absolutt garanti om at ingen noensinne kan få tilgang til noen personopplysninger kan ikke gis.

## Protokollvalg (ikke besluttet)

Undersøk fagfellevurderte/analyserte anonyme legitimasjonsprotokoller og blinde signaturer, inkludert Privacy Pass-arkitekturen RFC 9576 som referanse for unlinkability. Privacy Pass er ikke i seg selv en ferdig stemmeprotokoll. Velg ikke protokoll før det finnes en analyse av dobbeltstemming, flere kontoer, tilbakekalling, nøkkelrotasjon, tap av enhet, utstedersamarbeid, misbruk og observerbare metadata.

Et mulig krav er et kryptografisk forslagsspesifikt nullifier/bevis utledet fra en klientstyrt hemmelighet, uten global identifikator. Valider at retten til å utlede bevis er bundet til én kvalifisert konto uten at utsteder kan rekonstruere nullifier. Unngå å utstede forslagsspesifikke tokens sammen med kontoinnlogging dersom det avslører politisk interesse. Samme anonyme rettighet må håndtere tilbaketrekking uten å tillate ny dobbeltstemme. Utstedelse og bruk må kunne separeres i tid og nettverk. Ikke implementer egen kryptografi eller et hjemmelaget stemmebevis.

## Privat hvelv og profil

Behold den eksisterende lokale, lesende profilgrensen i AHA_PROFILE_BOUNDARY.md. Utvid med separat, gjennomgått modul etter eksplisitt endring av kontrakten. Innloggingsstatus er ikke det samme som opplåst hvelv. Hvelvet låses på utlogging, kontobytte og inaktivitet. Ingen klartekst i localStorage, service worker-cache, generell eksport, logger, feilrapporter, KI-kontekst eller delte enhetsdata. Kryptert lokal lagring og frivillig kryptert synk må ha autentisert kryptering, versjonerte formater, sikker nonce/nøkkelbruk, migrering, nøkkelrotasjon og brukerstyrt recovery. Bruk gjennomgåtte biblioteker og testvektorer; velg nøkkelmodell etter sikkerhetsreview. Kontogjenoppretting må ikke samtidig gi plattformen hvelvnøkkelen. Forklar konsekvensen av tapt recovery-nøkkel før bruk.

Kryptert historikk og faktisk avgitte stemmer må være forskjellige tilstander: lokal sletting er ikke tilbaketrekking av støtte; synkfeil er ikke bekreftelse på avgitt stemme. Klienten skal bare vise bekreftet støtte etter verifisert svar og skal kunne håndtere avbrudd/ukjent status uten dobbelttelling.

Eksisterende lokal eksport, Psykologirommets krypterte pilot og personvernsenter er relevante referanser, men er ikke bevis på at hele AHA er ende-til-ende-kryptert.

## Samlede resultater

Start med å spesifisere et fast publiseringsintervall, minimumsgruppe og beskyttelse mot differanseangrep, ikke en live-teller. Små eller sårbare grupper skjules. Ingen vilkårlige filtre, brudd per gruppe eller ubegrenset historikk. En enkel minimumsgrense alene er utilstrekkelig dersom en observatør kan trekke to resultater fra hverandre. Fastsett tall og eventuell avrunding/støy etter angrepsanalyse og krav til verifiserbarhet. Syntetisk testinnhold merkes tydelig.

## Før lansering: dokumenterbar godkjenning

Alle punkter er åpne inntil dokumentert bestått. Ingen frontend-bryter alene er en server-side tilgangssperre.

| ID | Kontroll | Krav til evidens |
| --- | --- | --- |
| P01 | Datakartlegging | Dataflyt, mottakere, logger, backup, retensjon og formål per modul |
| P02 | Kontoisolasjon | To separate, ekte, uprivilegerte staging-kontoer: ingen krysslesing/-skriving, direkte API inkludert |
| P03 | Identitet/stemme | Bevis på at identitetstjeneste, stemmemotor og offentlig tjeneste ikke får forbudte data; nettverksopptak kun med syntetiske data |
| P04 | Protokoll | Uavhengig gjennomgang av valgte primitiver, unlinkability, duplikatvern, replay, samtidighet og manipulasjon |
| P05 | Tilbaketrekking | Idempotent støtte og tilbaketrekking; retry, avbrudd og to enheter gir korrekt tilstand |
| P06 | Privat hvelv | Databasekopi uten nøkkel kan ikke dekrypteres; krypteringsintegritet, recovery, kontobytte, logout og låsing |
| P07 | Metadata | Logger, timing, IP, cookies, referer, trafikk og sammenkobling; dokumenterte resttrusler |
| P08 | Offentlig telling | Test små grupper, gjentatte avlesninger og differanseangrep |
| P09 | Klientintegritet | Isolert verifisert origin, restriktiv CSP, gjennomgåtte og låste avhengigheter, ingen tredjepartssporing, XSS- og supply-chain-test |
| P10 | Privilegier | Minstetilgang, adskilt drift, MFA, ingen privilegerte nøkler i klient, effektiv RLS/grants og privilegerte omgåelser vurdert |
| P11 | Rettigheter | Innsyn, eksport, sletting, kontolukking og recovery; forklar grensene for anonymiserte aggregater og backupretensjon |
| P12 | Lov og drift | Behandlingsansvar, GDPR art. 6 og 9, DPIA, databehandleravtaler, overføringer, barn, retensjon og hendelseshåndtering |
| P13 | Brukeropplevelse | Chromium og WebKit, fysisk iPad/Safari, tastatur, skjermleser, lav båndbredde og offline |
| P14 | Produksjonsport | Uavhengig sikkerhetsreview, dokumentert godkjenning, server-side avstenging og beredskapsprøve |

## Rekkefølge

1. Lesende datakartlegging og trusselmodell. Ingen produksjonsendringer.
2. Isolert syntetisk prototype av Min profil/Mine stemmer/Mine saker, uten ekte politiske opplysninger.
3. Gjennomgått privat hvelv og sikkerhetsprotokoll, separate staging-tjenester.
4. Ende-til-ende tester og vurdering av personvernkonsekvenser.
5. Separat godkjent produksjonsaktivering; aldri automatisk gjennom merge av design eller frontend.

## Referanser

- Datatilsynet: https://www.datatilsynet.no/rettigheter-og-plikter/virksomhetenes-plikter/om-behandlingsgrunnlag/spesielt-om-sarlige-kategorier-av-personopplysninger
- Datatilsynet DPIA: https://www.datatilsynet.no/rettigheter-og-plikter/virksomhetenes-plikter/vurdering-av-personvernkonsekvenser/nar-ma-man-gjennomfore-en-vurdering-av-personvernkonsekvenser/
- RFC 9576: https://www.rfc-editor.org/rfc/rfc9576.html
- OWASP HTML5 Security: https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html

Dette dokumentet er et kravgrunnlag, ikke en personvernerklæring, DPIA, ferdig stemmemotor eller sikkerhetssertifisering. Ikke publiser interne sikkerhetsfunn eller produksjonstopologi her; følg SECURITY.md.
