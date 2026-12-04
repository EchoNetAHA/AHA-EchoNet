# Klisjébiblioteket – AHA

Kanonisk, voksende register over etablerte uttrykk på norsk. Klisjéfangeriet er det operative analyseverktøyet; Skrivekunstakademiet og innsiktsmotoren er konsumenter av det samme registeret. Ingen kopier som redigeres uavhengig.

## Formål

Kartlegg ordtak, idiomer, munnhell, faste metaforer, fraser, tankeklisjeer, sjargong og retoriske standardformuleringer. Ikke alle etablerte uttrykk er klisjeer i alle sammenhenger. Målet er bred, dokumentert dekning, ikke en påstand om at et levende språk kan uttømmes.

## Data

`nb.json` er første bokmålsregister, versjon 1. Hver oppføring har stabil ID, uttrykk, kategori, vurdering, betydning, kritisk analyse, kulturhypotese, alternativ, varianter, opprinnelse, kilder og redaksjonell status. Kulturhypoteser er tolkninger, ikke empirisk dokumenterte påstander om alle mennesker. Null opprinnelse og tomme kilder betyr ukjent/ikke kontrollert, ikke at kilder ikke finnes.

Vurdering: misvisende, kontekstavhengig, metaforisk, upresist, holdbart, feil. Vurdering gjelder en vanlig lesning, aldri alle brukssituasjoner. Ved normativ eller metaforisk bruk skal ikke bokstavelig falskhet alene utløse feilmerke. Skill logisk moteksempel, empirisk påstand, normativ uenighet og stilkritikk.

Redaksjonell status: utkast → kildekontrollert → faglig gjennomgått. Ingen oppføringer skal oppgraderes uten faktisk kontroll. Kilder må knyttes til konkret påstand; historikk må ikke gjettes. Etymologi, dokumentert bruksfrekvens og kulturhistorie er separate forskningsoppgaver. Registrer kilde, dato, sitat/avgrensning og hva den støtter; respekter lisens og sitatrett.

## Kartleggingsplan

1. Grunnregister: 100 analyserte uttrykk; deretter 500, 1 000 og 2 000. Målene er milepæler, ikke anslag over totalt antall klisjeer.
2. Utvid til nynorsk, dialektvarianter, oversettelseslån og nyere sjargong. Bevar variantene uten å slå sammen uttrykk med forskjellig betydning.
3. Undersøk ordbøker, historiske tekstsamlinger og tekstkorpus; registrer attestasjoner og dateringer med kilde. Ikke kopier ordbokdefinisjoner ukritisk.
4. Kartlegg sjanger, bruk og frekvens med dokumentert datagrunnlag. Skill utbredelse fra vurdering av slitasje.
5. Tilføy brukerinnmeldinger i moderert kø, ikke direkte i godkjent register.

## AHA-EchoNet-grense

Kanonisk repo: EchoNetAHA/AHA-EchoNet. Registeret er statisk, lokalt lesbart fagstoff. Ingen backend, synkronisering, EchoNet-aktivering, automatisk ingest eller eksterne nettverkskall fra brukerens tekster. Før integrasjon skal eksisterende Bibliotek, modulregister og versjonerte modul-API undersøkes. Kildekandidater med verification=pending er ikke kontrollert og må ikke fremstilles som verifisert.

## Integrasjonskontrakt

Klisjéfangeriet returnerer kandidat-ID, originalt tekstspenn og kontekst. Treff er ikke dommer. Bøyning, negasjon, ironi, sitater og bevisst stilbruk krever særskilt vurdering. Skill deterministiske registertreff fra KI-forslag. Ingen automatisk omskriving uten brukerens valg.

Innsiktsmotoren skal kunne bruke samme oppføring til å undersøke premiss, moteksempel og mer presis formulering, også i egne svar. Ikke godta et slagord som selvstendig innsikt. Skrivekunstakademiet bruker biblioteket i øvelser, nærlesning og retorisk analyse.

Før publisering: valider ID-er, obligatoriske felt, kategorier, kilder/status, varianter og dubletter. Før UI-integrasjon: verifiser eksisterende applikasjonsarkitektur, test iPad/mobil og bevar øvrige funksjoner. V1 er integrert i Bibliotek med lokalt søk og frasegjenkjenning. V2 utvider det samme registeret; Chat og innsiktsmotorens analyseintegrasjon er separate utviklingsspor.

## Relasjonsregister

`relations.nb.json` inneholder redaksjonelle analyser av forhold mellom uttrykk, referert med stabile kl-ID-er. Relasjonstypene skiller motstridende råd, motstridende forventning og kontekstuell spenning. En kobling er ikke bevis på en formell logisk selvmotsigelse. Hver relasjon har et kontekstspørsmål som kan brukes i Klisjéfangeriet, innsiktsmotoren og Skrivekunstakademiet. Relasjoner er utkast og skal ha to ulike, eksisterende ID-er; uordnede ID-par skal være unike. Kildebelagt språkbetydning må holdes atskilt fra redaksjonell relasjonsanalyse.

## Språklige maktmekanismer

