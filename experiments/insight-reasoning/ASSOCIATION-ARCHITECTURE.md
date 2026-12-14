# AHA – todelt innsiktsmotor / Tankekraft

## Beslutning

Bevar eksisterende kode, kunnskap, lister, stier og produktflater. Skill
assosiativ organisering fra faglig resonnement. Ingen automatisk sletting,
overskriving, migrering eller aktivering i produksjon.

| Eksisterende modul | Ansvar videre | Integrasjonsstatus |
|---|---|---|
| ahaSemanticRetrieval | Lokale nærhets- og begrepssignaler | Koblet til forskningsbro |
| ahaInsightRelationClassifierV2 | Resonans/ekvivalenskandidater | Gjenbrukt via projeksjonsmotor |
| ahaInsightSaturationV2 | Kvalitetsberedskap; senere metningssignaler | Gjenbrukt via projeksjonsmotor |
| ahaSemanticProjectionsV2 | Liste-, sti-, begreps- og tankekartforhåndsvisning | Koblet til forskningsbro |
| ahaKnowledgeGraphIntelligence | Kunnskapshull, lenkeforslag og grafanalyse | Koblet til separat lokal signalfunksjon |
| metaInsightsEngine | Mønstre, spenninger og tematisk analyse | Planlagt, ikke koblet |
| ahaLists / ahaPaths / ahaMindmap | Brukerens eksisterende organisering | Bevares uendret |
| Tidligere synteseregler | Eventuelle undersøkelseskandidater, ikke sannhetsautoritet | Ikke koblet |
| Ny reasoning-contract og catalog-proposal | Kildebundet resonnement og modellforslag | Eksisterende forskningslag |

## En lokal arbeidsrunde

association-bridge.mjs bruker de faktiske, eksisterende API-ene på en eksplisitt
godkjent snapshot. Maks 64 dokumenter og 64 innsikter per runde; maks 24
undersøkelsesforslag. Kandidater er rangert ved den gamle motorens heuristiske
nærhetsscore, ikke sannsynlighet for sannhet. Kildepar får revisjonsbundne
identiteter. Oppdatert, slettet eller ikke lenger godkjent kilde avbryter
handoff. Ulike URL-er er ikke uavhengighetsbevis.

Eksisterende projeksjonsmotor beholder egen readiness-port. Forslag til nye
lister, stier og tankekart forblir forhåndsvisninger. Ny KI-innsikt kan ikke
markeres som review-ready bare fordi den har en teknisk gyldig resonnementskjede.
Ingen produktwrites eller modellkall er tillatt gjennom denne broen.

Handoff gir eksakte lokale kildeutdrag og spørsmålsforslag. Det er ikke en
modellforespørsel og ikke en ferdig premissmapping. Redaksjonell eller annen
kontrollert premissforberedelse må komme før catalog-proposal.

## Kjøremodell videre

1. Lokal hendelsesutløst arbeidsrunde etter ny/godkjent kunnskap; begrenset
   kø og idempotent behandling av revisjoner.
2. Kandidater for lister/stier i eksisterende forhåndsvisningsflater, senere
   eksplisitt godkjente endringer gjennom eksisterende skriveporter.
3. Kunnskapshull og interessante motsetninger som egne Tankekraft-oppgaver.
4. Selektiv modellbruk etter kilde-, personvern- og kostnadskontroll.
5. Faglig vurderte resultater tilbake til kunnskapsgrunnlaget via bevarte porter.

Denne runden implementerer en enkelt lokal pass og handoff, ikke en
kontinuerlig tjeneste, aktiv bakgrunnsarbeider, synkronisering, automatisk
oppdatering av lister/stier eller automatisk innsiktsgodkjenning. Nettleseren
kan ikke garanteres å kjøre når appen er lukket. En vedvarende kø og eventuell
serverarbeider krever en separat personvern- og ressursbeslutning; privat
materiale må ikke sendes til serveren som følge av denne omorganiseringen.

