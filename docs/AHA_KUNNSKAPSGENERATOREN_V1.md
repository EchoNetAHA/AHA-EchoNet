# AHA – Kunnskapsgeneratoren V1: styrende målarkitektur

Dato: 14. desember 2026
Status: produktretning og utviklingsplan; ikke implementert eller aktivert runtime.

## 1. Formål og hovedprinsipp

Kunnskapsgeneratoren skal være en hovedmotor i AHA som kontinuerlig bygger, utvider, vedlikeholder og kvalitetssikrer det felles kunnskapsuniverset. Den skal erstatte behovet for å starte hver enkelt faglig produksjon manuelt, ikke erstatte eksisterende fagverk eller deres eiere.

**Kunnskapsgeneratoren bygger. Kunnskapsuniverset husker. Innsiktsmotoren tenker. AHA AI formidler.**

- Kunnskapsgeneratoren finner kunnskapshull, undersøker, kildebelegger og produserer kunnskap.
- Kunnskapsuniverset lagrer, organiserer og forbinder godkjent kunnskap.
- Innsiktsmotoren analyserer sammenhenger, motsetninger, premisser og mulige innsikter. Den sender begrunnede forskningsspørsmål og kunnskapshull tilbake til generatoren.
- AHA AI formidler godkjent, relevant kunnskap med kildebelegg og tydelig usikkerhet.

Generatoren er ikke en ny innsiktsmotor, et privat minnesystem eller modelltrening. Mer tekst er ikke i seg selv mer kunnskap.

## 2. Hele universet som produksjonsområde

| Kunnskapsflate | Leveranser |
| --- | --- |
| Fagverkene | Fagartikler, teorier, begreper, forskning, eksempler og misoppfatninger |
| Akademiene | Undervisningsmoduler, læringsmål, øvelser, spørsmål og faglig progresjon |
| Atlasene | Kategorier, kartlegginger, relasjoner, statistikk og utvikling over tid |
| History Go | PlaceCard, historier, personer, quiz, natur, kulturminner, stedbundne språkdata og kronologi |
| Leksikon | Definisjoner, forklaringer, historikk og relasjoner |
| Språkbiblioteket | Ord, etymologi, betydningsnyanser og dokumentert bruk |
| Klisjébiblioteket | Uttrykk, opphav, varianter og historisk bruk |
| Paradisavisa / Nyhetsstats | Bakgrunnskunnskap, faktagrunnlag, kategoriatlas og nyhetsstatistikk |
| Regjeringsbiblioteket | Forskning, samfunnsdata, faktisk kapasitet og ressursgrunnlag |
| Innsiktsmotoren | Kildebelagte premisser, kilder og forbindelser; ikke automatisk godkjente innsikter |
| AHA AI | Godkjent faglig kunnskapsgrunnlag for samtaler og analyser |
| Fremtidige flater | Registreres via samme kontrakt, uten en ny separat generator |

Registeret skal angi stabil flate-ID, eier, kilde-repositorium, skjema, eksisterende innhold, mål for dekning og kvalitet, godkjente kilder, lese-/skriverettigheter, adapter, publiseringsport og eventuell blokkering. Ukjent dekning skal være ukjent; ingen oppdiktede prosenter.

## 3. Kontinuerlig produksjonskrets

1. Kartlegg eksisterende innhold, kilder, faglige mål og forbindelser.
2. Oppdag manglende emner, faglige hull, ufullstendige felt, usikre påstander, foreldede kilder og manglende relasjoner.
3. Prioriter etter faglig verdi, dokumentert behov, avhengigheter, usikkerhet, kildegrunnlag og kostnad; ikke bare antall oppføringer.
4. Undersøk relevante kilder, kildeopphav, motstridende belegg og kildeavhengighet.
5. Produser strukturerte kandidater for relevante kunnskapsflater.
6. Kvalitetssikre påstander, kildebelegg, duplikater, stabile identiteter, faglig sammenheng, rettigheter og målskjema.
7. Integrer gjennom godkjent adapter og eierens publiseringsløp; bevar eksisterende innhold.
8. Evaluer effekten, registrer gjenstående hull og nye spørsmål, og gjenta.