`mechanisms.nb.json` beskriver 16 mulige retoriske funksjoner og kobler dem til 50 uttrykk med stabile kl-ID-er. Funksjonen er en kontekstavhengig analysehypotese, ikke en diagnose, motivtilskrivning eller karakterdom. AHA skal undersøke hva ytringen gjør i sammenhengen, inkludert legitim alternativ bruk, og ikke automatisk konkludere med manipulasjon. Oppføringene har utkaststatus. Samtlige koblinger skal referere til gyldige uttrykk og definerte funksjonstyper. Språklig etableringsgrad og faglige kilder må kontrolleres før publisering som kvalitetssikret kunnskap.

## Falsk dybde og pseudovisdom

`depth-tests.nb.json` inneholder ti redaksjonelle kontrollspørsmål med 50 koblinger til registeret. De undersøker presisjon, årsaksmekanismer, generalisering, metaforisk språk, normer, mening, kontrollidealer, utholdenhet, erfaring og poetisk/religiøs fortolkning. De er spørsmål, ikke automatiske dommer. Innsiktsmotoren bør bruke dem også på egne svar: konkretiser hva som hevdes, skill påstandstype, etterspør mekanisme eller bevis når relevant, og angi grenser og moteksempler. Ikke krev empirisk bevis for et rent poetisk uttrykk eller en normativ vurdering; ikke behandle trosutsagn som empirisk dokumentasjon. Ingen kartleggings- eller deteksjonsalgoritme aktiveres av disse dataene. Alle koblinger har utkaststatus.

## Presisjonsprøven

`clarity-tests.nb.json` definerer sju kontrollspørsmål for konkretisering av næringslivs- og forvaltningsspråk, med 50 koblinger til uttrykk. Prøven undersøker gevinst, mottaker, handling, måling, ansvar, avgrensning og prioritering. Fagtermer og etablerte formuleringer kan være presise når konteksten gir dem konkret innhold. Ikke klassifiser avsenderens motiv ut fra ordvalg. Ved forslag om omskriving skal AHA ikke finne på ansvarlige personer, mål, frister eller dokumentasjon. Still spørsmål hvis informasjonen mangler. Dataene er redaksjonelle utkast, ikke en aktiv analysefunksjon.

## Medieprøven

`media-tests.nb.json` definerer ni redaksjonelle kontrollspørsmål og 50 koblinger til mediespråk: omfang, følelser, konflikt, ansvar, tid, kilde, usikkerhet, tall og fortelling. Kontrollspørsmålene kan brukes i journalistikkundervisningen ved Skrivekunstakademiet og i Paradisavisas språkseksjon. Treff er ikke bevis på feil, partiskhet eller manipulasjon. Skill journalistens formuleringer fra sitater; vurder dokumentasjon, kontekst og sjanger. Ikke tilskriv følelser eller motiver uten grunnlag, og ikke dikt opp tall, kilder eller presise erstatninger når informasjonen mangler. Dataene er utkast, ikke aktiv analysefunksjon.

## Kulturprøven

`culture-tests.nb.json` inneholder åtte redaksjonelle kontrollspørsmål med 50 koblinger om nasjonale selvbilder, institusjonelle fortellinger, normer og tilhørighet, kollektive generaliseringer, naturalisering, tradisjon og endring, historiefortelling og arbeid/status. Skill symbolsk identitet, normativ vurdering og etterprøvbar påstand. Kulturhypoteser er mulige fortolkninger, ikke dokumenterte årsaksforklaringer eller vurderinger av enkeltpersoner. Undersøk variasjon innad i grupper, historisk kontekst og relevante kilder. Treff er ikke bevis på fordommer. Registeret kan brukes i Skrivekunstakademiet og Paradisavisas språkseksjon etter faglig gjennomgang. Dataene er utkast, ikke aktiv analysefunksjon.

## Logikkprøven

`logic-tests.nb.json` definerer elleve kontrollspørsmål om årsak, eskalering, bevisbyrde, generalisering, usikkerhet, autoritet, premisser, alternativer, begrepsskiller, norm/fakta og paradokser. 50 uttrykk er koblet til spørsmålene. Et treff er ikke tilstrekkelig til å påvise en tankefeil. Rekonstruer hele argumentet i kontekst, og skill gyldighet fra premissenes sannhet og rimelighet. Paradokser kan være tilsynelatende. Ikke behandle faglig etablerte begreper eller filosofiske argumenter som tomme klisjeer uten kontekst. Dataene er redaksjonelle utkast, ikke en aktiv analysefunksjon.

## V2 – redaksjonell sluttkontroll

1 000 aktive oppføringer. `v2-retired-ids.json` dokumenterer tre sammenslåtte V2-utkast og deres kanoniske ID-er. Utgåtte ID-er må aldri gjenbrukes. Kildebelegg for betydning eller opphav er ikke belegg for kulturhypotesene eller empiriske generaliseringer. Oppføringene er fortsatt utkast. Kontroller også betydningsnære varianter manuelt; tokenlikhet alene er utilstrekkelig. Testen for registeret kontrollerer at hver registrerte form kan gjenkjennes av den faktiske matcheren.