## Lokal kø og grafdiagnostikk

tankekraft-queue.mjs har en eksplisitt lokal lagringsadapter under
aha_tankekraft_research_queue_v1. Køen lagrer kun metadata, kildeidentitet,
URL, revisjon og prosessstatus. Kildetekst hentes fra gjeldende godkjent
snapshot ved handoff. Gjentatt oppdagelse hopper over alle kjente
revisjonspar, også ferdige og avviste. Endret revisjon gjør gamle
kvitteringer utdaterte og åpner for ny behandling. Tilbaketrukket
godkjenning eller eksplisitt sletting fjerner berørte køposter.
Fravær i delvis snapshot skal ikke tolkes som sletting. Aldste
tilgjengelige oppgave velges først; kapasitet og passbudsjett er begrenset.
"done" betyr at arbeidsoppgaven er avsluttet, ikke at en innsikt er sann.

Kildeidentitet forutsetter at dataleverandøren oppdaterer revisjonen ved
innholdsendringer. Køen er enkeltklientorientert og har ikke låsing på
tvers av nettleserfaner. Den er ikke aktivert i produktet.

graph-signals.mjs gjenbruker de gamle, rene funksjonene
detectKnowledgeGaps og suggestMissingLinks på en begrenset, godkjent graf.
Signalene er prioriterte undersøkelsesforslag med nodereferanser, ikke
sannhetsvurderinger. De har foreløpig separat resultatliste og er ikke
lagt inn i kildeparkøen. Ingen gamle grafer, lister eller stier endres.

Gjenstår: hendelsesintegrasjon i AHA, separate grafoppgavetyper i
undersøkelseskøen, lokal arbeidssyklus og eksplisitt kontrollert
tilbakeføring. Ingen serverarbeider, automatisk modellkjøring eller
automatisk lagring av produktdata er aktivert.

## Felles arbeidsregister V3

tankekraft-work-register.mjs samler kildeparkøen og grafoppgavene i én lokal
arbeidsoversikt. Eksisterende V1-kvitteringer kan importeres eksplisitt
uten endring av den gamle lagringsnøkkelen. Begge oppgavetyper har egen
revisjonskontroll, livsløp og avgrenset oppdagelsesbudsjett. Køen tar eldste
tilgjengelige arbeidsrunde først, og prioriterer kunnskapshull innen samme
runde. Oppgaver som ikke lenger er observerbare i gjeldende graf, kan ikke
startes, men fravær i en avgrenset grafanalyse beviser ikke at problemet
er løst. Grafoppgaven gir bare nodereferanser og undersøkelsestype,
aldri automatisk kildegrunnlag til KI. Kildepar må fortsatt forberedes
og kontrolleres i premissregisteret.

Lokal V2-lagring er eksplisitt og har ingen automatisk migrering eller
fanekoordinering. Kilderevisjoner må oppdateres av dataleverandøren.
Ingen graf, liste, sti, innsikt eller fjernlagring oppdateres.
Neste steg: koble til eksisterende hendelser og visninger i et isolert
lokalt prøvepanel, deretter teste arbeidsrunder i faktisk nettleser.

## Meta Insights i Tankekraft

meta-signals.mjs gjenbruker eksisterende buildConceptCoOccurrenceGraph og
buildTensionProfile. Samforekomst er basert på godkjente, registrerte
begreper; den er ikke en årsaksforklaring. Spenningssignaler krever
uttrykkelig redaksjonell valens og modalitet. Ingen automatisk
klassifisering av følelser, personlighet eller privat materiale utføres.
Prøveflaten viser signalene separat fra arbeidskøen. De er ikke
modellklare kildepakker. Import kan inneholde et eksplisitt meta_records
utdrag; automatisk artikkelmodus bruker kun eksisterende begrepsmetadata.
Ingen produktdata endres, og ingen modellkall er introdusert.

## Dynamisk organisering

