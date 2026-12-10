// Selvstendig eksamensbank v2. Konstruerte situasjoner, ingen gjenbruk av trinnspørsmål. Faglig gjennomgang gjenstår.
const examBank = {
  "skrivekunst": [
    [
      {
        "id": "eksamen-skrivekunst-1-1",
        "fag": "skrivekunst",
        "stage": 1,
        "chapters": [
          1,
          2,
          3
        ],
        "prompt": "En sakprosatekst skal forklare hvorfor en klesreparasjon tar tid. Hvilken åpning gir best konkret forståelse?",
        "correct": "Følg hvordan sømmen sprettes opp, stoffet tilpasses og plagget prøves før ny søm.",
        "distractors": [
          "Beskriv først håndverkerens lange karriere, uten å knytte den til reparasjonen.",
          "Innled med at reparasjon er en kompleks og viktig prosess.",
          "Oppgi verkstedets åpningstider og prisliste før arbeidsprosessen."
        ],
        "explanation": "Det konkrete handlingsforløpet svarer på leserens spørsmål og gir teksten retning."
      },
      {
        "id": "eksamen-skrivekunst-1-2",
        "fag": "skrivekunst",
        "stage": 1,
        "chapters": [
          2,
          3,
          4
        ],
        "prompt": "En fortelling skildrer en lang hjemreise. Setningene har ensartet rytme, og metaforene hentes fra både sjøfart, krig og matlaging. Hva bør revideres først?",
        "correct": "Vurder hvilke bilder og rytmiske skift som understøtter reisens situasjon.",
        "distractors": [
          "Erstatt alle metaforene med én fast metafor uavhengig av handlingen.",
          "Del hver setning i like korte enheter.",
          "Behold bare de mest originale bildene, selv om de bryter sammenhengen."
        ],
        "explanation": "Virkemidler vurderes etter funksjon og sammenheng, ikke som isolert pynt."
      },
      {
        "id": "eksamen-skrivekunst-1-3",
        "fag": "skrivekunst",
        "stage": 1,
        "chapters": [
          1,
          2,
          4
        ],
        "prompt": "«Butikken var som et fyrtårn i mørket.» Teksten skal dokumentere hvordan butikken faktisk ble et møtested. Hva er det beste neste grepet?",
        "correct": "Underbygg sammenligningen med konkrete dokumenterte eksempler på butikkens funksjon.",
        "distractors": [
          "Behold bildet alene som bevis på butikkens betydning.",
          "Erstatt metaforen med en sterkere metafor om fellesskap.",
          "Skriv at alle i området betraktet butikken som et fyrtårn."
        ],
        "explanation": "Et litterært bilde kan åpne en tanke, men sakprosapåstanden trenger konkret dokumentasjon."
      }
    ],
    [
      {
        "id": "eksamen-skrivekunst-2-1",
        "fag": "skrivekunst",
        "stage": 2,
        "chapters": [
          5,
          6,
          7
        ],
        "prompt": "En roman følger tett en eldre mann som venter på et brev. Ti år med venting skal sammenfattes før brevet kommer. Hvilken løsning bevarer perspektiv og dramatisk tyngde?",
        "correct": "Sammenfatt observerbare rutiner fra hans perspektiv og dramatiser øyeblikket da brevet åpnes.",
        "distractors": [
          "Fortell i detalj hva avsenderen tenkte hvert av de ti årene uten etablert perspektivskifte.",
          "Bruk like mye tekst på hver dag og referer åpningen kort.",
          "Gjør ventingen til en allvitende forklaring på avsenderens motiver."
        ],
        "explanation": "Fortellerperspektiv og fordeling av fortalt tid bør virke sammen."
      },
      {
        "id": "eksamen-skrivekunst-2-2",
        "fag": "skrivekunst",
        "stage": 2,
        "chapters": [
          5,
          7,
          8
        ],
        "prompt": "«Jeg bryr meg ikke», sa hun. Han visste at hun løy fordi hun hadde planlagt hele møtet. Scenen er avgrenset til hans perspektiv, og han kjenner ikke planen. Hvilken revisjon bevarer underteksten?",
        "correct": "«Jeg bryr meg ikke», sa hun. Han så at hun fremdeles holdt invitasjonen.",
        "distractors": [
          "«Jeg bryr meg ikke», sa hun, men hun hadde planlagt hele møtet i hemmelighet.",
          "Han visste med sikkerhet at hun løy, uten å vite hvorfor.",
          "Hun forklarte alle sine skjulte følelser i en lang monolog uten forbindelse til situasjonen."
        ],
        "explanation": "Synlig handling kan gi en slutning uten at fortelleren påstår tilgang til skjult kunnskap."
      },
      {
        "id": "eksamen-skrivekunst-2-3",
        "fag": "skrivekunst",
        "stage": 2,
        "chapters": [
          6,
          7,
          8
        ],
        "prompt": "En dialogscene avslører at to søsken er uenige om å selge et hus. De sier nøyaktig det fortelleren allerede har forklart. Hva gir scenen en egen funksjon?",
        "correct": "La samtalen føre til et valg eller en ny konsekvens i forholdet.",
        "distractors": [
          "La dem gjenta konflikten med nye synonymer.",
          "Erstatt alle replikker med en liste over familiehistorien.",
          "Gjør scenen lengre uten at situasjonen endres."
        ],
        "explanation": "Scenen bør utvikle handling, karakter eller forståelse."
      }
    ],
    [
      {
        "id": "eksamen-skrivekunst-3-1",
        "fag": "skrivekunst",
        "stage": 3,
        "chapters": [
          9,
          10,
          11
        ],
        "prompt": "En novelle åpner med en nøkkel som ikke passer. Midtveis gjentas motivet uten endring. Slutten forklarer at nøkkelen symboliserer utenforskap. Hvilken revisjon gir større fortellende kraft?",
        "correct": "La nøkkelens bruk og betydning endres gjennom en konkret avsluttende handling.",
        "distractors": [
          "Forklar symbolikken også i åpningen.",
          "Legg til flere nøkler som uttrykker nøyaktig samme betydning.",
          "Fjern nøkkelen, men behold hele den abstrakte avslutningen."
        ],
        "explanation": "Et motiv kan utvikle seg gjennom komposisjonen og la leseren slutte selv."
      },
      {
        "id": "eksamen-skrivekunst-3-2",
        "fag": "skrivekunst",
        "stage": 3,
        "chapters": [
          9,
          11,
          12
        ],
        "prompt": "En fortelling har to mulige tolkninger av en avskjed. Den ene støttes av replikkene, den andre bare av en antakelse om forfatterens privatliv. Hvordan vurderes flertydigheten?",
        "correct": "Prøv tolkningene mot tekstens holdepunkter, og skill dem fra biografisk spekulasjon.",
        "distractors": [
          "Gi begge tolkningene lik verdi fordi enhver lesning er gyldig.",
          "Velg biografisk forklaring uten dokumentasjon.",
          "Fjern alle åpne spørsmål slik at bare én lesning er mulig."
        ],
        "explanation": "Flertydighet betyr ikke at alle tolkninger er like godt begrunnet."
      },
      {
        "id": "eksamen-skrivekunst-3-3",
        "fag": "skrivekunst",
        "stage": 3,
        "chapters": [
          10,
          11,
          12
        ],
        "prompt": "En dokumentarisk tekst skildrer et historisk rom med oppdiktede lukter og lyder. De gjør scenen levende, men er ikke kildebelagt. Hva er beste revisjon?",
        "correct": "Behold dokumenterte romlige detaljer og fjern eller tydelig avgrens de oppdiktede sanseinntrykkene.",
        "distractors": [
          "Behold dem som fakta fordi de virker tidsriktige.",
          "Erstatt hele scenen med en abstrakt oppsummering, selv om dokumenterte detaljer finnes.",
          "Legg til en generell kildeliste som ikke underbygger sanseinntrykkene."
        ],
        "explanation": "Litterær kvalitet i sakprosa må utvikles innenfor dokumentasjonskravet."
      }
    ]
  ],
  "retorikk": [
    [
      {
        "id": "eksamen-retorikk-1-1",
        "fag": "retorikk",
        "stage": 1,
        "chapters": [
          1,
          2,
          3,
          4
        ],
        "prompt": "Et kommunestyre skal vurdere et forsøk med gratis aktivitetstilbud. En taler har dokumenterte deltakertall, egen trenererfaring og en historie om en familie. Hvordan brukes appellformene redelig?",
        "correct": "Bruk tallene som avgrenset belegg, erfaringen som relevant ethos og historien til å konkretisere konsekvenser.",
        "distractors": [
          "La trenererfaringen alene bevise at tiltaket virker for alle.",
          "Bruk familiehistorien som dokumentasjon på gjennomsnittseffekten.",
          "Fjern kostnader fordi publikum allerede er positivt."
        ],
        "explanation": "Appellformene kan støtte hverandre, men har ulik dokumentasjonsverdi."
      },
      {
        "id": "eksamen-retorikk-1-2",
        "fag": "retorikk",
        "stage": 1,
        "chapters": [
          2,
          4
        ],
        "prompt": "En rapport viser at 40 av 100 plasser står tomme. En taler konkluderer med at tilbudet må avvikles straks. Hvilket underforstått premiss trenger særlig prøving?",
        "correct": "At denne kapasitetsutnyttelsen er tilstrekkelig grunn til avvikling fremfor andre tiltak.",
        "distractors": [
          "At rapporten inneholder tallet 40.",
          "At 100 minus 40 er 60.",
          "At kommunestyret skal møtes."
        ],
        "explanation": "En empirisk opplysning fører ikke alene til en bestemt normativ beslutning."
      },
      {
        "id": "eksamen-retorikk-1-3",
        "fag": "retorikk",
        "stage": 1,
        "chapters": [
          1,
          2,
          3
        ],
        "prompt": "En fagperson inviteres til en høring om et felt hun bare delvis kjenner. Hva er en redelig strategi for å bygge troverdighet?",
        "correct": "Avgrens egen kompetanse, dokumenter påstandene og tilpass forklaringen til beslutningen.",
        "distractors": [
          "Bruk yrkestittelen til å overbevise om alle deler av saken.",
          "Unngå å nevne usikkerhet fordi høringen har kort tid.",
          "Bytt standpunkt etter hvilket publikum som er i rommet."
        ],
        "explanation": "Ethos, situasjonstilpasning og logos skal ikke erstatte hverandre."
      }
    ],
    [
      {
        "id": "eksamen-retorikk-2-1",
        "fag": "retorikk",
        "stage": 2,
        "chapters": [
          5,
          7,
          8
        ],
        "prompt": "Et pilotprosjekt innføres i én skole. Resultatene stiger, samtidig som skolen får flere lærere. Hva er en holdbar foreløpig konklusjon?",
        "correct": "Resultatene steg under piloten, men virkningen av tiltaket må skilles fra andre endringer.",
        "distractors": [
          "Piloten forårsaket hele forbedringen.",
          "Flere lærere kan utelukkes som forklaring fordi piloten kom først.",
          "En sammenligning er unødvendig fordi resultatet er positivt."
        ],
        "explanation": "Slutningen krever avgrenset belegg og vurdering av alternative årsaker."
      },
      {
        "id": "eksamen-retorikk-2-2",
        "fag": "retorikk",
        "stage": 2,
        "chapters": [
          6,
          9,
          10
        ],
        "prompt": "En debattant hevder at et forsøk med kveldsåpent bibliotek innebærer døgnåpen drift. Hva er den mest presise gjendrivelsen?",
        "correct": "Korriger standpunktet, og vurder kostnaden ved den faktiske utvidelsen.",
        "distractors": [
          "Forsvar døgnåpen drift selv om det ikke er forslaget.",
          "Avvis motstanderen som uinteressert i bibliotek.",
          "Gjenta bare at kveldsåpent bibliotek er bra."
        ],
        "explanation": "Gjendrivelse bør korrigere stråmannen og behandle den reelle innvendingen."
      },
      {
        "id": "eksamen-retorikk-2-3",
        "fag": "retorikk",
        "stage": 2,
        "chapters": [
          5,
          7,
          9
        ],
        "prompt": "To byer innfører samme billettordning. Den ene får økt trafikk. Den andre har et helt annet rutenett. Hva kreves før erfaringen brukes som argument for den andre byen?",
        "correct": "Undersøk om de relevante forutsetningene er sammenlignbare, og avgrens forventningen.",
        "distractors": [
          "Bruk prosentøkningen direkte som sikkert resultat i begge byer.",
          "Avvis enhver sammenligning fordi byene ikke er identiske.",
          "Velg den byen som gir høyest forventet gevinst."
        ],
        "explanation": "Et analogiargument trenger relevante likheter, ikke bare overfladisk samsvar."
      }
    ],
    [
      {
        "id": "eksamen-retorikk-3-1",
        "fag": "retorikk",
        "stage": 3,
        "chapters": [
          11,
          12,
          13
        ],
        "prompt": "En tale har omfattende dokumentasjon, men publikum mister tråden. Hvordan forbedres den uten å svekke argumentasjonen?",
        "correct": "Ordne argumentene etter hovedspørsmål, fremhev nøkkeltall og bruk pauser ved overganger.",
        "distractors": [
          "Fjern all dokumentasjon og behold bare en sterk metafor.",
          "Les tallene raskere for å få plass til flere.",
          "Bytt rekkefølge tilfeldig for å skape overraskelse."
        ],
        "explanation": "Disposisjon, stil og fremføring må gjøre belegget forståelig."
      },
      {
        "id": "eksamen-retorikk-3-2",
        "fag": "retorikk",
        "stage": 3,
        "chapters": [
          12,
          13,
          14
        ],
        "prompt": "Under en debatt kommer en ny, etterprøvbar opplysning som svekker talerens kostnadsanslag. Hva er beste respons?",
        "correct": "Avklar opplysningens relevans og korriger eller avgrens anslaget dersom den holder.",
        "distractors": [
          "Skift til en følelsesappell uten å svare på opplysningen.",
          "Avvis den fordi den ikke var del av det forberedte manuset.",
          "Presenter det opprinnelige anslaget som sikkert inntil debatten er over."
        ],
        "explanation": "Retorisk revisjon omfatter også redelig håndtering av motbelegg i situasjonen."
      },
      {
        "id": "eksamen-retorikk-3-3",
        "fag": "retorikk",
        "stage": 3,
        "chapters": [
          11,
          12,
          14
        ],
        "prompt": "To talemanus bygger på samme dokumentasjon, men det ene lover sikre virkninger som kildene ikke viser. Hvilken redigering er faglig riktig?",
        "correct": "Bevar den sterke disposisjonen, men endre løftene til det dokumentasjonen faktisk gir grunnlag for.",
        "distractors": [
          "Behold løftene fordi de skaper bedre avslutning.",
          "Fjern alle faglige forbehold fra begge manus.",
          "Endre belegget for å passe den sterkeste formuleringen."
        ],
        "explanation": "Retorisk kraft er ikke et grunnlag for å overdrive kunnskapsstatus."
      }
    ]
  ],
  "journalistikk": [
    [
      {
        "id": "eksamen-journalistikk-1-1",
        "fag": "journalistikk",
        "stage": 1,
        "chapters": [
          1,
          2,
          3,
          4,
          5,
          6
        ],
        "prompt": "En pressemelding sier at en ny bussrute vil spare innbyggerne 20 minutter. Vedtaket er fattet, men kjøretidene er ikke testet. Hvilken nyhetsingress er redelig?",
        "correct": "Den nye bussruten er vedtatt. Selskapet anslår at den kan spare reisende 20 minutter, men kjøretiden er ennå ikke testet.",
        "distractors": [
          "Den nye bussruten sparer alle innbyggere 20 minutter.",
          "Innbyggerne får dokumentert kortere reisetid fra i dag.",
          "Bussruten er vedtatt fordi passasjerene allerede har spart 20 minutter."
        ],
        "explanation": "Skill vedtaket fra selskapets anslag og den utestående virkningen."
      },
      {
        "id": "eksamen-journalistikk-1-2",
        "fag": "journalistikk",
        "stage": 1,
        "chapters": [
          2,
          3,
          4,
          6
        ],
        "prompt": "Et kommunalt dokument sier 12 millioner i planlagt ramme. Tre nettsteder skriver at beløpet er brukt. Hva bør redaksjonen gjøre før tittel og notis publiseres?",
        "correct": "Kontroller originaldokumentet, skill ramme fra faktisk pengebruk og attribuer eventuelle ubekreftede opplysninger.",
        "distractors": [
          "Bruk nettstedenes flertall som uavhengig bekreftelse.",
          "Skriv at beløpet er utbetalt fordi dokumentet er offentlig.",
          "Unngå å nevne beløpet, men behold påstanden om pengebruk."
        ],
        "explanation": "Kildeuavhengighet, beløpets status og presis tittel må kontrolleres samlet."
      },
      {
        "id": "eksamen-journalistikk-1-3",
        "fag": "journalistikk",
        "stage": 1,
        "chapters": [
          1,
          3,
          4,
          5
        ],
        "prompt": "En forening melder at aktiviteten øker. Redaksjonen har bare et intervju med lederen og et medlemsregister som viser nedgang. Hva er en god videre arbeidsmåte?",
        "correct": "Avklar hva lederen mener med aktivitet, kontroller registerets definisjon og undersøk relevante uavhengige kilder.",
        "distractors": [
          "Velg registeret og påstå at lederen lyver.",
          "Publiser lederens påstand alene fordi intervjuet er nyere.",
          "Slå sammen tallene til ett gjennomsnitt uten å avklare måleenheten."
        ],
        "explanation": "Ulike mål kan beskrive ulike forhold; saken må undersøkes før konklusjonen fastsettes."
      }
    ],
    [
      {
        "id": "eksamen-journalistikk-2-1",
        "fag": "journalistikk",
        "stage": 2,
        "chapters": [
          7,
          8,
          9
        ],
        "prompt": "En reportasje om et sykehjem bruker en scene rekonstruert fra to intervjuer. Intervjuene er uenige om ordlyden i en viktig replikk. Hva bør journalisten gjøre?",
        "correct": "Beskriv det som er dokumentert, attribuer rekonstruksjonen og unngå et usikkert direkte sitat.",
        "distractors": [
          "Slå sammen replikkene til ett sannsynlig sitat.",
          "Presenter scenen som egen observasjon for å bevare nærhet.",
          "Velg den mest dramatiske ordlyden uten å oppgi kilde."
        ],
        "explanation": "Fortellende komposisjon kan ikke overstyre kildegrunnlaget."
      },
      {
        "id": "eksamen-journalistikk-2-2",
        "fag": "journalistikk",
        "stage": 2,
        "chapters": [
          10,
          11,
          12
        ],
        "prompt": "Et datasett viser 20 prosent flere klager etter en reform, men antall brukere steg med 50 prosent. Hvilken kontroll er nødvendig før en forklarende artikkel?",
        "correct": "Sammenlign klager per relevant brukerenhet, definisjoner og perioder, og skill utvikling fra reformens årsaksvirkning.",
        "distractors": [
          "Bruk bare antall klager som bevis på at reformen mislyktes.",
          "Bruk bare brukerøkningen som bevis på at reformen lyktes.",
          "Trekk prosenttallene direkte fra hverandre uten å undersøke nevneren."
        ],
        "explanation": "Rater, definisjoner og årsak krever separate kontroller."
      },
      {
        "id": "eksamen-journalistikk-2-3",
        "fag": "journalistikk",
        "stage": 2,
        "chapters": [
          7,
          9,
          11
        ],
        "prompt": "Et portrett av en tidligere leder bygger på egne erindringer og dokumenter som motsier deler av dem. Hva er et redelig fortellergrep?",
        "correct": "Attribuer erindringene, sammenhold dem med dokumentene og la avviket inngå i den relevante fremstillingen.",
        "distractors": [
          "Gjør erindringene til fakta fordi personen var til stede.",
          "Erstatt alle erindringene med journalistens antatte motiver.",
          "Utelat dokumentene for å bevare portrettets fortellende flyt."
        ],
        "explanation": "Portrettets nærhet må forenes med kildekritikk."
      }
    ],
    [
      {
        "id": "eksamen-journalistikk-3-1",
        "fag": "journalistikk",
        "stage": 3,
        "chapters": [
          13,
          14,
          15,
          16
        ],
        "prompt": "En kommentar kritiserer en organisasjon med en sterk, konkret påstand om mislighold. Etter publisering viser et dokument at beløpet var feil. Hva kreves?",
        "correct": "Kontroller påstanden, rett den vesentlige feilen tydelig og vurder hvordan den påvirker argumentet og berørtes rett til svar.",
        "distractors": [
          "Endre beløpet stille og behold konklusjonen uansett.",
          "Behold beløpet fordi teksten er merket kommentar.",
          "Slett bare den kildehenvisningen som avslører avviket."
        ],
        "explanation": "Meningssjanger fritar ikke for faktakontroll, redelig rettelse og presseetisk vurdering."
      },
      {
        "id": "eksamen-journalistikk-3-2",
        "fag": "journalistikk",
        "stage": 3,
        "chapters": [
          13,
          14,
          15
        ],
        "prompt": "Et essay bruker en enkelt persons erfaring til å hevde at alle i en gruppe har samme problem. Hva styrker teksten uten å gjøre den til en nyhetssak?",
        "correct": "Behold den personlige scenen, prøv generaliseringen mot dokumentasjon og avgrens hva erfaringen kan vise.",
        "distractors": [
          "Presenter erfaringen som representativ uten belegg.",
          "Fjern den personlige scenen fordi essay aldri kan være personlig.",
          "Gjør konklusjonen mer kategorisk slik at essayet får tydeligere budskap."
        ],
        "explanation": "Essayistisk frihet er forenlig med faglig avgrensning."
      },
      {
        "id": "eksamen-journalistikk-3-3",
        "fag": "journalistikk",
        "stage": 3,
        "chapters": [
          14,
          15,
          16
        ],
        "prompt": "En analyse illustreres med et KI-generert bilde av en uavklart hendelse. Etter nye opplysninger er motivet ikke lenger dekkende. Hva bør redaksjonen gjøre?",
        "correct": "Vurder om motivet må erstattes, merk illustrasjonsstatus og oppdater artikkelens faktiske status tydelig.",
        "distractors": [
          "Behold motivet som dokumentasjon fordi det allerede er publisert.",
          "Endre bildeteksten til «arkivfoto».",
          "Fjern oppdateringen for å unngå at artikkel og bilde spriker."
        ],
        "explanation": "Visuell og tekstlig redelighet må vedlikeholdes ved oppdatering."
      }
    ]
  ],
  "historieskriving": [
    [
      {
        "id": "eksamen-historieskriving-1-1",
        "fag": "historieskriving",
        "stage": 1,
        "chapters": [
          1,
          2,
          3,
          4,
          5,
          6
        ],
        "prompt": "Et arkiv har en byggetegning fra 1880, et foto fra 1890 og en protokoll som sier at institusjonen flyttet inn i 1892. Hvilken fremstilling er mest holdbar?",
        "correct": "Tegningen dokumenterer planleggingen i 1880, fotoet bygningens synlige tilstand i 1890 og protokollen innflyttingen i 1892.",
        "distractors": [
          "Institusjonen ble grunnlagt i 1880 og åpnet i 1890 fordi tegningen og fotoet viser dette.",
          "Bygningen ble sikkert oppført i 1892 fordi institusjonen flyttet inn da.",
          "Fotoet beviser hvorfor bygningen ble reist og hvem som finansierte den."
        ],
        "explanation": "Kildetypenes ulike belegg må holdes fra hverandre, og kronologien må bygges av dokumenterte hendelser."
      },
      {
        "id": "eksamen-historieskriving-1-2",
        "fag": "historieskriving",
        "stage": 1,
        "chapters": [
          2,
          3,
          5
        ],
        "prompt": "En lokal fortelling sier at en butikk stengte på grunn av en ny vei. En annonse dokumenterer stengedatoen, og en eieruttalelse nevner sykdom. Hva bør historikeren skrive?",
        "correct": "Dokumenter nedleggelsen og eierens oppgitte begrunnelse; undersøk om veien hadde betydning før den gis en årsaksrolle.",
        "distractors": [
          "Velg veien som årsak fordi den lokale fortellingen er dramatisk.",
          "Fastslå at sykdom var eneste årsak fordi eieren nevnte den.",
          "Skriv at begge årsaker er bevist fordi de nevnes i forskjellige kilder."
        ],
        "explanation": "Skill dokumentert hendelse, uttalt motiv og selvstendig årsaksforklaring."
      },
      {
        "id": "eksamen-historieskriving-1-3",
        "fag": "historieskriving",
        "stage": 1,
        "chapters": [
          1,
          3,
          4,
          6
        ],
        "prompt": "En skole flytter i 1900 og får nytt undervisningstilbud i 1930. To historikere velger ulike vendepunkter. Når kan begge periodiseringene være faglig holdbare?",
        "correct": "Når periodene svarer til ulike historiske spørsmål og knyttes til dokumenterte endringer.",
        "distractors": [
          "Bare når begge velger det eldste årstallet.",
          "Når periodene er like lange.",
          "Når den ene historikeren utelater hendelser som ikke passer."
        ],
        "explanation": "Periodisering er et analytisk valg som må begrunnes med spørsmål og dokumentasjon."
      }
    ],
    [
      {
        "id": "eksamen-historieskriving-2-1",
        "fag": "historieskriving",
        "stage": 2,
        "chapters": [
          7,
          8,
          9,
          10,
          11,
          12
        ],
        "prompt": "En historisk artikkel om en bygning åpner med en berømt tidligere bruker. Kildene dokumenterer bare ett besøk, mens flere ombygginger er godt dokumentert. Hva er mest relevant for arkitekturhistorien?",
        "correct": "Bygg hovedfortellingen rundt dokumenterte bygningsfaser og omtale besøket etter faktisk betydning.",
        "distractors": [
          "Gjør personen til bygningens hovedaktør og tilskriv vedkommende alle ombyggingene.",
          "Bruk besøket som bevis på at personen bodde der.",
          "Fjern alle bygningsfaser for å få en mer dramatisk biografi."
        ],
        "explanation": "Sjanger og problemstilling styrer hvilke kildebelagte hendelser som bærer teksten."
      },
      {
        "id": "eksamen-historieskriving-2-2",
        "fag": "historieskriving",
        "stage": 2,
        "chapters": [
          7,
          8,
          9
        ],
        "prompt": "En mikrohistorisk artikkel bygger på en arbeiders brev om en streik. Brevet beskriver frykt, men ikke alle de andre arbeiderne. Hvilken fortellerløsning er redelig?",
        "correct": "Bruk den dokumenterte erfaringen som et avgrenset perspektiv, og undersøk bredere kilder før den generaliseres.",
        "distractors": [
          "Tilskriv alle arbeiderne den samme frykten.",
          "Oppdikt en samtale mellom arbeiderne for å vise enighet.",
          "Gjør brevets opplevelse til en statistisk oversikt over streiken."
        ],
        "explanation": "Mikrohistorie kan bruke fortellende nærhet uten å påstå representativitet."
      },
      {
        "id": "eksamen-historieskriving-2-3",
        "fag": "historieskriving",
        "stage": 2,
        "chapters": [
          10,
          11,
          12
        ],
        "prompt": "Et museum viser en rekonstruert sal i en bygning som har flere historiske faser. Hva bør stedsteksten skille?",
        "correct": "Den eldre bygningsstrukturen, senere ombygginger, dagens rekonstruksjon og hva den bygger på.",
        "distractors": [
          "Alt synlig interiør som originalt fra første byggeår.",
          "Rekonstruksjonens dato som bygningens grunnleggelsesår.",
          "Alle historiske faser som samtidige fordi de vises i samme rom."
        ],
        "explanation": "Arkitekturhistorie og museumsformidling krever presis identifikasjon av materialets status."
      }
    ],
    [
      {
        "id": "eksamen-historieskriving-3-1",
        "fag": "historieskriving",
        "stage": 3,
        "chapters": [
          13,
          14,
          15,
          16
        ],
        "prompt": "Et stedskort har en velformulert scene, men en eldre quizfasit bygger på en kilde som nå er motsagt. Hvordan revideres pakken?",
        "correct": "Avgrens scenen til dokumenterte fakta, loggfør kildeavviket og kontroller quizfasit og kunnskaps-ID-er.",
        "distractors": [
          "Behold fasiten fordi quizen er uavhengig av artikkelens kvalitet.",
          "Skriv en mer overbevisende scene som skjuler avviket.",
          "Slett alle gamle kunnskaps-ID-er uten å undersøke gjenbruk."
        ],
        "explanation": "Historisk integritet omfatter både leserprosa og tilknyttet kunnskapsgrunnlag."
      },
      {
        "id": "eksamen-historieskriving-3-2",
        "fag": "historieskriving",
        "stage": 3,
        "chapters": [
          13,
          14,
          15
        ],
        "prompt": "En historisk artikkel har to mulige dateringer og en dramatisk, men udokumentert årsaksfortelling. Hva er best redaksjonell løsning?",
        "correct": "Bruk en tilstrekkelig presis dokumentert periode, fjern årsaksfortellingen og loggfør avvikene separat.",
        "distractors": [
          "Velg dateringen som passer den dramatiske forklaringen.",
          "Behold fortellingen med ordet «kanskje» foran hver påstand.",
          "Fjern også sikre hendelser og erstatt dem med generell tekst om utvikling."
        ],
        "explanation": "Konkret prosa kan bevare dokumentert kunnskap uten å fylle hull med spekulasjon."
      },
      {
        "id": "eksamen-historieskriving-3-3",
        "fag": "historieskriving",
        "stage": 3,
        "chapters": [
          14,
          15,
          16
        ],
        "prompt": "En revidert stedstekst bruker et godt fotografi, men bildets datering og plassering er ikke kontrollert. Artikkelen er ellers klar. Hva skal publiseringsporten kreve?",
        "correct": "Kontroller identitet, stedstilknytning og eventuell datering før bildet brukes som historisk dokumentasjon.",
        "distractors": [
          "Godkjenn bildet fordi teksten er godt skrevet.",
          "Gi bildet artikkelens hovedårstall uten dokumentasjon.",
          "Bruk bildet som bevis på bygningens opprinnelige utseende uansett opptaksdato."
        ],
        "explanation": "Bildebelegg har egne krav som ikke kan kompenseres av god språkføring."
      }
    ]
  ],
  "avistegning": [
    [
      {
        "id": "eksamen-avistegning-1-1",
        "fag": "avistegning",
        "stage": 1,
        "chapters": [
          1,
          2,
          3,
          4,
          5,
          6
        ],
        "prompt": "En kommentar om offentlige ventetider skal illustreres. Skissen viser en navngitt saksbehandler som ødelegger søknader, noe kildene ikke dokumenterer. Hvordan kan kritikken beholdes redelig?",
        "correct": "La en fiktiv søknadsbunke som vokser foran en uforandret skranke bære den dokumenterte problemstillingen.",
        "distractors": [
          "Behold den navngitte saksbehandleren fordi satire alltid kan oppfinne konkrete beskyldninger.",
          "Gjør skissen fotorealistisk slik at motivet virker troverdig.",
          "Legg bare til en generell tekst om at motivet er morsomt."
        ],
        "explanation": "En visuell tese kan kritisere en mekanisme uten å skape falske personbeskyldninger."
      },
      {
        "id": "eksamen-avistegning-1-2",
        "fag": "avistegning",
        "stage": 1,
        "chapters": [
          2,
          3,
          6
        ],
        "prompt": "En tegning viser to identiske hus og tittelen «Ulik adgang til boligmarkedet». Hva gir argumentet større visuell selvstendighet?",
        "correct": "Vis en relevant forskjell i hvordan to figurer kan nå husene, for eksempel en synlig hindring i den ene veien.",
        "distractors": [
          "Gjør tittelen lengre og behold motivet identisk.",
          "Legg flere hus til bakgrunnen uten å utvikle motsetningen.",
          "Bruk ulike farger uten at forskjellen får en tydelig funksjon."
        ],
        "explanation": "Motstand og handling kan uttrykke tesen i selve motivet."
      },
      {
        "id": "eksamen-avistegning-1-3",
        "fag": "avistegning",
        "stage": 1,
        "chapters": [
          1,
          4,
          5
        ],
        "prompt": "En historisk satirisk tegning brukes som inspirasjon til en aktuell kommentartegning. Hva bør kunstneren gjøre før en ny komposisjon utvikles?",
        "correct": "Undersøk det historiske verkets kontekst og lag et selvstendig grep som passer den nye saken.",
        "distractors": [
          "Kopier alle symbolene og anta at de betyr det samme i dag.",
          "Presenter den gamle tegningen som dokumentasjon på den aktuelle saken.",
          "Tilskriv den historiske kunstneren dagens standpunkt uten belegg."
        ],
        "explanation": "Verkstudier og anvendt idéarbeid må skille historisk kontekst fra ny fortolkning."
      }
    ],
    [
      {
        "id": "eksamen-avistegning-2-1",
        "fag": "avistegning",
        "stage": 2,
        "chapters": [
          7,
          8,
          9,
          10,
          11,
          12,
          13,
          14
        ],
        "prompt": "En plansje om begrenset plass viser mange figurer, men et tomt stort område svekker poenget. Kunstneren vil beholde et naivistisk formspråk. Hva er en funksjonell revisjon?",
        "correct": "Omorganiser arealet og blikkbanen slik at den tilsiktede knappheten blir synlig, uten å endre formspråket unødvendig.",
        "distractors": [
          "Legg til mer tekst om plassmangel uten å endre komposisjonen.",
          "Bytt til realistisk stil fordi naivisme ikke kan formidle knapphet.",
          "Fyll hele bildet med dekorative detaljer uavhengig av handlingen."
        ],
        "explanation": "Komposisjon og formspråk er ulike valg; synlige forhold må støtte tesen."
      },
      {
        "id": "eksamen-avistegning-2-2",
        "fag": "avistegning",
        "stage": 2,
        "chapters": [
          8,
          10,
          11,
          13
        ],
        "prompt": "En redaksjon vil bruke en surrealistisk korridor som metafor for et komplisert regelverk. Hva bør arbeidskortet dokumentere?",
        "correct": "Hvilken mekanisme korridoren uttrykker, valgt grep, sakens faktagrunnlag og risiko for misvisning.",
        "distractors": [
          "Bare at stilen er surrealistisk og bildet har høy oppløsning.",
          "At korridoren dokumenterer det faktiske antallet regler.",
          "At alle betraktere vil forstå motivet helt likt."
        ],
        "explanation": "Arbeidskortet knytter formspråk og metafor til den redaksjonelle oppgaven."
      },
      {
        "id": "eksamen-avistegning-2-3",
        "fag": "avistegning",
        "stage": 2,
        "chapters": [
          9,
          12,
          13,
          14
        ],
        "prompt": "To skisser har samme motiv: en ekspressiv kulltegning med dramatisk kontrast og en enkel geometrisk komposisjon. Hvordan velges uttrykk?",
        "correct": "Sammenlign hvordan strek, kontrast og form prioriterer hovedideen i faktisk visningsformat.",
        "distractors": [
          "Velg kulltegningen fordi den tok lengst tid.",
          "Velg geometrisk form fordi den alltid er mer lesbar.",
          "Gi begge samme vurdering uten å se hvordan de uttrykker budskapet."
        ],
        "explanation": "Materiale og formspråk vurderes ut fra virkning, lesbarhet og funksjon."
      }
    ],
    [
      {
        "id": "eksamen-avistegning-3-1",
        "fag": "avistegning",
        "stage": 3,
        "chapters": [
          15,
          16,
          17,
          18,
          19
        ],
        "prompt": "En forsideillustrasjon er original og fungerer i full størrelse, men hovedmotivet forsvinner i mobilkortets utsnitt. Hva er riktig redaksjonell beslutning?",
        "correct": "Prøv en tilpasset komposisjon eller beskjæring i faktisk visningsformat før publisering.",
        "distractors": [
          "Godkjenn mobilkortet fordi originalen har høy faglig score.",
          "Bytt ut hele motivet uten å undersøke utsnittet.",
          "Legg en full forklaring over mobilbildet uten å kontrollere lesbarheten."
        ],
        "explanation": "En høy vurdering i ett format erstatter ikke kontroll av et annet."
      },
      {
        "id": "eksamen-avistegning-3-2",
        "fag": "avistegning",
        "stage": 3,
        "chapters": [
          15,
          16,
          17,
          18
        ],
        "prompt": "En tegning har en original visuell vending, men bildeteksten avslører poenget på forhånd. Hva bør revideres?",
        "correct": "Behold nødvendig faktamerking, og la betrakteren oppdage vendingen gjennom motivet.",
        "distractors": [
          "Fjern all tekst også når den er nødvendig for å merke illustrasjonsstatus.",
          "Forklar vendingen enda tydeligere i tittelen.",
          "Erstatt den originale handlingen med en kjent klisjé."
        ],
        "explanation": "Underfundighet krever rom for egen slutning uten at redelig merking ofres."
      },
      {
        "id": "eksamen-avistegning-3-3",
        "fag": "avistegning",
        "stage": 3,
        "chapters": [
          16,
          18,
          19
        ],
        "prompt": "En bildeanalyse gir en nyhetsillustrasjon lav undertekstscore, men motivet forklarer en dokumentert teknisk hendelse presist. Hva bør redaktøren gjøre?",
        "correct": "Vurder kriteriet mot nyhetsbildets faktiske funksjon og kontroller at illustrasjonsstatus er tydelig.",
        "distractors": [
          "Krev satirisk undertekst i alle nyhetsbilder.",
          "Erstatt bildet automatisk fordi ett kriterium har lav score.",
          "Behandle illustrasjonen som fotografisk dokumentasjon fordi den er presis."
        ],
        "explanation": "Rubrikken må brukes sjangerbevisst, med særskilt kontroll av dokumentasjonsstatus."
      }
    ]
  ]
};