En oppgave har stabil ID, målflate, emne, hull, prioritet, status, kildekrav, kostnadsramme, ansvar, revisjon og avhengigheter. Foreslått statusflyt: oppdaget → prioritert → undersøkes → kandidat → kontroll → godkjent → integrert → produksjonsverifisert. Avviste, blokkerte og utdaterte kandidater beholdes med begrunnelse. Kjøringer skal være idempotente, kunne gjenopptas, dedupliseres og ikke overskrive samtidige arbeider.

## 4. Én undersøkelse, flere produkter

Eksempel: Akerselvas industrihistorie undersøkes én gang med dokumentert kildegrunnlag. Derfra kan forskjellige, faglig tilpassede produkter oppstå: stedshistorier og personkort i History Go, undervisning i akademiene, industribegreper i leksikon, industri- og byutvikling i atlasene, historisk bakgrunn i Paradisavisa og premisser til Innsiktsmotoren.

Felles identitet og kildeproveniens skal følge påstandene på tvers av flatene. Dette krever ikke én fysisk database eller at eksisterende eiergrenser oppheves. Kopier og avledede produkter må kunne spores tilbake til eksakt kilde og revisjon. Korreksjoner skal synliggjøre hvilke produkter som berøres.

## 5. Kunnskaps- og kvalitetskontrakt

Minstekrav til en kandidat: stabil ID, type, emne, målflate, påstand/innhold, kilde-ID, lenke eller arkivreferanse, presist kildebelegg (side/avsnitt der tilgjengelig), dato/revisjon, usikkerhet, status og kontrollhistorikk. Skill mellom fakta, fortolkninger, hypoteser, normative vurderinger og motstridende belegg. En modellgenerert tekst er ikke en selvstendig kilde.

Kildebelegg først. Ingen oppdiktede kilder, ingen automatiske sannhetsstempler, ingen ukritisk gjenbruk av modellens egne svar. Uavhengighet mellom kilder vurderes etter opphav, ikke antall lenker. Semantisk likhet kan foreslå duplikater eller relasjoner, men skal ikke alene avgjøre identitet eller sannhet. Høy risiko, svakt belegg og faglig uenighet sendes til ny undersøkelse eller eksplisitt faglig vurdering. Tekniske tester er ikke faglig godkjenning.

Eksisterende sjekklister gjelder, særlig History Go-stedsproduksjon, quiz- og PlaceCard-kontrakter, fagverkenes læringsmål og atlasenes kilde-/ID-regler. Bilder og andre assets følger gjeldende rettighets- og krediteringskrav; tekstgrunnlaget ferdigstilles først. Godkjent publisering må være sporbar til eksakt revisjon og kunne tilbakeføres.

## 6. Kontrollflate i AHA

Egen hovedside: Kunnskapsgeneratoren. Kompakt, tilgjengelig på iPad, med oversikt over kunnskapshull, produksjonskø, aktive arbeidere, godkjente/avviste kandidater, kildekvalitet, faglig dekning mot definerte mål, integrerte produkter, kostnader og blokkeringer. Innganger: finn kunnskapshull, produksjonskø, kilderegister, kvalitetskontroll, kunnskapskart og produksjonshistorikk. Vis faktisk status og skille mellom utkast, godkjent, integrert og produksjonsverifisert. Operatøren skal kunne prioritere, sette grenser, stoppe, gjenoppta og inspisere arbeidet.

## 7. Parallelle kunnskapsarbeidere

Spesialiserte roller (ikke nødvendigvis separate KI-modeller):

- Forskeren: vitenskap og forskning.
- Historikeren: historiske hendelser og utvikling.
- Leksikografen: ord og begreper.
- Pedagogen: akademier, undervisning og øvelser.
- Kartografen: atlas og geografisk kunnskap.
- Lokalhistorikeren: History Go og stedskunnskap.
- Analytikeren: statistikk og samfunnsdata.
- Bibliotekaren: kilder, dokumentasjon og kildeopphav.
- Kunnskapskobleren: forbindelser på tvers av flatene.
- Faktakontrolløren: separat kontroll av påstander og belegg.
- Redaktøren: tilpasning, godkjenningsport og integrering.