organization-delta.mjs sammenligner to påfølgende, godkjente
projeksjonsforhåndsvisninger. Tematiske lister identifiseres via stabilt
begrep, stier via sin liste og steg, og tankekart via semantiske noder og
relasjoner. En endret projeksjons-ID er ikke i seg selv en endring.
Medlemsgrupper kan endres ved ekvivalensgruppering; tallene gjelder
projiserte enheter, ikke antall rå innsikter. Bortfalte forslag er ikke
sletting av lagret kunnskap. En blokkert projeksjon gir ukjent status.
Tidligere bortfalte titler vises ikke. Sammenligningen er sesjonslokal;
ved bytte av arbeidsgrunnlag nullstilles den. Eksisterende lister,
stier og tankekart endres ikke. Neste port: godkjente, dynamiske
samlinger som separat lokalt lag, med kildevalidering før visning.

## Levende AHA-samlinger

living-collections.mjs avleder en separat samlingsvisning for hvert
uttrykkelig fulgt begrep. Godkjente artikler grupperes etter registrerte
begreper; projiserte innsikter krever eksisterende kvalitetsport og
fortsatt godkjente medlemsreferanser. Sti vises bare når den gamle
projeksjonsmotoren har valgt en sti for dette konkrete begrepet.
Begrepskartets koblinger betyr registrert/projisert medlemskap, ikke
årsaksforhold eller faglig bevis. Ved endret arbeidsgrunnlag beregnes
medlemmer på nytt; tilbakekalt samtykke skal fjerne medlemsvisningen.
Bare fulgte begreper og opprettelsestid kan lagres eksplisitt under
aha_tankekraft_living_collections_v1. Ingen samlingsmedlemmer, kildetekst,
produktdata eller modellresultater lagres. Eksempelmodus lagres ikke.
Dette er en separat prøveflate, ikke en automatisk migrering av brukerens
samlinger. Automatikken følger foreløpig godkjente artikler mens siden er
åpen; nye innsikter kan mates inn gjennom godkjente lokale utdrag.

## Fra undersøkelseskø til resonnement

investigation-catalog.mjs kontrollerer at oppgaven er under premissforberedelse,
at begge kilder er gjeldende og godkjente, og at åpnet kildetekst fortsatt er
identisk. Eksplisitt menneskelig vurdering av eksakt sitat, påstandstype,
rekkevidde og begrunnelse bygges inn i prepareCatalog. Uavklart rekkevidde
eller ensidig kildegrunnlag stopper klargjøring. Editor i prøveflaten tar ett
premiss per kilde, mens API-et støtter opptil tolv. Ingen premisser lagres
eller sendes. checkInvestigationDraft kontrollerer en manuelt levert
slutning mot katalogen, uten faglig godkjenning. Egen avgrenset modellfri
nettleserjobb kjører Tankekraft-testene på begge nettleserplattformene.

## Automatisk premissforberedelse V10

premise-discovery.mjs finner eksakte setninger fra gjeldende kildepar
med tekstposisjon, og rangerer dem etter ordmessig overlapp med spørsmål
og den andre kilden. Rangeringen er heuristisk, ikke en vurdering av
sannhet eller semantisk støtte. Prøveflaten lar brukeren velge et utdrag;
rekkevidde, påstandstype, begrunnelse og bekreftelse forblir uutfylt.
Den valgfrie proposePremiseMappings-adapteren krever eksplisitt offentlig
forskningsgodkjenning for begge kilder samt en tilført modellklient.
Ett strukturert kall kan foreslå påstand og avgrensning, men får bare
velge eksisterende utdrags-ID-er. Alle resultatene er ubekreftet,
og ukjente felt beholdes som null. Adapteren er ikke koblet til nettleser,
produksjon eller automatisk modellkjøring. Ingen ekte modellkall i V10.

## Forskningsagenda V13

research-agenda.mjs registrerer oppfølgingsspørsmål fra kontrollerte
premisser og manuelt formulerte innsiktsforslag. Identiteten er basert på
normalisert spørsmål og kildepar med revisjoner; dette er ikke semantisk
deduplisering. Forslag krever eksplisitt godkjenning før manuell innhenting.
Oppgavene har status, prioritet, hypotese, alternativ og begrensning.
Endrede eller tilbakekalte kilder fjerner berørte oppgaver fra sesjonen;
ufullstendig utdrag skjuler dem. Kapasitet 128; panelet viser opptil 24.
Arbeidsgrunnlagets revisjoner må endres ved kildeendringer. Agendaen er
sesjonslokal, ikke del av vedvarende arbeidsregister. Den nye editoren
sender ingen forespørsler. Avsluttet oppgave betyr ikke godkjent innsikt.
Automatisk kildeinnhenting, vedvarende agenda og tilbakeføring gjenstår.

## Kunnskapsgeneratorens mottakskontrakt V14

Hovedgrenen har et eget lesebasert register (18 flater, fire repositorier)
med eier- og produktkontrakter. generator-research-handoff.mjs bruker det
registeret og dets validator som avhengighet, ikke et nytt produktregister.
Godkjent forskningsoppgave, eksplisitt offentlig kildegodkjenning,
redaksjonell eksportgodkjenning og eksplisitte registrerte målprodukter
kreves. Mottakspakken har stabil identitet, kildehistorikk, spørsmål,
hypotese, alternativ, begrensning og budsjett (1–12 kilder). Ingen
kildetekst sendes, ingen nettverks- eller produktoperasjon utføres.
Dekning forblir ukjent, adaptere inaktive og eierens publiseringsport
uendret. En egen CI-jobb bruker det faktiske registeret og validatoren
fra hovedgrenens revisjon 7060e392e18b2412c90a0c76917a55dd770c20d5.
Generatorens runtime og vedvarende mottakskø er ennå ikke koblet til.

## Samlet vurderingsflate V15

Kunnskapsgeneratorens V3 planQueue produserer inventarbaserte
vurderingsoppgaver med Git commit/blob-proveniens, ikke forskningsjobber.
generator-review-bridge.mjs gjenbruker planQueue og viser forskningsforslag
som en separat type i samme avledede vurderingsmodell. Eksisterende
inventarkø bevares uendret; det fabrikeres ikke inventarfunn eller Git-belegg.
Forslag bygges på nytt fra gjeldende, godkjent forskningsagenda og kilder.
Målflatenes eksisterende oppgaver vises som avstemmingsreferanser, ikke
som bevis på faktisk duplikat. Identiske forespørsler dedupliseres;
konfliktende parametre for samme identitet avvises. Eiergjennomgang,
arbeidsavstemming, kildeinnhenting og adapteraktivering blokkerer produksjon.
Ingen persistens eller ny selvstendig produksjonskø. V3-planleggeren og
faktiske register- og kødata testes mot hovedgrensrevisjon
bd242253c4394c1cd52c73a90ef9e942d9ed85f9. Integrering i generatorens egen
runtime og varig mottak av forskningsoppgaver krever fortsatt en felles
kontrakt med generatorens utviklingsarbeid.

## Varig lokalt kontrollpunkt V16

research-checkpoint.mjs lagrer en eksplisitt godkjent forskningsagenda
under en isolert lokal nøkkel. Kun lokalt importerte utdrag med
public_research_approved og gjeldende analysesamtykke kan brukes.
Forskningsspørsmål, hypoteser, begrensninger, status og kildereferanser
lagres; kildeteksten og premissutdragene lagres ikke som egne felt.
Operatøren må påse at redaksjonell tekst ikke inneholder privat materiale.
Gjenopptak krever alle refererte kilder med identisk URL, revisjon og
SHA-256 av kildeteksten. Manglende/endret/tilbakekalt kilde blokkerer
hele gjenopptaket; lagret kontrollpunkt slettes ikke automatisk.
Avbrutt innhenting returneres til ventende kø, ikke en påstått aktiv jobb.
Samtidige lagringsforsøk sjekkes mot tidligere kontrollpunkt; nettleserens
Web Locks brukes dersom tilgjengelig. Uten Web Locks er sjekken optimistisk,
ikke atomisk. Ingen garanti mot annen kode eller manuell manipulering av
lokal lagring. Brukeren kan slette kontrollpunktet eksplisitt.
Ingen serverdrift, synkronisering, automatisk innhenting eller produksjon.