Felles kø, låsing/reservasjon per oppgave, avgrensede rettigheter, rate- og kostnadsgrenser og revisjonslogg. Arbeidere kan produsere videre mens andre puljer testes, men kan ikke omgå porter eller skrive samme innhold parallelt.

## 8. Gjenbruk og grenser mot eksisterende AHA

Kartlegg og gjenbruk der det er egnet: Kunnskapsverkstedet, Kildeverkstedet, kilderegisteret, kunnskapskart, semantisk evaluering, lister, stier, akademier, biblioteker, backend og eksisterende synkroniseringsløsninger. Gjenbruk må være basert på faktisk kodegjennomgang; dokumentet bekrefter ikke at disse allerede kan kjøre generatoren.

Eksisterende local-first, private data-, samtykke-, modelltrenings-, EchoNet-, synkroniserings- og History Go write-back-grenser gjelder fortsatt. Se [Knowledge Pipeline boundary](AHA_KNOWLEDGE_PIPELINE_BOUNDARY.md), [Fagverk Grounding](AHA_FAGVERK_GROUNDING_CONTRACT.md), [hovedarkitekturen](AHA_ARCHITECTURE.md) og [atlasovergangen](AHA_AKADEMI_ATLAS_KILDEOVERGANG.md). Den lokale manuelle kunnskapspipelinen beholdes; eventuell servergenerator får separat godkjent produksjonsgrense for offentlige/tillatte fagkilder. Ingen private notater, samtaler, profiler eller brukerdata som standard. Generelt Dikotomiatlas produseres i AHA etter eksisterende kildeovergang; History Go beholder stedbundne data og sine øvrige eiergrenser. Ingen automatisk endring i ekstern runtime, privat minne eller innsiktskammer uten særskilt port.

## 9. Utviklingsplan

| Versjon | Leveranse og akseptanse |
| --- | --- |
| V1 | Felles register over kunnskapsflater, eiere, mål og kilde-/skjemakontrakter; lesemodus |
| V2 | Kartlegging av kunnskapshull, med reproduserbare resultater mot testdata |
| V3 | Prioriteringsmotor og vedvarende produksjonskø, idempotens og konfliktkontroll |
| V4 | Kildeinnhenting og produksjon av sporbare kandidater, uten automatisk publisering |
| V5 | Faktakontroll, duplikater, kildebelegg og uavhengig kvalitetsport |
| V6 | Første avgrensede integreringspilot med eksisterende skjema, godkjenning og reversering; deretter flere adaptere |
| V7 | Parallelle spesialiserte arbeidere med budsjett, låsing og audit |
| V8 | Kontinuerlig serverbasert drift med begrenset tilgang, stoppmekanisme, overvåking og gjenopptak |
| V9 | Toveis forbindelse med Innsiktsmotoren: godkjente premisser inn, begrunnede kunnskapshull tilbake |
| V10 | Trinnvis utvidelse til alle registrerte kunnskapsflater som har bestått sine aktiveringsporter |

Kontinuerlig produksjon skal kunne skje uavhengig av iPad/nettleser, men krever faktisk serverbasert arbeidskø, modelltilgang, kildetilgang, legitim bruk av kildene, kostnadsgrenser og separat driftsgodkjenning. Ingen slik drift aktiveres av dette dokumentet. Start med avgrenset pilot, mål faktisk faglig verdi, utvid først når kvalitet og integritet er demonstrert.

## 10. Varig styringsregel

Kunnskapsgeneratoren er felles produktretning for fremtidig kunnskapsproduksjon. Nye fagverk, akademier, atlas, PlaceCard, leksikon og andre kunnskapsprodukter skal kunne registreres og få egnede produksjonsadaptere. Ikke bygg parallelle, isolerte generatorer uten dokumentert grunn. Bevar eksisterende innhold, kildeeierskap og arbeidsløp under overgangen. Utvid kunnskap med kvalitet og sporbarhet, ikke volum alene.