## Node-basert arbeidsjournal V17

research-worker-journal.mjs følger Bildefabrikkens eksisterende mønster
for eksklusiv lokal prosesslås, synkronisert temporærfil og atomisk rename.
Journalen beholder hash av forespørsel og kildetekst, oppgaveidentitet,
prioritet, reservasjonsstatus og forsøksbudsjett. Gjeldende godkjent
forskningskontekst og generatorregister må leveres på nytt for reservasjon;
lagrede hashverdier er ikke kildegrunnlag. Én reservasjon om gangen,
128 oppgaver maksimalt, 1–128 forsøk per journal og 1–12 per runde.
Avbrutt reservasjon settes på hold og journalen stoppes. En prosesslås
etter krasj må undersøkes og fjernes manuelt av operatør; aldri automatisk
låsestjeling. Dette er lokal filpersistens, ikke distribuert låsing eller
beskyttelse mot en operatør som endrer filene.
research-worker-pilot.mjs kan kjøres uten nettleser med eksplisitt dry-run
og det eksisterende generatorregisteret. Den forbereder bare en offentlig
forskningsforespørsel for videre vurdering; ingen kilder hentes, ingen
modellkall og ingen produktendring. CI kjører piloten i to adskilte Node-
prosesser mot samme midlertidige journal og kontrollerer at andre runde
ikke gjentar arbeidet. Servermontering, varig serverdisk, godkjent
kontekstleveranse, autentisering, driftsbudsjett og planlagt kjøring
gjenstår før faktisk bakgrunnsdrift.

## Kontrollert offentlig kildeinnhenting V18

public-source-collector.mjs har en fast katalog med én offentlig EPA-side
(Adapting to Heat). Ingen frie bruker-URL-er, lenkefølging, omdirigeringer,
innlogging, crawling eller modellbruk. Eksplisitt nettgodkjenning,
20 sekunders tidsgrense, HTML-medietype og maks 512 000 byte per svar.
Råbytes arkiveres som inaktive .source-filer med SHA-256 og kildekvittering.
Ingen automatisk tolkning av HTML eller godkjenning av faktapåstander.
Journalen binder godkjente kilde-ID-er og URL-er til oppgaveidentiteten,
reserverer forsøket før nettaktivitet og registrerer kvitteringer ved
fullført arkivering. Feil setter oppgaven på hold og stopper videre arbeid;
ingen automatisk retry. Arkiver fra ufullførte oppgaver må avstemmes.
Avgrenset GitHub Actions-pilot krever særskilt etikett og beståtte offline-
tester. Maks én kildeforespørsel; ingen modellkall eller produksjonsendringer.
Workflow-artefakt lagres i sju dager i henhold til repoets tilgangsregler.
Ingen kontinuerlig drift, fri kildesøking eller faglig innholdsproduksjon.

## Arkivbaserte kunnskapskandidater V19

Første reelle innhenting: run 49246961749, artefakt 16731053504,
68 834 byte, SHA-256 64326b964b49a3106212d5be2353a7b6740a634e16cb7364d179de881ee332d1.
En separat opt-in-jobb henter samme workflow-artefakt (ikke EPA-siden
på nytt) og verifiserer eksakt hash. HTMLParser leser avgrensede tekstblokker
fra main, utelater skript og navigasjon, normaliserer whitespace og gir
overskriftslokator, blokknummer og hash. Dette er ikke en nettleser eller
en full HTML-tolker. Sentence Segmenter rangerer eksakte normaliserte
utdrag med ordmessig spørsmålsrelevans; ingen påstand eller rekkevidde
fylles automatisk. Inntil åtte uavklarte utdrag går til Innsiktsmotorens
registrerte premissprodukt. Generatorens V4-kontrakt krever manuell
nettinnhenting og allerede inspiserte seksjoner. Vi omgår ikke denne
kontrakten: en separat arkivkandidatform må avtales med generatoren før
innsending til eksisterende kvalitetsport. Ingen automatisk godkjenning,
publisering eller kontinuerlig drift. Artefakter har begrenset levetid.

## Tilbakeføring av arkivpremisser V20

Run 49250528088 ga 31 blokker, 39 rangerte utdrag, åtte kandidater.
Faktisk artefakt 16732878178 ble lastet ned og gjennomgått. To EPA-
anbefalinger er redaksjonelt kartlagt: langsiktige temperaturtiltak og
kjølesentre rettet mot sårbare befolkningsområder. Sistnevnte ble ikke
valgt av rangeringen og måtte gjenfinnes redaksjonelt i blokk 22.
Én kandidat var en ufullstendig setning avkortet ved U.S.; de øvrige
utelatte utdragene har eksplisitte begrunnelser. V20 bevarer den frosne
rangeringen for sammenligning, og utvider bare forskningskatalogen etter
ny kontroll av arkivhash, blokkhash, sitatposisjon og alle kandidat-ID-er.
To EPA-dokumenter regnes ikke som uavhengige opphav. Dette er en
same-assistant vurdering av kildetekst, ikke uavhengig faglig godkjenning.
Ingen modellkall eller produksjonsskriving. En ny opt-in-jobb gjenbruker
begge eksisterende artefakter og tester tilbakeføringen. Generatorens
produksjonskontrakt og uavhengige kvalitetsport forblir uendret.

## Mekanismerevisjoner og lokal historikk

Reassessment bruker den opprinnelige, godkjente forskningsoppgaven og
re-ekstraherer arkivet mot journalens kildekvittering. Eksplisitt redaksjonell
mapping knytter vurderingen til én mekanismekontroll. Tidligere premisser
overskrives ikke. Støtte og motbelegg kan endre kontrollstatus; uavklart
materiale bevares uten å oppfylle et kunnskapskrav. Hele hypotesen er
fortsatt uverifisert, og nye vurderinger krever uavhengig faglig gjennomgang.

mechanism-history.mjs kan lagre inntil 128 revisjoner for én mekanismelinje
på en betrodd lokal Node-vert, etter eksplisitt historikkgodkjenning.
Hver oppføring inneholder før/etter-status, kontroll-ID, vurderingsretning,
tidsstempel, kildehash og hash av gjennomgangs- og oppgaveidentitet.
Hash av full katalog før og etter binder revisjonene sammen. Historikken
lagrer ikke sitater, hypotesetekst, forskningsspørsmål eller vurderernavn.
Det er derfor et revisjonsspor, ikke et komplett gjenopprettingsarkiv;
de opprinnelige katalogene og kildearkivene må beholdes separat.

Ny revisjon krever forventet gjeldende historikkhode og eksakt forrige
kataloghash. Samtidige skrivere blokkeres av eksklusiv lokal lås;
midlertidig fil synkroniseres før atomisk erstatning. Ugyldig historikk
eller avbrutt lås repareres ikke automatisk. Hashkjeden avdekker avvik
mot den lagrede kjeden, men er ikke en signatur eller manipulasjonssikker
lagring. Ingen distribuert drift, varig serverdisk, automatisk publisering
eller fakturerbare modellkall er innført.

## V21–V22: fornyet resonnement og effektpåstander

Run 49255842234: samme spørsmål og modell som T01, fire premisser,
begge nye premisser valgt. Modellen ble mer konkret om kjølesentre,
men hevdet effektiv helsebeskyttelse uten dokumentert kombinert
helseeffekt. Ingen uavhengig evaluering eller påvist generell forbedring.
Rårespons og redaksjonell vurdering er bevart under results/.
outcome-claim-review.mjs krever eksplisitt redaksjonell klassifisering
av den eksakte hovedpåstanden. For observerte utfall og kausal effekt
kreves direkte premisskoblinger med samsvarende kontekst og styrke;
anbefaling alene kan ikke være effektbelegg. Ukjent omfang blokkerer
slik effektvurdering. Også strukturelt støttede koblinger krever
uavhengig vurdering. Dette er ikke automatisk semantisk klassifisering,
full gjennomgang av alle svarsetninger eller en publiseringsport.
En separat opt-in-replay vurderer den faktiske arkiverte responsen og
en redaksjonelt avgrenset alternativ hypotese uten nye modellkall.

### Reproduserbar mekanismehistorikk

replayMechanismHistory leser en eksisterende historikk uten å skrive.
Operatøren leverer den opprinnelige katalogen, hypotesen og de ordnede
redaksjonelle vurderingsforespørslene med arkiver og nåværende
kildegodkjenning. Hver revisjon beregnes på nytt fra forrige katalog.
Resultatets kontrollsummer, vurderingsstatus, kilde- og vurderingsidentitet
må samsvare med den lagrede oppføringen. Manglende eller endret materiale
stanser gjennomgangen; delvis reproduksjon gir ikke en gjenopprettet
katalog. Full reproduksjon bekrefter beregningssporet, ikke sannheten i
hypotesen. Originalt materiale lagres fortsatt separat, og arkiver som
har utløpt kan ikke rekonstrueres fra historikkens hashverdier alene.
Ingen nettforespørsler, modellkall eller kanonisk skriving.

## V23: målrettet forskning etter manglende effektbelegg

V22-replay 49256758522 besto seks tester og identifiserte manglende
direkte utfallsbelegg i den faktiske oppfølgingsresponsen. En anbefaling
kunne ikke fungere som dokumentasjon av effekt. outcome-research-plan.mjs
beregner nye forskningsspørsmål fra en ny kontroll av den eksplisitte
redaksjonelle effektvurderingen. Ved kausal påstand kreves direkte
utfallsbelegg, sammenlignende effektbelegg og observasjoner av kontekst.
Ved observasjonspåstand kreves ikke automatisk kausal evidens. Ukjent
omfang krever avklaring, ikke kildebestilling. Hvert oppgaveforslag har
typet evidenskrav og fem kontekstfelt. Eksisterende forskningsagenda
støtter nå to til åtte kildeversjoner; de må samsvare med eksakt
katalogtekst og eksplisitt offentlig godkjenning ved opptak. Identisk
arbeid dedupliseres; avvikende krav under samme ID blokkeres. Generatorens
mottak og vurderingsflate bevarer evidenskravet. Pilotens tre oppgaver
beholdes som forslag; handoff-forhåndsvisninger bruker isolerte simulerte
købeslutninger. Ingen produksjonsgodkjenning, nye kilde- eller modellkall.

## V24: aktiv etterspørring av motbevis

V23-replay 49258256413 besto 55 tester og produserte tre foreslåtte
oppgaver uten duplikater. V24 outcome-challenge.mjs bruker eksplisitte
redaksjonelle vurderinger av den eksakte påstanden per kildedokument.
Støtte og motbevis krever samme styrke og kontekst; svakere evidens,
ukjent omfang, ikke vurdert og ikke omtalt holdes adskilt. En motstridende
påstand uten tilstrekkelig styrke er ikke avgjørende motbevis. Blandede
vurderinger merkes omstridt, ikke automatisk avgjort. Ingen stemmetelling
som mål på sannhet eller uavhengige kilder. To nye typede forskningskrav
(counterevidence, rival_explanation) sendes gjennom eksisterende agenda
og generatorens review-only grensesnitt, ikke en ny kø. Aktivt søk etter
negative resultater, usikkerhet og alternativer er planlagt, men ikke
utført av denne mekanismen. Pilotens tre arkivutdrag omtaler ikke den
målte kombinerte helseeffekten; dette er ikke bevis for null effekt.
Opt-in-replay legger to forslag til de tre tidligere oppgavene uten
nye modell- eller kildekall, og simulerer bare eierbeslutninger på kopier.
Uavhengig semantisk vurdering, faktisk søk og produksjonsaktivering gjenstår.

## V25: hypoteserevisjon med bevart kunnskapshistorie

V24-replay 49266351107 besto 23 tester, fem forslag totalt, ingen
faktiske motbevis i de tre utdragene. hypothesis-history.mjs bygger en
hash-lenket forskningshistorie, maks 32 revisjoner per sak. Hver revisjon
bevarer eksakt forslag, kildeversjoner, SHA-256 av utdrag, kontrollert
katalog, redaksjonell begrunnelse og eventuelle støtte/motbevisvurderinger.
Opptak krever eksplisitt redaksjonell godkjenning, gjeldende offentlig
kildegrunnlag og forventet historikkhode. Endret tekst under samme
kilderevisjon avvises. Manglende effektbelegg blir not_established,
ikke falsifisert; konflikt blir contested. Tilbaketrekking er en
redaksjonell beslutning, ikke et sannhetsbevis. Erstatningshypoteser
må kontrolleres på nytt og er ikke automatisk bevist snevrere eller
bedre. Hashkjeden er ikke digitalt signert, autorisasjonskontroll eller
beskyttelse mot at en operatør skriver om hele kjeden. Historikken er
kun en forskningsartefakt for uttrykkelig offentlig materiale; ingen
produksjonslagring, personlig kunnskap eller publisering. En separat
replay bruker tidligere artefakter og rekonstruerer fire versjoner:
originalt modellforslag, utvidet modellforslag, vurdert utilstrekkelig
belegg og redaksjonell erstatningshypotese. Ingen nye modellkall.

## V26: samordning på tvers av trådene

PR #1508 (feature/aha-cognitive-infrastructure-v1) er bygget på denne
forsøksgrenen og eier AHA AI-delegering, kognitiv orkestrering og
vedvarende kognitivt checkpoint. Gjenbruk den, ikke bygg en ny scheduler.
PR #1495 (research/knowledge-revision-20261214) eier versjonert
kunnskapsregister, eksakte avhengigheter og produktvarsler; PR #1498
forvalter varige forskningssesjoner og gjenåpning av kunnskapshull.
PR #1491 eier generatorens redaksjonelle QA-bro, ikke godkjent kunnskap.
Tankekraft eier eksperimentell hypoteseforskning, kildegrunnlag og
revisjonshistorie før eventuell faglig godkjenning. AHA AI eier
resonnementet; vi utvikler ikke en konkurrerende KI.

hypothesis-impact-preview.mjs gjenbruker eksisterende
replayResearchKnowledge fra PR #1495 (pin 92a1a4f687b47cc0c05aafd0c851d17dea9bc0c9).
Eksperimentell historikk er ikke det autoritative kunnskapsregisteret.
Eksakt eksisterende claim/version/scope-binding kreves; utilstrekkelig
belegg gir bare redaksjonell vurderingsforespørsel. Kun eksplisitt
redaksjonell contest/withdraw som samsvarer med revisjonshistorien kan
simuleres som en ledger-hendelse. Ingen automatisk godkjenning eller
oppdatering av produkter, ingen nye produktkoblinger og ingen skriving.
Tre integrasjonstester bruker den faktiske revisjonsmotoren fra den andre
grenen, ikke en kopi. Endelig sammenslåing, autoritativt register,
autorisasjon og leveranse av revisjonsvarsler må samordnes med eierne av
PR #1508/#1495/#1498/#1491 før produksjon. Ikke merge eller aktiver disse
stakkede PR-ene ukritisk. V25-replay 49267213784 besto 18 tester med fire
historikkversjoner. Bred nettleserjobb 49267187874 feilet under installasjon
av nettleseravhengigheter (exit 100), ikke i en påvist faglig test.
