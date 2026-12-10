// Fordypningsstudier og praktiske spesialistkurs.
const deepTracks = [
  {
    "id": "fortellerkunst",
    "title": "Litterær komposisjon og fortellerkunst",
    "studies": [
      "A01",
      "A02",
      "A07",
      "A08",
      "A14",
      "A15"
    ],
    "goal": "Komponer handling, scenisk vending, miljø og perspektiv med bevisst funksjon."
  },
  {
    "id": "essay-retorikk",
    "title": "Essay, språkrevisjon og retorikk",
    "studies": [
      "A04",
      "A09",
      "A10"
    ],
    "goal": "Utvikle presis, undersøkende og situasjonstilpasset prosa."
  },
  {
    "id": "historisk-metode",
    "title": "Historisk kildekritikk og årsaksanalyse",
    "studies": [
      "A03",
      "A11",
      "A16"
    ],
    "goal": "Avgrens kildebelegg, aktørutsagn og historiske forklaringer."
  },
  {
    "id": "visuell-komposisjon",
    "title": "Visuell fortelling og komposisjon",
    "studies": [
      "A05",
      "A17"
    ],
    "goal": "Utvikle selvstendige visuelle teser og skille observasjon fra tolkning."
  },
  {
    "id": "presseetikk",
    "title": "Avansert redaksjonell integritet",
    "studies": [
      "A06",
      "A12",
      "A13",
      "A18",
      "A19"
    ],
    "goal": "Prøv faktapåstander, kildeuavhengighet, imøtegåelse og identifisering i konkrete saker."
  },
  {
    "id": "verk-kildeanalyse",
    "title": "Avansert verk- og kildeanalyse",
    "studies": [
      "A20",
      "A21",
      "A22",
      "A23",
      "A24"
    ],
    "goal": "Kombiner perspektiv, litterær virkning, historisk normanalyse, visuell kildeidentitet og risikobasert kildekontroll."
  },
  {
    "id": "psykologisk-fortellerkunst",
    "title": "Psykologisk fortellerkunst og historisk forankring",
    "studies": [
      "A25",
      "A26",
      "A27",
      "A28",
      "A29"
    ],
    "goal": "Analyser selvfremstilling, kontrast, sanseminne, reaksjonskjeder og sosialt handlingsrom."
  },
  {
    "id": "novellekunst",
    "title": "Avansert novellekunst og fortellerøkonomi",
    "studies": [
      "A30",
      "A31",
      "A32",
      "A33",
      "A34"
    ],
    "goal": "Utvikle avsløring, undertekst, motivforbindelse, terskelscene og bevisst informasjonsrekkefølge."
  },
  {
    "id": "litteraer-sakprosa",
    "title": "Litterær sakprosa og avansert essaykunst",
    "studies": [
      "A35",
      "A36",
      "A37",
      "A38",
      "A39"
    ],
    "goal": "Utvikle presis observasjon, undersøkende skriving, skalabevegelse, etisk refleksjon og begrunnet forklaringsrom."
  },
  {
    "id": "historiografi",
    "title": "Historieskrivingens fagtradisjoner",
    "studies": [
      "A40",
      "A41",
      "A42",
      "A43",
      "A44"
    ],
    "goal": "Prøv historiske opplysninger mot kilder og samfunnsvilkår, begrunn periodisering, bygg dokumentert sammenheng og arbeid på ulike tidsskalaer."
  },
  {
    "id": "moderne-historiografi",
    "title": "Moderne historiografi og historisk narratologi",
    "studies": [
      "A45",
      "A46",
      "A47",
      "A48",
      "A49"
    ],
    "goal": "Prøv historiske utvalg, indisier, rekonstruksjoner og narrative rammer mot dokumentasjon."
  },
  {
    "id": "avansert-retorikk",
    "title": "Avansert retorikk og argumentasjon",
    "studies": [
      "A50",
      "A51",
      "A52",
      "A53",
      "A54"
    ],
    "goal": "Analyser slutninger, publikum, hjemler, identifikasjon og begrepsskiller med dokumentert belegg og redelig gjendrivelse."
  },
  {
    "id": "argumentasjonskritikk",
    "title": "Argumentasjonskritikk og intellektuell redelighet",
    "studies": [
      "A55",
      "A56",
      "A57",
      "A58",
      "A59"
    ],
    "goal": "Prøv motargumenter, testbarhet, gyldighetskrav, argumentasjonsskjemaer og kritisk diskusjon."
  },
  {
    "id": "vitenskapelig-metode",
    "title": "Vitenskapelig metode og kunnskapskontroll",
    "studies": [
      "A60",
      "A61",
      "A62",
      "A63",
      "A64"
    ],
    "goal": "Utvikle etterprøvbare undersøkelser, prøv forklaringer og faglige rammer, og vurder institusjonelle vilkår for kunnskap."
  },
  {
    "id": "redaksjonell-dokumentasjon",
    "title": "Redaksjonell dokumentasjon og etterprøvbarhet",
    "studies": [
      "A65",
      "A66",
      "A67",
      "A68",
      "A69"
    ],
    "goal": "Kontroller opphav, faktasjekk, statistikk, forskningsdesign og redaksjonelle rettelser."
  },
  {
    "id": "spesialist-stedshistorie",
    "title": "Spesialistkurs i historisk stedsskriving",
    "goal": "Skriv en dokumentert, konkret stedshistorie med korrekt bygningsidentitet, kronologi og kunnskapsgrunnlag.",
    "kind": "spesialist",
    "studies": [
      "A70",
      "A71",
      "A72",
      "A73"
    ]
  },
  {
    "id": "spesialist-gastronomi",
    "title": "Spesialistkurs i gastronomisk sakprosa",
    "goal": "Skriv presise rettsartikler og menypresentasjoner med dokumenterte ingredienser, regionale variasjoner og kildegrunnlag.",
    "kind": "spesialist",
    "studies": [
      "A74",
      "A75",
      "A76",
      "A77"
    ]
  },
  {
    "id": "spesialist-nyhetsjournalistikk",
    "title": "Spesialistkurs i nyhetsjournalistikk",
    "goal": "Utvikle nyhetsvinkling, research, presis notis og redaksjonelt ansvar.",
    "kind": "spesialist",
    "studies": [
      "A78",
      "A79",
      "A80",
      "A81"
    ]
  },
  {
    "id": "spesialist-litteraturkritikk",
    "title": "Spesialistkurs i litteraturkritikk",
    "goal": "Skriv tekstnær litteraturkritikk med presise observasjoner, begrunnede tolkninger og redelig vurdering.",
    "kind": "spesialist",
    "studies": [
      "A82",
      "A83",
      "A84",
      "A85"
    ]
  },
  {
    "id": "spesialist-avistegning",
    "title": "Spesialistkurs i avistegning og visuell kommentar",
    "goal": "Utvikle original visuell kommentar med selvstendig billedidé, lesbar komposisjon og redaksjonell integritet.",
    "kind": "spesialist",
    "studies": [
      "A86",
      "A87",
      "A88",
      "A89"
    ]
  },
  {
    "id": "spesialist-redaktor",
    "title": "Redaktørutdanning",
    "goal": "Vurder og rediger manus, led redaksjonelt arbeid og dokumenter en forsvarlig publiseringsbeslutning.",
    "kind": "spesialist",
    "studies": [
      "A90",
      "A91",
      "A92",
      "A93",
      "A94",
      "A95",
      "A96"
    ]
  },
  {
    "id": "spesialist-forfatter",
    "title": "Avansert forfatterutdanning",
    "goal": "Utvikle original skjønnlitteratur gjennom novellekunst, romankomposisjon, karakterarbeid, dramatikk, stilprøve og sporbar revisjon.",
    "kind": "spesialist",
    "studies": [
      "A97",
      "A98",
      "A99",
      "A100",
      "A101",
      "A102",
      "A103"
    ]
  },
  {
    "id": "spesialist-lyrikk",
    "title": "Lyrikk og poetisk skrivekunst",
    "goal": "Utvikle en original diktsamling gjennom verslære, rytme, klang, billedspråk, komposisjon og sporbar revisjon.",
    "kind": "spesialist",
    "studies": [
      "A104",
      "A105",
      "A106",
      "A107",
      "A108",
      "A109",
      "A110"
    ]
  },
  {
    "id": "spesialist-essay",
    "title": "Essayistikk og litterær sakprosa",
    "kind": "spesialist",
    "goal": "Utvikle undersøkende litterær sakprosa gjennom personlig erfaring, begrepsarbeid, kulturkritikk, dokumentarisk scene, assosiativ komposisjon og sporbar revisjon.",
    "studies": [
      "A111",
      "A112",
      "A113",
      "A114",
      "A115",
      "A116",
      "A117"
    ]
  },
  {
    "id": "spesialist-manus",
    "title": "Manusforfatterskap for film og TV",
    "kind": "spesialist",
    "goal": "Utvikle originale audiovisuelle fortellinger gjennom filmbar handling, scenekonstruksjon, dialog, komposisjon, episodisk utvikling og sporbar manusrevisjon.",
    "studies": [
      "A118",
      "A119",
      "A120",
      "A121",
      "A122",
      "A123",
      "A124"
    ]
  },
  {
    "id": "spesialist-biografi",
    "title": "Biografisk og selvbiografisk skrivekunst",
    "kind": "spesialist",
    "goal": "Utvikle originale livsfortellinger gjennom avgrensning, erindring, personportrett, biografisk kildearbeid, narrativ komposisjon og etisk revisjon.",
    "studies": [
      "A125",
      "A126",
      "A127",
      "A128",
      "A129",
      "A130",
      "A131"
    ]
  },
  {
    "id": "spesialist-barn-ungdom",
    "title": "Barne- og ungdomslitteratur",
    "kind": "spesialist",
    "goal": "Utvikle original litteratur for ulike lesesituasjoner gjennom barneleserperspektiv, bildebok, høytlesning, roman, tekst–bilde-samspill og sporbar revisjon.",
    "studies": [
      "A132",
      "A133",
      "A134",
      "A135",
      "A136",
      "A137",
      "A138"
    ]
  },
  {
    "id": "spesialist-dramatikk",
    "title": "Dramatikk og teaterkunst",
    "kind": "spesialist",
    "goal": "Utvikle original scenisk dramatikk gjennom spillbar handling, dramatisk dialog, monolog, teaterkomposisjon, ensemblearbeid og dokumentert revisjon.",
    "studies": [
      "A139",
      "A140",
      "A141",
      "A142",
      "A143",
      "A144",
      "A145"
    ]
  },
  {
    "id": "spesialist-oversettelse",
    "title": "Litterær oversettelseskunst",
    "kind": "spesialist",
    "goal": "Utvikle litterære oversettelser gjennom kildelesning, stiloverføring, kulturelle referanser, poesi, prosa og dokumentert oversetterkritikk.",
    "studies": [
      "A146",
      "A147",
      "A148",
      "A149",
      "A150",
      "A151",
      "A152"
    ]
  }
];
const deepStudies = {
  "A01": {
    "id": "A01",
    "method": "Funksjonsprøven",
    "exercise": "En fiktiv bygningshistorie har seks opplysninger. Disponer dem, forklar hvert avsnitts funksjon og skill hendelsesrekkefølge fra dokumentert årsak.",
    "source": "fordypning/pulje-01.md",
    "test": {
      "id": "fordypning-A01",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A01-1",
          "prompt": "Hva skiller handlingens enhet fra enhet i hovedperson?",
          "correct": "Delene har en nødvendig eller meningsfull forbindelse.",
          "distractors": [
            "Alle hendelser gjelder samme person.",
            "Alle avsnitt har lik lengde.",
            "Handlingen foregår på samme sted."
          ],
          "explanation": "Studien fremhever forbindelsen mellom handlingens deler."
        },
        {
          "id": "fordypning-A01-2",
          "prompt": "Et avsnitt om en bygning kan flyttes hvor som helst uten at forståelsen endres. Hva bør prøves?",
          "correct": "Undersøk hvilken selvstendig funksjon avsnittet har.",
          "distractors": [
            "Fjern det uten å kontrollere om det inneholder nødvendig motbelegg.",
            "Gi det et årstall for å gjøre det nødvendig.",
            "Behold det fordi alle avsnitt nevner bygningen."
          ],
          "explanation": "Funksjonsprøven er en revisjonsmetode, ikke automatisk sletting."
        },
        {
          "id": "fordypning-A01-3",
          "prompt": "En historisk hendelse forstyrrer en elegant fortelling. Hva gjør du?",
          "correct": "Behold relevante fakta og revider komposisjonen.",
          "distractors": [
            "Endre hendelsen slik at den passer handlingsenheten.",
            "Fjern hendelsen fordi den er et moteksempel.",
            "Gjør kronologien fiktiv uten merking."
          ],
          "explanation": "Dokumentarisk prosa kan ikke ofre sannhet for kompositorisk enhet."
        },
        {
          "id": "fordypning-A01-4",
          "prompt": "En ny, sikker opplysning viser at lagerdrift fortsatte etter verkstedets åpning. Hva bør revideres?",
          "correct": "Fremstill overlappende bruk dersom den er relevant, heller enn å tvinge hendelsene inn i adskilte faser.",
          "distractors": [
            "Behold de adskilte fasene og nevn overlappen bare i kildelisten.",
            "Flytt verkstedets åpning til lagerdriftens sluttdato.",
            "Utelat begge funksjonene for å unngå kompleksitet."
          ],
          "explanation": "Kompositorisk enhet må tåle relevante dokumenterte moteksempler."
        }
      ]
    },
    "criteria": [
      "Begrunn utvalg av hendelser",
      "plasser tidsrekkefølgen presist",
      "skill årsak fra kronologi"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A02": {
    "id": "A02",
    "method": "Konsekvensvending",
    "exercise": "Skriv en dialog på tolv replikker der en ny opplysning løser en ytre konflikt, men avdekker en dypere. Revider overforklarende replikker.",
    "source": "fordypning/pulje-01.md",
    "test": {
      "id": "fordypning-A02",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A02-1",
          "prompt": "Hva endres ved det andre brevet i akademiets lesning av Et dukkehjem?",
          "correct": "Den ytre faren avtar, men forskjellen mellom ektefellenes posisjoner blir tydeligere.",
          "distractors": [
            "Alle konflikter mellom ektefellene løses.",
            "Den første scenen blir betydningsløs.",
            "Nora får en ny fortellerstemme."
          ],
          "explanation": "En vending kan løse ett problem og avdekke et annet."
        },
        {
          "id": "fordypning-A02-2",
          "prompt": "Hva gjør den korte responsen «Og jeg?» virksom i den analyserte scenen?",
          "correct": "Den setter ektefellenes ulike posisjoner i kontrast.",
          "distractors": [
            "Den gir et fullstendig referat av begge brevene.",
            "Den forklarer alle senere valg eksplisitt.",
            "Den fjerner spenningen mellom replikkene."
          ],
          "explanation": "Replikkens funksjon bygger på den foregående dialogen."
        },
        {
          "id": "fordypning-A02-3",
          "prompt": "Hvordan overføres konsekvensvending til en reportasje?",
          "correct": "Ordne dokumenterte opplysninger slik at en faktisk endring blir forståelig.",
          "distractors": [
            "Konstruer en dialog som forbinder hendelsene.",
            "Tilskriv kilden et sannsynlig skjult motiv.",
            "Endre tidspunktet for en hendelse for å øke spenningen."
          ],
          "explanation": "Fortellergrepet må respektere dokumentasjonen."
        },
        {
          "id": "fordypning-A02-4",
          "prompt": "I en scene fjerner en ny opplysning hindringen, men karakterene fortsetter å krangle. Hvordan får dette en kompositorisk funksjon?",
          "correct": "La krangelen synliggjøre en motsetning som hindringen tidligere skjulte.",
          "distractors": [
            "La karakterene repetere den nå løste hindringen uten ny betydning.",
            "Legg inn en ny tilfeldig hindring før de rekker å reagere.",
            "Oppsummer konflikten med en generell moralsk kommentar."
          ],
          "explanation": "Konsekvensvendingen må endre forståelsen, ikke bare forlenge scenen."
        }
      ]
    },
    "criteria": [
      "Etabler den ytre konflikten",
      "la en ny opplysning avdekke en annen motsetning",
      "fjern overforklarende dialog"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A03": {
    "id": "A03",
    "method": "Avgrensning ved belegg",
    "exercise": "To konstruerte kilder spriker om et byggeår; et tredje dokument viser en senere ombygging. Lag kildelogg og en presis stedstekst.",
    "source": "fordypning/pulje-01.md",
    "test": {
      "id": "fordypning-A03",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A03-1",
          "prompt": "Hva gjør Herodot i den analyserte åpningen når tradisjonene spriker?",
          "correct": "Han registrerer uenighet og velger et begrunnet startpunkt for fremstillingen.",
          "distractors": [
            "Han beviser begge tradisjonene samtidig.",
            "Han gjør den eldste tradisjonen automatisk sann.",
            "Han lar alle senere hendelser være uavklarte."
          ],
          "explanation": "Registrering av motsetning og avgrensning er forskjellige handlinger."
        },
        {
          "id": "fordypning-A03-2",
          "prompt": "Hva kan et sikkert datert ombyggingsdokument støtte når byggeåret er omstridt?",
          "correct": "Den dokumenterte ombyggingen, ikke nødvendigvis opprinnelig byggeår.",
          "distractors": [
            "Den tidligste av de omstridte datoene.",
            "At huset aldri eksisterte før ombyggingen.",
            "At begge opphavstradisjonene er feil."
          ],
          "explanation": "Beleggets rekkevidde må avgrenses."
        },
        {
          "id": "fordypning-A03-3",
          "prompt": "Hvorfor er Herodots sikkerhetsmarkering ikke tilstrekkelig moderne belegg?",
          "correct": "Forfatterens sikkerhet må vurderes mot kildenes opphav og uavhengighet.",
          "distractors": [
            "Antikke kilder er alltid uten verdi.",
            "Moderne historie kan bare bruke fotografier.",
            "En oversettelse avgjør automatisk hva som skjedde."
          ],
          "explanation": "Studien overfører et redaksjonelt prinsipp, ikke antikk metode som full moderne standard."
        },
        {
          "id": "fordypning-A03-4",
          "prompt": "Begge lokalbøkene viser seg å bygge på samme udaterte notat. Hva endres?",
          "correct": "Kildenes uavhengighet svekkes, og notatets opphav og betydning må undersøkes.",
          "distractors": [
            "Det eldste boktrykket blir automatisk fasit.",
            "De to datoene kan nå slås sammen til et sikkert intervall.",
            "Ombyggingsprotokollen fastslår oppføringsåret indirekte."
          ],
          "explanation": "Kildekonflikt og kildeavhengighet krever hver sin kontroll."
        }
      ]
    },
    "criteria": [
      "Registrer begge kildeutsagn",
      "avgrens protokollens belegg",
      "unngå konstruert datering"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A04": {
    "id": "A04",
    "method": "Konkretiseringsprøven",
    "exercise": "Revider et avsnitt på omtrent 150 ord. Marker fakta, aktør, handling og nødvendige fagbegreper før omskriving; forklar endringene.",
    "source": "fordypning/pulje-01.md",
    "test": {
      "id": "fordypning-A04",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A04-1",
          "prompt": "Hva er den sentrale risikoen ved abstrakt, formelt språk i studien av Orwell?",
          "correct": "Aktør, handling og betydningsinnhold kan bli uklare.",
          "distractors": [
            "Alle abstrakte ord er nødvendigvis feil.",
            "Lange setninger er alltid ugrammatiske.",
            "Fagbegreper kan aldri gi presisjon."
          ],
          "explanation": "Konkretisering handler om informasjonsverdi, ikke mekaniske forbud."
        },
        {
          "id": "fordypning-A04-2",
          "prompt": "«Det ble gjennomført en forbedring av adkomsten.» Hvilken revisjon passer hvis kommunen bygde en rampe?",
          "correct": "Kommunen bygde en rampe ved inngangen.",
          "distractors": [
            "Det fant sted en omfattende tilgjengeliggjøring.",
            "Adkomsten ble fantastisk forbedret.",
            "Bygningen ble endret på mange måter."
          ],
          "explanation": "Navngi aktør, handling og objekt når de er kjent."
        },
        {
          "id": "fordypning-A04-3",
          "prompt": "Et faguttrykk er nødvendig for å skille to tekniske størrelser. Hva gjør redaktøren?",
          "correct": "Behold uttrykket og forklar det ved behov.",
          "distractors": [
            "Erstatt det alltid med et hverdagsord uansett betydning.",
            "Fjern skillet for å korte ned.",
            "Behold uttrykket, men fjern alle presise enheter."
          ],
          "explanation": "Språkrevisjon skal bevare nødvendige faglige forskjeller."
        },
        {
          "id": "fordypning-A04-4",
          "prompt": "En tekst sier at en trapp har fått universell utforming etter en mindre ombygging. Hva bør kontrolleres?",
          "correct": "Om tiltaket faktisk oppfyller det faglige begrepet, eller om teksten bør beskrive den konkrete endringen.",
          "distractors": [
            "Om universell utforming kan erstattes med et positivt adjektiv.",
            "Om setningen kan forkortes uten å undersøke begrepet.",
            "Om uttrykket er vanlig i andre kommunale tekster."
          ],
          "explanation": "Konkretisering innebærer også korrekt bruk av fagbegreper."
        }
      ]
    },
    "criteria": [
      "Bevar alle oppgitte fakta",
      "navngi aktør og handling der kjent",
      "behold relevante måleenheter"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A05": {
    "id": "A05",
    "method": "Konkret visuell kontrast",
    "exercise": "Beskriv en original tegning om et system som virker ryddig, men har uoversiktlig praksis. Bruk handling og gjenstander fremfor plakater.",
    "source": "fordypning/pulje-01.md",
    "test": {
      "id": "fordypning-A05",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A05-1",
          "prompt": "Hvilken status har observasjonene i A05?",
          "correct": "De bygger på museets katalogbeskrivelse, ikke selvstendig bildeundersøkelse.",
          "distractors": [
            "De bygger på undersøkelse av originalmaleriet.",
            "De dokumenterer alle historiske symbolbetydninger.",
            "De er en representativ leserundersøkelse."
          ],
          "explanation": "Studien avgrenser katalogbasert observasjon uttrykkelig."
        },
        {
          "id": "fordypning-A05-2",
          "prompt": "Hva kan regninger og kroppsstillinger gjøre i den beskrevne komposisjonen?",
          "correct": "Gjøre en relasjon eller økonomisk uro visuelt lesbar.",
          "distractors": [
            "Bevise husholdningens nøyaktige gjeld.",
            "Fastslå kunstnerens private motiv.",
            "Erstatte all historisk kontekst."
          ],
          "explanation": "Gjenstander kan bære visuell mening uten å dokumentere eksakte fakta."
        },
        {
          "id": "fordypning-A05-3",
          "prompt": "Hvordan anvendes metoden i et nytt motiv?",
          "correct": "Velg selvstendig situasjon og relevante detaljer som uttrykker en tese.",
          "distractors": [
            "Kopier komposisjonen og bytt bare tittel.",
            "Bruk en virkelig person som skyldig uten dokumentasjon.",
            "Gi alle gjenstander vilkårlige etiketter."
          ],
          "explanation": "Metoden overfører et prinsipp, ikke et ferdig bilde."
        },
        {
          "id": "fordypning-A05-4",
          "prompt": "En illustrasjon av et komplisert system har ti symboler, men leseren ser ingen forbindelse. Hva er beste revisjon?",
          "correct": "Organiser to eller tre detaljer rundt én synlig handling eller motsetning.",
          "distractors": [
            "Behold alle symbolene og gi hvert en større etikett.",
            "Velg mer dramatisk fargepalett uten å endre motivet.",
            "Gjør hver detalj like fremtredende."
          ],
          "explanation": "Visuell argumentasjon trenger hierarki og sammenheng."
        }
      ]
    },
    "criteria": [
      "Utform en lesbar visuell motsetning",
      "bruk relevante gjenstander",
      "unngå udokumenterte personbeskyldninger"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A06": {
    "id": "A06",
    "method": "Beskyldningskart",
    "exercise": "Klassifiser en hypotetisk kritisk vurdering og en sterk konkret beskyldning. Lag verifiserings- og kontaktplan uten identifiserende opplysninger.",
    "source": "fordypning/pulje-01.md",
    "test": {
      "id": "fordypning-A06",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A06-1",
          "prompt": "Hva er det sentrale skillet i studiens behandling av VVP 4.14?",
          "correct": "Sterke faktiske beskyldninger skilles fra meninger og karakteristikker.",
          "distractors": [
            "Alle meninger krever identisk foreleggelse.",
            "Kommentarer er unntatt fra faktakontroll.",
            "Alle kritiske ord er faktiske beskyldninger."
          ],
          "explanation": "Innholdet i utsagnet avgjør vurderingen, ikke bare sjangeren."
        },
        {
          "id": "fordypning-A06-2",
          "prompt": "En lederartikkel hevder at en navngitt leder forfalsket tall. Hva kreves i arbeidsprosessen?",
          "correct": "Kontroller konkret belegg og vurder samtidig imøtegåelse før publisering.",
          "distractors": [
            "Behandle utsagnet som ren mening fordi det står i en leder.",
            "Sett spørsmålstegn bak påstanden og utelat kontakt.",
            "Bruk anonyme rykter som eneste belegg."
          ],
          "explanation": "En konkret sterk beskyldning krever særskilt kontroll."
        },
        {
          "id": "fordypning-A06-3",
          "prompt": "Hva skal et beskyldningskart registrere?",
          "correct": "Påstand, berørt part, dokumentasjon og relevant svarmulighet.",
          "distractors": [
            "Bare tittel og publiseringsdato.",
            "Bare om redaksjonen støtter kritikken.",
            "Alle fortrolige kontaktopplysninger i offentlig kode."
          ],
          "explanation": "Kartet gjør de presseetiske kontrollbehovene konkrete."
        },
        {
          "id": "fordypning-A06-4",
          "prompt": "En kommentar bruker et spørsmålstegn etter en sterk faktisk beskyldning. Hva følger?",
          "correct": "Vurder innholdet og virkningen i kontekst; spørsmålstegn opphever ikke kontrollbehovet.",
          "distractors": [
            "Spørsmålstegnet gjør utsagnet til en ren mening.",
            "Det er nok å merke teksten som kommentar.",
            "Imøtegåelse kan alltid utsettes til etter publisering."
          ],
          "explanation": "Formell tegnsetting avgjør ikke påstandens faktiske innhold."
        }
      ]
    },
    "criteria": [
      "Klassifiser ordlyden i kontekst",
      "angi dokumentasjonsbehov",
      "planlegg konkret imøtegåelse"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A07": {
    "id": "A07",
    "method": "Målestokkskontrast",
    "exercise": "Skriv en fiktiv scene der en institusjon belønner et mål som står i kontrast til en annen konsekvens. Marker dokumentasjonskrav i en sakprosaversjon.",
    "source": "fordypning/pulje-02.md",
    "test": {
      "id": "fordypning-A07",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A07-1",
          "prompt": "Hvor oppstår ironien i studien av Gift?",
          "correct": "Målestokken for skolefremgang står mot fortellingens bredere bilde av læringen.",
          "distractors": [
            "Latinundervisningens eksakte omfang blir målt statistisk.",
            "Fortelleren bruker bare komiske navn.",
            "Alle karakterer er enige om hva fremgang betyr."
          ],
          "explanation": "Kontrasten kan bære ironien gjennom handlingen."
        },
        {
          "id": "fordypning-A07-2",
          "prompt": "En arbeidsplass belønner antall avsluttede saker, mens feil øker. Hva må en dokumentarisk tekst kontrollere?",
          "correct": "Både målestokken, den påståtte konsekvensen og relevante alternative forklaringer.",
          "distractors": [
            "Bare hvilken kontrast som virker mest dramatisk.",
            "At alle ansatte opplever samme motiv.",
            "At belønningssystemet nødvendigvis forårsaket alle feil."
          ],
          "explanation": "Faktisk kontrast og årsak må dokumenteres."
        },
        {
          "id": "fordypning-A07-3",
          "prompt": "Hva kan det moderniserte romanutdraget ikke alene dokumentere?",
          "correct": "Utbredelsen av en bestemt undervisningspraksis i samtiden.",
          "distractors": [
            "At utdraget inneholder en litterær kontrast.",
            "At akademiet har valgt en avgrenset passasje.",
            "At en roman kan undersøkes kompositorisk."
          ],
          "explanation": "Litterær fremstilling er ikke automatisk representativ historisk statistikk."
        },
        {
          "id": "fordypning-A07-4",
          "prompt": "En skole belønner rask innlevering, men testen måler også forståelse. Hva kreves før teksten kritiserer systemet som ensidig?",
          "correct": "Undersøk begge målene og deres faktiske betydning for belønningen.",
          "distractors": [
            "Utelat forståelsestesten fordi den svekker ironien.",
            "Bruk en fiktiv elevscene som dokumentasjon.",
            "Anta at fart og forståelse alltid står i motsetning."
          ],
          "explanation": "Ironisk kontrast i dokumentarisk tekst må være faktuelt dekkende."
        }
      ]
    },
    "criteria": [
      "Gjør målestokken synlig",
      "vis en relevant kontrast gjennom handling",
      "marker dokumentasjonskrav ved sakprosabruk"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A08": {
    "id": "A08",
    "method": "Funksjonelt miljø",
    "exercise": "Skriv en fiktiv scene der et rom, en temperatur eller åpningstid påvirker handlingen. La en detalj vende tilbake med endret betydning.",
    "source": "fordypning/pulje-02.md",
    "test": {
      "id": "fordypning-A08",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A08-1",
          "prompt": "Hvorfor er miljøet funksjonelt i studien av Karens jul?",
          "correct": "Bygningen og kulden påvirker handlingsrommet, og detaljer vender tilbake med ny betydning.",
          "distractors": [
            "Miljøet er bare en liste over stedets utseende.",
            "Alle beskrivelser er utskiftbare.",
            "Fortellingens avslutning er uavhengig av omgivelsene."
          ],
          "explanation": "Miljø kan være en handlingsbetingelse."
        },
        {
          "id": "fordypning-A08-2",
          "prompt": "En person må komme inn før en dør stenges. Hvilken detalj får dramatisk funksjon?",
          "correct": "Låsemekanismen og tidspunktet begrenser personens muligheter.",
          "distractors": [
            "Dørens malingskode uten forbindelse til handlingen.",
            "Et tilfeldig årstall for byggets nabohus.",
            "En liste over gjenstander i et annet rom."
          ],
          "explanation": "Detaljen virker inn på handlingens mulige utfall."
        },
        {
          "id": "fordypning-A08-3",
          "prompt": "Hvordan overføres miljøgrepet til historisk prosa?",
          "correct": "Bruk dokumenterte bygningsforhold og endringer i bruk.",
          "distractors": [
            "Dikt opp en scene som virker historisk sannsynlig.",
            "Bruk novellen som bevis for en bestemt faktisk hendelse.",
            "Tilskriv historiske personer følelser uten kilder."
          ],
          "explanation": "Dokumentarisk miljø må være belagt."
        },
        {
          "id": "fordypning-A08-4",
          "prompt": "En dør beskrives inngående, men påvirker verken orientering, handling eller motiv. Hva bør vurderes?",
          "correct": "Om detaljmengden tjener en annen tydelig litterær funksjon, eller bør reduseres.",
          "distractors": [
            "Om alle dører i fiksjon bør være symboler.",
            "Om dørens farge kan gis en historisk årsaksrolle.",
            "Om beskrivelsen bør beholdes fordi den er presis."
          ],
          "explanation": "Funksjonelt miljø handler om relevans, ikke et krav om at alle detaljer har samme funksjon."
        }
      ]
    },
    "criteria": [
      "La miljøet påvirke valget",
      "gjenta en detalj med ny funksjon",
      "fjern irrelevant stemningsforklaring"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A09": {
    "id": "A09",
    "method": "Prøvende eksempelrekke",
    "exercise": "Skriv et essay på omtrent 400 ord om forskjellen mellom en regel og dens anvendelse. Bruk tre eksempler, der ett utfordrer første antakelse.",
    "source": "fordypning/pulje-02.md",
    "test": {
      "id": "fordypning-A09",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A09-1",
          "prompt": "Hva binder de ulike eksemplene sammen i studien av Montaigne?",
          "correct": "Et felles problem om likhet, erfaring og skjønn.",
          "distractors": [
            "At alle gjenstandene har samme fysiske form.",
            "At eksemplene utgjør et statistisk utvalg.",
            "At alle avsnitt gjentar den samme konklusjonen."
          ],
          "explanation": "Essayets sammenheng kan være tankemessig."
        },
        {
          "id": "fordypning-A09-2",
          "prompt": "Hva gjør et moteksempel nyttig i et essay?",
          "correct": "Det prøver eller avgrenser den foregående tanken.",
          "distractors": [
            "Det må alltid fjernes fordi det svekker flyten.",
            "Det skal avgjøre hele spørsmålet alene.",
            "Det trenger ingen forbindelse til emnet."
          ],
          "explanation": "Et prøvende essay lar eksemplene utvikle undersøkelsen."
        },
        {
          "id": "fordypning-A09-3",
          "prompt": "En analogi mellom to regelverk virker treffende. Hva må fortsatt skilles?",
          "correct": "Illustrerende likhet og empirisk dokumentasjon.",
          "distractors": [
            "Alle ord i analogien og overskriften.",
            "Forfatterens navn og utgivelsesdato alene.",
            "Ingen ting; analogien beviser begge forhold."
          ],
          "explanation": "Illustrasjon er ikke i seg selv empirisk bevis."
        },
        {
          "id": "fordypning-A09-4",
          "prompt": "Tre eksempler støtter tesen, men alle er valgt fra samme situasjonstype. Hva er mest faglig nyttig?",
          "correct": "Prøv et relevant tilfelle der regelen har en annen funksjon, og vurder om tesen må avgrenses.",
          "distractors": [
            "Legg til flere eksempler fra nøyaktig samme situasjonstype.",
            "Gjør tesen mer kategorisk fordi antallet eksempler øker.",
            "Utelat mulige moteksempler til avslutningen."
          ],
          "explanation": "Et prøvende essay kan vinne presisjon ved å møte relevant motstand."
        }
      ]
    },
    "criteria": [
      "Formuler et gjennomgående spørsmål",
      "la et moteksempel utfordre tesen",
      "skill illustrasjon fra faktabevis"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A10": {
    "id": "A10",
    "method": "Situert formbegrunnelse",
    "exercise": "Skriv to taleåpninger med samme faktagrunnlag for et fagutvalg og et allment publikum. Begrunn kompetanse, formål og form.",
    "source": "fordypning/pulje-02.md",
    "test": {
      "id": "fordypning-A10",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A10-1",
          "prompt": "Hvordan begrunner Cicero formen i den analyserte innledningen?",
          "correct": "Han knytter avsenderrelasjon, klient, sak og publikum til valget av en litterær fremstilling.",
          "distractors": [
            "Han gjør personlig takknemlighet til fullstendig juridisk bevis.",
            "Han unngår å omtale talens uvanlige form.",
            "Han gjør publikums preferanser til rettsregel."
          ],
          "explanation": "Studien skiller formbegrunnelse fra premissenes holdbarhet."
        },
        {
          "id": "fordypning-A10-2",
          "prompt": "En fagperson har relevant erfaring, men svakt belegg for en konkret påstand. Hva følger?",
          "correct": "Erfaringen kan gi ethos, men påstanden trenger selvstendig belegg.",
          "distractors": [
            "Erfaringen gjør påstanden sann.",
            "Mottakertilpasning fjerner dokumentasjonskravet.",
            "Fagpersonen bør endre fakta mellom målgrupper."
          ],
          "explanation": "Troverdighet og belegg vurderes hver for seg."
        },
        {
          "id": "fordypning-A10-3",
          "prompt": "Hva bør være likt i de to taleåpningene?",
          "correct": "Det relevante faktagrunnlaget, selv om form og forklaring varierer.",
          "distractors": [
            "Alle ord, pauser og eksempler.",
            "Publikums forkunnskaper.",
            "Mottakerens interesser."
          ],
          "explanation": "Situert formtilpasning skal ikke fordreie fakta."
        },
        {
          "id": "fordypning-A10-4",
          "prompt": "Taleren har personlig erfaring med tiltaket, men ingen data om samlet effekt. Hvilken åpning er mest redelig?",
          "correct": "Bruk erfaringen som avgrenset eksempel og oppgi hvilken effekt som fortsatt må undersøkes.",
          "distractors": [
            "Bruk erfaringen som anslag for alle brukere.",
            "Fjern all omtale av tiltakets formål.",
            "Gi fagutvalget en effektpåstand og brukerne bare erfaringen."
          ],
          "explanation": "Situert ethos kan etablere relevans uten å erstatte dokumentasjon."
        }
      ]
    },
    "criteria": [
      "Bevar felles faktagrunnlag",
      "identifiser mottakerens behov",
      "skill erfaring fra belegg"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A11": {
    "id": "A11",
    "method": "Årsaksmatrisen",
    "exercise": "Lag en matrise for en konstruert fabrikknedleggelse og senere omregulering. Skill hendelser, aktørbegrunnelser, mulige mekanismer og belegg.",
    "source": "fordypning/pulje-02.md",
    "test": {
      "id": "fordypning-A11",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A11-1",
          "prompt": "Hvilke opplysningstyper skiller A11?",
          "correct": "Hendelsesrekkefølge, uttalte grunner og historikerens forklaring.",
          "distractors": [
            "Alle vitneutsagn som identiske fakta.",
            "Bare datoer og setningslengde.",
            "Årsak og konsekvens som samme opplysning."
          ],
          "explanation": "Årsaksnivåene har forskjellig dokumentasjonsstatus."
        },
        {
          "id": "fordypning-A11-2",
          "prompt": "En fabrikk stenger før et område omreguleres. Hva kan stå uten mer belegg?",
          "correct": "Fabrikken stengte før omreguleringen.",
          "distractors": [
            "Omreguleringen forårsaket nødvendigvis nedleggelsen.",
            "Eieren planla hele omreguleringen.",
            "Nedleggelsen viser at kommunen ønsket fabrikken bort."
          ],
          "explanation": "Tidsrekkefølgen alene gir ikke årsak eller motiv."
        },
        {
          "id": "fordypning-A11-3",
          "prompt": "Hvordan skal antikke rekonstruerte taler behandles i moderne dokumentarisk arbeid?",
          "correct": "Ikke presenter en rekonstruksjon som et autentisk sitat.",
          "distractors": [
            "Bruk dem som ordrett dokumentasjon uansett kilde.",
            "Rekonstruer moderne intervjuer uten merking.",
            "Gi alle antikke taler samme status som lydopptak."
          ],
          "explanation": "Den antikke praksisen overføres ikke ukritisk til moderne sakprosa."
        },
        {
          "id": "fordypning-A11-4",
          "prompt": "Et notat viser at omregulering ble diskutert før nedleggelsen. Hva dokumenterer det?",
          "correct": "At en diskusjon fant sted; eventuell betydning for nedleggelsen krever mer belegg.",
          "distractors": [
            "At diskusjonen alene forårsaket nedleggelsen.",
            "At eierens begrunnelse var usann.",
            "At kommunen allerede hadde vedtatt omreguleringen."
          ],
          "explanation": "En ny opplysning kan endre hypotesen uten å avgjøre kausalitet."
        }
      ]
    },
    "criteria": [
      "Skill daterte hendelser og aktørbegrunnelse",
      "prøv alternative mekanismer",
      "skriv kun belagt årsak"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A12": {
    "id": "A12",
    "method": "Kontakt- og svarlogg",
    "exercise": "Utform en hypotetisk forespørsel om kommentar til en konkret regnskapspåstand. Noter premiss, spørsmål, svarfrist og hvordan svaret skal brukes.",
    "source": "fordypning/pulje-02.md",
    "test": {
      "id": "fordypning-A12",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A12-1",
          "prompt": "Hva er hovedpoenget i studiens lesning av PFU 26-158?",
          "correct": "Kontaktens konkrete innhold, premisser og svarmulighet vurderes samlet.",
          "distractors": [
            "En generell melding om kommentar er alltid tilstrekkelig.",
            "En ikke-brudd-avgjørelse gir tillatelse til alle korte frister.",
            "Alle bakgrunnssamtaler kan siteres uten avklaring."
          ],
          "explanation": "En avgjørelse gjelder sin konkrete sammenheng."
        },
        {
          "id": "fordypning-A12-2",
          "prompt": "Hva bør en kontaktlogg inneholde?",
          "correct": "Dato, kanal, premisser, konkrete spørsmål, svarfrist og svar.",
          "distractors": [
            "Bare kildens fornavn.",
            "Bare konklusjonen før kontakt.",
            "Fortrolige detaljer i et åpent arkiv."
          ],
          "explanation": "En logg dokumenterer den reelle svarmuligheten og premissene."
        },
        {
          "id": "fordypning-A12-3",
          "prompt": "Kilden svarer på ett konkret spørsmål, mens en ny sterk beskyldning tilføyes artikkelen. Hva bør redaksjonen vurdere?",
          "correct": "Om den nye beskyldningen er dokumentert og må forelegges særskilt.",
          "distractors": [
            "At ethvert tidligere svar dekker alle nye påstander.",
            "At en kontaktlogg erstatter videre kontroll.",
            "At ny informasjon aldri kan kreve kontakt."
          ],
          "explanation": "Svarmuligheten må vurderes mot det som faktisk publiseres."
        },
        {
          "id": "fordypning-A12-4",
          "prompt": "Et svar forklarer en tallforskjell gjennom ulik periodisering. Hva bør gjøres?",
          "correct": "Kontroller forklaringen mot dokumentene og revider den planlagte påstanden dersom den holder.",
          "distractors": [
            "Gjengi svaret uten å endre en påstand som nå kan være feil.",
            "Avvis forklaringen fordi svarfristen er nær.",
            "Gjør svarmuligheten til dokumentasjon på skyld."
          ],
          "explanation": "Imøtegåelse skal kunne påvirke fremstillingen, ikke bare være en formalitet."
        }
      ]
    },
    "criteria": [
      "Angi den konkrete påstanden",
      "planlegg reell svarmulighet",
      "loggfør hvordan svaret påvirker teksten"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A13": {
    "id": "A13",
    "method": "Konteksttesten",
    "exercise": "Sammenlign kritikk av et tomt lokale med en hypotetisk sterk beskyldning mot en identifiserbar person. Vurder kontekst, belegg og kontaktbehov.",
    "source": "fordypning/pulje-02.md",
    "test": {
      "id": "fordypning-A13",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A13-1",
          "prompt": "Hva innebærer konteksttesten?",
          "correct": "Les utsagnet med tittel, avsnitt og bakgrunn før faktisk innhold og berørt part klassifiseres.",
          "distractors": [
            "Klassifiser alle uttrykk om tap som samme type beskyldning.",
            "Se bare på ett løsrevet ord.",
            "Avgjør saken ut fra om redaksjonen er enig i kritikken."
          ],
          "explanation": "Konteksten påvirker hvem og hva et utsagn faktisk gjelder."
        },
        {
          "id": "fordypning-A13-2",
          "prompt": "Hvorfor er et offentlig møtereferat ikke automatisk fritatt fra etisk kontroll?",
          "correct": "Redaksjonen har ansvar for den publiserte fremstillingen.",
          "distractors": [
            "Alle møteutsagn er dokumentert sanne.",
            "Møter kan aldri inneholde sterke beskyldninger.",
            "Referatet er alltid identisk med en rettslig avgjørelse."
          ],
          "explanation": "Attribusjon fjerner ikke alle presseetiske krav."
        },
        {
          "id": "fordypning-A13-3",
          "prompt": "Hva kan ikke sluttes fra de to studerte ikke-brudd-avgjørelsene?",
          "correct": "At alle lignende formuleringer alltid er uproblematiske.",
          "distractors": [
            "At avgjørelsene gjelder konkrete saker.",
            "At kontekst har betydning for vurderingen.",
            "At etikk kan kreve undersøkelse av flere forhold."
          ],
          "explanation": "Et begrenset saksutvalg er ikke representativt for all praksis."
        },
        {
          "id": "fordypning-A13-4",
          "prompt": "Brødteksten omtaler kostnader ved tomgang, men tittelen sier «Leder påførte kommunen tap». Hva er riktig?",
          "correct": "Vurder og korriger tittelen dersom den tilskriver en person en handling som teksten ikke underbygger.",
          "distractors": [
            "Behold tittelen fordi den bygger på ordet tap.",
            "Gi bare referatet en mer presis kildehenvisning.",
            "Vurder bare om lederens navn er riktig stavet."
          ],
          "explanation": "Tittelen kan endre påstandens faktiske innhold."
        }
      ]
    },
    "criteria": [
      "Analyser utsagn og tittel sammen",
      "identifiser berørt part og handling",
      "avklar ulikt kontrollbehov"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A14": {
    "id": "A14",
    "method": "Erkjennelsesavslutning",
    "exercise": "Skriv en kort novelle der et praktisk problem forblir uløst, men et møte endrer forståelsen. Sammenlign med en avslutning uten erkjennelsesvending.",
    "source": "fordypning/pulje-03.md",
    "test": {
      "id": "fordypning-A14",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A14-1",
          "prompt": "Hva fullføres i akademiets lesning av Tsjekhovs avslutning?",
          "correct": "En erkjennelsesbevegelse, selv om den ytre konflikten fortsetter.",
          "distractors": [
            "Alle praktiske vanskeligheter løses.",
            "Forholdet opphører nødvendigvis.",
            "Alle fremtidige valg beskrives i detalj."
          ],
          "explanation": "En åpen avslutning kan ha kompositorisk fullføring."
        },
        {
          "id": "fordypning-A14-2",
          "prompt": "Hva skiller en virksom åpen slutt fra en tilfeldig stans?",
          "correct": "Tidligere handling har forberedt endret forståelse.",
          "distractors": [
            "Den åpne slutten må mangle alle forbindelser til åpningen.",
            "Den er alltid kortere enn én setning.",
            "Den fjerner alle sentrale spørsmål."
          ],
          "explanation": "Åpenhet må ha en funksjon i helheten."
        },
        {
          "id": "fordypning-A14-3",
          "prompt": "Hvilken revisjonsprøve passer erkjennelsesavslutningen?",
          "correct": "Sammenhold åpningssituasjon, endringer og sluttens nye forståelse.",
          "distractors": [
            "Tell bare antall ubesvarte spørsmål.",
            "Legg til et tilfeldig overraskende utfall.",
            "Forklar hele fremtiden for karakterene."
          ],
          "explanation": "Erkjennelsesbevegelsen kan prøves uten å lukke alle ytre konflikter."
        },
        {
          "id": "fordypning-A14-4",
          "prompt": "Slutten lar konflikten uløst og innfører plutselig et nytt motiv uten forberedelse. Hva bør prøves?",
          "correct": "Om det nye motivet kan forankres i tidligere handling slik at avslutningen fullfører en erkjennelsesbevegelse.",
          "distractors": [
            "Om alle åpne slutter bør erstattes med lykkelig løsning.",
            "Om motivet kan forklares i en løsrevet epilog.",
            "Om den ytre konflikten bør gjøres irrelevant fra første avsnitt."
          ],
          "explanation": "En åpen slutt trenger kompositorisk forbindelse."
        }
      ]
    },
    "criteria": [
      "Etabler et praktisk problem",
      "forbered en endret forståelse",
      "la slutten bevare relevant åpenhet"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A15": {
    "id": "A15",
    "method": "Oppmerksomhetskart",
    "exercise": "Skriv samme fiktive reise som ytre hendelser og som en karakters skiftende oppmerksomhet. Begrunn overganger mellom nåtid, minne og forventning.",
    "source": "fordypning/pulje-03.md",
    "test": {
      "id": "fordypning-A15",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A15-1",
          "prompt": "Hva undersøker A15 i Woolfs essay?",
          "correct": "Hvordan fremstillingsformen kan følge bevissthetens skiftende inntrykk.",
          "distractors": [
            "En empirisk universell modell for hjernens funksjon.",
            "At ytre handling aldri kan være litterær.",
            "At litteratur utvikler seg nøyaktig som teknologi."
          ],
          "explanation": "Studien gjelder litteraturkritikk og fortellerform."
        },
        {
          "id": "fordypning-A15-2",
          "prompt": "Hva gjør en assosiativ overgang lesbar?",
          "correct": "En gjenkjennelig forbindelse mellom sanseinntrykk, minne og tanke.",
          "distractors": [
            "At tanker plasseres i helt tilfeldig rekkefølge.",
            "At leseren aldri får ytre orientering.",
            "At alle tanker får samme lengde."
          ],
          "explanation": "Oppmerksomhetskartet prøver forbindelsene, ikke bare fragmenteringen."
        },
        {
          "id": "fordypning-A15-3",
          "prompt": "Hvordan kan et dokumentarisk portrett bruke metoden?",
          "correct": "Skildre dokumenterte erfaringer og tydelig avgrense personens egne utsagn.",
          "distractors": [
            "Tilskriv personen innbilte minner for litterær virkning.",
            "Fremstill alle antakelser som indre monolog.",
            "Erstatt intervju med fri fiksjon uten merking."
          ],
          "explanation": "Dokumentariske tanker og følelser krever belegg."
        },
        {
          "id": "fordypning-A15-4",
          "prompt": "Et indre tilbakeblikk tar over hele bussreisen og gjør tidspunktet uklart. Hva bør revideres?",
          "correct": "Gi leseren en konkret overgang inn i minnet og et holdepunkt tilbake i reisen.",
          "distractors": [
            "Fjern alle indre tanker som bryter kronologien.",
            "Sett alle setninger i kursiv uansett funksjon.",
            "Forklar karakterens personlighet i en egen innledning."
          ],
          "explanation": "Perspektiv og tidsorientering kan forenes."
        }
      ]
    },
    "criteria": [
      "Forankre sanseinntrykk i scenen",
      "gjør assosiasjonen gjenkjennelig",
      "orienter leseren ved tidsskifte"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A16": {
    "id": "A16",
    "method": "Fireleddet kildeprøve",
    "exercise": "En byggeprotokoll viser tillatelse i 1902, en avis åpning i 1904 og en senere lokalhistorie året 1902. Avgrens belegg og lag en presis fremstilling.",
    "source": "fordypning/pulje-03.md",
    "test": {
      "id": "fordypning-A16",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A16-1",
          "prompt": "Hvilke fire arbeidsmåter fremheves i A16?",
          "correct": "Kildeopphav, kontekst, sammenhold og nærlesning.",
          "distractors": [
            "Bare datering, lengde, språk og filformat.",
            "Bare flertallet av lenkene.",
            "Kopiering, forenkling, rangering og publisering."
          ],
          "explanation": "Metoden behandler dokumenter som situerte utsagn."
        },
        {
          "id": "fordypning-A16-2",
          "prompt": "Hva kan tillatelsen og åpningsmeldingen støtte direkte?",
          "correct": "Tillatelse i 1902 og meldt åpning i 1904, ikke sikker ferdigstillelsesdato.",
          "distractors": [
            "At bygget stod ferdig i 1902.",
            "At byggingen nødvendigvis tok nøyaktig to år.",
            "At lokalhistorien er bevis for alle faser."
          ],
          "explanation": "Hver dokumenttype har en begrenset rekkevidde."
        },
        {
          "id": "fordypning-A16-3",
          "prompt": "Tre nettsteder gjengir samme arkivdokument. Hva må undersøkes?",
          "correct": "Om de har uavhengig belegg eller samme opphav.",
          "distractors": [
            "Om tre lenker alltid gir tre uavhengige kilder.",
            "Om nettsidene har like logoer.",
            "Om det nyeste nettstedet automatisk er sant."
          ],
          "explanation": "Sammenhold handler om kildeforbindelser, ikke antall lenker."
        },
        {
          "id": "fordypning-A16-4",
          "prompt": "En senere bok daterer åpningen til 1903, men viser ikke kilder. Hva bør undersøkes?",
          "correct": "Om den omtaler samme åpning og om samtidige dokumenter kan avklare avviket.",
          "distractors": [
            "Velg boka fordi den er nyere enn avisen.",
            "Velg 1903 fordi det ligger mellom de andre datoene.",
            "Gjør tillatelsesdatoen til åpning for å unngå avvik."
          ],
          "explanation": "Sammenhold krever identiske hendelsesbegreper og kildekritikk."
        }
      ]
    },
    "criteria": [
      "Kontroller kildeopphav og kontekst",
      "skill bygningsfaser",
      "avgrens hva hver kilde dokumenterer"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A17": {
    "id": "A17",
    "method": "Blikkbane og kontrast",
    "exercise": "Lag tre komposisjonsbeskrivelser eller papirskisser om administrativ uorden. Varier hovedfigur, kontrast og detaljmengde; begrunn valget.",
    "source": "fordypning/pulje-03.md",
    "test": {
      "id": "fordypning-A17",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A17-1",
          "prompt": "Hva er forskjellen i kildegrunnlag mellom A05 og A17?",
          "correct": "A17 undersøker en digital forhåndsvisning, A05 bygger på katalogbeskrivelse.",
          "distractors": [
            "A17 undersøker originalmaleriets kjemiske sammensetning.",
            "A05 har fullstendig fysisk verkundersøkelse.",
            "Begge dokumenterer kunstnerens indre motiver."
          ],
          "explanation": "Digital bildeobservasjon er mer direkte enn katalogbeskrivelse, men har begrensninger."
        },
        {
          "id": "fordypning-A17-2",
          "prompt": "Hva fremhever A17 i sin komposisjonslesning?",
          "correct": "Forholdet mellom kroppsstillinger, bord, gjenstander og kostbart miljø.",
          "distractors": [
            "En eksakt statistikk over husholdningens økonomi.",
            "En sikker måling av alle pigmenter.",
            "Et ubestridt bevis på kunstnerens intensjon."
          ],
          "explanation": "Blikkbane og kontrast kan gjøre en plausibel visuell lesning begrunnbar."
        },
        {
          "id": "fordypning-A17-3",
          "prompt": "Hva skal en leserprøve av en ny skisse undersøke?",
          "correct": "Om betrakteren oppfatter hovedsituasjonen før tittelen forklares.",
          "distractors": [
            "Om alle lesere velger samme politiske standpunkt.",
            "Om skissen er identisk med Hogarths verk.",
            "Om kunstneren har brukt dyrest mulig materiale."
          ],
          "explanation": "Leserprøven undersøker visuell selvstendighet og lesbarhet."
        },
        {
          "id": "fordypning-A17-4",
          "prompt": "Et skisseforsøk viser at alle lesere ser hovedfiguren, men ingen forstår handlingen. Hva er neste grep?",
          "correct": "Revider forholdet mellom hovedfigur og gjenstander før tittel eller detaljmengde økes.",
          "distractors": [
            "Gjør hovedfiguren enda større uten å endre forholdet.",
            "Konkluder med at motivet er ferdig fordi figuren er synlig.",
            "Gi hver gjenstand en forklarende plakat."
          ],
          "explanation": "Visuell oppmerksomhet er ikke det samme som forståelse av tesen."
        }
      ]
    },
    "criteria": [
      "Lag tre selvstendige komposisjoner",
      "begrunn blikkbanen",
      "prøv lesbarhet uten tittel"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A18": {
    "id": "A18",
    "method": "Status- og identifiseringskontroll",
    "exercise": "Skriv en hypotetisk notis om en uavklart rettslig prosess uten identifiserende detaljer. Kontroller status, samlet gjenkjennelighet og tittel.",
    "source": "fordypning/pulje-03.md",
    "test": {
      "id": "fordypning-A18",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A18-1",
          "prompt": "Hva dokumenterer en tiltale som rettslig opplysning?",
          "correct": "At en anklage er fremmet, ikke at handlingen er bevist.",
          "distractors": [
            "At alle tiltalepunkter har skjedd.",
            "At skyld er rettskraftig avgjort.",
            "At presseetiske vurderinger er avsluttet."
          ],
          "explanation": "Rettslig status må skilles fra påstandens sannhet."
        },
        {
          "id": "fordypning-A18-2",
          "prompt": "Flere detaljer er hver for seg vanlige, men samlet peker de mot ett barn. Hva kreves?",
          "correct": "Vurder samlet identifiseringsrisiko, også i lokalmiljøet.",
          "distractors": [
            "Vurder bare om fullt navn står i teksten.",
            "Se bort fra tittel og delingsforhåndsvisning.",
            "Publiser fordi hver detalj alene er ufarlig."
          ],
          "explanation": "Indirekte identifisering oppstår gjennom kombinasjoner."
        },
        {
          "id": "fordypning-A18-3",
          "prompt": "Hva viser studiens sammenligning av opprinnelig og redigert artikkel?",
          "correct": "En senere redigering kan redusere belastning uten å oppheve vurderingen av første publisering.",
          "distractors": [
            "En rettelse sletter automatisk enhver tidligere presseetisk feil.",
            "PFU fastslår strafferettslig skyld.",
            "Alle senere versjoner vurderes alltid identisk."
          ],
          "explanation": "Publiseringer har egen status; presseetikk er ikke skyldavgjørelse."
        },
        {
          "id": "fordypning-A18-4",
          "prompt": "En notis har korrekt brødtekst, men delingsbildet omtaler den siktede som skyldig. Hva bør gjøres?",
          "correct": "Korriger delingsbildet og kontroller alle visninger som gjengir rettslig status.",
          "distractors": [
            "Behold bildet fordi det ikke er del av brødteksten.",
            "Fjern bare ordet siktet fra ingressen.",
            "Vent med å korrigere til saken er avgjort."
          ],
          "explanation": "Riktig status må opprettholdes på alle publiseringsflater."
        }
      ]
    },
    "criteria": [
      "Angi dokumentert rettslig status",
      "vurder samlet gjenkjennelighet",
      "kontroller tittel og svarbehov"
    ],
    "model": "fordypning/losningsverksted-01-18.md",
    "legacyRubric": true
  },
  "A19": {
    "id": "A19",
    "method": "Uavhengighetsprøven",
    "exercise": "Lag et kildekart for en fiktiv sak der tre personer gjengir samme rykte og én har dokumentert førstehåndskunnskap. Avgrens konklusjonen.",
    "source": "fordypning/pulje-03.md",
    "test": {
      "id": "fordypning-A19",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A19-1",
          "prompt": "Hvorfor skjerper anonymitet kildekontrollen i studien av PFU 26-162?",
          "correct": "Publikum kan ikke selv vurdere kildenes identitet og relasjoner på samme måte.",
          "distractors": [
            "Anonyme kilder er alltid falske.",
            "Anonymitet gjør alle kilder uavhengige.",
            "Den omtalte må bevise at beskyldningen er usann."
          ],
          "explanation": "Redaksjonen må kompensere med grundigere kontroll."
        },
        {
          "id": "fordypning-A19-2",
          "prompt": "Tre anonyme personer gjengir ett rykte. Hva har redaksjonen ikke nødvendigvis?",
          "correct": "Tre uavhengige bekreftelser.",
          "distractors": [
            "Tre separate utsagn.",
            "Et mulig behov for kildekritikk.",
            "En grunn til å undersøke opphavet."
          ],
          "explanation": "Kildeuavhengighet avhenger av direkte kunnskap og felles opphav."
        },
        {
          "id": "fordypning-A19-3",
          "prompt": "En berørt person avviser en sterk beskyldning etter å ha fått svarmulighet. Hva gjenstår?",
          "correct": "Undersøk dokumentasjonen og vurder om påstanden kan publiseres.",
          "distractors": [
            "Publiser som sikker fordi imøtegåelse er innhentet.",
            "Krev at personen beviser at ingenting skjedde.",
            "Tell dementiet som bekreftelse av beskyldningen."
          ],
          "explanation": "Imøtegåelse er ikke en erstatning for dokumentasjon."
        },
        {
          "id": "fordypning-A19-4",
          "prompt": "To førstehåndsvitner har snakket sammen før intervjuene. Hvordan vurderes uavhengigheten?",
          "correct": "Undersøk hva hver faktisk observerte, og om senere kontakt påvirket detaljene i beretningene.",
          "distractors": [
            "Regn begge som fullt uavhengige fordi de var til stede.",
            "Forkast begge fordi de har snakket sammen.",
            "Velg den mest detaljerte beretningen uten videre kontroll."
          ],
          "explanation": "Førstehåndskunnskap og uavhengig gjengivelse er ulike forhold."
        }
      ]
    },
    "criteria": [
      "Kartlegg utsagnenes opphav",
      "avgrens førstehåndskunnskap",
      "vurder uavhengig dokumentasjon"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A20": {
    "id": "A20",
    "method": "Perspektivkorreksjon",
    "exercise": "Skriv en fiktiv scene der et tilsynelatende uskyldig utsagn får en annen betydning gjennom en annen persons perspektiv. Revider scenen slik at erkjennelsen fremgår uten å forklare alle motivene.",
    "source": "fordypning/pulje-04.md",
    "test": {
      "id": "fordypning-A20",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A20-1",
          "prompt": "Hva gjør Knightleys innvending i den analyserte scenen?",
          "correct": "Den setter Emmas tidligere handling i et annet sosialt og moralsk perspektiv.",
          "distractors": [
            "Den fjerner alle følger av handlingen.",
            "Den bekrefter at alle personer deler Emmas vurdering.",
            "Den erstatter romanens perspektiv med en dokumentarisk forteller."
          ],
          "explanation": "Motperspektivet endrer forståelsen av den tidligere handlingen."
        },
        {
          "id": "fordypning-A20-2",
          "prompt": "Knightley misforstår Emmas taushet. Hvilket fortellergrep er dette et eksempel på?",
          "correct": "Forskjell mellom karakterens tilgang til kunnskap og leserens innsikt.",
          "distractors": [
            "At alle karakterer kjenner hverandres tanker.",
            "At fortelleren må være identisk med Knightley.",
            "At taushet alltid har én bestemt betydning."
          ],
          "explanation": "Scenen skiller karakterens slutning fra fortellerens opplysninger."
        },
        {
          "id": "fordypning-A20-3",
          "prompt": "Hvordan kan metoden brukes i et dokumentarisk portrett?",
          "correct": "Sammenhold dokumenterte utsagn og handlinger uten å oppfinne skjulte tanker.",
          "distractors": [
            "Konstruer en indre monolog for å gjøre erkjennelsen tydelig.",
            "Tilskriv intervjuobjektet motivet som passer komposisjonen best.",
            "Bruk romanen som bevis for portrettobjektets følelser."
          ],
          "explanation": "Dokumentarisk perspektiv krever faktisk belegg."
        },
        {
          "id": "fordypning-A20-4",
          "prompt": "Hovedpersonen endrer oppførsel etter en innvending, men motparten får ikke vite hvorfor. Hva bør perspektivet ivareta?",
          "correct": "Skillet mellom det leseren kan slutte og det motparten faktisk vet.",
          "distractors": [
            "At alle karakterer må få samme tilgang til hovedpersonens tanke.",
            "At innvendingen nødvendigvis avslører et bevisst bedrag.",
            "At forfatteren må forklare endringen fra et allvitende perspektiv."
          ],
          "explanation": "Perspektivkorreksjon kan være synlig for leseren uten å være kjent for alle karakterer."
        }
      ]
    },
    "criteria": [
      "Etabler første fortolkning",
      "gi motperspektivet konkret grunnlag",
      "vis endringen i handling"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A21": {
    "id": "A21",
    "method": "Variasjonsprøven",
    "exercise": "Skriv tre korte scener med samme replikk. La replikkens funksjon endres fra hverdagslig til konfliktfylt til erkjennende. Begrunn hvordan rekkefølgen skaper virkningen.",
    "source": "fordypning/pulje-04.md",
    "test": {
      "id": "fordypning-A21",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A21-1",
          "prompt": "Hvordan beskriver Poe utviklingen av refrengvirkningen?",
          "correct": "Et gjentatt uttrykk får ny betydning gjennom skiftende anvendelser.",
          "distractors": [
            "Hvert refreng må ha helt nye ord.",
            "Gjentakelsen skal alltid ha samme betydning.",
            "Virkning avhenger bare av diktets lengde."
          ],
          "explanation": "Gjentakelse med variasjon kan forandre leserens forståelse."
        },
        {
          "id": "fordypning-A21-2",
          "prompt": "En replikk gjentas tre ganger. Hva undersøker variasjonsprøven?",
          "correct": "Hva den nye situasjonen og leserens kunnskap tilfører hver gjentakelse.",
          "distractors": [
            "Om alle replikkene har samme tegnsetting alene.",
            "Om replikkene kan erstattes med tilfeldige synonymer.",
            "Om gjentakelser alltid bør slettes."
          ],
          "explanation": "Funksjonen avhenger av plassering og kontekst."
        },
        {
          "id": "fordypning-A21-3",
          "prompt": "Hvilken kildekritisk begrensning gjelder Poes essay?",
          "correct": "Det er en forfatters redegjørelse for sin metode, ikke uavhengig bevis for hele skriveprosessen.",
          "distractors": [
            "Det er en lydinnspilling av dikterens arbeid.",
            "Det beviser én optimal metode for alle sjangre.",
            "Det dokumenterer hvordan alle lesere reagerer."
          ],
          "explanation": "Poetikk og dokumentert tilblivelseshistorie må skilles."
        },
        {
          "id": "fordypning-A21-4",
          "prompt": "En refrengsetning har ulik betydning fordi konteksten endres, men slutten forklarer alle tre betydningene eksplisitt. Hva bør prøves?",
          "correct": "Om de nye kontekstene allerede gjør endringen lesbar uten den avsluttende forklaringen.",
          "distractors": [
            "Om setningen bør gjentas en fjerde gang med samme funksjon.",
            "Om de tre betydningene bør erstattes med synonymer.",
            "Om forklaringen bør flyttes til første scene."
          ],
          "explanation": "Variasjon kan oppstå i forholdet mellom ordlyd og situasjon."
        }
      ]
    },
    "criteria": [
      "Bevar den gjentatte formuleringen",
      "endre situasjonens betydning",
      "begrunn hver forekomst"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A22": {
    "id": "A22",
    "method": "Norm–praksis-prøven",
    "exercise": "Bruk en fiktiv kommunal forskrift og en rapport om faktisk etterlevelse. Skriv først hva forskriften fastsetter, deretter hva rapporten viser, uten å gjøre vedtak til dokumentert virkning.",
    "source": "fordypning/pulje-04.md",
    "test": {
      "id": "fordypning-A22",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A22-1",
          "prompt": "Hva kan klausul 39 dokumentere direkte?",
          "correct": "Innholdet i den historiske bestemmelsen og dens uttrykte virkeområde.",
          "distractors": [
            "At bestemmelsen alltid ble etterlevd.",
            "At moderne universelle menneskerettigheter allerede var innført i dagens form.",
            "At alle senere dommer fulgte samme ordlyd."
          ],
          "explanation": "Norminnhold, virkeområde og praksis har ulik dokumentasjonsstatus."
        },
        {
          "id": "fordypning-A22-2",
          "prompt": "En forskrift krever en bestemt tjeneste, men ingen gjennomføringsdata finnes. Hva kan historikeren fastslå?",
          "correct": "At forskriften fastsatte kravet; etterlevelsen må undersøkes særskilt.",
          "distractors": [
            "At tjenesten alltid ble levert som foreskrevet.",
            "At forskriften nødvendigvis var uten virkning.",
            "At alle innbyggere fikk samme resultat."
          ],
          "explanation": "En normtekst er ikke automatisk dokumentasjon på praksis."
        },
        {
          "id": "fordypning-A22-3",
          "prompt": "Hvorfor bør historikeren undersøke uttrykket frie menn i sin samtid?",
          "correct": "For å unngå å gi bestemmelsen et moderne virkeområde uten belegg.",
          "distractors": [
            "Fordi historiske ord alltid betyr det samme som i dag.",
            "Fordi oversettelsen gjør kontekst irrelevant.",
            "Fordi bestemmelsens ordlyd ikke kan brukes som kilde."
          ],
          "explanation": "Historiske kategorier må fortolkes i sin kontekst."
        },
        {
          "id": "fordypning-A22-4",
          "prompt": "En kontrollrapport undersøker bare saker fra én avdeling. Hvilken slutning er mest presis?",
          "correct": "Resultatet dokumenterer det undersøkte utvalget; generell etterlevelse krever et bredere grunnlag.",
          "distractors": [
            "Resultatet fastslår etterlevelsen i hele kommunen.",
            "Forskriften er opphevet fordi enkelte saker overskrider fristen.",
            "Alle andre avdelinger har nødvendigvis samme praksis."
          ],
          "explanation": "Virkeområdet til en norm og omfanget til en måling må kontrolleres separat."
        }
      ]
    },
    "criteria": [
      "Gjengi normens virkeområde",
      "avgrens rapportens utvalg",
      "skill krav fra etterlevelse"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A23": {
    "id": "A23",
    "method": "Verkstatus og hendelse",
    "exercise": "Velg en offentlig tilgjengelig historisk illustrasjon fra et museum. Registrer katalogopplysninger, undersøk selv bildet, og skriv en bildetekst som skiller motiv, verkets produksjon og den historiske hendelsen.",
    "source": "fordypning/pulje-04.md",
    "test": {
      "id": "fordypning-A23",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A23-1",
          "prompt": "Hva skiller datoen i tittelen fra Mets produksjonsdatering?",
          "correct": "Tittelen refererer til en aprilhendelse; katalogen daterer trykket til juli 1834.",
          "distractors": [
            "Begge datoene må være identiske.",
            "Juli er datoen for den omtalte aprilhendelsen.",
            "Tittelen fastslår når hvert eksemplar ble trykt."
          ],
          "explanation": "Hendelsesreferanse og objektets produksjon har forskjellig status."
        },
        {
          "id": "fordypning-A23-2",
          "prompt": "Hva dokumenterer det undersøkte materialet om verkets medium?",
          "correct": "Museene katalogiserer det som litografi.",
          "distractors": [
            "At motivet er et fotografisk opptak.",
            "At alle detaljer er sett av kunstneren på stedet.",
            "At kunstnerens intensjon er fullt kjent."
          ],
          "explanation": "Katalogen identifiserer objekt og medium, ikke automatisk alle hendelsesdetaljer."
        },
        {
          "id": "fordypning-A23-3",
          "prompt": "Hva må studenten gjøre før en selvstendig komposisjonsanalyse hevdes gjennomført?",
          "correct": "Undersøke selve bildet og skille synlige trekk fra tolkninger.",
          "distractors": [
            "Gjengi katalogens metadata som egen bildeobservasjon.",
            "Bruke tittelen til å fastslå alle komposisjonsdetaljer.",
            "Gi en automatisk bildebeskrivelse status som full kunsthistorisk analyse."
          ],
          "explanation": "Verkstudien må være presis om undersøkelsesgrunnlaget."
        },
        {
          "id": "fordypning-A23-4",
          "prompt": "Museets katalog beskriver et motiv, men bildefilen er utilgjengelig. Hva kan studenten skrive?",
          "correct": "En tydelig attribuert katalogbeskrivelse og en avgrensning av hva som ikke er selvstendig undersøkt.",
          "distractors": [
            "En selvstendig komposisjonsanalyse basert på katalogtittelen.",
            "En bekreftelse på at kunstneren så hendelsen.",
            "En sikker vurdering av detaljenes plassering i motivet."
          ],
          "explanation": "Katalogens beskrivelse må ikke fremstilles som egen bildeobservasjon."
        }
      ]
    },
    "criteria": [
      "Registrer museum og objektidentitet",
      "skill hendelse fra produksjon",
      "beskriv kun synlige trekk etter faktisk bildeundersøkelse"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A24": {
    "id": "A24",
    "method": "Påstands- og risikoprøven",
    "exercise": "Utform to hypotetiske researchplaner: en rutineopplysning om en åpningstid og en alvorlig påstand om regnskapsfeil. Begrunn forskjellen i kontroll, kildebredde og formulering. Ikke bruk reelle fortrolige opplysninger.",
    "source": "fordypning/pulje-04.md",
    "test": {
      "id": "fordypning-A24",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A24-1",
          "prompt": "Hva avgjør særlig kontrollbehovet ifølge veiledningen til VVP 3.2?",
          "correct": "Sakens karakter, opplysningenes status og hvor belastende påstandene er.",
          "distractors": [
            "Et fast likt antall kilder for enhver sak.",
            "Antall ord i artikkelen.",
            "Om redaksjonen støtter påstanden."
          ],
          "explanation": "Kontrollkravet må tilpasses den konkrete saken."
        },
        {
          "id": "fordypning-A24-2",
          "prompt": "En kilde gir en relevant, men uavklart opplysning. Hva kreves før eventuell omtale?",
          "correct": "Undersøk utsagnet så langt nødvendig og gjør det klart hva som er påstand og hva som er fastslått.",
          "distractors": [
            "Presenter utsagnet som sikkert fordi kilden er navngitt.",
            "Bruk ordet kanskje som eneste kontrolltiltak.",
            "Vent alltid på et endelig svar uansett sakens karakter."
          ],
          "explanation": "Uavklart status må formidles redelig, og forbehold erstatter ikke kildearbeid."
        },
        {
          "id": "fordypning-A24-3",
          "prompt": "Hva innebærer relevant kildebredde?",
          "correct": "Søk de kildene og opplysningene som kan belyse sakens vesentlige forhold.",
          "distractors": [
            "Gi alle kilder lik vekt uavhengig av kunnskapsgrunnlag.",
            "Tell alle gjengivelser av samme utsagn som uavhengige.",
            "Bruk alltid nøyaktig to kilder."
          ],
          "explanation": "Kildebredde gjelder relevans og undersøkelse, ikke mekanisk telling."
        },
        {
          "id": "fordypning-A24-4",
          "prompt": "En alvorlig beskyldning kommer fra et offentlig dokument. Hva følger av risikoprøven?",
          "correct": "Undersøk dokumentets status, påstandens belegg og eventuelt behov for imøtegåelse før publisering.",
          "distractors": [
            "Offentlig tilgjengelighet gjør videre kontroll unødvendig.",
            "Et offentlig dokument kan bare inneholde verifiserte fakta.",
            "Kildebredden er oppfylt når dokumentet kan lastes ned."
          ],
          "explanation": "Tilgang til et dokument er ikke det samme som dokumentasjon av alle utsagn i det."
        }
      ]
    },
    "criteria": [
      "Begrunn ulik kontrollintensitet",
      "velg relevante kilder",
      "avgrens publiserbar påstand"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A25": {
    "id": "A25",
    "method": "Selvfremstillingsprøven",
    "exercise": "Skriv en monolog på 300–500 ord der fortelleren insisterer på å være upåvirket av en konflikt. La to konkrete selvmotsigelser utfordre selvbildet. Revider uten å forklare karakteren utenfra.",
    "source": "fordypning/pulje-05.md",
    "test": {
      "id": "fordypning-A25",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A25-1",
          "prompt": "Hva gjør selvmotsigelsene i åpningskapitlet litterært virksomme?",
          "correct": "De lar leseren prøve fortellerens selvbilde mot hans egne utsagn.",
          "distractors": [
            "De viser at alle opplysninger fra fortelleren er usanne.",
            "De gir leseren sikker tilgang til forfatterens privatliv.",
            "De etablerer en allvitende forteller."
          ],
          "explanation": "Selvfremstillingens spenninger er tekstlige holdepunkter, ikke automatisk bevis på løgn."
        },
        {
          "id": "fordypning-A25-2",
          "prompt": "En jeg-forteller sier at kritikk ikke betyr noe, men bruker resten av monologen på å avvise den. Hva bør analysen undersøke?",
          "correct": "Spennet mellom erklært likegyldighet og den faktiske oppmerksomheten.",
          "distractors": [
            "Om kritikken objektivt er sann bare ut fra monologen.",
            "Om fortelleren har en bestemt medisinsk diagnose.",
            "Om forfatteren personlig deler fortellerens syn."
          ],
          "explanation": "Kontrasten mellom erklæring og tekstlig handling kan utvikle karakteren."
        },
        {
          "id": "fordypning-A25-3",
          "prompt": "Hvordan brukes selvfremstillingsprøven i sakprosa?",
          "correct": "Sammenhold dokumenterte utsagn og handlinger, og avgrens motivtolkningen.",
          "distractors": [
            "Presenter alle motsetninger som bevis på bevisst bedrag.",
            "Konstruer en indre monolog som forklarer kilden.",
            "Gi en litterær karakterdiagnose status som faktisk personbeskrivelse."
          ],
          "explanation": "Dokumentasjon av motsetning gir ikke alene tilgang til motiv."
        },
        {
          "id": "fordypning-A25-4",
          "prompt": "En jeg-fortellers påstander motsies av observerbar handling. Hva kan leseren rimelig slutte?",
          "correct": "At selvfremstillingen er under press, uten at alle andre utsagn dermed er uriktige.",
          "distractors": [
            "At fortelleren bevisst lyver i hvert avsnitt.",
            "At forfatteren deler fortellerens selvoppfatning.",
            "At alle handlinger er objektivt forklart av én egenskap."
          ],
          "explanation": "Upålitelighet kan være lokal og gradert."
        }
      ]
    },
    "criteria": [
      "Etabler en tydelig selvpåstand",
      "bygg to konkrete motsetninger",
      "skill leserslutning fra eksplisitt forklaring"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A26": {
    "id": "A26",
    "method": "Premisskontrast",
    "exercise": "Skriv en scene der en fiktiv person våkner til én uforklarlig endring. Beskriv først tre hverdagslige konsekvenser. Revider forklaringer som ikke er nødvendige for scenen.",
    "source": "fordypning/pulje-05.md",
    "test": {
      "id": "fordypning-A26",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A26-1",
          "prompt": "Hva er den sentrale kontrasten i åpningen?",
          "correct": "En ekstraordinær kroppslig endring fremstilles i et velkjent hverdagsrom.",
          "distractors": [
            "Rommet forvandles sammen med alle gjenstandene.",
            "Fortelleren gir straks en vitenskapelig forklaring.",
            "Historien åpner med en fullstendig biografi."
          ],
          "explanation": "Den hverdagslige rammen gjør det uvanlige lesbart."
        },
        {
          "id": "fordypning-A26-2",
          "prompt": "Hvorfor har vareprøvene på bordet en funksjon?",
          "correct": "De etablerer Gregors ordinære yrkesliv midt i den uvanlige situasjonen.",
          "distractors": [
            "De forklarer den biologiske årsaken til forvandlingen.",
            "De beviser at han drømmer.",
            "De gjør alle senere handlingsvalg nødvendige."
          ],
          "explanation": "Detaljen forankrer premisset i en konkret sosial verden."
        },
        {
          "id": "fordypning-A26-3",
          "prompt": "En student vil anvende premisskontrast i en dokumentarisk artikkel. Hva er den nødvendige grensen?",
          "correct": "Bruk kontrast mellom dokumenterte forhold, ikke oppdiktede hendelser presentert som fakta.",
          "distractors": [
            "Konstruer én usannsynlig hendelse for å få fram sannheten.",
            "Fjern kildekontroll når stilen virker realistisk.",
            "Bruk fiktive premisser som bevis for faktiske årsaker."
          ],
          "explanation": "Et fiksjonsgrep kan inspirere komposisjonen, men endrer ikke sakprosaens faktakrav."
        },
        {
          "id": "fordypning-A26-4",
          "prompt": "Den uforklarlige endringen løses i første avsnitt med en lang redegjørelse. Hva kan revisjonen prøve?",
          "correct": "Utsette forklaringen dersom de konkrete konsekvensene allerede gjør situasjonen forståelig.",
          "distractors": [
            "Fjerne alle dagligdagse gjenstander.",
            "Gjøre resten av verden like uforståelig uten sammenheng.",
            "Erstatte premisset med en virkelig nyhet uten kilde."
          ],
          "explanation": "Premisskontrasten kan bære en scene uten full årsaksforklaring."
        }
      ]
    },
    "criteria": [
      "Avgrens det uvanlige premisset",
      "vis tre konkrete følger",
      "behold gjenkjennelig sosial ramme"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A27": {
    "id": "A27",
    "method": "Sansningsutløst tilbakeblikk",
    "exercise": "Skriv en scene på 350 ord der en lyd eller et syn utløser et kort tilbakeblikk som endrer en karakters opplevelse av et rom. Revider overgangene.",
    "source": "fordypning/pulje-05.md",
    "test": {
      "id": "fordypning-A27",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A27-1",
          "prompt": "Hva utløser Emmas minne om gården i den undersøkte passasjen?",
          "correct": "Synet av bøndene utenfor vinduet.",
          "distractors": [
            "En kronologisk innledning om barndommen.",
            "Et brev fra faren som hun leser under valsen.",
            "En annen persons fullstendige beretning om gården."
          ],
          "explanation": "Et konkret sanseinntrykk forbinder nåtid og minne."
        },
        {
          "id": "fordypning-A27-2",
          "prompt": "Hva gir tilbakeblikket kompositorisk funksjon?",
          "correct": "Det setter tidligere liv i kontrast til den aktuelle erfaringen.",
          "distractors": [
            "Det avbryter scenen uten tematisk forbindelse.",
            "Det gjentar bare navnet på gården.",
            "Det dokumenterer objektivt alle personers sosiale forhold."
          ],
          "explanation": "Minne og nåtid belyser hverandre."
        },
        {
          "id": "fordypning-A27-3",
          "prompt": "Hvordan kan en reportasje bruke et sansningsutløst minne redelig?",
          "correct": "Gjengi et dokumentert minne med tydelig kilde og relevant sammenheng.",
          "distractors": [
            "Oppfinn det minnet som passer best til en lukt.",
            "Presenter journalistens antakelse som personens tanke.",
            "Gjør romanens scene til dokumentasjon på en virkelig persons liv."
          ],
          "explanation": "Litterær nærhet krever belegg i dokumentariske sjangre."
        },
        {
          "id": "fordypning-A27-4",
          "prompt": "Et tilbakeblikk er levende skrevet, men kan flyttes til enhver scene uten betydningsendring. Hva bør prøves?",
          "correct": "Om minnet faktisk endrer opplevelsen av den aktuelle situasjonen.",
          "distractors": [
            "Om tilbakeblikket har tilstrekkelig mange sanseord.",
            "Om alle tilbakeblikk bør begynne med årstall.",
            "Om minnet bør gjøres til en generell biografi."
          ],
          "explanation": "Tilbakeblikkets plassering må ha en kompositorisk funksjon."
        }
      ]
    },
    "criteria": [
      "Forankre minnet i sanseinntrykket",
      "la minnet belyse nåtiden",
      "marker tilbakevendingen"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A28": {
    "id": "A28",
    "method": "Reaksjonskjeden",
    "exercise": "Skriv en jeg-scene der en liten sosial hendelse utløser tre endringer i selvvurderingen. Understrek det som faktisk skjer og marker det fortelleren bare antar.",
    "source": "fordypning/pulje-05.md",
    "test": {
      "id": "fordypning-A28",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A28-1",
          "prompt": "Hva skaper vendingen etter pengegaven?",
          "correct": "Fortelleren tolker mottakerens blikk som en nedvurdering.",
          "distractors": [
            "Mottakeren dokumenterer en plan om å bedra fortelleren.",
            "Fortelleren får en sikker forklaring på alle mottakerens tanker.",
            "Pantelåneren vender tilbake og krever pengene."
          ],
          "explanation": "Den indre reaksjonen utvikles gjennom fortellerens fortolkning."
        },
        {
          "id": "fordypning-A28-2",
          "prompt": "Hva skiller mottakerens blikk fra fortellerens påstand om hva blikket betyr?",
          "correct": "Blikket beskrives som en hendelse, mens meningen er fortellerens slutning.",
          "distractors": [
            "Begge er uavhengig dokumenterte tanker.",
            "Fortellerens tolkning er nødvendigvis falsk.",
            "Blikket kan bare forstås gjennom forfatterens biografi."
          ],
          "explanation": "En førstepersonsforteller kan tolke andre uten å vite hva de tenker."
        },
        {
          "id": "fordypning-A28-3",
          "prompt": "Hva bør reaksjonskjeden inneholde?",
          "correct": "Hendelse, fortolkning, selvvurdering og påfølgende handling.",
          "distractors": [
            "Bare en liste med følelsesord.",
            "En sikker klinisk diagnose for hver reaksjon.",
            "En forklaring på hele karakteren før scenen starter."
          ],
          "explanation": "Reaksjonene får betydning gjennom forbindelsen til konkrete hendelser."
        },
        {
          "id": "fordypning-A28-4",
          "prompt": "En jeg-forteller merker at en annen ikke svarer på en hilsen. Hvilket grep ivaretar perspektivgrensen?",
          "correct": "Vis den manglende responsen og fortellerens skiftende antakelser som antakelser.",
          "distractors": [
            "Slå fast den andres private motiv i samme setning.",
            "La fortelleren kjenne alle andres tanker uten perspektivskifte.",
            "Fjern handlingen og oppgi bare en diagnose."
          ],
          "explanation": "Reaksjonskjeden kan være rik selv når kunnskapen om andre er begrenset."
        }
      ]
    },
    "criteria": [
      "Marker observerbar hendelse",
      "vis endret fortolkning og selvbilde",
      "la reaksjonen få en handlingsfølge"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A29": {
    "id": "A29",
    "method": "Ramme–person-prøven",
    "exercise": "Skriv en historisk-fiktiv åpning der eiendom eller familieforpliktelser påvirker et valg. Lag deretter en separat sakprosadisposisjon som markerer hvilke opplysninger som trenger historiske kilder.",
    "source": "fordypning/pulje-05.md",
    "test": {
      "id": "fordypning-A29",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A29-1",
          "prompt": "Hva etablerer arveoppgjøret i romanens åpning?",
          "correct": "En materiell og sosial ramme for familiens flytting.",
          "distractors": [
            "At alle romanens personer er historisk dokumentert.",
            "En fullstendig juridisk redegjørelse for middelalderen.",
            "En sikker forklaring på alle senere handlinger."
          ],
          "explanation": "Eiendom og slekt plasserer karakterene i en konkret situasjon."
        },
        {
          "id": "fordypning-A29-2",
          "prompt": "Hvordan kan en historisk roman la konteksten påvirke handlingen?",
          "correct": "Gjennom eiendom, relasjoner og institusjoner som har konkrete følger for karakterenes valg.",
          "distractors": [
            "Ved å legge en løsrevet historisk leksikonartikkel foran hver scene.",
            "Ved å gi alle karakterene moderne kunnskap om framtiden.",
            "Ved å fjerne alle personlige handlinger fra fortellingen."
          ],
          "explanation": "Sosial forankring gjør vilkårene virksomme i fortellingen."
        },
        {
          "id": "fordypning-A29-3",
          "prompt": "Hva kreves før romanens opplysninger om arvepraksis brukes som faktapåstand i History Go?",
          "correct": "Kontroll mot relevante selvstendige historiske kilder.",
          "distractors": [
            "Bare at romanen er historisk realistisk.",
            "At samme opplysning finnes i en filmatisering.",
            "At romanen har fått litterære priser."
          ],
          "explanation": "Historisk fiksjon er ikke i seg selv dokumentasjon på praksis."
        },
        {
          "id": "fordypning-A29-4",
          "prompt": "En roman skildrer en lokal rettspraksis med mange realistiske detaljer. Hva kreves før praksisen beskrives i et historisk leksikon?",
          "correct": "Kontroller praksisens tidslige og geografiske virkeområde med uavhengige historiske kilder.",
          "distractors": [
            "Bruk romanens detaljrikdom som tilstrekkelig belegg.",
            "Bruk en annen roman som uavhengig rettskilde.",
            "Gjør regelen gjeldende for hele perioden uten avgrensning."
          ],
          "explanation": "Historisk fiksjon og dokumentert institusjonshistorie har ulik status."
        }
      ]
    },
    "criteria": [
      "Gjør et sosialt vilkår handlingsbærende",
      "skill fiksjon fra faktapåstand",
      "spesifiser hvilke historiske kilder som trengs"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A30": {
    "id": "A30",
    "method": "Omlesningsprøven",
    "exercise": "Skriv en novelle på 400–600 ord om en mistet gjenstand. Bygg inn to detaljer som kan forstås annerledes etter en avsluttende opplysning. Marker forskjellen mellom leserens antakelse og tekstens faktiske opplysninger.",
    "source": "fordypning/pulje-06.md",
    "test": {
      "id": "fordypning-A30",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A30-1",
          "prompt": "Hva endrer sluttsamtalen i La Parure?",
          "correct": "Leserens forståelse av de tidligere ofrene og valgene.",
          "distractors": [
            "De tidligere hendelsenes faktiske rekkefølge.",
            "Fortelleren fra tredjeperson til jeg-form.",
            "Det opprinnelige smykkets faktiske verdi i fortellingens verden."
          ],
          "explanation": "En senere opplysning kan endre forståelsen uten å endre hendelsesforløpet."
        },
        {
          "id": "fordypning-A30-2",
          "prompt": "En avsløring fungerer bare fordi fortelleren tidligere har gitt en uttrykkelig falsk opplysning, uten etablert upålitelighet. Hva bør prøves?",
          "correct": "Bygg overraskelsen på en rimelig antakelse fremfor en vilkårlig feilopplysning.",
          "distractors": [
            "Legg inn ytterligere falske opplysninger uten sammenheng.",
            "Fjern alle detaljer fra innledningen.",
            "La avsløringen forklare hvorfor alle personer tenker likt."
          ],
          "explanation": "Omlesningsprøven undersøker om tidligere informasjon fortsatt er meningsfull etter avsløringen."
        },
        {
          "id": "fordypning-A30-3",
          "prompt": "Hvordan overføres grepet til historisk sakprosa?",
          "correct": "La en dokumentert senere hendelse belyse tidligere forhold uten å skjule vesentlig kunnskapsstatus.",
          "distractors": [
            "Konstruer et overraskende arkivfunn.",
            "Utsett alltid vesentlige fakta til siste setning.",
            "Endre usikre dateringer for å gjøre slutten dramatisk."
          ],
          "explanation": "Komposisjon må respektere dokumentasjon og leserens informasjonsbehov."
        },
        {
          "id": "fordypning-A30-4",
          "prompt": "En avsløring er overraskende, men ingen tidligere opplysning får ny betydning. Hva bør vurderes?",
          "correct": "Om avsløringen kan knyttes til tidligere valg eller detaljer slik at den får retrospektiv funksjon.",
          "distractors": [
            "Om slutten kan få et enda mer uventet navn.",
            "Om alle tidligere hendelser kan slettes.",
            "Om leseren bør få en full forklaring før historien begynner."
          ],
          "explanation": "En overraskelse blir kompositorisk sterkere når den belyser det foregående."
        }
      ]
    },
    "criteria": [
      "Skill faktisk opplysning fra antakelse",
      "plant minst to relevante detaljer",
      "la avsløringen endre omlesningen"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A31": {
    "id": "A31",
    "method": "Replikkfunksjonsprøven",
    "exercise": "Skriv en fiktiv dialog på 12–16 replikker om et vanskelig valg mellom to personer. La leseren forstå uenigheten uten at replikkene gir en fullstendig redegjørelse. Revider to replikker og én gest, og forklar endringen.",
    "source": "fordypning/pulje-06.md",
    "test": {
      "id": "fordypning-A31",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A31-1",
          "prompt": "Hva gir gjentakelser og avvisninger en funksjon i den undersøkte dialogen?",
          "correct": "De gjør spenning og ulike ønsker lesbare uten full eksplisitt forklaring.",
          "distractors": [
            "De gir sikker kunnskap om alle fremtidige valg.",
            "De erstatter enhver nødvendig situasjonsbeskrivelse.",
            "De viser at replikkene alltid er uten mening."
          ],
          "explanation": "Replikkens relasjonelle funksjon kan gå utover den bokstavelige ordlyden."
        },
        {
          "id": "fordypning-A31-2",
          "prompt": "En person svarer på et praktisk spørsmål med et gjentatt ønske om å avslutte samtalen. Hva undersøker metoden?",
          "correct": "Om svaret virker som avvisning av samtalen, ikke bare som informasjonsutveksling.",
          "distractors": [
            "Om svaret er lengre enn den foregående replikken.",
            "Om fortelleren har gitt en klinisk diagnose.",
            "Om alle replikkene bruker samme verb."
          ],
          "explanation": "Dialog kan være handling og endre relasjonen."
        },
        {
          "id": "fordypning-A31-3",
          "prompt": "Hva er grensen ved å anvende undertekst i journalistisk dialog?",
          "correct": "Ikke tilskriv kilden udokumenterte motiver eller endre sitatets mening ved utelatelse.",
          "distractors": [
            "Utelat enhver opplysning som svekker vinklingen.",
            "Lag en ny replikk som tydeliggjør et antatt motiv.",
            "Presenter en litterær tolkning som sikker dokumentasjon."
          ],
          "explanation": "Kildetrohet og relevant kontekst går foran litterær effekt."
        },
        {
          "id": "fordypning-A31-4",
          "prompt": "En replikk er informativ, men endrer verken situasjonen eller relasjonen. Hvordan prøves den?",
          "correct": "Undersøk om den etablerer nødvendig informasjon eller kan fjernes uten tap av dialogens funksjon.",
          "distractors": [
            "Fjern alle informative replikker per definisjon.",
            "Gjør alle replikker like indirekte.",
            "Legg inn en forklarende fortellerkommentar etter hver replikk."
          ],
          "explanation": "Informasjon kan ha funksjon; undertekst er ikke et forbud mot tydelige utsagn."
        }
      ]
    },
    "criteria": [
      "Gi replikkene ulike funksjoner",
      "bruk gest eller taushet presist",
      "bevar lesbar konflikt uten full forklaring"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A32": {
    "id": "A32",
    "method": "Motivforbindelsesprøven",
    "exercise": "Skriv en scene der en karakter etter en vanskelig samtale begynner å ordne gjenstander på et skrivebord. La den nye handlingen få betydning gjennom det foregående. Begrunn to mulige lesninger uten å fastslå en diagnose.",
    "source": "fordypning/pulje-06.md",
    "test": {
      "id": "fordypning-A32",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A32-1",
          "prompt": "Hva skaper forbindelsen mellom kontorsjefens tidligere tanke og scenens konkrete motiv?",
          "correct": "Fortellingens plassering av motivet etter aktualiseringen av tapet og den avsluttende glemselen.",
          "distractors": [
            "At motivet har en uttrykkelig definert universell betydning.",
            "At alle karakterene forklarer symbolet i dialog.",
            "At motivet er historisk dokumentasjon på en bestemt virkelig person."
          ],
          "explanation": "Komposisjonen gir grunnlag for en tolkning uten å gjøre den til sikker psykologisk årsak."
        },
        {
          "id": "fordypning-A32-2",
          "prompt": "Hvordan vurderes to mulige lesninger av et symbol?",
          "correct": "Prøv begge mot konkrete trekk, gjentakelser og komposisjon.",
          "distractors": [
            "Velg alltid den mest dramatiske.",
            "Gi alle lesninger samme verdi uavhengig av teksten.",
            "Tilskriv forfatteren den ene tolkningen som sikker intensjon."
          ],
          "explanation": "Flertydighet krever tekstlige holdepunkter."
        },
        {
          "id": "fordypning-A32-3",
          "prompt": "En person begynner å ordne papirer etter en konflikt. Hva kan sakprosa fastslå hvis bare handlingen er observert?",
          "correct": "At personen ordnet papirene etter konflikten; motivet trenger eget belegg.",
          "distractors": [
            "At handlingen beviser en bestemt forsvarsmekanisme.",
            "At personen forsøkte å fortrenge konflikten med sikkerhet.",
            "At alle tilsvarende handlinger har samme psykologiske betydning."
          ],
          "explanation": "Observasjon og fortolkning må holdes fra hverandre."
        },
        {
          "id": "fordypning-A32-4",
          "prompt": "Et symbol kan bety to forskjellige ting, men bare én lesning støttes av komposisjonen. Hva følger?",
          "correct": "Lesningene kan ha ulik styrke; prøv hver mot de konkrete tekstlige holdepunktene.",
          "distractors": [
            "Flertydighet gjør alle mulige tolkninger like gode.",
            "Velg alltid den mest psykologisk kompliserte lesningen.",
            "Gjør symbolets betydning til en historisk faktapåstand."
          ],
          "explanation": "Tolkning krever belegg også når teksten er åpen."
        }
      ]
    },
    "criteria": [
      "Knytt motivet til foregående scene",
      "gi detaljene funksjon i gjentakelsen",
      "begrunn minst to tekstnære lesninger"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A33": {
    "id": "A33",
    "method": "Terskelprøven",
    "exercise": "Skriv en fiktiv scene ved en dør, stasjon eller avgang der en planlagt handling møter en tidligere forpliktelse. La ett minne og én fysisk detalj påvirke situasjonen. Begrunn perspektivvalget.",
    "source": "fordypning/pulje-06.md",
    "test": {
      "id": "fordypning-A33",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A33-1",
          "prompt": "Hva er funksjonen til overgangen fra minner til stasjonen?",
          "correct": "Tidligere erfaringer møter et konkret forestående valg.",
          "distractors": [
            "Fortellingen begynner på nytt uten forbindelse til minnene.",
            "Leseren får en sikker statistisk forklaring på utvandring.",
            "Den ytre situasjonen mister all betydning."
          ],
          "explanation": "Terskelscenen konkretiserer en konflikt som allerede er etablert."
        },
        {
          "id": "fordypning-A33-2",
          "prompt": "Hva bør en terskelscene inneholde for å fungere?",
          "correct": "Et konkret valg, relevante motstridende hensyn og en situasjon der valget får følger.",
          "distractors": [
            "En tilfeldig overraskelse uten forberedelse.",
            "En generell moralsk konklusjon før handlingen.",
            "En biografi om alle uvedkommende personer."
          ],
          "explanation": "Scenen samler handlingsrom og tidligere erfaringer."
        },
        {
          "id": "fordypning-A33-3",
          "prompt": "Hvordan kan en historisk biografi behandle en tilsvarende avreise?",
          "correct": "Beskriv dokumenterte valg og vilkår; oppgi tanker og motiver bare der de er belagt.",
          "distractors": [
            "Konstruer personens private bønn.",
            "Bruk romanens reaksjoner som fakta om personen.",
            "Gjør ethvert avreisested til sikker forklaring på motivet."
          ],
          "explanation": "En litterær modell kan organisere dokumenterte hendelser uten å oppfinne indre liv."
        },
        {
          "id": "fordypning-A33-4",
          "prompt": "En terskelscene blir løst av en tilfeldig telefon som fjerner begge handlingsalternativene. Hva bør prøves?",
          "correct": "Om avslutningen kan la den etablerte konflikten få en virkning i karakterens valg.",
          "distractors": [
            "Om telefonen kan ringe tidligere uten annen endring.",
            "Om tidligere forpliktelser bør fjernes fra fortellingen.",
            "Om scenen trenger flere uavhengige konflikter."
          ],
          "explanation": "Terskelen er virksom når den konkretiserer det foregående handlingsrommet."
        }
      ]
    },
    "criteria": [
      "Etabler en forestående handling",
      "knytt et relevant minne til valget",
      "bruk en fysisk detalj i terskelscenen"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A34": {
    "id": "A34",
    "method": "Ramme- og tidskartet",
    "exercise": "Skriv en original kortfortelling med en dagboknotis og et senere brev som belyser samme fiktive hendelse forskjellig. Lag deretter et tidskart og en kildestatusoversikt. Oppgi tydelig at materialet er oppdiktet.",
    "source": "fordypning/pulje-06.md",
    "test": {
      "id": "fordypning-A34",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A34-1",
          "prompt": "Hva er den foreslåtte metodens to parallelle kart?",
          "correct": "Hendelsesrekkefølge og rekkefølgen leseren får opplysninger.",
          "distractors": [
            "Forfatterens privatliv og bokas salgstall.",
            "Antall setninger og antall metaforer.",
            "En liste over alle historiske steder og deres moderne navn."
          ],
          "explanation": "Fortalt tid og fremstillingsrekkefølge kan organiseres forskjellig."
        },
        {
          "id": "fordypning-A34-2",
          "prompt": "To fiktive dokumenter beskriver samme hendelse ulikt. Hva kan denne konstruksjonen gjøre?",
          "correct": "Gi leseren ulike kunnskapsposisjoner og behov for å undersøke forbindelsene.",
          "distractors": [
            "Gjøre begge dokumentene til autentiske historiske kilder.",
            "Bevise at alle virkelige dokumenter er upålitelige.",
            "Fjerne behovet for kompositorisk sammenheng."
          ],
          "explanation": "Dokumentrammer i fiksjon kan organisere informasjon og leserens slutninger."
        },
        {
          "id": "fordypning-A34-3",
          "prompt": "Hvilken undersøkelsesstatus har A34?",
          "correct": "Sekundærkildebasert introduksjon; selvstendig primærtekststudium gjenstår.",
          "distractors": [
            "Fullført nærlesning av hele den spanske originalteksten.",
            "Undersøkelse av forfatterens manuskripter.",
            "En empirisk studie av alle leseres tidsforståelse."
          ],
          "explanation": "Undersøkelsens rekkevidde må angis presist."
        },
        {
          "id": "fordypning-A34-4",
          "prompt": "Et brev datert 10. mai beskriver en hendelse 1. mai. Hva bør tidskartet vise?",
          "correct": "Både hendelsens oppgitte dato og datoen for utsagnet om den.",
          "distractors": [
            "Bare 10. mai som hendelsesdato.",
            "Bare 1. mai som brevets produksjonsdato.",
            "At brevets opplysning er sann fordi datoen er tidlig."
          ],
          "explanation": "Dokumenttid og referert hendelsestid er ikke identiske."
        }
      ]
    },
    "criteria": [
      "Merk fiktive dokumenter tydelig",
      "skill hendelses- og leserekkefølge",
      "prøv hver fortellers kunnskap"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A35": {
    "id": "A35",
    "method": "Arbeidsformprøven",
    "exercise": "Velg én fagtekst og to supplerende kilder. Lag et orienteringsnotat, nærles en sentral passasje, formuler en innvending og skriv et essayavsnitt på 200–300 ord. Forklar hvilken arbeidsform som endret konklusjonen.",
    "source": "fordypning/pulje-07.md",
    "test": {
      "id": "fordypning-A35",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A35-1",
          "prompt": "Du har ti kilder, men bare én bærer hovedpåstanden. Hva følger best av arbeidsformprøven?",
          "correct": "Orienter deg i materialet og nærles den avgjørende kilden med særlig vekt på belegget.",
          "distractors": [
            "Nærles samtlige kilder like grundig uavhengig av relevans.",
            "Bruk sammendraget av hovedkilden som tilstrekkelig dokumentasjon.",
            "Velg den korteste kilden som eneste belegg."
          ],
          "explanation": "Arbeidsdybden tilpasses kildens funksjon og påstandens betydning."
        },
        {
          "id": "fordypning-A35-2",
          "prompt": "Hva tilfører et skriftlig utkast etter lesning og diskusjon?",
          "correct": "Det gjør påstandene og resonnementets sammenheng tilgjengelige for revisjon.",
          "distractors": [
            "Det gjør diskusjonens flertall til dokumentasjon.",
            "Det erstatter kontroll av sitater og kilder.",
            "Det garanterer at konklusjonen er riktig."
          ],
          "explanation": "Skriftlig formulering synliggjør hva som faktisk hevdes."
        },
        {
          "id": "fordypning-A35-3",
          "prompt": "Hva er statusen til Bacons fremstilling av læring?",
          "correct": "En historisk essayistisk argumentasjon som kan inspirere en arbeidsmetode.",
          "distractors": [
            "En kontrollert studie av effekten av moderne undervisningsformer.",
            "Et empirisk bevis på at samme lesedybde passer alle.",
            "En faglig evaluering av akademiets digitale kurs."
          ],
          "explanation": "Normative råd og empirisk dokumentasjon må skilles."
        },
        {
          "id": "fordypning-A35-4",
          "prompt": "En kort faglig definisjon avgjør om tre tabeller er sammenlignbare. Hvilken lesemåte er mest relevant?",
          "correct": "Nærles definisjonen og kontroller hvordan tabellene faktisk bruker den.",
          "distractors": [
            "Les alle kildene raskt og velg tabellen med flest rader.",
            "Bruk tabelltitlene som tilstrekkelig grunnlag.",
            "Erstatt definisjonen med et intuitivt synonym."
          ],
          "explanation": "Lesedybden bør følge betydningen for hovedpåstanden."
        }
      ]
    },
    "criteria": [
      "Velg lesedybde etter kildens funksjon",
      "prøv en relevant innvending",
      "vis hvordan skriftlig revisjon avgrenser konklusjonen"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A36": {
    "id": "A36",
    "method": "Skalabevegelsen",
    "exercise": "Observer en avgrenset hverdagshendelse uten å konstruere detaljer. Skriv 400 ord som beveger seg fra nær observasjon til et større spørsmål og tilbake. Marker hvilke setninger som er observasjon, og hvilke som er fortolkning.",
    "source": "fordypning/pulje-07.md",
    "test": {
      "id": "fordypning-A36",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A36-1",
          "prompt": "Hva er den sentrale skalabevegelsen i åpningen?",
          "correct": "Den avgrensede observasjonen ved vinduet settes i forbindelse med aktivitet i omgivelsene.",
          "distractors": [
            "Et biologisk forsøk erstatter all personlig refleksjon.",
            "Fortelleren forlater observasjonen til fordel for en løsrevet avhandling.",
            "En allvitende forteller avslører alle skapningers tanker."
          ],
          "explanation": "Nærbilde og større ramme gjør refleksjonen konkret."
        },
        {
          "id": "fordypning-A36-2",
          "prompt": "Et essay om en stengt butikk går over i en generell påstand om alle bysentra. Hva bør revideres?",
          "correct": "Skill den lokale observasjonen fra den bredere refleksjonen og innhent belegg for generelle faktapåstander.",
          "distractors": [
            "Gjør den lokale observasjonen representativ uten videre undersøkelser.",
            "Fjern de konkrete detaljene og behold konklusjonen.",
            "Gjør fortellerens opplevelse til statistisk dokumentasjon."
          ],
          "explanation": "Skifte av skala gir ikke automatisk utvidet faktabelegg."
        },
        {
          "id": "fordypning-A36-3",
          "prompt": "Hvordan kan en avsluttende tilbakevending til detaljen virke?",
          "correct": "Den kan vise hvordan den foregående refleksjonen har endret forståelsen av observasjonen.",
          "distractors": [
            "Den må gjenta innledningen ordrett.",
            "Den gjør alle alternative tolkninger ugyldige.",
            "Den fjerner behovet for en forbindelse mellom tanke og observasjon."
          ],
          "explanation": "Tilbakevending kan fullføre en erkjennelsesbevegelse."
        },
        {
          "id": "fordypning-A36-4",
          "prompt": "En essayist bruker én observasjon ved en holdeplass som bevis for alle pendleres opplevelser. Hva bør revideres?",
          "correct": "Gjør observasjonens rekkevidde tydelig, og bruk bredere dokumentasjon dersom det fremmes en generell faktapåstand.",
          "distractors": [
            "Bytt holdeplass med en større terminal og behold generaliseringen.",
            "Legg inn flere sanseinntrykk som gjør generaliseringen mer overbevisende.",
            "Fjern alle refleksjoner som ikke kan måles direkte."
          ],
          "explanation": "Essayistisk refleksjon og empirisk generalisering er forskjellige."
        }
      ]
    },
    "criteria": [
      "Marker observasjon og fortolkning",
      "knytt større spørsmål til detaljen",
      "vend tilbake til observasjonen"
    ],
    "model": "fordypning/losningsverksted-19-36.md",
    "legacyRubric": true
  },
  "A37": {
    "id": "A37",
    "method": "Detalj–erkjennelsesprøven",
    "exercise": "Skriv en litterær sakprosaskisse om en ordinær handling som endret din forståelse av en situasjon. Behold observasjon, egen reaksjon og vurdering som forskjellige ledd. Revider to overforklarende avsnitt.",
    "source": "fordypning/pulje-07.md",
    "test": {
      "id": "fordypning-A37",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A37-1",
          "prompt": "Hvorfor er vanndammen viktig i den undersøkte passasjen?",
          "correct": "En ordinær handling gir konkret grunnlag for fortellerens endrede forståelse.",
          "distractors": [
            "Detaljen dokumenterer alle personenes holdninger.",
            "Den fungerer som et statistisk bevis for en generell påstand.",
            "Den gir en uttømmende forklaring av institusjonens historie."
          ],
          "explanation": "En konkret observasjon kan få etisk betydning gjennom fortellerens refleksjon."
        },
        {
          "id": "fordypning-A37-2",
          "prompt": "Et essay inneholder en observert gest og en antakelse om en annens motiv. Hva bør forfatteren gjøre?",
          "correct": "Skille den observerte gesten fra fortellerens tolkning av den.",
          "distractors": [
            "Skrive antakelsen som sikker indre monolog.",
            "Behandle den egne reaksjonen som dokumentasjon på motivet.",
            "Fjerne all observasjon og beholde motivforklaringen."
          ],
          "explanation": "Observasjon og tolkning har forskjellig dokumentasjonsstatus."
        },
        {
          "id": "fordypning-A37-3",
          "prompt": "Hva kan sluttens kontrast tilføre et reflekterende essay?",
          "correct": "Den kan gjøre spenningen mellom erkjennelse og praksis tydelig uten å gjenta en ferdig moral.",
          "distractors": [
            "Den skal alltid bevise at alle deltakerne har samme oppfatning.",
            "Den opphever de tidligere observasjonene.",
            "Den bør alltid innføre en ny og uavhengig hovedpåstand."
          ],
          "explanation": "Kontrasten viderefører essayets spørsmål."
        },
        {
          "id": "fordypning-A37-4",
          "prompt": "Et essay hevder at en dokumentert hjelpsom handling viser at personen aldri handler av egeninteresse. Hva er riktig revisjon?",
          "correct": "Beskriv handlingen og dens betydning for fortellerens forståelse, uten å generalisere om alle personens motiver.",
          "distractors": [
            "Bytt egeninteresse med et mildere ord og behold generaliseringen.",
            "Legg til en annen sannsynlig handling som støtter karakteristikken.",
            "Fjern den observerte handlingen og behold den moralske vurderingen."
          ],
          "explanation": "Enkelthendelsen gir ikke sikker kunnskap om alle motiver."
        }
      ]
    },
    "criteria": [
      "Beskriv konkret observert handling",
      "skill egen reaksjon fra andres motiv",
      "la refleksjonen ha forbindelse til detaljen"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A38": {
    "id": "A38",
    "method": "Forklaringsgrenseprøven",
    "exercise": "Skriv to versjoner av en fiktiv hendelse: én med overforklart motiv, én der handlingsforløpet bærer to plausible lesninger. Lag deretter en sakprosaversjon med klart skille mellom observasjon og attribuert forklaring.",
    "source": "fordypning/pulje-07.md",
    "test": {
      "id": "fordypning-A38",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A38-1",
          "prompt": "Hva skiller forklaringsgrenseprøven fra et generelt forbud mot forklaring?",
          "correct": "Den fjerner påtvungne tolkninger, men beholder nødvendig kontekst og dokumenterte forbindelser.",
          "distractors": [
            "Den fjerner all årsaksanalyse også der belegget er sikkert.",
            "Den gjør alle mulige motiver like godt dokumentert.",
            "Den behandler uklarhet som et mål i seg selv."
          ],
          "explanation": "Tolkningens åpenhet må ikke gå på bekostning av forståelse."
        },
        {
          "id": "fordypning-A38-2",
          "prompt": "To plausible motiver kan forklare en historisk handling, men kildene avgjør ikke mellom dem. Hva er best?",
          "correct": "Beskriv handlingen presist og avgrens eventuelle motivtolkninger.",
          "distractors": [
            "Velg det mest dramatiske motivet som faktum.",
            "Slå sammen motivene til én sikker forklaring.",
            "Fjern den dokumenterte handlingen fra teksten."
          ],
          "explanation": "Det dokumenterte forløpet kan stå uten sikker motivforklaring."
        },
        {
          "id": "fordypning-A38-3",
          "prompt": "Hvilken status har Benjamins skille mellom fortelling og informasjon?",
          "correct": "En teoretisk og kulturhistorisk argumentasjon som kan prøves i redaksjonell praksis.",
          "distractors": [
            "En målt universell effekt av alle informasjonsformater.",
            "Et bevis for at nyheter aldri bør forklare hendelser.",
            "En kvantitativ studie av lesernes hukommelse."
          ],
          "explanation": "Teoretiske begreper må skilles fra empiriske resultater."
        },
        {
          "id": "fordypning-A38-4",
          "prompt": "En redaktør fjerner også den eneste dokumenterte forklaringen på en historisk beslutning for å gjøre teksten mindre forklarende. Hva bør gjøres?",
          "correct": "Behold den relevante dokumenterte forklaringen, og fjern bare påtvungne eller udokumenterte slutninger.",
          "distractors": [
            "Fjern all dokumentert sammenheng fordi leseren bør tolke alt selv.",
            "Erstatt forklaringen med en mer åpen, men oppdiktet årsak.",
            "Behold kun datoer i enhver historisk artikkel."
          ],
          "explanation": "Forklaringsgrensen gjelder unødvendig eller ubegrunnet tolkning, ikke relevant belegg."
        }
      ]
    },
    "criteria": [
      "Gjør situasjonen forståelig",
      "prøv to tekstnære motivtolkninger",
      "skill dokumentert handling fra hypotese"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A39": {
    "id": "A39",
    "method": "Observasjonsdagboken",
    "exercise": "Velg fem faktiske detaljer fra en kjent situasjon. Skriv et essay på 400–600 ord der én detalj utvikler et spørsmål du ikke hadde formulert på forhånd. Marker og revider overgangen fra erfaring til bredere påstand.",
    "source": "fordypning/pulje-07.md",
    "test": {
      "id": "fordypning-A39",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A39-1",
          "prompt": "Hva er funksjonen til de konkrete inntrykkene i den undersøkte passasjen?",
          "correct": "De viser hvordan oppmerksomhet kan gi utgangspunkt for undersøkende skriving.",
          "distractors": [
            "De beviser at abstrakt tenkning alltid er unyttig.",
            "De gir statistisk dekning for alle studenters opplevelser.",
            "De utgjør en ferdig universell skriveteknikk."
          ],
          "explanation": "Selvbeskrivelsen kan inspirere en metode uten å bli en universell regel."
        },
        {
          "id": "fordypning-A39-2",
          "prompt": "En detalj i observasjonsdagboken fremkaller en mulig samfunnskritisk tolkning. Hva bør gjøres?",
          "correct": "Formuler tolkningen som et spørsmål og undersøk hvilket belegg en bredere påstand trenger.",
          "distractors": [
            "Gjør assosiasjonen til et etablert faktum.",
            "Slett detaljen fordi den ikke var del av den første tesen.",
            "Gi den egne opplevelsen status som representativ undersøkelse."
          ],
          "explanation": "Et utforskende utkast kan utvikle et spørsmål, men belegg avgjør faktapåstandens rekkevidde."
        },
        {
          "id": "fordypning-A39-3",
          "prompt": "Hva skiller undersøkende essayarbeid fra bare å illustrere en ferdig tese?",
          "correct": "Utkastet kan endre eller avgrense den første tanken når observasjoner og motbelegg undersøkes.",
          "distractors": [
            "Alle detaljer velges for å bekrefte den opprinnelige konklusjonen.",
            "Forfatteren trenger ikke revidere egne påstander.",
            "Enhver usikker slutning må gjøres kategorisk."
          ],
          "explanation": "Skriving kan fungere som tankearbeid og revisjon."
        },
        {
          "id": "fordypning-A39-4",
          "prompt": "En observasjonslogg gir opphav til et spørsmål som strider mot den første tesen. Hva bør forfatteren gjøre?",
          "correct": "Undersøk spørsmålet og la relevante funn endre eller avgrense tesen.",
          "distractors": [
            "Utelat detaljen fordi den ikke støtter tesen.",
            "Gjør spørsmålet til en sikker ny konklusjon.",
            "Behold alle observasjoner som like viktige uavhengig av spørsmålet."
          ],
          "explanation": "Utforskende skriving er reviderbart tankearbeid."
        }
      ]
    },
    "criteria": [
      "Registrer fem faktiske detaljer",
      "la én detalj utvikle et nytt spørsmål",
      "kontroller generaliseringens belegg"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A40": {
    "id": "A40",
    "method": "Mulighetsprøven",
    "exercise": "Et konstruert lokalhistorisk verk hevder at et verksted sysselsatte 800 mennesker i en liten bygning. Lag en kontrollplan med befolkningsdata, bygningskapasitet, definisjon av sysselsetting og samtidige kilder. Skriv en kort faktatekst som ikke gjør det ukontrollerte tallet sikkert.",
    "source": "fordypning/pulje-08.md",
    "test": {
      "id": "fordypning-A40",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A40-1",
          "prompt": "En gammel krønike oppgir et uvanlig stort folketall. Hva krever mulighetsprøven?",
          "correct": "Kontroller kildens opphav og sammenhold tallet med relevante samtidige vilkår og uavhengige kilder.",
          "distractors": [
            "Forkast tallet alene fordi det virker stort.",
            "Godta tallet dersom flere senere bøker gjentar krøniken.",
            "Erstatt tallet med et eget plausibelt anslag uten merking."
          ],
          "explanation": "Samfunnsvilkår kan avdekke kontrollbehov, men avgjør ikke alene sannheten."
        },
        {
          "id": "fordypning-A40-2",
          "prompt": "Hva er forholdet mellom plausibilitet og dokumentasjon?",
          "correct": "Plausibilitet kan styre undersøkelsen, mens faktapåstanden trenger belegg.",
          "distractors": [
            "En plausibel påstand er automatisk sann.",
            "En uvanlig hendelse kan aldri dokumenteres.",
            "En plausibilitetsvurdering er alltid mer pålitelig enn samtidige kilder."
          ],
          "explanation": "Mulighet og faktisk hendelse er forskjellige spørsmål."
        },
        {
          "id": "fordypning-A40-3",
          "prompt": "En beretning roser en hersker og oppgir store resultater. Hva bør undersøkes?",
          "correct": "Avsenderens relasjon til herskeren, formålet og uavhengig belegg for resultatene.",
          "distractors": [
            "Om beretningen er språklig elegant.",
            "Om rosen kan gjøres mer nøytral ved å omskrive adjektivene.",
            "Om herskeren senere fikk et godt omdømme."
          ],
          "explanation": "Kildens interesser påvirker behovet for kontroll."
        },
        {
          "id": "fordypning-A40-4",
          "prompt": "En fabrikk har begrenset gulvareal, men tre skift og flere avdelinger. Hva må mulighetsprøven ta hensyn til?",
          "correct": "Om sysselsettingstallet omfatter alle skift og avdelinger, eller samtidige arbeidere i én bygning.",
          "distractors": [
            "At gulvarealet alene avgjør samlet antall ansatte.",
            "At skiftordning automatisk bekrefter det høyeste tallet.",
            "At avdelinger utenfor bygget må utelates fra alle historiske statistikker."
          ],
          "explanation": "Plausibilitetskontrollen må bruke riktig definisjon av den påståtte størrelsen."
        }
      ]
    },
    "criteria": [
      "Definer måleenheten og tidsrommet",
      "undersøk materielle forutsetninger",
      "skill mulig fra faktisk dokumentert"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A41": {
    "id": "A41",
    "method": "Periodeprøven",
    "exercise": "Disponer historien til en fiktiv industrieiendom i tre perioder: produksjon, ombygging og ny bruk. Lag en alternativ periodisering basert på eierskap. Begrunn forskjellen og skriv en ingress uten vurderingsord som ikke er belagt.",
    "source": "fordypning/pulje-08.md",
    "test": {
      "id": "fordypning-A41",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A41-1",
          "prompt": "Hva er periodiseringens funksjon i Gibbons forord?",
          "correct": "Den organiserer et omfattende historisk emne omkring valgte utviklingsfaser og vendepunkter.",
          "distractors": [
            "Den fastslår at alle samfunn endres samtidig.",
            "Den gjør alle årstall til like viktige hendelser.",
            "Den erstatter undersøkelsen av kildene."
          ],
          "explanation": "Periodisering skaper en begrunnet struktur for fremstillingen."
        },
        {
          "id": "fordypning-A41-2",
          "prompt": "En eiendom skifter eier i 1920 og funksjon i 1935. Hvilket vendepunkt bør velges?",
          "correct": "Det som er relevant for den konkrete problemstillingen, med begge endringene korrekt dokumentert.",
          "distractors": [
            "Alltid den tidligste datoen.",
            "Alltid den siste datoen.",
            "Den datoen som gir den mest dramatiske fortellingen."
          ],
          "explanation": "Ulike historiske spørsmål kan gi ulike holdbare periodiseringer."
        },
        {
          "id": "fordypning-A41-3",
          "prompt": "Hvordan bør en moderne historiker bruke Gibbons begrep om forfall?",
          "correct": "Som en historisk fortolkning som må vurderes mot problemstilling og nyere forskning.",
          "distractors": [
            "Som et verdinøytralt faktum i alle sammenhenger.",
            "Som bevis for at samme prosess gjelder alle imperier.",
            "Som grunn til å utelate hendelser som viser kontinuitet."
          ],
          "explanation": "Historikerens vurderingskategorier må prøves, ikke bare arves."
        },
        {
          "id": "fordypning-A41-4",
          "prompt": "En eiendom har både produksjon og boliger i samme periode. Hvordan kan perioden framstilles?",
          "correct": "Bruk overlappende utviklingslinjer dersom begge funksjonene er relevante for spørsmålet.",
          "distractors": [
            "Tving bruken inn i gjensidig utelukkende faser.",
            "Dater den ene funksjonen til den andres sluttdato.",
            "Gi begge funksjoner samme årsak uten dokumentasjon."
          ],
          "explanation": "Periodisering er analytisk struktur, ikke et krav om at historisk praksis er ensartet."
        }
      ]
    },
    "criteria": [
      "Begrunn problemstilling og vendepunkter",
      "vis alternativ periodisering",
      "unngå udokumenterte vurderingsord"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A42": {
    "id": "A42",
    "method": "Fakta–komposisjonsprøven",
    "exercise": "Skriv om en konstruert stedshistorie med fem dokumenterte hendelser og tre irrelevante opplysninger. Vis først en kildelogg, deretter en sammenhengende tekst med en begrunnet avgrensning.",
    "source": "fordypning/pulje-08.md",
    "test": {
      "id": "fordypning-A42",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A42-1",
          "prompt": "Hvordan kan historikeren forbedre en usammenhengende, men faktuelt korrekt artikkel?",
          "correct": "Ordne relevante hendelser og aktører etter problemstillingen uten å endre faktagrunnlaget.",
          "distractors": [
            "Dikt opp overganger som forklarer årsaker.",
            "Fjern alle moteksempler til hovedfortellingen.",
            "La kildelisten erstatte komposisjonen."
          ],
          "explanation": "Dokumentasjon og komposisjon kan forenes."
        },
        {
          "id": "fordypning-A42-2",
          "prompt": "Hvorfor introduserer Ranke aktører når de får en aktiv rolle?",
          "correct": "Det holder fremstillingen orientert mot utviklingen som undersøkes.",
          "distractors": [
            "Det viser at aktørene ikke eksisterte tidligere.",
            "Det fjerner behovet for historisk kontekst.",
            "Det sikrer at alle aktører får identisk omtale."
          ],
          "explanation": "Relevans kan styre tidspunktet for introduksjon."
        },
        {
          "id": "fordypning-A42-3",
          "prompt": "Et dokumentert forhold svekker tekstens elegante hovedlinje. Hva bør forfatteren gjøre?",
          "correct": "Beholde forholdet dersom det er relevant, og revidere komposisjonen eller forklaringen.",
          "distractors": [
            "Utelate forholdet fordi sammenheng går foran belegg.",
            "Endre dokumentets ordlyd.",
            "Plassere forholdet i en fiktiv scene."
          ],
          "explanation": "Faktatrohet setter grenser for litterær frihet."
        },
        {
          "id": "fordypning-A42-4",
          "prompt": "En opplysning om naboeieren viser seg å dokumentere at verkstedet utvidet til nabotomten. Hva endres?",
          "correct": "Opplysningen blir relevant for bygningshistorien og bør kontrolleres og innarbeides.",
          "distractors": [
            "Den skal utelates fordi den først ble klassifisert som sidespor.",
            "Alle andre familieopplysninger må også inn i artikkelen.",
            "Naboeierskapet forklarer automatisk alle senere bruksendringer."
          ],
          "explanation": "Et faglig kildeutvalg må kunne revideres når relevansen endres."
        }
      ]
    },
    "criteria": [
      "Før sporbar logg over relevante fakta",
      "begrunn utelatelser",
      "bygg sammenheng uten nye påstander"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A43": {
    "id": "A43",
    "method": "Sammenhengsprøven",
    "exercise": "En fiktiv skolehistorie har åtte sikre hendelser. Grupper dem etter undervisning, bygning og elevkapasitet. Skriv en sammenhengende artikkel og marker særskilt hvilke mulige årsaker som ikke kan fastslås.",
    "source": "fordypning/pulje-08.md",
    "test": {
      "id": "fordypning-A43",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A43-1",
          "prompt": "Hva er forskjellen mellom en faktaliste og historisk forståelse i studien?",
          "correct": "Forståelse krever at relevante forbindelser mellom opplysningene blir lesbare og begrunnede.",
          "distractors": [
            "En faktaliste er alltid uriktig.",
            "Historisk forståelse krever en sikker årsaksforklaring til alle hendelser.",
            "En sammenhengende tekst trenger ikke kontrollerte fakta."
          ],
          "explanation": "Sammenheng må bygges på belegg, ikke bare mengde informasjon."
        },
        {
          "id": "fordypning-A43-2",
          "prompt": "To dokumenterte hendelser har en klar tidsrekkefølge, men usikker årsaksforbindelse. Hva er redelig?",
          "correct": "Beskriv rekkefølgen og relevant kontekst uten å påstå en ubekreftet årsak.",
          "distractors": [
            "Presenter rekkefølgen som bevis for årsak.",
            "Utelat begge hendelsene.",
            "Fyll hullet med en generell samfunnsteori."
          ],
          "explanation": "Kronologisk og kausal forbindelse har ulike dokumentasjonskrav."
        },
        {
          "id": "fordypning-A43-3",
          "prompt": "En artikkel inneholder femten riktige, men irrelevante årstall. Hva bør prøves først?",
          "correct": "Hvilke opplysninger som bidrar til å besvare artikkelens historiske spørsmål.",
          "distractors": [
            "Om alle årstall kan plasseres i ingressen.",
            "Om flere årstall kan gjøre teksten mer historiefaglig.",
            "Om årsaksforklaringer kan konstrueres mellom dem."
          ],
          "explanation": "Informasjonsverdi avhenger av relevans og sammenheng."
        },
        {
          "id": "fordypning-A43-4",
          "prompt": "En ny fløy åpner samtidig som elevtallet stiger. Hvilket tilleggsbelegg vil best undersøke sammenhengen?",
          "correct": "Plan- og kapasitetsdokumenter som viser hvordan fløyen var knyttet til elevbehovet og faktisk bruk.",
          "distractors": [
            "En liste over andre skoler med samme byggeår.",
            "En arkitektonisk beskrivelse som ikke omtaler bruk.",
            "En generell påstand om at større bygninger alltid gir flere elever."
          ],
          "explanation": "Kausale forbindelser krever belegg som knytter de konkrete forholdene sammen."
        }
      ]
    },
    "criteria": [
      "Skill elevtall fra kapasitet",
      "organiser institusjonelle og fysiske endringer",
      "kontroller eventuelle årsaksledd"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A44": {
    "id": "A44",
    "method": "Tre tidsnivåer",
    "exercise": "Analyser en konstruert havn: en ny kai åpnes, varetrafikken endres gjennom flere tiår, og geografiske forhold setter langsiktige vilkår. Lag et tidskart, velg relevant kildebelegg og skriv en kort stedstekst.",
    "source": "fordypning/pulje-08.md",
    "test": {
      "id": "fordypning-A44",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A44-1",
          "prompt": "En kai åpnes på én dag, trafikken endres gjennom flere tiår, og fjorden har varige geografiske egenskaper. Hva illustrerer dette?",
          "correct": "Hendelse, konjunktur og langsiktig struktur som ulike tidsnivåer.",
          "distractors": [
            "Tre hendelser som nødvendigvis har samme varighet.",
            "En årsakskjede som er bevist bare ved kronologien.",
            "Tre forhold som må beskrives isolert uten sammenheng."
          ],
          "explanation": "Tidsnivåene hjelper historikeren å analysere forhold med ulik varighet."
        },
        {
          "id": "fordypning-A44-2",
          "prompt": "Et geografisk vilkår består i flere hundre år. Hva kan historikeren ikke uten videre slutte?",
          "correct": "At vilkåret alene forårsaket en bestemt senere hendelse.",
          "distractors": [
            "At vilkåret kan undersøkes som langsiktig struktur.",
            "At en historisk analyse kan bruke flere tidsskalaer.",
            "At varigheten kan undersøkes med kilder."
          ],
          "explanation": "Lang varighet er ikke i seg selv årsaksbevis."
        },
        {
          "id": "fordypning-A44-3",
          "prompt": "Hvorfor bør en kort stedstekst velge mellom tidsnivåene?",
          "correct": "For å gi akkurat den konteksten som forklarer stedets dokumenterte utvikling.",
          "distractors": [
            "For å gi alle tidsskalaer nøyaktig like mange ord.",
            "For å erstatte konkrete hendelser med abstrakte strukturer.",
            "For å gjøre alle historiske endringer til samme prosess."
          ],
          "explanation": "Skala og detaljvalg må tjene problemstillingen."
        },
        {
          "id": "fordypning-A44-4",
          "prompt": "En langvarig geografisk fordel består, men varetrafikken endres brått. Hva bør analyseres?",
          "correct": "Om kortvarige hendelser eller mellomlange endringer virker under de samme geografiske vilkårene.",
          "distractors": [
            "At geografien nødvendigvis sluttet å eksistere.",
            "At langsiktige strukturer alene forklarer tidspunktet.",
            "At brå endringer aldri kan ha forbindelse til langsomme forhold."
          ],
          "explanation": "Tidsskalaer kan samvirke, men forbindelsene må undersøkes."
        }
      ]
    },
    "criteria": [
      "Skill tre relevante tidsskalaer",
      "angi egnet kildegrunnlag for hver",
      "unngå strukturell determinisme"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A45": {
    "id": "A45",
    "method": "Utvalgsprøven",
    "exercise": "En fiktiv skolehistorie skal først handle om økende elevtall. Et nytt dokument viser at en ombygging hovedsakelig gjaldt ventilasjon. Lag to disposisjoner og forklar hvordan den nye opplysningen endrer den første.",
    "source": "fordypning/pulje-09.md",
    "test": {
      "id": "fordypning-A45",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A45-1",
          "prompt": "En ny kilde svekker den opprinnelige forklaringen på en ombygging. Hva følger av utvalgsprøven?",
          "correct": "Revider fortolkningen og undersøk hvilke andre relevante opplysninger som må inn i fremstillingen.",
          "distractors": [
            "Behold fortolkningen fordi den bestemte det første kildeutvalget.",
            "Utelat dokumentet dersom det ikke er den eldste kilden.",
            "Legg inn dokumentet som fotnote uten å vurdere virkningen på konklusjonen."
          ],
          "explanation": "Utvalg og fortolkning må kunne endres i møte med relevant dokumentasjon."
        },
        {
          "id": "fordypning-A45-2",
          "prompt": "Hva skiller et begrunnet kildeutvalg fra selektiv bekreftelse?",
          "correct": "Relevans for spørsmålet og vilje til å undersøke motbelegg.",
          "distractors": [
            "At bare kilder som støtter hovedlinjen velges.",
            "At alle tilgjengelige dokumenter må gjengis i fulltekst.",
            "At den første problemstillingen aldri endres."
          ],
          "explanation": "Et faglig utvalg er begrunnet og reviderbart."
        },
        {
          "id": "fordypning-A45-3",
          "prompt": "Hva kan en historiker konkludere om to ulike fremstillinger av samme dokumenterte hendelse?",
          "correct": "De kan ha ulike spørsmål og utvalg; begge må prøves mot belegg.",
          "distractors": [
            "Begge er automatisk like godt dokumentert.",
            "Den nyeste fremstillingen er alltid riktig.",
            "Hendelsen må ha skjedd to ganger."
          ],
          "explanation": "Fortolkningens variasjon betyr ikke at faktakravet bortfaller."
        },
        {
          "id": "fordypning-A45-4",
          "prompt": "Et dokumentert moteksempel svekker ikke hovedpåstanden, men avgrenser hvor den gjelder. Hvordan brukes det?",
          "correct": "Innarbeid den relevante avgrensningen og begrunn hvorfor hovedpåstanden fortsatt holder.",
          "distractors": [
            "Utelat moteksemplet fordi hovedpåstanden ikke faller.",
            "Trekk hele hovedpåstanden tilbake uten nærmere kontroll.",
            "Presenter moteksemplet som om det bekrefter påstanden fullt ut."
          ],
          "explanation": "Reviderbart utvalg omfatter også presise begrensninger av en ellers holdbar konklusjon."
        }
      ]
    },
    "criteria": [
      "Registrer opprinnelig problemstilling",
      "prøv nytt belegg mot vinklingen",
      "behold relevante fakta ved revisjon"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A46": {
    "id": "A46",
    "method": "Indisieprøven",
    "exercise": "Et fotografi viser et butikkskilt som avviker fra en lokalhistorisk fremstilling. Undersøk i en fiktiv kontrollplan fotoets datering, adressen, virksomhetens navn og alternative forklaringer. Skriv deretter kun det belegget tillater.",
    "source": "fordypning/pulje-09.md",
    "test": {
      "id": "fordypning-A46",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A46-1",
          "prompt": "Et gammelt fotografi viser en annen virksomhet enn lokalhistorien oppgir. Hva er første faglige slutning?",
          "correct": "Avviket gir et konkret spørsmål som må undersøkes gjennom datering, identitet og annet belegg.",
          "distractors": [
            "Lokalhistorien er dermed feil på alle punkter.",
            "Fotografiet fastslår hele virksomhetens levetid.",
            "Skiltet beviser eierskap uten andre kilder."
          ],
          "explanation": "Indisiet gir en undersøkbar hypotese, ikke automatisk full dokumentasjon."
        },
        {
          "id": "fordypning-A46-2",
          "prompt": "Hva er forskjellen mellom abduktiv slutning og etablert faktum?",
          "correct": "En abduktiv slutning foreslår en forklaring som må prøves mot belegg og alternativer.",
          "distractors": [
            "Abduksjon gir nødvendigvis en sikker konklusjon.",
            "Et faktum er enhver plausibel forklaring.",
            "En abduktiv slutning må alltid utelukkes i forskning."
          ],
          "explanation": "Hypotesedannelse er et ledd i undersøkelsen."
        },
        {
          "id": "fordypning-A46-3",
          "prompt": "Hvordan bør resultatet brukes på et History Go-stedskort?",
          "correct": "Formidle det dokumenterte forholdet direkte og behold kontrollgrunnlaget separat.",
          "distractors": [
            "Gjenta hele forskningsprosessen i ingressen.",
            "Gjør den foreløpige hypotesen til en sikker byggeårspåstand.",
            "Erstatt dokumentasjonen med en fortellende rekonstruksjon."
          ],
          "explanation": "Presis prosa og etterprøvbart arbeidsgrunnlag har ulike funksjoner."
        },
        {
          "id": "fordypning-A46-4",
          "prompt": "Fotoets adresse blir bekreftet, men datoen er ukjent. Hva er den mest presise statusen?",
          "correct": "Stedstilknytningen er bekreftet; tidsmessig konflikt med lokalboka er fortsatt uavklart.",
          "distractors": [
            "Lokalboka er tilbakevist for hele 1930-årene.",
            "Fotoet må være tatt i det første året virksomheten eksisterte.",
            "Dateringen er ikke lenger relevant når adressen er kjent."
          ],
          "explanation": "Delvis verifikasjon løser bare den delen av hypotesen som er undersøkt."
        }
      ]
    },
    "criteria": [
      "Dokumenter indisiets identitet og proveniens",
      "prøv minst to alternative forklaringer",
      "avgrens hva som kan publiseres"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A47": {
    "id": "A47",
    "method": "Rekonstruksjonsprøven",
    "exercise": "Et konstruert rettsdokument viser at en kvinne overtok en eiendom, men angir ikke hennes motiv. Lag en kontekstoversikt og to mulige forklaringer; skriv en kort biografisk tekst uten udokumenterte tanker.",
    "source": "fordypning/pulje-09.md",
    "test": {
      "id": "fordypning-A47",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A47-1",
          "prompt": "Et rettsdokument bekrefter en eiendomsoverføring, men ikke motivet. Hva kan stå som sikkert?",
          "correct": "At overføringen fant sted med de dokumenterte vilkårene.",
          "distractors": [
            "At motivet var økonomisk ambisjon.",
            "At samtidens vanligste motiv må ha vært personens motiv.",
            "At alle mulige motiver er like sannsynlige."
          ],
          "explanation": "Kontekst kan avgrense muligheter, men erstatter ikke direkte belegg."
        },
        {
          "id": "fordypning-A47-2",
          "prompt": "Hvorfor er en liten historisk sak faglig interessant?",
          "correct": "Den kan belyse institusjoner og handlingsvilkår dersom forbindelsen dokumenteres.",
          "distractors": [
            "Den er alltid representativ for hele samfunnet.",
            "Den gir sikker tilgang til alle involvertes tanker.",
            "Den trenger mindre kildekritikk enn større undersøkelser."
          ],
          "explanation": "Mikrohistorisk skala fjerner ikke dokumentasjonskrav."
        },
        {
          "id": "fordypning-A47-3",
          "prompt": "Hva er statusen til A47?",
          "correct": "En sekundærkildebasert introduksjon til Davis' arbeidsmåte.",
          "distractors": [
            "En fullstendig arkivstudie av Martin Guerre-saken.",
            "En nærlesning av alle kapitler i boken.",
            "En kontrollert rekonstruksjon av alle aktørenes tanker."
          ],
          "explanation": "Studiets kildeomfang må angis nøyaktig."
        },
        {
          "id": "fordypning-A47-4",
          "prompt": "En senere slektning forteller hva kvinnen angivelig ønsket. Hva må vurderes?",
          "correct": "Kildens tidsavstand, tilgang til kunnskapen og eventuelt uavhengig belegg for motivutsagnet.",
          "distractors": [
            "At slektskap gjør utsagnet til sikker førstehåndskunnskap.",
            "At en senere beretning alltid er uten verdi.",
            "At motivet kan gjengis som hennes egne ord uten kilde."
          ],
          "explanation": "Erindring og motivtilskrivning må vurderes etter faktisk kunnskapsgrunnlag."
        }
      ]
    },
    "criteria": [
      "Skill direkte dokumentasjon og kontekst",
      "formuler alternative hypoteser",
      "unngå udokumentert indre liv"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A48": {
    "id": "A48",
    "method": "Fortellingsrammeprøven",
    "exercise": "Disponer en fiktiv fabrikkhistorie først som nedleggelse, deretter som bruksendring. Behold samme faktagrunnlag og vis hvordan tittel, avsnittsvalg og slutt påvirker forståelsen. Skriv til slutt en presis stedstekst.",
    "source": "fordypning/pulje-09.md",
    "test": {
      "id": "fordypning-A48",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A48-1",
          "prompt": "To artikler beskriver samme fabrikknedleggelse som henholdsvis sammenbrudd og omstilling. Hva bør sammenlignes?",
          "correct": "Hvilke hendelser, verdiladede formuleringer og forbindelser hver ramme fremhever.",
          "distractors": [
            "Bare hvilken tittel som er kortest.",
            "Om begge kan få identisk antall avsnitt.",
            "Om den dramatiske versjonen kan få nye oppdiktede hendelser."
          ],
          "explanation": "Fortellingsrammen påvirker forståelsen, men må prøves mot fakta."
        },
        {
          "id": "fordypning-A48-2",
          "prompt": "En komposisjon antyder at nedleggelsen var uunngåelig, uten belegg. Hva er riktig revisjon?",
          "correct": "Fjern nødvendighetsantydningen og behold den dokumenterte utviklingen.",
          "distractors": [
            "Behold antydningen fordi historisk fortelling trenger et entydig utfall.",
            "Gjør antydningen til en sterkere påstand i ingressen.",
            "Fjern alle historiske hendelser for å unngå fortolkning."
          ],
          "explanation": "Narrativ sammenheng gir ikke i seg selv historisk nødvendighet."
        },
        {
          "id": "fordypning-A48-3",
          "prompt": "Hva er akademiets anvendelse av emplotment?",
          "correct": "En kritisk prøve av organisering og implisitte forbindelser, ikke tillatelse til å endre fakta.",
          "distractors": [
            "En regel om at alle historiske tekster er fri fiksjon.",
            "En erstatning for kildekritikk.",
            "En metode for å velge den mest dramatiske kilden."
          ],
          "explanation": "Litterær form og dokumentasjonskrav må holdes sammen."
        },
        {
          "id": "fordypning-A48-4",
          "prompt": "En tittel beskriver en dokumentert nedleggelse som uunngåelig. Hvilken kontroll er nødvendig?",
          "correct": "Om kildene underbygger nødvendighet, eller om tittelen bør begrenses til det faktiske utfallet.",
          "distractors": [
            "Om ordet uunngåelig gir tilstrekkelig dramatikk.",
            "Om alle kilder omtaler fabrikken med samme navn.",
            "Om den alternative tittelen er mer positiv."
          ],
          "explanation": "Fortellingsrammen må ikke antyde nødvendighet uten belegg."
        }
      ]
    },
    "criteria": [
      "Sammenlign to fortellingsrammer",
      "identifiser verdiladede og kausale antydninger",
      "behold identiske dokumenterte hendelser"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A49": {
    "id": "A49",
    "method": "Treleddskartet",
    "exercise": "Skriv to korte versjoner av en fiktiv museumsbygning: én kronologisk og én som åpner med dagens bruk og går tilbake i tid. Kontroller orientering og hvilke kausale slutninger teksten inviterer til.",
    "source": "fordypning/pulje-09.md",
    "test": {
      "id": "fordypning-A49",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A49-1",
          "prompt": "Hva svarer de tre leddene i treleddskartet til?",
          "correct": "Handlingsverden, narrativ organisering og leserens forståelse.",
          "distractors": [
            "Tre identiske kronologiske perioder.",
            "Kildeopphav, oversettelse og filformat alene.",
            "Tre nivåer av sikkerhet som alltid må være like."
          ],
          "explanation": "Ricoeurs tredeling brukes her som kompositorisk arbeidsverktøy."
        },
        {
          "id": "fordypning-A49-2",
          "prompt": "En stedstekst begynner med dagens museum og går tilbake til byggeperioden. Hva må kontrolleres?",
          "correct": "At leseren forstår tidsskiftet og at dokumenterte hendelser ikke får falsk rekkefølge.",
          "distractors": [
            "At alle avsnitt har samme lengde.",
            "At byggeperioden fremstilles som om den kommer etter dagens bruk.",
            "At tilbakeblikket gir sikker tilgang til byggherrens tanker."
          ],
          "explanation": "Fremstillingsrekkefølge kan avvike fra hendelsesrekkefølge uten å fordreie den."
        },
        {
          "id": "fordypning-A49-3",
          "prompt": "En narrativ overgang gjør det lett å tro at én hendelse forårsaket en annen. Hva kreves?",
          "correct": "Kontroller om årsaksforbindelsen faktisk er belagt, og revider overgangen ved behov.",
          "distractors": [
            "Behold forbindelsen fordi den gjør fortellingen sammenhengende.",
            "Gjør overgangen mer dramatisk.",
            "Utelat alle datoer for å unngå spørsmålet."
          ],
          "explanation": "Narrativ forståelighet erstatter ikke årsaksbelegg."
        },
        {
          "id": "fordypning-A49-4",
          "prompt": "En historietekst åpner med en konsekvens før den beskriver tidligere hendelser. Hva er viktigst?",
          "correct": "Gi tidsorientering og kontroller at den senere hendelsen ikke blir en ubegrunnet forklaring på den tidligere.",
          "distractors": [
            "Krev at alle tekster alltid begynner med eldste årstall.",
            "Skjul dateringer for å unngå at leseren oppdager rekkefølgen.",
            "Presenter fortellingsrekkefølgen som hendelsenes faktiske rekkefølge."
          ],
          "explanation": "Fremstillingsrekkefølge kan avvike fra hendelsestid, men ikke fordreie den."
        }
      ]
    },
    "criteria": [
      "Kartlegg handlingsverden og kronologi",
      "gjør tidsskifter tydelige",
      "prøv leserens mulige slutninger"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A50": {
    "id": "A50",
    "method": "Slutningsprøven",
    "exercise": "Et fiktivt kommunestyre får opplyst at et bibliotek har få besøk på mandager. Skriv et argument for endret åpningstid, deretter et motargument om andre ukedager og brukernes behov. Revider påstanden uten å endre tallgrunnlaget.",
    "source": "fordypning/pulje-10.md",
    "test": {
      "id": "fordypning-A50",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A50-1",
          "prompt": "En kommune har lavt besøkstall én ukedag. En debattant slutter at biblioteket bør stenges permanent. Hvilket ledd må særlig undersøkes?",
          "correct": "Forbindelsen mellom det avgrensede besøkstallet og den generelle nedleggelsespåstanden.",
          "distractors": [
            "Bare om besøksstatistikken er skrevet med hele tall.",
            "Bare om nedleggelsesforslaget er språklig tydelig.",
            "Om konklusjonen kan gjøres sterkere ved å gjenta tallet."
          ],
          "explanation": "Selv korrekt belegg kan være utilstrekkelig for en vid konklusjon."
        },
        {
          "id": "fordypning-A50-2",
          "prompt": "En innvending viser at et avgjørende premiss er uriktig. Hva er mest presis respons?",
          "correct": "Undersøk premisset og revider eller trekk konklusjonen dersom grunnlaget faller bort.",
          "distractors": [
            "Gjenta konklusjonen med et mer overbevisende eksempel.",
            "Bytt til et annet tema uten å behandle innvendingen.",
            "Gjør innvendingen til et spørsmål om motpartens personlighet."
          ],
          "explanation": "Gjendrivelse må rette seg mot argumentets faktiske struktur."
        },
        {
          "id": "fordypning-A50-3",
          "prompt": "Hvorfor er et allment akseptert premiss ikke nødvendigvis tilstrekkelig i moderne faktaprosa?",
          "correct": "Aksept og faktisk dokumentasjon er forskjellige forhold.",
          "distractors": [
            "Premisser som mange godtar må alltid være uriktige.",
            "Et argument trenger bare et publikum, ikke et belegg.",
            "Premisser blir sanne når taleren er erfaren."
          ],
          "explanation": "Historiske retoriske metoder må kombineres med moderne dokumentasjonskrav."
        },
        {
          "id": "fordypning-A50-4",
          "prompt": "Mandag har færre besøk enn lørdag, men holder åpent i langt færre timer. Hva må undersøkes?",
          "correct": "Besøk per åpningstime og relevant behovskontekst før en bred konklusjon om bruken trekkes.",
          "distractors": [
            "Bare besøk per ukedag uavhengig av åpningstid.",
            "Om lørdagen har et mer positivt navn.",
            "Om det minste tallet kan utelates fra artikkelen."
          ],
          "explanation": "Ulik eksponering kan endre hva sammenligningen viser."
        }
      ]
    },
    "criteria": [
      "Skill premiss og konklusjon",
      "identifiser et relevant motargument",
      "avgrens slutningen etter belegget"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A51": {
    "id": "A51",
    "method": "Publikumsprøven",
    "exercise": "Skriv et forslag om utvidet åpningstid for et bibliotek til henholdsvis et økonomiutvalg og bibliotekets brukere. Behold samme dokumenterte forutsetninger, men tilpass struktur og relevante forklaringer. Vurder hva begge gruppene kan innvende.",
    "source": "fordypning/pulje-10.md",
    "test": {
      "id": "fordypning-A51",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A51-1",
          "prompt": "Hva er forskjellen mellom et partikulært og et universelt publikum i den undersøkte introduksjonen?",
          "correct": "Det første er en konkret mottakergruppe; det andre er en idealisert krets av vurderere.",
          "distractors": [
            "Det første er alltid lite, mens det andre alltid omfatter alle faktisk levende mennesker.",
            "Det første kan bare vurdere fakta, mens det andre bare vurderer følelser.",
            "Det andre er et statistisk representativt utvalg av det første."
          ],
          "explanation": "Det universelle publikum er en argumentasjonsteoretisk konstruksjon, ikke en spørreundersøkelse."
        },
        {
          "id": "fordypning-A51-2",
          "prompt": "To målgrupper trenger forskjellige forklaringer av samme budsjett. Hva bør være uendret?",
          "correct": "Dokumenterte tall og den faktiske kunnskapsstatusen.",
          "distractors": [
            "Alle formuleringer og disposisjonen ordrett.",
            "Hvilke forkunnskaper taleren antar at gruppene har.",
            "Alle eksempler uavhengig av relevans."
          ],
          "explanation": "Formen kan tilpasses uten at fakta endres."
        },
        {
          "id": "fordypning-A51-3",
          "prompt": "En påstand får stor tilslutning i en gruppe. Hva er fortsatt nødvendig før den presenteres som faktum?",
          "correct": "Uavhengig kontroll av belegget og slutningens rekkevidde.",
          "distractors": [
            "En tilsvarende positiv reaksjon i en større gruppe.",
            "At påstanden samsvarer med gruppens verdier.",
            "At motargumentene er mindre populære."
          ],
          "explanation": "Tilslutning er ikke det samme som sannhet."
        },
        {
          "id": "fordypning-A51-4",
          "prompt": "Et budsjettutvalg krever et økonomisk belegg, mens en brukergruppe er opptatt av åpningstid. Hva kan varieres?",
          "correct": "Rekkefølgen og forklaringen av relevante opplysninger, mens dokumenterte fakta og begrensninger beholdes.",
          "distractors": [
            "Kostnaden, slik at den virker rimelig for begge.",
            "Den dokumenterte måleperioden etter hva publikum foretrekker.",
            "Om en ukjent effekt presenteres som sikker."
          ],
          "explanation": "Publikumstilpasning må respektere felles faktagrunnlag."
        }
      ]
    },
    "criteria": [
      "Bevar kostnad og omfang",
      "begrunn mottakertilpasset disposisjon",
      "prøv relevante innvendinger"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A52": {
    "id": "A52",
    "method": "Hjemmelsprøven",
    "exercise": "En fiktiv avis sammenligner to skoler ved hjelp av gjennomsnittlig fravær. Kartlegg alle seks ledd. Undersøk om ulik elevsammensetning, registreringspraksis eller observasjonsperiode påvirker sammenligningen, og skriv en revidert analyse.",
    "source": "fordypning/pulje-10.md",
    "test": {
      "id": "fordypning-A52",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A52-1",
          "prompt": "En avis hevder at én skole fungerer bedre fordi den har lavere registrert fravær. Hva er en mulig hjemmel i argumentet?",
          "correct": "At sammenlignbare fraværstall under relevante like vilkår kan si noe om skolens funksjon.",
          "distractors": [
            "At avisen har mottatt to regneark.",
            "At den ene skolen har lavere registrert fravær.",
            "At journalisten ønsker en tydelig overskrift."
          ],
          "explanation": "Hjemmelen er regelen som knytter belegget til konklusjonen."
        },
        {
          "id": "fordypning-A52-2",
          "prompt": "Hva ville gi ryggdekning for denne hjemmelen?",
          "correct": "Relevant kunnskap om hva fraværsmålet faktisk måler og når det er sammenlignbart.",
          "distractors": [
            "Et nytt tall fra samme regneark uten forklaring av målet.",
            "En tydeligere konklusjon om hvilken skole som er best.",
            "En meningsmåling om hvilken overskrift leserne foretrekker."
          ],
          "explanation": "Ryggdekningen støtter inferensregelen, ikke bare konklusjonen."
        },
        {
          "id": "fordypning-A52-3",
          "prompt": "Skolene bruker forskjellige registreringsregler. Hvordan påvirker det argumentet?",
          "correct": "Det gir en konkret innvending mot sammenlignbarheten som kan kreve ny dokumentasjon og en snevrere konklusjon.",
          "distractors": [
            "Det gir bare grunn til å legge til ordet muligens.",
            "Det påvirker ikke argumentet så lenge tallene er korrekt avskrevet.",
            "Det gjør automatisk den motsatte konklusjonen sann."
          ],
          "explanation": "En unntaksbetingelse kan undergrave forbindelsen fra data til påstand."
        },
        {
          "id": "fordypning-A52-4",
          "prompt": "En relevant hjemmel er godt begrunnet, men sammenligningsdataene er fra ulike perioder. Hvilket ledd må korrigeres?",
          "correct": "Belegget og dets sammenlignbarhet, før hjemmelen kan anvendes på konklusjonen.",
          "distractors": [
            "Bare styrkemarkøren, slik at påstanden høres forsiktig ut.",
            "Hjemmelens definisjon, slik at alle perioder automatisk blir like.",
            "Konklusjonens ordvalg uten å undersøke tallene."
          ],
          "explanation": "Et sterkt inferensprinsipp kan ikke gjøre uriktige eller usammenlignbare data til godt belegg."
        }
      ]
    },
    "criteria": [
      "Kartlegg seks argumentledd",
      "prøv hjemmel og unntak",
      "avgrens konklusjonen til dokumentasjonen"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A53": {
    "id": "A53",
    "method": "Identifikasjonskartet",
    "exercise": "Analyser to konstruerte tekster om et nytt nærmiljøtilbud. Den ene bruker et omfattende vi, den andre beskriver bestemte brukergrupper. Revider den første slik at felles interesser og dokumenterte forskjeller fremkommer.",
    "source": "fordypning/pulje-10.md",
    "test": {
      "id": "fordypning-A53",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A53-1",
          "prompt": "En tekst sier «Vi har alle samme interesse», men grupper berøres ulikt av tiltaket. Hva undersøker identifikasjonskartet?",
          "correct": "Hvem vi omfatter, hvilke interesser som faktisk er felles, og hvilke forskjeller uttrykket dekker over.",
          "distractors": [
            "Om ordet vi er grammatisk korrekt.",
            "Om fellesskapspåstanden blir sann dersom den gjentas.",
            "Om alle gruppeforskjeller bør utelates fra teksten."
          ],
          "explanation": "Identifikasjon kan bygge fellesskap uten å oppheve reelle forskjeller."
        },
        {
          "id": "fordypning-A53-2",
          "prompt": "En felles erfaring brukes som begrunnelse for en bestemt løsning. Hva må vurderes separat?",
          "correct": "Om erfaringen faktisk støtter den foreslåtte løsningen.",
          "distractors": [
            "Om alle som deler erfaringen har samme identitet.",
            "Om teksten bruker samme antall adjektiver som en mottekst.",
            "Om løsningen nevnes før erfaringen."
          ],
          "explanation": "Opplevd tilhørighet er ikke alene tilstrekkelig argumentbelegg."
        },
        {
          "id": "fordypning-A53-3",
          "prompt": "Hvilket formål har metoden i en redaksjonell tekst?",
          "correct": "Å synliggjøre hvordan tilhørighet og forskjell virker i argumentasjonen.",
          "distractors": [
            "Å konstruere sterkest mulig gruppetilhørighet uansett fakta.",
            "Å tilskrive lesere skjulte motiver uten undersøkelse.",
            "Å gjøre alle kollektive uttrykk illegitime."
          ],
          "explanation": "Kritisk retorisk analyse prøver språkets funksjon og begrensninger."
        },
        {
          "id": "fordypning-A53-4",
          "prompt": "En brukerundersøkelse viser at 70 % av de spurte foretrekker kveld. Hva er en redelig bruk av vi?",
          "correct": "Oppgi resultatets faktiske utvalg og skill flertallets preferanse fra enighet blant alle brukere.",
          "distractors": [
            "Skriv at vi alle foretrekker kveld fordi flertallet er stort.",
            "Utelat minoritetens preferanse som irrelevant per definisjon.",
            "Bruk vi om hele kommunen uten å angi hvem som ble spurt."
          ],
          "explanation": "Retorisk fellesskap må ikke utvide den empiriske påstandens rekkevidde."
        }
      ]
    },
    "criteria": [
      "Identifiser hvem pronomenet omfatter",
      "skill felles mål fra ulike interesser",
      "kontroller faktisk tilslutning"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A54": {
    "id": "A54",
    "method": "Begrepsskilleprøven",
    "exercise": "En fiktiv tjeneste omtales som effektiv fordi behandlingstiden faller. En kritiker skiller mellom rask og faglig forsvarlig behandling. Utform to presise definisjoner, foreslå dokumentasjon for begge og vurder om kategoriene belyser saken eller skjuler den.",
    "source": "fordypning/pulje-10.md",
    "test": {
      "id": "fordypning-A54",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A54-1",
          "prompt": "En debattant skiller mellom formell og reell tilgjengelighet. Hva bør analyseres først?",
          "correct": "Kriteriene som skiller kategoriene, og hvilken betydning delingen har for konklusjonen.",
          "distractors": [
            "Hvilket uttrykk som har flest stavelser.",
            "Om ordet reell kan erstattes med bedre.",
            "Om kategorien som får høyest status alltid er korrekt."
          ],
          "explanation": "Dissosiasjon endrer begrepets struktur og kan gi delene ulik verdi."
        },
        {
          "id": "fordypning-A54-2",
          "prompt": "En tjeneste kalles effektiv, men begrepet omdefineres hver gang et moteksempel fremkommer. Hva er den faglige risikoen?",
          "correct": "Begrepsdelingen kan gjøre påstanden immun mot kritikk i stedet for å avklare den.",
          "distractors": [
            "At begrepet nødvendigvis blir mer presist for hvert moteksempel.",
            "At alle normative kriterier blir overflødige.",
            "At opprinnelige tall dermed automatisk er feil."
          ],
          "explanation": "En holdbar definisjon må ha begrunnede og etterprøvbare kriterier."
        },
        {
          "id": "fordypning-A54-3",
          "prompt": "Hvilken kildeangivelse er mest presis for denne studien?",
          "correct": "En sekundærbasert innføring i Perelman og Olbrechts-Tytecas felles argumentasjonsteori.",
          "distractors": [
            "En fullstendig selvstendig analyse av originalavhandlingen.",
            "En teori utviklet utelukkende av Perelman.",
            "En empirisk måling av effekten av alle begrepsdelinger."
          ],
          "explanation": "Både medforfatterskap og studiets kildeomfang må bevares."
        },
        {
          "id": "fordypning-A54-4",
          "prompt": "En kritiker kaller all rask behandling uforsvarlig, selv når feilraten er lav og kontrollert. Hva bør prøves?",
          "correct": "Om definisjonen av forsvarlighet er begrunnet uavhengig av hastigheten og tåler moteksemplet.",
          "distractors": [
            "Om begrepet uforsvarlig kan gis høyere retorisk status.",
            "Om den lave feilraten bør utelates fordi den svekker kritikken.",
            "Om rask behandling kan defineres bort fra all statistikk."
          ],
          "explanation": "Begrepsskiller må belyse virkelige forskjeller, ikke immunisere en vurdering mot belegg."
        }
      ]
    },
    "criteria": [
      "Definer begge kategorier operasjonelt",
      "begrunn kriterier og verdihierarki",
      "prøv begrepsskillet mot moteksempler"
    ],
    "model": "fordypning/losningsverksted-37-54.md",
    "legacyRubric": true
  },
  "A55": {
    "id": "A55",
    "method": "Motposisjonsprøven",
    "exercise": "En konstruert kommentar forsvarer lengre bibliotekåpning. Budsjettet er begrenset, og en alternativ løsning gir flere tilbud på dagtid. Skriv et argument, et best mulig motargument og en revidert konklusjon.",
    "criteria": [
      "Fremstill motargumentet uten karikatur",
      "bruk samme faktagrunnlag i begge versjoner",
      "begrunn hvilke premisser som eventuelt endres."
    ],
    "source": "fordypning/pulje-11.md",
    "test": {
      "id": "fordypning-A55",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A55-1",
          "prompt": "En kommentar hevder at et tiltak er kostnadseffektivt. Kritikerens beste innvending gjelder at sammenligningsalternativet er feil. Hva bør skribenten gjøre?",
          "correct": "Prøve kostnadsargumentet mot det relevante alternativet før konklusjonen revideres.",
          "distractors": [
            "Beholde sammenligningen, men gi kritikeren plass i et eget sitat.",
            "Erstatte kostnadsargumentet med et argument om tiltakets popularitet.",
            "Be kritikeren dokumentere at tiltaket aldri kan virke."
          ],
          "explanation": "Innvendingen angriper sammenligningsgrunnlaget, ikke nødvendigvis tiltaket som helhet."
        },
        {
          "id": "fordypning-A55-2",
          "prompt": "Et godt belagt resultat bestrides av en påstand uten etterprøvbart grunnlag. Hva følger ikke av Mills argument om diskusjon?",
          "correct": "At redaksjonen må gi begge påstander samme evidensvekt.",
          "distractors": [
            "At påstandens begrunnelse bør kunne undersøkes.",
            "At kritikk kan gjøre premissene tydeligere.",
            "At en mottaker kan ha rett til å uttrykke en innvending."
          ],
          "explanation": "Retten til uenighet er noe annet enn faglig likestilling av belegg."
        },
        {
          "id": "fordypning-A55-3",
          "prompt": "Et motargument gjelder rettferdig fordeling, mens hovedargumentet gjelder pris. Hva bør analysen skille?",
          "correct": "Normative prioriteringer fra empiriske påstander om kostnader og virkninger.",
          "distractors": [
            "Hovedargumentets lengde fra motargumentets lengde.",
            "Talernes erfaring fra publikums oppmerksomhet.",
            "Om argumentene kan gjøres til samme numeriske mål uten begrunnelse."
          ],
          "explanation": "Verdier og faktapremisser krever ulike former for begrunnelse."
        },
        {
          "id": "fordypning-A55-4",
          "prompt": "En tekst beholder sin konklusjon etter å ha undersøkt en sterk innvending. Når er dette redelig?",
          "correct": "Når innvendingen er korrekt fremstilt og det er begrunnet hvorfor den ikke rokker ved konklusjonen.",
          "distractors": [
            "Når en kortere innvending er valgt fordi den er lettere å besvare.",
            "Når kritikken er sitert, men irrelevant for tekstens vurdering.",
            "Når forfatteren har gjentatt den første begrunnelsen uten å kontrollere den."
          ],
          "explanation": "Revisjon kan bestå i bedre begrunnelse, ikke nødvendigvis nytt standpunkt."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A56": {
    "id": "A56",
    "method": "Motbeleggsprøven",
    "exercise": "Et tenkt skrivekurs hevdes å øke korrekt faktagjengivelse. Lag en testbar hypotese, en plan for måling før og etter og et resultat som ville svekke påstanden. Skill kursvirkning fra andre endringer.",
    "criteria": [
      "Angi sammenligningsgrunnlag",
      "definer måleenhet før resultatet",
      "vurder alternative forklaringer og målefeil."
    ],
    "source": "fordypning/pulje-11.md",
    "test": {
      "id": "fordypning-A56",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A56-1",
          "prompt": "Hvilken hypotese er lettest å undersøke empirisk?",
          "correct": "Deltakerne får høyere score på en definert faktakontroll etter kurset enn en relevant sammenligningsgruppe.",
          "distractors": [
            "Kurset vil på en eller annen måte forbedre alle som gjennomfører det.",
            "Kurset har en virkning som kan opptre nå eller senere uten bestemt mål.",
            "Kursets verdi viser seg uansett hvilket resultat prøven gir."
          ],
          "explanation": "En testbar hypotese angir observerbare forventninger og mulige avvik."
        },
        {
          "id": "fordypning-A56-2",
          "prompt": "En måling avviker fra hypotesen, men måleinstrumentet kan være feilkalibrert. Hva bør gjøres?",
          "correct": "Kontroller instrumentet og forsøksbetingelsene før avvikets betydning fastslås.",
          "distractors": [
            "Forkast straks alle teorier forsøket bygger på.",
            "Behold teorien ved å omdefinere resultatet uten kontroll.",
            "Fjern målingen fordi den var uventet."
          ],
          "explanation": "Et avvik må vurderes sammen med testens forutsetninger."
        },
        {
          "id": "fordypning-A56-3",
          "prompt": "Et forsøk støtter hypotesen. Hvilken formulering er mest presis?",
          "correct": "Resultatet støtter hypotesen under de undersøkte betingelsene.",
          "distractors": [
            "Forsøket beviser at hypotesen gjelder i alle sammenhenger.",
            "Hypotesen har nå blitt en definisjon.",
            "Resultatet viser at alternative forklaringer er umulige."
          ],
          "explanation": "Empirisk støtte er ikke det samme som endelig universelt bevis."
        },
        {
          "id": "fordypning-A56-4",
          "prompt": "Et kriterium for suksess endres etter at dataene er sett. Hva er best?",
          "correct": "Oppgi at det nye kriteriet er utforskende, og prøv det på nye data.",
          "distractors": [
            "Presenter det som det opprinnelige kriteriet dersom det passer bedre.",
            "Slett det første kriteriet fra arbeidsloggen.",
            "Behold bare dataene som støtter den nye definisjonen."
          ],
          "explanation": "Et etterfølgende mønster kan gi en ny hypotese, men er ikke samme test."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A57": {
    "id": "A57",
    "method": "Gyldighetskartet",
    "exercise": "I en fiktiv debatt om adgang til et fritidstilbud: skill kapasitetsdata, fordelingsprinsipp og uttalt formål. Skriv tre spørsmål som undersøker hver påstandstype, og et revidert debattinnlegg.",
    "criteria": [
      "Skill fakta fra normer",
      "gi berørte posisjoner relevant plass",
      "begrunn valgte prioriteringer uten å gjøre tilslutning til faktabevis."
    ],
    "source": "fordypning/pulje-11.md",
    "test": {
      "id": "fordypning-A57",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A57-1",
          "prompt": "En rapport viser at en regel er vedtatt. En taler sier derfor at regelen er rettferdig. Hva mangler?",
          "correct": "En normativ begrunnelse for hvorfor den vedtatte regelen bør regnes som rettferdig.",
          "distractors": [
            "En ny bekreftelse på at vedtaket faktisk finnes.",
            "En lengre gjengivelse av regeltittelen.",
            "En undersøkelse av talerens stemmebruk."
          ],
          "explanation": "Vedtakets eksistens avgjør ikke det normative spørsmålet."
        },
        {
          "id": "fordypning-A57-2",
          "prompt": "Et møte ender med enighet fordi alle frykter å miste tilgang til et tilbud. Hva kan enigheten ikke alene dokumentere?",
          "correct": "At deltakerne fritt har godtatt argumentenes begrunnelse.",
          "distractors": [
            "At enighet faktisk ble uttrykt i møtet.",
            "At vilkårene for diskusjonen kan undersøkes.",
            "At møtet kan ha praktiske konsekvenser."
          ],
          "explanation": "Tilslutning under press må skilles fra begrunnet tilslutning."
        },
        {
          "id": "fordypning-A57-3",
          "prompt": "En aktør oppgir et formål med et tiltak. Statistikken viser ingen forventet virkning. Hvordan analyseres dette?",
          "correct": "Skill den uttalte hensikten fra den målte virkningen og vurder dem med relevant belegg.",
          "distractors": [
            "Regn manglende virkning som sikkert bevis på løgn.",
            "Behandle formålsutsagnet som dokumentasjon på virkningen.",
            "Gjør begge utsagn til normative vurderinger."
          ],
          "explanation": "Hensikt og effekt er ulike påstander."
        },
        {
          "id": "fordypning-A57-4",
          "prompt": "Hva er en redelig bruk av gyldighetskartet i en redaksjonell kommentar?",
          "correct": "Klargjør hva som er dokumentert, hvilket prinsipp som forsvares og hvorfor innvendinger har ulik betydning.",
          "distractors": [
            "Gi alle innlegg identisk vekt uansett belegg.",
            "Bruk enighet som eneste kriterium for korrekt faktagjengivelse.",
            "Gjør filosofens ideal til et ubetinget mål på alle politiske samtaler."
          ],
          "explanation": "Kartet er et analyseverktøy, ikke en erstatning for dokumentasjon."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A58": {
    "id": "A58",
    "method": "Skjemaprøven",
    "exercise": "En konstruert restaurantanmeldelse bruker en kokks uttalelse til å trekke en ernæringsfaglig konklusjon. Prøv ekspertargumentet, finn hva uttalelsen faktisk støtter, og skriv en presis erstatning.",
    "criteria": [
      "Kontroller kompetansens relevans",
      "gjengi utsagnet korrekt",
      "forklar hvilke kritiske spørsmål som endrer argumentets styrke."
    ],
    "source": "fordypning/pulje-11.md",
    "test": {
      "id": "fordypning-A58",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A58-1",
          "prompt": "En kjent kokk uttaler seg om en medisinsk virkning av et måltid. Hva er den sentrale første kontrollen?",
          "correct": "Om vedkommendes kompetanse faktisk omfatter den medisinske påstanden.",
          "distractors": [
            "Om kokken er kjent for mange gode restauranter.",
            "Om uttalelsen ble publisert i en stor avis.",
            "Om måltidet er populært i flere land."
          ],
          "explanation": "Ekspertise må være relevant for det konkrete spørsmålet."
        },
        {
          "id": "fordypning-A58-2",
          "prompt": "To byer har innført samme tiltak, men den andre har andre transportvilkår. Hvilket kritisk spørsmål passer analogien?",
          "correct": "Er likhetene og forskjellene relevante for den forventede virkningen?",
          "distractors": [
            "Har de to byene like mange bokstaver i navnet?",
            "Er tiltakets navn det samme i begge dokumentene?",
            "Var den første beslutningen politisk populær?"
          ],
          "explanation": "Analogier krever relevante sammenlignbare betingelser."
        },
        {
          "id": "fordypning-A58-3",
          "prompt": "En fagperson har relevant kompetanse og godt belegg, men andre kvalifiserte fagpersoner bestrider konklusjonen. Hva er best?",
          "correct": "Undersøk uenighetens grunnlag og gi utsagnet vekt i forhold til den samlede evidensen.",
          "distractors": [
            "Forkast ekspertens utsagn fordi enhver uenighet opphever ekspertise.",
            "Bruk den mest erfarne fagpersonens vurdering som endelig avgjørelse.",
            "Gi alle konklusjoner samme vekt uten å undersøke metodene."
          ],
          "explanation": "Kritiske spørsmål kan svekke eller styrke et presumptivt argument."
        },
        {
          "id": "fordypning-A58-4",
          "prompt": "Hva skiller skjemaprøven fra bare å merke et argument som en feilslutning?",
          "correct": "Den undersøker hvilke vilkår som gjør slutningen holdbar i den konkrete sammenhengen.",
          "distractors": [
            "Den erstatter premisskontroll med en lengre liste av etiketter.",
            "Den klassifiserer argumenter etter om man liker konklusjonen.",
            "Den avgjør alltid et argument ut fra ordlyden alene."
          ],
          "explanation": "Argumenttypen gir grunnlag for målrettet prøving."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A59": {
    "id": "A59",
    "method": "Diskusjonskartet",
    "exercise": "Lag en protokoll for en konstruert redaksjonell uenighet om en tittel. Den ene mener tittelen er faktuelt feil, den andre mener den er unyansert. Avklar påstandene og utform en begrunnet redigering.",
    "criteria": [
      "Identifiser uenighetens gjenstand",
      "fordel bevisbyrde saklig",
      "konkluder bare om det som er prøvd."
    ],
    "source": "fordypning/pulje-11.md",
    "test": {
      "id": "fordypning-A59",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A59-1",
          "prompt": "En part diskuterer om et tiltak virker, den andre om det er rettferdig. Hva bør avklares først?",
          "correct": "Om uenigheten gjelder to forskjellige påstander som må undersøkes særskilt.",
          "distractors": [
            "Hvilken part som har skrevet den lengste teksten.",
            "Hvilken påstand som kan få mest støtte i en avstemning.",
            "Om den ene kan pålegges å godta den andres problemstilling."
          ],
          "explanation": "Konfrontasjonsfasen identifiserer uenighetens faktiske gjenstand."
        },
        {
          "id": "fordypning-A59-2",
          "prompt": "En deltaker hevder at en virksomhet har endret praksis. Hva er et rimelig krav?",
          "correct": "Deltakeren må begrunne påstanden; en relevant innvending må deretter behandles.",
          "distractors": [
            "Motparten må først bevise at endring aldri har skjedd.",
            "Påstanden kan legges til grunn til en tredjepart protesterer.",
            "Bevisbyrden avgjøres av hvem som har høyest stilling."
          ],
          "explanation": "Den som fremmer en konkret påstand må kunne underbygge den."
        },
        {
          "id": "fordypning-A59-3",
          "prompt": "Etter diskusjon trekkes ett premiss tilbake, men partene er fortsatt uenige om konklusjonen. Hva bør protokollen si?",
          "correct": "Hvilket premiss som ble oppgitt, og hvilket spørsmål som fortsatt er uavklart.",
          "distractors": [
            "At diskusjonen er avsluttet med full enighet.",
            "At alle tidligere argumenter dermed er ugyldige.",
            "At ingen fremgang er mulig før begge velger samme konklusjon."
          ],
          "explanation": "Delvis avklaring kan være et faglig resultat."
        },
        {
          "id": "fordypning-A59-4",
          "prompt": "Hvilken beskrivelse av de fire fasene er mest presis?",
          "correct": "De er analytiske funksjoner som kan være implisitte eller opptre i ulik rekkefølge.",
          "distractors": [
            "De er fire obligatoriske tidsblokker i enhver faktisk samtale.",
            "De er fire stemmegivninger som avgjør sannheten.",
            "De er fire sjangre som ikke kan kombineres."
          ],
          "explanation": "Modellen vurderer funksjonen til diskusjonens ledd, ikke bare tidsrekkefølgen."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A60": {
    "id": "A60",
    "method": "Oppfatningsprøven",
    "exercise": "Et fiktivt lokalhistorisk nettsted oppgir en dato som gjentas av andre nettsteder. Kartlegg kildenes slektskap, den etablerte oppfatningen og et mulig uavhengig arkivfunn. Skriv et researchnotat og en leserrettet tekst.",
    "criteria": [
      "Identifiser oppfatningens faktiske grunnlag",
      "skill gjentakelse fra uavhengig belegg",
      "beskriv hva som vil endre konklusjonen."
    ],
    "source": "fordypning/pulje-12.md",
    "test": {
      "id": "fordypning-A60",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A60-1",
          "prompt": "Fire nettsteder gjentar samme lokalhistoriske påstand, alle med henvisning til én eldre bok. Hvilken undersøkelse gir mest ny kunnskap?",
          "correct": "Finn bokas opprinnelige grunnlag og søk en uavhengig kilde til påstanden.",
          "distractors": [
            "Tell nettstedene som fire uavhengige bekreftelser.",
            "Velg det mest besøkte nettstedet som fasit.",
            "Bruk antallet gjentakelser som mål på påstandens sannsynlighet."
          ],
          "explanation": "Kildeavhengighet gjør at gjentakelser ikke nødvendigvis gir nytt belegg."
        },
        {
          "id": "fordypning-A60-2",
          "prompt": "En faglig autoritet oppgir et tall, men dokumentet kan kontrolleres direkte. Hva er den mest relevante prøven?",
          "correct": "Sammenhold autoritetens utsagn med dokumentet og kontroller tallets definisjon.",
          "distractors": [
            "Godta tallet fordi fagpersonen har lang erfaring.",
            "Avvis tallet fordi autoritet alltid er en feilslutning.",
            "Velg en annen autoritet som virker mer overbevisende."
          ],
          "explanation": "Relevant ekspertise har verdi, men direkte dokumentasjon kan avklare påstanden."
        },
        {
          "id": "fordypning-A60-3",
          "prompt": "Hva skiller Peirces fastholdelsesmetode fra undersøkelse?",
          "correct": "Fastholdelse beskytter en etablert oppfatning mot utfordringer; undersøkelse lar relevante erfaringer påvirke den.",
          "distractors": [
            "Fastholdelse bruker alltid statistikk, undersøkelse bruker bare intuisjon.",
            "Undersøkelse krever at ingen foreløpig oppfatning kan formuleres.",
            "Fastholdelse er det samme som en uavhengig gjentakelse av et forsøk."
          ],
          "explanation": "Måten en oppfatning etableres på påvirker om den kan korrigeres."
        },
        {
          "id": "fordypning-A60-4",
          "prompt": "En redaktør har godt belegg for åpningen av en skole, men mangler nøyaktig ferdigstillelsesdato. Hva bør artikkelen gjøre?",
          "correct": "Fremstill åpningen direkte og la ferdigstillelsen være et eget avgrenset researchspørsmål.",
          "distractors": [
            "Gjør begge dateringer usikre fordi én dato mangler.",
            "Bruk åpningsdatoen som ferdigstillelsesdato uten merking.",
            "Utelat åpningen til alle bygningsfaser er kjent."
          ],
          "explanation": "Undersøkelsesbehov skal knyttes til den konkrete uavklarte påstanden."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A61": {
    "id": "A61",
    "method": "Undersøkelsessyklusen",
    "exercise": "Et tenkt nettsted får færre brukere som fullfører en quiz. Lag en undersøkelsesplan som skiller teknisk avbrudd, vanskeligere spørsmål og endret brukergruppe. Definer hvilken observasjon som kan skille forklaringene.",
    "criteria": [
      "Avgrens problemet med et målbart utfall",
      "angi konkurrerende forklaringer",
      "knytt testene til forklaringenes forventede følger."
    ],
    "source": "fordypning/pulje-12.md",
    "test": {
      "id": "fordypning-A61",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A61-1",
          "prompt": "Fullføringsgraden i et kurs faller. Hvilket første steg følger best av Deweys analyse?",
          "correct": "Avgrens når, for hvem og på hvilket trinn fullføringen falt.",
          "distractors": [
            "Velg straks en redesign som gjør kurset kortere.",
            "Konkluder med at alle spørsmål er for vanskelige.",
            "Gjenta tidligere test uten å undersøke hva som har endret seg."
          ],
          "explanation": "Problemdefinisjon må komme før valg av målrettet undersøkelse."
        },
        {
          "id": "fordypning-A61-2",
          "prompt": "En hypotese sier at en feil rammer bare én nettleser. Hvilken test er mest relevant?",
          "correct": "Sammenlign samme aktivitet under kontrollerte betingelser i den aktuelle og andre nettlesere.",
          "distractors": [
            "Mål antall artikler publisert denne måneden.",
            "Spør utvikleren om vedkommende liker nettleseren.",
            "Bytt alle spørsmål og mål samlet trafikk."
          ],
          "explanation": "Testen bør undersøke en forventet følge av hypotesen."
        },
        {
          "id": "fordypning-A61-3",
          "prompt": "En undersøkelse viser at to forskjellige problemer forekommer samtidig. Hva følger?",
          "correct": "Revider den opprinnelige problemdefinisjonen og undersøk bidragene særskilt.",
          "distractors": [
            "Velg bare den forklaringen som ble formulert først.",
            "Slå sammen problemene til én årsak uten videre kontroll.",
            "Avslutt undersøkelsen fordi den ikke var lineær."
          ],
          "explanation": "Refleksjon kan føre tilbake til problemdefinisjonen."
        },
        {
          "id": "fordypning-A61-4",
          "prompt": "En løsning testes og virker i én avgrenset situasjon. Hvordan bør resultatet beskrives?",
          "correct": "Oppgi testbetingelsene, det målte utfallet og hva som fortsatt må undersøkes.",
          "distractors": [
            "Gjør resultatet til bevis for at løsningen alltid er optimal.",
            "Rapporter bare at løsningen var den valgte.",
            "Presenter hypotesen som om den var uavhengig av testresultatet."
          ],
          "explanation": "Konklusjonen må svare til det undersøkelsen faktisk omfatter."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A62": {
    "id": "A62",
    "method": "Forklaringsprøven",
    "exercise": "I et konstruert havnearkiv faller varetrafikken samtidig som en ny vei åpner. Lag en forklaringstabell som skiller observert utvikling, foreslått mekanisme, nødvendige tilleggsdata og mulige alternative forklaringer.",
    "criteria": [
      "Angi det konkrete utfallet",
      "skill samtidighet fra forklaring",
      "vis hvilke data som kan støtte mekanismen."
    ],
    "source": "fordypning/pulje-12.md",
    "test": {
      "id": "fordypning-A62",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A62-1",
          "prompt": "Varetrafikken faller samme år som en ny vei åpner. Hva mangler i forklaringen om at veien forårsaket nedgangen?",
          "correct": "Belegg for en relevant forbindelse, eksempelvis endrede transportruter og kontroll av andre forhold.",
          "distractors": [
            "Et mer dramatisk ord for nedgang.",
            "En sikker datering av en helt annen havn.",
            "En liste over alle veier som eksisterte i landet."
          ],
          "explanation": "Samtidighet dokumenterer ikke alene mekanismen."
        },
        {
          "id": "fordypning-A62-2",
          "prompt": "En generell statistikk viser at automatisering ofte endrer sysselsetting. Hva må kontrolleres før den brukes om én bestemt fabrikk?",
          "correct": "Om automatisering faktisk ble innført der, og hvordan den er knyttet til den dokumenterte endringen.",
          "distractors": [
            "Om statistikken kommer fra den største fabrikken i verden.",
            "Om fabrikkens eiere likte automatisering.",
            "Om alle ansatte hadde samme stillingstittel."
          ],
          "explanation": "En generell sammenheng må være relevant for den konkrete saken."
        },
        {
          "id": "fordypning-A62-3",
          "prompt": "Hvilken setning beskriver en hendelse uten å påstå en forklaring?",
          "correct": "Antall avganger falt fra 40 til 25 mellom de to registrerte årene.",
          "distractors": [
            "Avgangene falt fordi ledelsen ønsket å redusere tilbudet.",
            "Ny teknologi tvang frem nedgangen.",
            "Nedgangen var et uunngåelig resultat av økonomien."
          ],
          "explanation": "Beskrivelse og forklaring er ulike påstandstyper."
        },
        {
          "id": "fordypning-A62-4",
          "prompt": "En artikkel nevner alle korrekte bakgrunnsfakta, men ingen av dem belyser det undersøkte utfallet. Hva bør revideres?",
          "correct": "Velg relevante vilkår og undersøk forbindelsen til utfallet.",
          "distractors": [
            "Legg til flere bakgrunnsfakta av samme type.",
            "Gjør artikkelen lengre for å skape en forklarende virkning.",
            "Bruk en generell årsakssetning uten kilde."
          ],
          "explanation": "Forklaringsverdi avhenger også av relevans."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A63": {
    "id": "A63",
    "method": "Rammeprøven",
    "exercise": "Lag en konstruert vitenskapshistorisk notis om en ny måling som avviker fra forventet resultat. Skriv deretter en ny versjon etter hypotetiske uavhengige bekreftelser. Begrunn hvilken overskrift belegget støtter i hver fase.",
    "criteria": [
      "Beskriv avvikets omfang",
      "skill måleresultat og teoriendring",
      "unngå å kalle et enkelt resultat et paradigmeskifte."
    ],
    "source": "fordypning/pulje-12.md",
    "test": {
      "id": "fordypning-A63",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A63-1",
          "prompt": "En ny måling avviker fra en etablert teori. Hva er en presis nyhetsformulering?",
          "correct": "Målingen avviker fra teoriens forventning under de undersøkte betingelsene.",
          "distractors": [
            "Et vitenskapelig paradigmeskifte er gjennomført.",
            "Hele fagets tidligere resultater er tilbakevist.",
            "Den nye målingen gjør teorier overflødige."
          ],
          "explanation": "Et avvik kan være viktig uten å dokumentere en vitenskapelig revolusjon."
        },
        {
          "id": "fordypning-A63-2",
          "prompt": "Hva kjennetegner normalvitenskap i Kuhns modell?",
          "correct": "Forskning arbeider med problemer innenfor en relativt etablert faglig ramme.",
          "distractors": [
            "Alle grunnantakelser skiftes ut ved hvert forsøk.",
            "Ingen faglige problemer eller måleavvik forekommer.",
            "Forskning består bare i å forsvare fagpersoners personlige interesser."
          ],
          "explanation": "Normalvitenskap innebærer problemløsing, ikke fravær av nye problemer."
        },
        {
          "id": "fordypning-A63-3",
          "prompt": "En alternativ teori løser ett viktig problem, men har ennå ikke bred støtte. Hva kan formidles redelig?",
          "correct": "Den alternative teorien har en dokumentert styrke på det aktuelle problemet; dens bredere status må vurderes separat.",
          "distractors": [
            "Den alternative teorien har definitivt erstattet det gamle paradigmet.",
            "Den gamle teorien har ingen forklaringsverdi lenger.",
            "Den alternative teorien er uten faglig verdi fordi den ikke dominerer."
          ],
          "explanation": "Enkeltytelse og faglig omveltning må skilles."
        },
        {
          "id": "fordypning-A63-4",
          "prompt": "Hvordan brukes rammeprøven på en historisk fagdebatt?",
          "correct": "Undersøk hvilke begreper, metoder og problemer som endres, med kilder til selve endringen.",
          "distractors": [
            "Gi enhver ny publikasjon status som revolusjon.",
            "Bruk dagens faglige begreper uendret på alle tidligere forskere.",
            "Erstatt dokumentert kronologi med Kuhns modell."
          ],
          "explanation": "En historiografisk modell er et verktøy, ikke et substitutt for historiske kilder."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A64": {
    "id": "A64",
    "method": "Institusjonsprøven",
    "exercise": "En produsent finansierer en konstruert studie av sitt produkt. Skriv en vurdering av kildegrunnlaget som både undersøker interesseforhold, studiedesign, tilgang til data og uavhengig bekreftelse. Lag en korrekt kort omtale.",
    "criteria": [
      "Oppgi relevant finansiering",
      "prøv metodens kvalitet uten personangrep",
      "angi reelle begrensninger for etterprøving."
    ],
    "source": "fordypning/pulje-12.md",
    "test": {
      "id": "fordypning-A64",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A64-1",
          "prompt": "En studie er finansiert av en interessent. Hva følger mest presist?",
          "correct": "Finansieringen bør undersøkes og opplyses når relevant; metoden og resultatene må fortsatt vurderes.",
          "distractors": [
            "Resultatene er nødvendigvis falske.",
            "Resultatene er nødvendigvis riktige hvis finansieringen er oppgitt.",
            "Finansieringen er irrelevant uansett studiedesign."
          ],
          "explanation": "Interesseforhold er et kontrollmoment, ikke alene et bevis for sannhet eller feil."
        },
        {
          "id": "fordypning-A64-2",
          "prompt": "Hva innebærer universalistisk vurdering i Mertons beskrivelse?",
          "correct": "Påstander vurderes etter faglige kriterier uavhengig av avsenderens personlige eller sosiale status.",
          "distractors": [
            "Alle fagpersoner får samme konklusjon.",
            "Alle forskningsmetoder er like gode.",
            "Vitenskapelige påstander bestemmes ved popularitet."
          ],
          "explanation": "Vurderingen skal rette seg mot faglig holdbarhet."
        },
        {
          "id": "fordypning-A64-3",
          "prompt": "Et forskerteam vil ikke dele data fordi de inneholder fortrolige personopplysninger. Hva bør etterprøvbarhetskontrollen undersøke?",
          "correct": "Om alternative forsvarlige kontrollformer, metodebeskrivelse og tilgjengelige aggregerte data kan brukes.",
          "distractors": [
            "Om alle personopplysninger kan publiseres uten hensyn.",
            "Om enhver konklusjon må avvises fordi rådata ikke er offentlige.",
            "Om personvernhensynet kan skjules fra rapporten."
          ],
          "explanation": "Åpenhet må balanseres med legitime vern; etterprøvbarhet kan ha flere former."
        },
        {
          "id": "fordypning-A64-4",
          "prompt": "Hva er forskjellen mellom en vitenskapelig norm og dokumentasjon på faktisk praksis?",
          "correct": "Normen angir forventet praksis; faktisk etterlevelse må undersøkes.",
          "distractors": [
            "En offentlig norm beviser at alle følger den.",
            "Faktisk praksis er alltid identisk med idealet.",
            "Normer kan ikke ha faglig betydning dersom noen bryter dem."
          ],
          "explanation": "Norm og praksis har ulik dokumentasjonsstatus."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A65": {
    "id": "A65",
    "method": "Opphavsprøven",
    "exercise": "Et fiktivt serveringssted deler et bilde og hevder at det har byens høyeste besøkstall. Lag separate kontroller for bildets opphav, bruksrett, virksomhetens påstand og mulig uavhengig besøksstatistikk. Skriv en nøytral notis.",
    "criteria": [
      "Identifiser opprinnelig avsender",
      "skill reklamemateriale fra redaksjonell dokumentasjon",
      "unngå ubekreftede superlativer."
    ],
    "source": "fordypning/pulje-13.md",
    "test": {
      "id": "fordypning-A65",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A65-1",
          "prompt": "Et restaurantbilde kommer fra virksomhetens egen nettside. Hva må en redaksjon gjøre før det brukes som dokumentasjon?",
          "correct": "Avklar opphav, bruksgrunnlag, hva bildet faktisk viser og eventuell datering.",
          "distractors": [
            "Attribuer det bare til internett.",
            "Kall det eget arkivfoto dersom det er lastet ned.",
            "Anta at virksomhetens alle påstander dokumenteres av bildet."
          ],
          "explanation": "Opphav, bruksrett og dokumentasjonsverdi er forskjellige kontrollspørsmål."
        },
        {
          "id": "fordypning-A65-2",
          "prompt": "En pressemelding sier at en virksomhet er markedsleder. Ingen uavhengig statistikk foreligger. Hva er en presis formulering hvis opplysningen er relevant?",
          "correct": "Virksomheten oppgir selv at den er markedsleder; påstanden er ikke uavhengig bekreftet.",
          "distractors": [
            "Virksomheten er dokumentert markedsleder.",
            "Redaksjonen har fastslått markedsledelsen gjennom pressemeldingen.",
            "Virksomheten er sannsynligvis størst fordi pressemeldingen er ny."
          ],
          "explanation": "Attribusjon avgrenser en påstands status, men erstatter ikke nødvendig kontroll."
        },
        {
          "id": "fordypning-A65-3",
          "prompt": "En sponsor ber om å få endre et korrekt kritisk avsnitt. Hva følger av den undersøkte redaksjonelle normen?",
          "correct": "Vurder innholdet etter dokumentasjon og faglige kriterier, ikke sponsorens kommersielle ønske.",
          "distractors": [
            "Gi sponsoren rett til å avgjøre alle formuleringer.",
            "Fjern avsnittet hvis det kan påvirke inntektene.",
            "Behold automatisk avsnittet uten å undersøke eventuelle saklige innvendinger."
          ],
          "explanation": "Uavhengighet innebærer også at saklig begrunnet kritikk av innholdet kan undersøkes."
        },
        {
          "id": "fordypning-A65-4",
          "prompt": "To nettaviser siterer samme pressemelding. Hva kan redaksjonen bruke som uavhengig bekreftelse?",
          "correct": "En separat kilde som selv har tilgang til relevant dokumentasjon.",
          "distractors": [
            "Antallet nettaviser som gjengir pressemeldingen.",
            "Den nyeste overskriften i en av avisene.",
            "En tredje gjengivelse av pressemeldingen."
          ],
          "explanation": "Samme opphav gir ikke tre uavhengige belegg."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A66": {
    "id": "A66",
    "method": "Replikasjonsprøven",
    "exercise": "Et fiktivt innlegg sier at en tjeneste er dobbelt så dyr som året før. Et regneark viser ulike perioder, enheter og tjenestegrupper. Lag en faktasjekk med reproduserbare beregninger og avgrenset konklusjon.",
    "criteria": [
      "Kontroller identisk definisjon og periode",
      "vis regnestykket og relevant dokumentdel",
      "skill reell korrigering fra avvik som ikke kan avgjøres."
    ],
    "source": "fordypning/pulje-13.md",
    "test": {
      "id": "fordypning-A66",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A66-1",
          "prompt": "En leser vil etterprøve en prosentpåstand fra et regneark. Hva gir best grunnlag?",
          "correct": "Lenke til riktig datasett, angitt tabell og beregning med relevante enheter og perioder.",
          "distractors": [
            "Lenke til forsiden av organisasjonen uten datareferanse.",
            "Bare en skjermdump av det ferdige prosenttallet.",
            "Forfatterens forsikring om at tallene er korrekte."
          ],
          "explanation": "Etterprøvbarhet krever tilgang til relevant grunnlag og forståelig fremgangsmåte."
        },
        {
          "id": "fordypning-A66-2",
          "prompt": "En nødvendig kilde må beskyttes. Hva er en redelig håndtering?",
          "correct": "Forklar begrensningen så langt forsvarlig og undersøk om annet etterprøvbart belegg kan støtte påstanden.",
          "distractors": [
            "Publiser kildens identitet for å oppfylle åpenhet uansett risiko.",
            "Påstå at alle dokumenter er offentlig tilgjengelige.",
            "Erstatt nødvendig kildekontroll med en generell formulering om sikkerhet."
          ],
          "explanation": "Legitimt kildevern og redelig metodebeskrivelse må forenes."
        },
        {
          "id": "fordypning-A66-3",
          "prompt": "Et faktasjekkregnestykke inneholder en vesentlig feil som endrer konklusjonen. Hva kreves?",
          "correct": "Korriger regnestykket og konklusjonen åpent, med tydelig forklaring av endringen.",
          "distractors": [
            "Rett bare tallet stille slik at teksten fremstår uendret.",
            "Legg en kommentar i en intern fil, men behold den offentlige konklusjonen.",
            "Fjern den opprinnelige kilden fra artikkelen."
          ],
          "explanation": "Leseren må kunne forstå hvordan og hvorfor den faktiske konklusjonen endres."
        },
        {
          "id": "fordypning-A66-4",
          "prompt": "Et redaksjonelt prosjekt bruker IFCNs publiserte prinsipper. Hva kan prosjektet ikke uten videre hevde?",
          "correct": "At prosjektet er godkjent IFCN-signatar.",
          "distractors": [
            "At prinsippene har vært brukt som faglig referanse.",
            "At en intern metode er dokumentert.",
            "At en konkret faktasjekk kan prøves mot prinsippene."
          ],
          "explanation": "Bruk av en standard er ikke det samme som ekstern godkjenning."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A67": {
    "id": "A67",
    "method": "Tallkontekstprøven",
    "exercise": "Konstruerte data: 120 klager blant 2 000 brukere i år 1 og 150 blant 3 000 i år 2. Regn ut antall, rate, prosentpoeng og relativ endring i raten. Lag en tittel og ingress som forklarer hvorfor antall og rate kan bevege seg ulikt.",
    "criteria": [
      "Vis utregningen",
      "skill antall fra andel",
      "unngå årsakspåstand uten ytterligere belegg."
    ],
    "source": "fordypning/pulje-13.md",
    "test": {
      "id": "fordypning-A67",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A67-1",
          "prompt": "Klager stiger fra 120 til 150 mens brukere øker fra 2 000 til 3 000. Hva er korrekt?",
          "correct": "Klager øker 25 %, mens klageandelen faller fra 6 % til 5 %.",
          "distractors": [
            "Klager faller 25 %, og klageandelen stiger ett prosentpoeng.",
            "Klageandelen stiger fra 6 % til 7,5 %.",
            "Både klageantall og klageandel øker 25 %."
          ],
          "explanation": "Antall øker med 30 av 120; andelene er 120/2000 og 150/3000."
        },
        {
          "id": "fordypning-A67-2",
          "prompt": "Klageandelen faller fra 6 % til 5 %. Hvilken endring beskriver det?",
          "correct": "Ett prosentpoeng, tilsvarende omtrent 16,7 % relativ nedgang.",
          "distractors": [
            "Ett prosent relativ nedgang, tilsvarende 16,7 prosentpoeng.",
            "Fem prosentpoeng relativ nedgang.",
            "25 prosentpoeng nedgang."
          ],
          "explanation": "Differansen er 1 prosentpoeng; den relative endringen er 1/6 av utgangspunktet."
        },
        {
          "id": "fordypning-A67-3",
          "prompt": "Registreringsreglene for klager ble endret mellom årene. Hva må gjøres før sammenligningen tolkes?",
          "correct": "Undersøk om definisjonene er sammenlignbare og oppgi eller korriger relevant brudd i serien.",
          "distractors": [
            "Sammenlign direkte fordi begge tallene kalles klager.",
            "Fjern all informasjon om definisjoner for å korte ned.",
            "Bruk det siste årets registreringsregel som sikker beskrivelse av det første."
          ],
          "explanation": "Definisjonsendringer kan påvirke hva tallene måler."
        },
        {
          "id": "fordypning-A67-4",
          "prompt": "Hva kan ikke klageandelens fall alene dokumentere?",
          "correct": "At en bestemt reform forårsaket kvalitetsforbedringen.",
          "distractors": [
            "At den registrerte andelen er lavere i det konstruerte datasettet.",
            "At det er nødvendig å oppgi antall brukere for beregningen.",
            "At den absolutte og relative utviklingen kan være forskjellig."
          ],
          "explanation": "En observert endring er ikke i seg selv dokumentasjon på en bestemt årsak."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A68": {
    "id": "A68",
    "method": "Studiedesignprøven",
    "exercise": "En konstruert spørreundersøkelse finner at bibliotekbrukere leser flere bøker enn andre. Skriv tre mulige forklaringer, en presis notis og en plan for en undersøkelse som bedre kunne belyse bibliotekets eventuelle effekt.",
    "criteria": [
      "Skill sammenheng fra årsak",
      "beskriv hvem som er undersøkt",
      "angi relevante alternative forklaringer uten å konstruere et sikkert motiv."
    ],
    "source": "fordypning/pulje-13.md",
    "test": {
      "id": "fordypning-A68",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A68-1",
          "prompt": "En spørreundersøkelse viser at bibliotekbrukere leser mer enn andre. Hva er den mest presise overskriften?",
          "correct": "Undersøkelse finner sammenheng mellom bibliotekbruk og lesing.",
          "distractors": [
            "Bibliotekbesøk får alle til å lese mer.",
            "Forskerne beviser bibliotekets effekt på lesevaner.",
            "Manglende bibliotekbesøk forårsaker lav leseevne."
          ],
          "explanation": "En enkel observasjonell sammenheng dokumenterer ikke årsaksretningen."
        },
        {
          "id": "fordypning-A68-2",
          "prompt": "Hva er en plausibel alternativ forklaring?",
          "correct": "Personer som allerede leser mye kan være mer tilbøyelige til å bruke biblioteket.",
          "distractors": [
            "Biblioteket kan ikke ha noen betydning fordi undersøkelsen er observasjonell.",
            "Alle deltakere må ha hatt identiske lesevaner før undersøkelsen.",
            "Den målte sammenhengen beviser at selvseleksjon er eneste årsak."
          ],
          "explanation": "Alternativer må undersøkes; de skal ikke erstatte én sikker årsak med en annen."
        },
        {
          "id": "fordypning-A68-3",
          "prompt": "Et randomisert forsøk viser en effekt for én avgrenset aldersgruppe. Hva må vurderes før effekten generaliseres til alle?",
          "correct": "Overførbarhet til andre grupper og betingelser, selv om den interne sammenligningen er god.",
          "distractors": [
            "Bare om forskningsartikkelen er fagfellevurdert.",
            "Om deltakerne likte forskeren.",
            "Om overskriften kan gjøres kortere."
          ],
          "explanation": "Intern gyldighet og generaliserbarhet er forskjellige spørsmål."
        },
        {
          "id": "fordypning-A68-4",
          "prompt": "Et forskningsfunn er statistisk signifikant, men effekten er liten. Hva bør en nyhetsartikkel opplyse?",
          "correct": "Effektens størrelse, sammenheng og relevante usikkerhet, ikke bare signifikans.",
          "distractors": [
            "At resultatet nødvendigvis har stor praktisk betydning.",
            "At signifikans er det samme som 100 % sikkerhet.",
            "At en liten effekt alltid er uten betydning."
          ],
          "explanation": "Statistisk signifikans alene avgjør ikke effektens praktiske betydning."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A69": {
    "id": "A69",
    "method": "Rettelsesprøven",
    "exercise": "En konstruert artikkel hevder at en skole åpnet i 1902 og at åpningen skyldtes et nytt vedtak. En protokoll viser tillatelse i 1902 og åpning i 1904; årsaken er ikke dokumentert. Lag en rettelse, ny ingress og kontroll av tilhørende quiz.",
    "criteria": [
      "Rett både dato og årsaksantydning",
      "behold sikre hendelser",
      "oppdater quizfasit og bevar endringshistorikk."
    ],
    "source": "fordypning/pulje-13.md",
    "test": {
      "id": "fordypning-A69",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A69-1",
          "prompt": "En artikkel brukte en byggetillatelse som dokumentasjon på åpningsdato. Hva bør rettelsen gjøre?",
          "correct": "Skille tillatelsesdato og dokumentert åpningsdato, og forklare hvilken opplysning som ble korrigert.",
          "distractors": [
            "Endre bare årstallet uten å undersøke hva det refererer til.",
            "Fjerne begge årstallene selv om de er dokumentert.",
            "Beholde åpningen som 1902 fordi den opprinnelige teksten allerede er publisert."
          ],
          "explanation": "Feilen gjelder dokumentets faktiske rekkevidde, ikke bare et siffer."
        },
        {
          "id": "fordypning-A69-2",
          "prompt": "En korrigering av en hovedpåstand gjør overskriften misvisende. Hvilke ledd må vurderes?",
          "correct": "Tittel, ingress, brødtekst og avledede visninger eller delinger som bygger på påstanden.",
          "distractors": [
            "Bare kildehenvisningen nederst i artikkelen.",
            "Bare avsnittet med den opprinnelige setningen.",
            "Bare den interne arbeidsloggen."
          ],
          "explanation": "Den offentlige leseropplevelsen må korrigeres sammenhengende."
        },
        {
          "id": "fordypning-A69-3",
          "prompt": "En tilknyttet quiz bruker den feilaktige åpningsdatoen som fasit. Hva bør skje?",
          "correct": "Korriger quizens kunnskapsgrunnlag og fasit, med bevarte ID-er og dokumentert revisjon der det er forsvarlig.",
          "distractors": [
            "Behold fasiten slik at gamle poengresultater ikke påvirkes.",
            "Lag en ny ubekreftet dato og skjul den gamle.",
            "Slett hele spørsmålsbanken uten å undersøke hvilke spørsmål som er berørt."
          ],
          "explanation": "Avledede læringsdata må følge den korrigerte kunnskapen uten vilkårlig datatap."
        },
        {
          "id": "fordypning-A69-4",
          "prompt": "Når er en tydelig rettelsesforklaring særlig nødvendig?",
          "correct": "Når feilen er vesentlig for hvordan leseren forstår saken, spesielt når konklusjonen påvirkes.",
          "distractors": [
            "Bare når en offentlig person krever rettelse.",
            "Aldri hvis teksten er endret før neste dag.",
            "Bare når artikkelen har blitt lest av mer enn tusen personer."
          ],
          "explanation": "Vesentlighet og leserens mulighet til å forstå endringen er sentrale vurderinger."
        }
      ]
    },
    "model": "fordypning/losningsverksted-11-13.md"
  },
  "A70": {
    "id": "A70",
    "method": "Identitet før fortelling",
    "exercise": "Lag en identitetslogg og en ingress på 60–90 ord.",
    "criteria": [
      "Skill institusjon og fysisk bygning",
      "knytt hver datering til riktig fase",
      "fjern feilaktig stedstilknytning"
    ],
    "source": "spesialist/spesialist-stedshistorie.md",
    "model": "spesialist/spesialist-stedshistorie-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A70",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A70-1",
          "prompt": "Et museum ble grunnlagt i 1870, men dagens bygning åpnet i 1920. Hvilken ingress er korrekt?",
          "correct": "Museet ble grunnlagt i 1870 og åpnet i dagens bygning i 1920.",
          "distractors": [
            "Dagens museumsbygning ble grunnlagt i 1870.",
            "Museet har holdt til i dagens bygning siden 1870.",
            "Bygningen ble åpnet da museet ble grunnlagt."
          ],
          "explanation": "Institusjon og bygning har egne historiske forløp."
        },
        {
          "id": "fordypning-A70-2",
          "prompt": "En eldre adressebok og et nyere kart har ulike husnumre. Hva bør undersøkes?",
          "correct": "Om nummerering, gateforløp eller eiendomsgrenser har endret seg.",
          "distractors": [
            "Om det nyeste nummeret kan brukes om hele historien.",
            "Om begge kildene kan gjelde samme år uten kontroll.",
            "Om navnet er mer kjent enn adressen."
          ],
          "explanation": "Adresseidentitet må kontrolleres tidslig."
        },
        {
          "id": "fordypning-A70-3",
          "prompt": "En byggesøknad gjelder en planlagt fløy. Hva kan dokumentet alene støtte?",
          "correct": "At en søknad om fløyen forelå på den oppgitte datoen.",
          "distractors": [
            "At fløyen ble ferdigstilt samme dag.",
            "At alle detaljer i planen ble realisert.",
            "At bygningen aldri tidligere hadde en fløy."
          ],
          "explanation": "Plan og realisert byggverk må skilles."
        },
        {
          "id": "fordypning-A70-4",
          "prompt": "Et bilde viser byggets tidligere inngang. Hva trengs før en sikker datering?",
          "correct": "Dokumentasjon av bildets dato og identitet, eventuelt sammenhold med andre kilder.",
          "distractors": [
            "Bare at bygget fremdeles finnes.",
            "At fotografiet har svart-hvitt-format.",
            "At fasaden ligner dagens fasade."
          ],
          "explanation": "Visuell identitet alene daterer ikke bildet."
        },
        {
          "id": "fordypning-A70-5",
          "prompt": "En adressebok fra 1910 oppgir virksomhet i nummer 12; dagens matrikkel viser at nummeret ble delt i 1930. Hva er beste neste kontroll?",
          "correct": "Finn samtidige kart og dokumenter som knytter det gamle nummeret til riktig bygning.",
          "distractors": [
            "Bruk dagens nummer 12 som entydig identitet.",
            "Bruk virksomhetens stiftelsesdato som byggeår.",
            "Registrer begge moderne delene som samme historiske lokale."
          ],
          "explanation": "Historiske adresseopplysninger må knyttes til datidens eiendomsinndeling."
        },
        {
          "id": "fordypning-A70-6",
          "prompt": "En branntakst beskriver en bygning i 1895. Hva sier den om byggeåret?",
          "correct": "Den dokumenterer at den beskrevne bygningen eksisterte da taksten ble utarbeidet; nøyaktig oppføring trenger eget belegg.",
          "distractors": [
            "Den fastslår alltid oppføring i 1895.",
            "Den dokumenterer at bygningen ble revet i 1895.",
            "Den fastslår at dagens fasade er fra 1895."
          ],
          "explanation": "Dokumentets dato og den refererte begivenheten er ulike."
        }
      ]
    }
  },
  "A71": {
    "id": "A71",
    "method": "Historisk utvikling uten svada",
    "exercise": "Skriv en stedstekst på 180–250 ord fra en kontrollert hendelseslogg.",
    "criteria": [
      "Begynn med dokumentert hendelse",
      "organiser endringer i funksjon",
      "ikke konstruer årsaker"
    ],
    "source": "spesialist/spesialist-stedshistorie.md",
    "model": "spesialist/spesialist-stedshistorie-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A71",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A71-1",
          "prompt": "Hva er den mest informative første setningen for en bygning med dokumentert åpning som trykkeri i 1912?",
          "correct": "Trykkeriet åpnet i 1912.",
          "distractors": [
            "Her finner vi spor av en rik historie.",
            "Bygget har på mange måter formet området.",
            "Det er grunn til å tro at det har vært virksomhet her."
          ],
          "explanation": "En konkret opplysning gir leseren umiddelbar orientering."
        },
        {
          "id": "fordypning-A71-2",
          "prompt": "Kafeen åpnet etter et verksteds nedleggelse. Hvilken overgang er holdbar uten årsaksbelegg?",
          "correct": "Verkstedet stengte i 1998. Kafeen åpnet i lokalene i 2002.",
          "distractors": [
            "Nedleggelsen førte til at kafeen åpnet.",
            "Verkstedet stengte for å gi plass til kafeen.",
            "Kafeen reddet bygningen fra forfall."
          ],
          "explanation": "Tidsrekkefølge er ikke alene årsak."
        },
        {
          "id": "fordypning-A71-3",
          "prompt": "Et årstall gjelder et irrelevant nabobygg. Hva bør redaktøren gjøre?",
          "correct": "Utelate det dersom det ikke belyser stedets historie.",
          "distractors": [
            "Beholde det fordi flere årstall gir historisk tyngde.",
            "Flytte det inn i ingressen.",
            "Gjøre nabobygget til en årsak uten belegg."
          ],
          "explanation": "Relevans styrer utvalg."
        },
        {
          "id": "fordypning-A71-4",
          "prompt": "En ombygging og en bruksendring har forskjellige datoer. Hva er presist?",
          "correct": "Oppgi begge med korrekt hendelsesbegrep.",
          "distractors": [
            "Velg den nyeste som felles byggeår.",
            "Bruk et omtrentlig gjennomsnitt.",
            "Slå dem sammen som samme hendelse."
          ],
          "explanation": "Bygningsfaser må holdes atskilt."
        },
        {
          "id": "fordypning-A71-5",
          "prompt": "En kilde bruker ordet rehabilitering, men tiltakene beskrives som nye vinduer. Hva er best leserprosa?",
          "correct": "Oppgi de dokumenterte vindusarbeidene og bruk videre samlebetegnelse bare der den er dekkende.",
          "distractors": [
            "Skriv at hele bygget ble modernisert.",
            "Bruk rehabilitering som dokumentasjon på ny funksjon.",
            "Utelat vinduene fordi de er detaljer."
          ],
          "explanation": "Konkretisering bevarer tiltakets faktiske omfang."
        },
        {
          "id": "fordypning-A71-6",
          "prompt": "En stedshistorie har tre avsnitt om samme årstall og ingen om senere bruk. Hva bør redigeres?",
          "correct": "Ordne relevante bruksendringer slik at leseren ser utviklingen, og fjern overflødig gjentakelse.",
          "distractors": [
            "Fordel årstallet i flere overskrifter.",
            "Erstatt senere bruk med en generell vurdering av stedet.",
            "Behold strukturen fordi kronologien er korrekt."
          ],
          "explanation": "Korrekte fakta må organiseres etter funksjon og relevans."
        }
      ]
    }
  },
  "A72": {
    "id": "A72",
    "method": "Fra stedstekst til kunnskapskort",
    "exercise": "Lag seks kunnskapspåstander, fire flervalgsspørsmål og en revisjonslogg.",
    "criteria": [
      "Lag avgrensede kunnskapspåstander",
      "skriv entydige spørsmål med plausible alternativer",
      "bevar sporbarhet ved revisjon"
    ],
    "source": "spesialist/spesialist-stedshistorie.md",
    "model": "spesialist/spesialist-stedshistorie-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A72",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A72-1",
          "prompt": "Et spørsmål spør når et sted fikk sin nåværende betydning. Hva er hovedproblemet?",
          "correct": "Betydning er ikke definert som en etterprøvbar hendelse.",
          "distractors": [
            "Spørsmålet inneholder ingen bilder.",
            "Fasiten bør alltid være et årstall.",
            "Det er for få alternativer med samme århundre."
          ],
          "explanation": "En entydig fasit krever et presist spørsmål."
        },
        {
          "id": "fordypning-A72-2",
          "prompt": "Stedsteksten korrigerer åpning 1902 til 1904. Hva må vurderes?",
          "correct": "Kunnskapspåstand, fasit, forklaring og alle avledede visninger.",
          "distractors": [
            "Bare stedstekstens ingress.",
            "Bare bildebeskrivelsen.",
            "Bare en ny quiz uten å rette gammel kunnskap."
          ],
          "explanation": "Avledede opplysninger må følge korrigert belegg."
        },
        {
          "id": "fordypning-A72-3",
          "prompt": "To svaralternativer er historisk riktige under spørsmålets ordlyd. Hva gjør redaktøren?",
          "correct": "Avgrens spørsmålet slik at bare ett svar er korrekt, eller endre vurderingsformen.",
          "distractors": [
            "Velg det lengste som fasit.",
            "Merk det ene som galt uten forklaring.",
            "Behold begge og håp studenten velger rett."
          ],
          "explanation": "Entydighet er en del av prøvevaliditeten."
        },
        {
          "id": "fordypning-A72-4",
          "prompt": "Et eksisterende spørsmåls ID beholdes ved språkrevisjon. Hva må fortsatt kontrolleres?",
          "correct": "At den samme kunnskapspåstanden og riktige fasiten faktisk bevares.",
          "distractors": [
            "At alle formuleringer er ordrett identiske.",
            "At alle svaralternativer skifter betydning.",
            "At ID-en kan erstatte kildebelegget."
          ],
          "explanation": "Identitetsbevaring er ikke en erstatning for faglig kontroll."
        },
        {
          "id": "fordypning-A72-5",
          "prompt": "Et quizspørsmål om byggets første funksjon har fasiten «verksted», men kilden omtaler verksted i 1935 uten å angi tidligere bruk. Hva gjør redaktøren?",
          "correct": "Endre spørsmålet til funksjonen som er dokumentert i 1935, eller finn belegg for førstefunksjonen.",
          "distractors": [
            "Behold ordet første fordi det gir enklere fasit.",
            "Bruk 1935 som sikkert byggeår.",
            "Legg til flere distraktorer uten å endre påstanden."
          ],
          "explanation": "Spørsmålets rekkevidde må samsvare med kilden."
        },
        {
          "id": "fordypning-A72-6",
          "prompt": "To quizspørsmål har ulik ordlyd, men tester nøyaktig samme påstand. Hva gir best faglig utvidelse?",
          "correct": "Lag et nytt spørsmål om en annen dokumentert egenskap eller sammenheng.",
          "distractors": [
            "Gi begge nye ID-er og regn dem som ny kunnskap.",
            "Bytt bare rekkefølge på svarene.",
            "Fjern kildekoblingen fra det ene."
          ],
          "explanation": "En større bank bør også gi bredere læringsdekning."
        }
      ]
    }
  },
  "A73": {
    "id": "A73",
    "method": "Avsluttende stedshistorisk arbeid",
    "exercise": "Lever en stedshistorie på 500–800 ord, minst åtte kildebelagte påstander, seks flervalgsspørsmål og før/etter-revisjon. Bruk faktiske kontrollerte kilder eller merk hele arbeidet som øvingscase.",
    "criteria": [
      "Kontroller objekt og hendelsesidentitet",
      "lever sammenhengende dokumentert prosa",
      "kontroller alle quizfasiter og endringslogg"
    ],
    "source": "spesialist/spesialist-stedshistorie.md",
    "model": "spesialist/spesialist-stedshistorie-verksted.md",
    "capstone": true,
    "test": {
      "id": "fordypning-A73",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A73-1",
          "prompt": "En kildelogg viser et tilbygg, men teksten omtaler total ombygging. Hva må rettes?",
          "correct": "Beskriv tiltaket som tilbygg med mindre videre belegg støtter total ombygging.",
          "distractors": [
            "Behold total ombygging som mer leservennlig.",
            "Fjern alle bygningsfaser.",
            "Flytt tilbyggsdato til institusjonens åpning."
          ],
          "explanation": "Kildens rekkevidde bestemmer formuleringen."
        },
        {
          "id": "fordypning-A73-2",
          "prompt": "Et kilderegister dokumenterer alle datoer, men ingen årsaker. Hva er beste komposisjon?",
          "correct": "Bruk dokumentert kronologi og relevant funksjonell sammenheng.",
          "distractors": [
            "Skap årsaker for å gjøre teksten litterær.",
            "Fjern alle overgangssetninger.",
            "Gjør alle sikre hendelser hypotetiske."
          ],
          "explanation": "Sammenheng krever ikke konstruert kausalitet."
        },
        {
          "id": "fordypning-A73-3",
          "prompt": "En quiz bygger på en hypotese fra researchloggen. Hva bør gjøres?",
          "correct": "Erstatt den med en dokumentert kunnskapspåstand eller gjør oppgaven eksplisitt metodisk.",
          "distractors": [
            "Gjør hypotesen til sikker fasit.",
            "Behold den hvis alternativene er vanskeligere.",
            "Fjern forklaringen for å skjule usikkerheten."
          ],
          "explanation": "Kunnskapstest må ha etterprøvbar fasit."
        },
        {
          "id": "fordypning-A73-4",
          "prompt": "Et bilde viser et nabobygg, selv om artikkelen er korrekt. Hva må kontrolleres?",
          "correct": "Bygningsidentiteten i bilde, bildetekst og stedskort før publisering.",
          "distractors": [
            "Bare bildefilens oppløsning.",
            "Bare om motivet er fra samme by.",
            "Om bildet estetisk passer teksten."
          ],
          "explanation": "Visuell dokumentasjon må vise riktig objekt."
        },
        {
          "id": "fordypning-A73-5",
          "prompt": "En kilde bekrefter at et kulturhus åpnet, men ikke at alle rom var i bruk. Hva kan hevdes?",
          "correct": "Åpningen, ikke fullstendig bruk av alle rom.",
          "distractors": [
            "At samtlige rom åpnet samtidig.",
            "At bygget ble oppført ved kulturhusåpningen.",
            "At ingen deler av huset var brukt tidligere."
          ],
          "explanation": "Åpningsbegrepet må avgrenses."
        },
        {
          "id": "fordypning-A73-6",
          "prompt": "Et ferdig stedskort er språklig elegant, men inneholder et ubekreftet superlativ. Hva gjør redaktøren?",
          "correct": "Kontroller sammenligningsgrunnlaget, eller fjern superlativet.",
          "distractors": [
            "Behold det som litterært virkemiddel.",
            "Gi superlativet et årstall.",
            "Erstatt det med et annet ubekreftet superlativ."
          ],
          "explanation": "Faglig integritet går foran retorisk effekt."
        },
        {
          "id": "fordypning-A73-7",
          "prompt": "En student viser åtte kilder, men to sentrale påstander har ingen presis kobling. Hva må forbedres?",
          "correct": "Koble hver påstand til relevant dokumentdel og avgrens hva dokumentet viser.",
          "distractors": [
            "Øk kildelisten til ti uten å endre koblingene.",
            "Gjør påstandene mer litterære.",
            "Erstatt kildelisten med en generell fotnote."
          ],
          "explanation": "Antall kilder alene sikrer ikke påstandssporbarhet."
        },
        {
          "id": "fordypning-A73-8",
          "prompt": "Et revisjonsnotat korrigerer byggets funksjon, men lar et tidligere kunnskapskort stå uendret. Hva er nødvendig?",
          "correct": "Kontroller kortets påstand, spørsmål, fasit og historikk mot den korrigerte funksjonen.",
          "distractors": [
            "Endre bare artikkelen fordi kortet er et annet format.",
            "Gi kortet ny farge.",
            "Slett alle andre kort uten kontroll."
          ],
          "explanation": "Faglige rettelser må videreføres til avledet kunnskap."
        }
      ]
    },
    "deliverables": [
      {
        "id": "identitet",
        "label": "Steds- og identitetslogg",
        "hint": "Adresse, bygning, institusjon og avgrensning"
      },
      {
        "id": "kilder",
        "label": "Kilderegister",
        "hint": "Minst åtte kontrollerte påstander med kilde og dokumentdel"
      },
      {
        "id": "quiz",
        "label": "Kunnskapskort og seks spørsmål",
        "hint": "Påstander, fire svaralternativer, fasit og forklaring"
      },
      {
        "id": "endringer",
        "label": "Endringslogg",
        "hint": "Hva er korrigert, og hvilke visninger eller quizdata berøres?"
      }
    ],
    "fullModel": "spesialist/sluttarbeid-a73.md"
  },
  "A74": {
    "id": "A74",
    "method": "Rettens identitet og variasjon",
    "exercise": "Skriv en definisjon, en ingrediensbeskrivelse og en variasjonsdel for en valgt rett.",
    "criteria": [
      "Identifiser rettens felles kjennetegn",
      "avgrens ingredienspåstander",
      "dokumenter variasjon med relevante kilder"
    ],
    "source": "spesialist/spesialist-gastronomi.md",
    "model": "spesialist/spesialist-gastronomi-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A74",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A74-1",
          "prompt": "Én oppskrift på en rett bruker koriander. Hva kan sikkert sies?",
          "correct": "At denne oppskriften bruker koriander.",
          "distractors": [
            "At alle varianter krever koriander.",
            "At retten oppstod der koriander dyrkes.",
            "At oppskriften uten koriander er feil."
          ],
          "explanation": "Én oppskrift dokumenterer én versjon."
        },
        {
          "id": "fordypning-A74-2",
          "prompt": "To kilder beskriver ulike regionale varianter. Hva bør artikkelen gjøre?",
          "correct": "Beskrive de dokumenterte variantene med tydelig geografisk avgrensning.",
          "distractors": [
            "Slå sammen alle ingredienser til én universell oppskrift.",
            "Velge den mest detaljerte som eneste autentiske variant.",
            "Fjerne geografien for å unngå uenighet."
          ],
          "explanation": "Variasjon kan være en del av rettens identitet."
        },
        {
          "id": "fordypning-A74-3",
          "prompt": "En restaurant bruker et tradisjonelt rettsnavn på en egen versjon. Hva må skilles?",
          "correct": "Restaurantens konkrete versjon og den bredere rettstypen.",
          "distractors": [
            "Restaurantens menypris og rettens opphav som samme opplysning.",
            "Alle retter med like bilder.",
            "Kokkens markedsføring og uavhengig mathistorie som samme belegg."
          ],
          "explanation": "Menyidentitet og generell rettsbeskrivelse har ulik rekkevidde."
        },
        {
          "id": "fordypning-A74-4",
          "prompt": "En rett omtales som autentisk uten definisjon. Hva er best?",
          "correct": "Beskriv dokumenterte kjennetegn og oppgi hvilken tradisjon eller kilde vurderingen gjelder.",
          "distractors": [
            "Gjenta autentisk i overskriften.",
            "Bruk popularitet som mål på autentisitet.",
            "Definer alle andre varianter som falske."
          ],
          "explanation": "Vurderingsbegreper trenger avgrenset grunnlag."
        },
        {
          "id": "fordypning-A74-5",
          "prompt": "To regionale oppskrifter bruker ulike stivelser. Hva kan artikkelen beskrive?",
          "correct": "De undersøkte variantene og deres respektive ingredienser, uten å generalisere til alle regioner.",
          "distractors": [
            "At den mest utbredte oppskriften er originalen.",
            "At rettene ikke kan ha samme navn.",
            "At alle regioner bruker begge stivelser."
          ],
          "explanation": "Dokumentert variasjon må avgrenses til faktisk kildegrunnlag."
        },
        {
          "id": "fordypning-A74-6",
          "prompt": "En kokebok daterer sin utgave til 1950. Hvilken opphavsslutning er holdbar?",
          "correct": "Utgaven dokumenterer at denne oppskriften ble publisert der i 1950, ikke nødvendigvis at retten oppsto da.",
          "distractors": [
            "Retten ble oppfunnet i 1950.",
            "Forfatteren skapte retten.",
            "Alle tidligere varianter manglet."
          ],
          "explanation": "Publiseringstid og opphavstid er ikke samme forhold."
        }
      ]
    }
  },
  "A75": {
    "id": "A75",
    "method": "Ingrediens, tilberedning og sansebeskrivelse",
    "exercise": "Skriv 150–250 ord om en rett, med presis metode og nøktern sansebeskrivelse.",
    "criteria": [
      "Skill ingrediens og metode",
      "avgrens sanselige vurderinger",
      "unngå udokumenterte helse- og allergenpåstander"
    ],
    "source": "spesialist/spesialist-gastronomi.md",
    "model": "spesialist/spesialist-gastronomi-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A75",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A75-1",
          "prompt": "En meny oppgir nøtter i sausen, men sier ikke noe om kjøkkenets rutiner. Hva kan artikkelen fastslå?",
          "correct": "At menyen oppgir nøtter; andre allergenforhold må avklares særskilt.",
          "distractors": [
            "At alle andre retter er nøttefrie.",
            "At retten er trygg for enhver allergiker.",
            "At steking fjerner allergenene."
          ],
          "explanation": "Ingrediensliste er ikke garanti om krysskontakt."
        },
        {
          "id": "fordypning-A75-2",
          "prompt": "En oppskrift inneholder en syrlig ingrediens. Hva er redelig uten smakstest?",
          "correct": "Beskriv ingrediensen og dens tilsiktede rolle, uten å hevde egen smaksopplevelse.",
          "distractors": [
            "Påstå at retten alltid smaker sterkt syrlig.",
            "Gi retten en smakskarakter som om den var prøvd.",
            "Erstatt ingrediensen med et positivt adjektiv."
          ],
          "explanation": "Forventet sensorisk funksjon og egen observasjon må skilles."
        },
        {
          "id": "fordypning-A75-3",
          "prompt": "To retter har samme ingredienser, men forskjellig tilberedning. Hva bør teksten vektlegge?",
          "correct": "Metoden og hvordan den skiller de dokumenterte variantene.",
          "distractors": [
            "Bare ingredienslisten.",
            "At de er identiske i alle sammenhenger.",
            "En oppdiktet historisk opprinnelse."
          ],
          "explanation": "Tilberedning kan være et sentralt kjennetegn."
        },
        {
          "id": "fordypning-A75-4",
          "prompt": "En kokk sier at en rett har medisinsk effekt. Hva trengs før en faktapåstand?",
          "correct": "Relevant faglig dokumentasjon for den konkrete virkningen.",
          "distractors": [
            "Bare at kokken kjenner oppskriften.",
            "At retten inneholder grønnsaker.",
            "En positiv anmeldelse."
          ],
          "explanation": "Medisinske påstander krever annet belegg enn matbeskrivelse."
        },
        {
          "id": "fordypning-A75-5",
          "prompt": "En oppskrift angir langkokt saus, men menyen omtaler bare tomatsaus. Hva er korrekt?",
          "correct": "Beskriv langkoking for den undersøkte oppskriften; restaurantens metode krever eget belegg.",
          "distractors": [
            "Tilskriv restauranten langkoking automatisk.",
            "Anta at all tomatsaus er langkokt.",
            "Bruk rettens pris som metodebevis."
          ],
          "explanation": "En oppskrift og en restaurantrett må ikke blandes."
        },
        {
          "id": "fordypning-A75-6",
          "prompt": "Et bilde viser en blank saus. Hva kan det alene støtte?",
          "correct": "En visuell observasjon av glans, ikke sikker opplysning om fettinnhold eller smak.",
          "distractors": [
            "At sausen har høyere fettinnhold enn alle alternativer.",
            "At retten smaker søtt.",
            "At en bestemt ingrediens er brukt."
          ],
          "explanation": "Visuell observasjon avgrenser ikke alle sensoriske og kjemiske egenskaper."
        }
      ]
    }
  },
  "A76": {
    "id": "A76",
    "method": "Meny, pris og restaurantidentitet",
    "exercise": "Lag fire menyoppføringer med normalisert rettsnavn og originaltekst, pris, kilde og status.",
    "criteria": [
      "Knytt pris til avdeling og meny",
      "bevar enhet og originaltekst",
      "skill gjeldende og historisk oppføring"
    ],
    "source": "spesialist/spesialist-gastronomi.md",
    "model": "spesialist/spesialist-gastronomi-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A76",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A76-1",
          "prompt": "Samme kjede har to avdelinger med ulike priser. Hva er riktig datamodell?",
          "correct": "Bevar avdelingsidentitet og kilde for hver pris.",
          "distractors": [
            "Bruk den laveste prisen for begge.",
            "Bruk gjennomsnittet som menypris.",
            "Knytt bare prisen til kjedenavnet."
          ],
          "explanation": "Pris må knyttes til riktig tilbud."
        },
        {
          "id": "fordypning-A76-2",
          "prompt": "En meny oppgir 499 kr per person for tre retter. Hva kan registreres?",
          "correct": "499 kr per person for den samlede menyen.",
          "distractors": [
            "499 kr for hver enkelt rett.",
            "166,33 kr som bekreftet pris per rett.",
            "499 kr for alle gjestene samlet."
          ],
          "explanation": "Menyens enhet og omfang må bevares."
        },
        {
          "id": "fordypning-A76-3",
          "prompt": "En tredjepartsmeny er nyere enn en offisiell meny uten dato. Hva bør gjøres?",
          "correct": "Undersøk om menyene gjelder samme avdeling og tilbud, og avklar aktualitet og kildekvalitet.",
          "distractors": [
            "Anta at tredjepartsmenyen alltid er gjeldende.",
            "Anta at den offisielle alltid er nyest.",
            "Slå sammen alle priser som aktuelle."
          ],
          "explanation": "Kildeprioritet krever faktisk kontroll av identitet og aktualitet."
        },
        {
          "id": "fordypning-A76-4",
          "prompt": "En menyrett ligner en leksikonrett, men har vesentlig annen tilberedning. Hva er redelig?",
          "correct": "Bevar originalnavn og vurder koblingen som egen klassifiseringsoppgave.",
          "distractors": [
            "Erstatt menyretten med leksikonnavnet uten logg.",
            "Gjør begge oppskriftene identiske.",
            "Fjern originalmenyen fra kilderegisteret."
          ],
          "explanation": "Normalisering må ikke fordreie kildens innhold."
        },
        {
          "id": "fordypning-A76-5",
          "prompt": "En meny oppgir tillegg for ekstra fyll. Hvordan registreres dette?",
          "correct": "Som separat tillegg med pris og vilkår knyttet til grunnretten.",
          "distractors": [
            "Som ny totalpris uten å oppgi grunnrett.",
            "Som pris for hele menyen.",
            "Som obligatorisk tillegg uansett bestilling."
          ],
          "explanation": "Prisdata må bevare hvilke valg som er inkludert."
        },
        {
          "id": "fordypning-A76-6",
          "prompt": "En PDF gjelder sommermeny, og dagens meny er vintermeny. Hva er riktig?",
          "correct": "Bevar sommerversjonen historisk og avklar vintermenyens gyldige oppføringer separat.",
          "distractors": [
            "Slå sammen alle retter som dagens utvalg.",
            "Vis sommerpris hvis den er lavere.",
            "Slett kildeperioden."
          ],
          "explanation": "Sesong og menytype er del av kildeidentiteten."
        }
      ]
    }
  },
  "A77": {
    "id": "A77",
    "method": "Avsluttende gastronomisk artikkelarbeid",
    "exercise": "Lever 500–700 ord, tre kontrollerte kilder, seks flervalgsspørsmål og fire menyoppføringer (eller tydelig merket fiktiv øvingspakke).",
    "criteria": [
      "Dokumenter rettsidentitet og variasjon",
      "skriv presis ikke-reklamerende prosa",
      "kontroller menydata og alle fasiter"
    ],
    "source": "spesialist/spesialist-gastronomi.md",
    "model": "spesialist/spesialist-gastronomi-verksted.md",
    "capstone": true,
    "test": {
      "id": "fordypning-A77",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A77-1",
          "prompt": "En artikkel har tre oppskrifter, men ingen historisk kilde. Hva kan den ikke fastslå?",
          "correct": "Rettens første oppfinnelsessted og år.",
          "distractors": [
            "Ingredienser i de undersøkte oppskriftene.",
            "Forskjeller i tilberedning mellom oppskriftene.",
            "At en bestemt oppskrift bruker en bestemt ingrediens."
          ],
          "explanation": "Oppskrifter er ikke nødvendigvis opphavsdokumentasjon."
        },
        {
          "id": "fordypning-A77-2",
          "prompt": "En pris er registrert uten valuta. Hva må skje før den vises?",
          "correct": "Avklar valuta og menyenhet fra kilden.",
          "distractors": [
            "Anta norske kroner uansett sted.",
            "Vis prisen som et rent tall.",
            "Regn den om uten valutagrunnlag."
          ],
          "explanation": "Pris uten valuta er ufullstendig."
        },
        {
          "id": "fordypning-A77-3",
          "prompt": "En illustrasjon er naturtro, men ikke et fotografi av den aktuelle retten. Hvordan merkes den?",
          "correct": "Som illustrasjon, uten å påstå at den viser restaurantens faktiske servering.",
          "distractors": [
            "Som restaurantens offisielle rettsfoto.",
            "Som dokumentert porsjonsstørrelse.",
            "Som egen smakstest."
          ],
          "explanation": "Illustrasjon og dokumentarisk foto må skilles."
        },
        {
          "id": "fordypning-A77-4",
          "prompt": "Et spørsmål sier hvilken ingrediens alle varianter må ha, men kildene viser unntak. Hva bør endres?",
          "correct": "Avgrens spørsmålet til den dokumenterte varianten eller velg et felles kjennetegn.",
          "distractors": [
            "Fjern unntakene fra artikkelen.",
            "Behold fasit og endre distraktorene.",
            "Gjør spørsmålet vanskeligere med flere ingredienser."
          ],
          "explanation": "Fasit må følge dokumentert variasjon."
        },
        {
          "id": "fordypning-A77-5",
          "prompt": "En restaurant endrer menyen. Hvordan behandles eldre prisdata?",
          "correct": "Bevar datert kildehistorikk og skill den fra den gjeldende oppføringen.",
          "distractors": [
            "Vis begge som samtidig gjeldende uten merking.",
            "Slett all historikk uten kontroll.",
            "Gjør gammel pris til gjennomsnittspris."
          ],
          "explanation": "Historikk og aktuell pris har ulike funksjoner."
        },
        {
          "id": "fordypning-A77-6",
          "prompt": "En artikkel bruker markedsføringsordet premium som objektiv kvalitetsklasse. Hva er riktig?",
          "correct": "Attribuer vurderingen eller erstatt den med dokumenterte egenskaper.",
          "distractors": [
            "Gjør premium til vitenskapelig klassifisering.",
            "Bruk prisen alene som kvalitetsbevis.",
            "Gjenta ordet i alle avsnitt."
          ],
          "explanation": "Kvalitetsvurdering krever definerte kriterier."
        },
        {
          "id": "fordypning-A77-7",
          "prompt": "En student finner et offisielt menynavn, men oppskriften bak navnet er ukjent. Hva bør artikkelen gjøre?",
          "correct": "Bevare originalnavnet og begrense leksikonkoblingen til det som er dokumentert.",
          "distractors": [
            "Fylle inn ingredienser fra en annen restaurant.",
            "Gi rettens opphav ut fra navnet alene.",
            "Klassifisere alle lignende navn som identiske."
          ],
          "explanation": "En menyoppføring er ikke en full oppskrift."
        },
        {
          "id": "fordypning-A77-8",
          "prompt": "En rettsartikkel har tre kilder som alle kopierer samme oppskrift. Hva bør kontrolleres?",
          "correct": "Kildeavhengigheten og om det finnes selvstendig belegg for påstått variasjon eller opphav.",
          "distractors": [
            "At tre lenker automatisk dekker tre tradisjoner.",
            "At den nyeste kopien er originalkilden.",
            "At kopiene bekrefter all historisk informasjon."
          ],
          "explanation": "Kildeantall og selvstendig belegg må skilles."
        }
      ]
    },
    "deliverables": [
      {
        "id": "kilder",
        "label": "Kilde- og variasjonsregister",
        "hint": "Minst tre kontrollerte kilder; skill oppskrift, historisk opphav og rettstype"
      },
      {
        "id": "meny",
        "label": "Fire menyoppføringer",
        "hint": "Originalnavn, avdeling, pris, valuta, enhet, kildedato og status"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Entydig fasit, distraktorer og forklaring"
      },
      {
        "id": "endringer",
        "label": "Endringslogg",
        "hint": "Avgrensede rettelser og dokumentasjonsstatus"
      }
    ],
    "fullModel": "spesialist/sluttarbeid-a77.md"
  },
  "A78": {
    "id": "A78",
    "method": "Nyhetens kjerne og status",
    "exercise": "Skriv tre titler og ingresser for samme sak i tre beslutningsfaser.",
    "criteria": [
      "Angi korrekt beslutningsfase",
      "skriv presis og dekkende ingress",
      "velg relevant betydning fremfor superlativer"
    ],
    "source": "spesialist/spesialist-nyhetsjournalistikk.md",
    "model": "spesialist/spesialist-nyhetsjournalistikk-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A78",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A78-1",
          "prompt": "Et forslag om nedleggelse er sendt på høring. Hvilken tittel holder?",
          "correct": "Kommunen sender forslag om nedleggelse på høring.",
          "distractors": [
            "Kommunen legger ned tilbudet.",
            "Tilbudet er stengt.",
            "Nedleggelsen er gjennomført."
          ],
          "explanation": "Forslag er ikke vedtak eller gjennomføring."
        },
        {
          "id": "fordypning-A78-2",
          "prompt": "Et vedtak fastsetter en startdato i fremtiden. Hva kan oppgis?",
          "correct": "Den vedtatte planlagte startdatoen med riktig status.",
          "distractors": [
            "At tiltaket allerede er gjennomført.",
            "At den forventede effekten er dokumentert.",
            "At alle berørte er enige."
          ],
          "explanation": "Vedtak dokumenterer beslutning, ikke resultat."
        },
        {
          "id": "fordypning-A78-3",
          "prompt": "En tittel lover en stor samfunnseffekt, men saken dokumenterer bare et mindre forsøk. Hva bør gjøres?",
          "correct": "Avgrens tittelen til forsøket og dets dokumenterte omfang.",
          "distractors": [
            "Behold tittelen fordi den vekker interesse.",
            "Fjern omfanget fra ingressen.",
            "Presenter forventningen som gjennomført effekt."
          ],
          "explanation": "Tittelen må ha dekning i saken."
        },
        {
          "id": "fordypning-A78-4",
          "prompt": "To samtidige hendelser er omtalt i en pressemelding. Hvordan velges vinkling?",
          "correct": "Velg den konkrete, dokumenterte endringen med størst relevans for leseren.",
          "distractors": [
            "Velg automatisk den første setningen i pressemeldingen.",
            "Velg hendelsen med lengst sitat.",
            "Gjør begge hendelsene til én årsakskjede."
          ],
          "explanation": "Redaksjonell relevans og belegg styrer vinklingen."
        },
        {
          "id": "fordypning-A78-5",
          "prompt": "Et utvalg anbefaler et tiltak som kommunestyret senere skal behandle. Hvilken tittel er dekkende?",
          "correct": "Utvalget anbefaler tiltaket før kommunestyrets behandling.",
          "distractors": [
            "Kommunestyret vedtar tiltaket.",
            "Tiltaket er iverksatt.",
            "Kommunen måler allerede effekten."
          ],
          "explanation": "Anbefaling, vedtak og iverksettelse er forskjellige statusledd."
        },
        {
          "id": "fordypning-A78-6",
          "prompt": "En rapport offentliggjøres i dag, men undersøker fjorårets hendelser. Hva bør ingressen skille?",
          "correct": "Rapportens publiseringstid og perioden resultatene gjelder.",
          "distractors": [
            "Begge deler som dagens hendelse.",
            "Fjoråret som rapportens sikre publiseringsdato.",
            "Bare rapportens tittel."
          ],
          "explanation": "Nyhetstid og observasjonsperiode må skilles."
        }
      ]
    }
  },
  "A79": {
    "id": "A79",
    "method": "Research, kilder og svarmulighet",
    "exercise": "Bygg en researchplan og et beskyldningskart med spørsmål til berørte parter.",
    "criteria": [
      "Kartlegg kildeavhengighet",
      "velg dokumentasjon for hver påstand",
      "planlegg konkret og reell svarmulighet"
    ],
    "source": "spesialist/spesialist-nyhetsjournalistikk.md",
    "model": "spesialist/spesialist-nyhetsjournalistikk-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A79",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A79-1",
          "prompt": "To ansatte viser samme skjermbilde. Hva er korrekt?",
          "correct": "De kan være to intervjuobjekter, men skjermbildet er ett felles dokumentgrunnlag.",
          "distractors": [
            "De utgjør automatisk to uavhengige dokumenter.",
            "Skjermbildet dokumenterer motivet bak tallene.",
            "To utsagn er tilstrekkelig uansett påstand."
          ],
          "explanation": "Kildeantall og kildeuavhengighet må skilles."
        },
        {
          "id": "fordypning-A79-2",
          "prompt": "En sterk beskyldning tilføyes etter at den berørte har svart. Hva bør vurderes?",
          "correct": "Om den nye konkrete beskyldningen krever ny foreleggelse og kontroll.",
          "distractors": [
            "Om det første svaret automatisk dekker alt.",
            "Om den berørte kan fjernes fra kildelisten.",
            "Om beskyldningen kan gjøres til et spørsmålstegn."
          ],
          "explanation": "Svarmulighet må gjelde det som faktisk skal publiseres."
        },
        {
          "id": "fordypning-A79-3",
          "prompt": "En person ønsker å snakke fortrolig om en sak. Hva må redaksjonen avklare?",
          "correct": "Premissene for samtalen og eventuell bruk av opplysningene.",
          "distractors": [
            "At alle utsagn automatisk kan siteres.",
            "At opplysningene aldri kan kontrolleres.",
            "At fortrolighet er det samme som verifisert sannhet."
          ],
          "explanation": "Intervjupremisser og dokumentasjonsstatus er ulike spørsmål."
        },
        {
          "id": "fordypning-A79-4",
          "prompt": "Et dokument inneholder en parts påstand. Hva kan det alene dokumentere?",
          "correct": "At påstanden ble fremsatt i dokumentet, ikke nødvendigvis at den er sann.",
          "distractors": [
            "At alle utsagn er uavhengig verifisert.",
            "At den omtalte har erkjent skyld.",
            "At andre kilder er overflødige."
          ],
          "explanation": "Dokumentets innhold og påstandens sannhet må skilles."
        },
        {
          "id": "fordypning-A79-5",
          "prompt": "Et intervjuobjekt gir en konkret opplysning de har hørt fra en annen. Hva er neste steg?",
          "correct": "Avklar opphavet og søk førstehåndsbelegg eller relevant dokumentasjon.",
          "distractors": [
            "Siter utsagnet som førstehåndsobservasjon.",
            "Gi opplysningen sikker status fordi intervjuet er opptatt.",
            "Anonymiser kilden og regn påstanden som bekreftet."
          ],
          "explanation": "Intervjusitatet dokumenterer utsagnet, ikke nødvendigvis hendelsen."
        },
        {
          "id": "fordypning-A79-6",
          "prompt": "Et svar fra en berørt virksomhet inneholder en relevant ny tabell. Hva bør redaksjonen gjøre?",
          "correct": "Kontroller tabellens definisjoner og vurder om den endrer hovedpåstanden.",
          "distractors": [
            "Legg den bare ved som svar uansett virkning.",
            "Ignorer den fordi artikkelen er ferdigskrevet.",
            "Bruk den som automatisk full tilbakevisning."
          ],
          "explanation": "Relevant imøtegåelse kan kreve ny faktakontroll."
        }
      ]
    }
  },
  "A80": {
    "id": "A80",
    "method": "Notis, tall og oppdatering",
    "exercise": "Skriv en notis på 60–110 ord og en oppdatert versjon etter nye tall.",
    "criteria": [
      "Kontroller periode og måleenhet",
      "skriv konsentrert uten vurderingsspråk",
      "rett alle berørte visninger"
    ],
    "source": "spesialist/spesialist-nyhetsjournalistikk.md",
    "model": "spesialist/spesialist-nyhetsjournalistikk-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A80",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A80-1",
          "prompt": "200 besøk mot 250 året før. Hva er nedgangen?",
          "correct": "20 prosent.",
          "distractors": [
            "25 prosent.",
            "50 prosent.",
            "10 prosent."
          ],
          "explanation": "Differansen 50 deles på utgangspunktet 250."
        },
        {
          "id": "fordypning-A80-2",
          "prompt": "Tallet korrigeres til 225. Hvilken nedgang gjelder nå?",
          "correct": "10 prosent.",
          "distractors": [
            "20 prosent.",
            "12,5 prosent.",
            "25 prosent."
          ],
          "explanation": "Differansen 25 deles på 250."
        },
        {
          "id": "fordypning-A80-3",
          "prompt": "En notis gjelder en registrering fra mars, men publiseres i april. Hva bør fremgå?",
          "correct": "Når hendelsen eller målingen gjelder, uavhengig av publiseringsdatoen.",
          "distractors": [
            "At hendelsen skjedde i april.",
            "Bare når artikkelen ble skrevet.",
            "At tallene nødvendigvis gjelder hele året."
          ],
          "explanation": "Hendelsestid og publiseringstid er ulike."
        },
        {
          "id": "fordypning-A80-4",
          "prompt": "En korrigert notis ligger fortsatt med feil tittel i notisbåndet. Hva bør skje?",
          "correct": "Oppdater også notisbåndet og andre avledede visninger.",
          "distractors": [
            "La tittelen stå fordi notisen er rettet.",
            "Fjern bare kildelenken.",
            "Legg inn et nytt tall uten sammenheng."
          ],
          "explanation": "Rettelser må følge opplysningen gjennom publiseringsflatene."
        },
        {
          "id": "fordypning-A80-5",
          "prompt": "En notis oppgir 30 færre klager, men mangler utgangspunkt og periode. Hva bør tilføyes?",
          "correct": "Sammenligningsperioden og utgangspunktet, slik at endringen kan forstås.",
          "distractors": [
            "En dramatisk vurdering av utviklingen.",
            "Et bilde av en vilkårlig bygning.",
            "Et årsakssitat uten tallgrunnlag."
          ],
          "explanation": "Tallnyheter trenger sammenligningskontekst."
        },
        {
          "id": "fordypning-A80-6",
          "prompt": "En løpende notis får ny bekreftet informasjon uten at den første versjonen var feil. Hva er mest presist?",
          "correct": "Oppdater saken med tidspunkt og ny status; skill dette fra rettelse av en feil.",
          "distractors": [
            "Merk alltid alle oppdateringer som feilretting.",
            "Slett tidspunktet for den nye informasjonen.",
            "Behold bare første versjon."
          ],
          "explanation": "Oppdatering og rettelse har forskjellige funksjoner."
        }
      ]
    }
  },
  "A81": {
    "id": "A81",
    "method": "Avsluttende redaksjonell artikkelmappe",
    "exercise": "Lever 500–800 ord nyhetsartikkel, notis på 60–110 ord, påstands- og kildelogg, kontaktplan, tittel/ingress og én begrunnet oppdatering. Bruk faktiske kontrollerte kilder eller merk alt som fiktivt.",
    "criteria": [
      "Lever de avtalte sjangrene",
      "dokumenter påstander og svarmulighet",
      "vis sporbar rettelse og korrekt tittel"
    ],
    "source": "spesialist/spesialist-nyhetsjournalistikk.md",
    "model": "spesialist/spesialist-nyhetsjournalistikk-verksted.md",
    "capstone": true,
    "test": {
      "id": "fordypning-A81",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A81-1",
          "prompt": "En artikkel sier at et planlagt forsøk har gitt positive resultater. Hva må rettes?",
          "correct": "Skill vedtak og forventning fra målte resultater.",
          "distractors": [
            "Gjør overskriften mindre kategorisk uten å rette brødteksten.",
            "Gi forventningen status som resultat.",
            "Utelat forsøkets dato."
          ],
          "explanation": "Resultater må være målt før de omtales som faktiske."
        },
        {
          "id": "fordypning-A81-2",
          "prompt": "Et sitat forkortes slik at en viktig betingelse forsvinner. Hva er riktig?",
          "correct": "Gjeninnfør betingelsen eller velg en korrekt avgrenset gjengivelse.",
          "distractors": [
            "Behold sitatet fordi ordene er autentiske.",
            "Forkort også svaret til motparten.",
            "Merk sitatet som et sammendrag uten å rette meningen."
          ],
          "explanation": "Ordrett utdrag kan likevel fordreie meningen."
        },
        {
          "id": "fordypning-A81-3",
          "prompt": "En pressemelding oppgir et budsjett, et vedtak viser en annen sum. Hva bør gjøres?",
          "correct": "Undersøk hvilke poster og perioder tallene gjelder før de sammenlignes.",
          "distractors": [
            "Velg automatisk høyeste sum.",
            "Regn gjennomsnittet som korrekt budsjett.",
            "Bruk begge uten forklaring."
          ],
          "explanation": "Tallkonflikt kan skyldes ulike definisjoner."
        },
        {
          "id": "fordypning-A81-4",
          "prompt": "En sterk beskyldning er ikke tilstrekkelig dokumentert ved fristen. Hva er best?",
          "correct": "Utsett eller avgrens publiseringen slik at ubekreftet skyld ikke fremmes som faktum.",
          "distractors": [
            "Publiser sikkert fordi den berørte fikk svare.",
            "Bruk et spørsmålstegn som eneste vern.",
            "Publiser anonymt uten ytterligere kontroll."
          ],
          "explanation": "Svarmulighet erstatter ikke dokumentasjon."
        },
        {
          "id": "fordypning-A81-5",
          "prompt": "En sak har korrekt brødtekst, men delingsbildet overdriver konklusjonen. Hva skal vurderes?",
          "correct": "Sammenhengen mellom tittel, bilde, delingsvisning og dokumentert innhold.",
          "distractors": [
            "Bare bildets tekniske oppløsning.",
            "Bare antallet klikk.",
            "Om den riktige brødteksten gjør alt annet irrelevant."
          ],
          "explanation": "Publiseringsflater har selvstendig informasjonsvirkning."
        },
        {
          "id": "fordypning-A81-6",
          "prompt": "En oppdatering endrer hovedkonklusjonen. Hva kreves?",
          "correct": "Synlig korrigering av konklusjon og berørte tekstledd, med forklaring.",
          "distractors": [
            "Bare stille endring av dato.",
            "Behold gammel konklusjon og legg nytt tall nederst.",
            "Slett rettelsesloggen."
          ],
          "explanation": "Vesentlige rettelser skal være forståelige."
        },
        {
          "id": "fordypning-A81-7",
          "prompt": "En nyhetsartikkel oppgir vedtatt budsjettramme som faktisk utgift. Hva bør revisjonen gjøre?",
          "correct": "Skille planlagt ramme fra senere dokumenterte utgifter i alle tekstflater.",
          "distractors": [
            "Bare endre valutasymbolet.",
            "Bruke rammen som faktisk utgift så lenge tiltaket er vedtatt.",
            "Utelate budsjettet fra kildeloggen."
          ],
          "explanation": "Budsjett og regnskap dokumenterer ulike forhold."
        },
        {
          "id": "fordypning-A81-8",
          "prompt": "Et kontaktforsøk får ikke svar før fristen. Hva kan loggen fastslå?",
          "correct": "Kanal, tidspunkt, konkrete spørsmål og manglende svar; ikke motivet for tausheten.",
          "distractors": [
            "At den berørte erkjenner beskyldningen.",
            "At alle opplysninger derfor er verifisert.",
            "At ny kontakt aldri kan være nødvendig."
          ],
          "explanation": "Manglende svar avgjør ikke påstandens sannhet."
        }
      ]
    },
    "deliverables": [
      {
        "id": "notis",
        "label": "Kortnotis",
        "hint": "60–110 ord med tittel, måleenhet, hendelsestid og status"
      },
      {
        "id": "kilder",
        "label": "Påstands- og kildelogg",
        "hint": "Kilde, opphav, belegg og åpne kontrollspørsmål"
      },
      {
        "id": "kontakt",
        "label": "Kontakt- og svarplan",
        "hint": "Konkrete spørsmål, premisser, svarfrist og behandling av svaret. Bruk ikke fortrolige opplysninger."
      },
      {
        "id": "oppdatering",
        "label": "Oppdatering og rettelse",
        "hint": "Vis ny informasjon, berørte tekstledd og begrunnelse"
      }
    ],
    "fullModel": "spesialist/sluttarbeid-a81.md"
  },
  "A82": {
    "id": "A82",
    "method": "Nærlesning og tekstbelegg",
    "exercise": "Skriv en nærlesning på 200–300 ord av et kort utdrag.",
    "criteria": [
      "Siter eller beskriv presise teksttrekk",
      "begrunn tolkningen",
      "avgrens hva utdraget ikke avgjør"
    ],
    "source": "spesialist/spesialist-litteraturkritikk.md",
    "model": "spesialist/spesialist-litteraturkritikk-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A82",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A82-1",
          "prompt": "Hvilket utsagn er en direkte tekstobservasjon?",
          "correct": "En av de to koppene blir satt tilbake i skapet.",
          "distractors": [
            "Hun er redd for å bli forlatt.",
            "Forfatteren ønsket å kritisere ekteskapet.",
            "Alle lesere vil oppleve sorg."
          ],
          "explanation": "Observasjonen kan kontrolleres direkte mot utdraget."
        },
        {
          "id": "fordypning-A82-2",
          "prompt": "To plausible tolkninger støttes ulikt av teksten. Hva bør kritikken gjøre?",
          "correct": "Sammenligne tekstbelegget og begrunne hvilken lesning som står sterkest.",
          "distractors": [
            "Gi dem lik vekt fordi begge er tenkelige.",
            "Velg den mest oppsiktsvekkende.",
            "Tilskriv forfatteren begge som sikre intensjoner."
          ],
          "explanation": "Tolkninger kan vurderes etter konkret belegg."
        },
        {
          "id": "fordypning-A82-3",
          "prompt": "En kritiker har lest en oversettelse. Hva skal angis ved språkanalyse?",
          "correct": "Hvilken utgave og oversettelse som er undersøkt.",
          "distractors": [
            "At oversettelsens ordvalg alltid er originalens.",
            "At originalspråket er irrelevant i alle analyser.",
            "At forfatteren selv har valgt oversettelsens ord."
          ],
          "explanation": "Tekstgrunnlaget avgrenser språklige slutninger."
        },
        {
          "id": "fordypning-A82-4",
          "prompt": "En vurdering bygger bare på romanens åpningsside. Hva er redelig?",
          "correct": "Avgrens vurderingen til åpningen og ikke hevde full verkanalyse.",
          "distractors": [
            "Gi hele romanen en sikker komposisjonsdom.",
            "Anta at slutten gjentar åpningen.",
            "Bruk en filmatisering som belegg for romanens ordlyd."
          ],
          "explanation": "Leseomfanget må fremgå."
        },
        {
          "id": "fordypning-A82-5",
          "prompt": "Et utdrag har en repeterende lyd, men oversettelsen bruker ulike ord. Hva bør analysen av originalens rytme gjøre?",
          "correct": "Kontrollere originalteksten eller avgrense vurderingen til den leste oversettelsen.",
          "distractors": [
            "Gjøre oversettelsens rytme til sikker originalrytme.",
            "Utelate opplysning om utgave.",
            "Tilskrive oversetterens valg direkte til forfatteren."
          ],
          "explanation": "Språklige slutninger må følge faktisk tekstgrunnlag."
        },
        {
          "id": "fordypning-A82-6",
          "prompt": "En kritiker finner en metafor, men argumentet handler om perspektiv. Hva gir best nærlesning?",
          "correct": "Forklar hvordan metaforen faktisk virker i perspektivet, eller velg et mer relevant tekstbelegg.",
          "distractors": [
            "Gi metaforen symbolsk betydning uten kontekst.",
            "Legg den til fordi sitater alltid styrker en analyse.",
            "Erstatt perspektivanalysen med referat."
          ],
          "explanation": "Belegg må belyse den konkrete tesen."
        }
      ]
    }
  },
  "A83": {
    "id": "A83",
    "method": "Komposisjon, perspektiv og sjanger",
    "exercise": "Lag et perspektiv- og tidskart, og skriv en begrunnet komposisjonsanalyse.",
    "criteria": [
      "Kartlegg hendelses- og fremstillingsrekkefølge",
      "analyser perspektivgrensen",
      "knytt vurderingen til kompositorisk funksjon"
    ],
    "source": "spesialist/spesialist-litteraturkritikk.md",
    "model": "spesialist/spesialist-litteraturkritikk-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A83",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A83-1",
          "prompt": "En novelle begynner ved slutten av hendelsesforløpet. Hva må kritikken undersøke?",
          "correct": "Hvordan rekkefølgen påvirker leserens kunnskap og forståelse.",
          "distractors": [
            "Om all kronologisk avvik er feil.",
            "Om slutten derfor er oppdiktet.",
            "Om forfatteren kjenner historiske årstall."
          ],
          "explanation": "Fremstillingsrekkefølge er et litterært virkemiddel."
        },
        {
          "id": "fordypning-A83-2",
          "prompt": "En jeg-forteller tilskriver en annen person et motiv. Hva er tekstnært?",
          "correct": "Undersøk om motivet er fortellerens slutning eller bekreftet av andre tekstlige forhold.",
          "distractors": [
            "Behandle det som automatisk allvitende informasjon.",
            "Tilskriv motivet direkte til forfatteren.",
            "Avvis hele fortellingen som falsk."
          ],
          "explanation": "Fortellerens kunnskap kan være begrenset."
        },
        {
          "id": "fordypning-A83-3",
          "prompt": "En detalj gjentas i slutten med ny funksjon. Hva gir den betydning?",
          "correct": "Forbindelsen til tidligere situasjon og det leseren nå vet.",
          "distractors": [
            "At ordet står like mange ganger i hvert kapittel.",
            "At alle gjentakelser nødvendigvis er symboler.",
            "At slutten inneholder en generell moral."
          ],
          "explanation": "Motivfunksjon avhenger av komposisjon."
        },
        {
          "id": "fordypning-A83-4",
          "prompt": "En roman bruker langsomme beskrivelser. Hva bør vurderes?",
          "correct": "Om tempoet har en funksjon for miljø, perspektiv eller spenning i verket.",
          "distractors": [
            "Om alle beskrivelser kan fjernes som sjangerfeil.",
            "Om romanen bør måles mot en kortnotis.",
            "Om langsomt tempo alltid betyr dårlig prosa."
          ],
          "explanation": "Estetisk vurdering krever sjanger- og funksjonsbevissthet."
        },
        {
          "id": "fordypning-A83-5",
          "prompt": "Fortellingen lar leseren vite noe hovedpersonen ikke vet. Hva bør kartet vise?",
          "correct": "Forskjellen mellom leserens kunnskapsposisjon og karakterens på det aktuelle tidspunktet.",
          "distractors": [
            "At hovedpersonen dermed forteller usant.",
            "At alle fortellere er allvitende.",
            "At hendelsesrekkefølgen må være feil."
          ],
          "explanation": "Kunnskapsforskjeller kan skape forventning og ironi."
        },
        {
          "id": "fordypning-A83-6",
          "prompt": "En rammefortelling vender tilbake til åpningen, men endrer fortellerens vurdering. Hva er relevant?",
          "correct": "Hvordan den indre fortellingen gir rammen ny funksjon.",
          "distractors": [
            "Om rammen og hovedfortellingen har lik lengde.",
            "Om tilbakevendingen inneholder flest mulig symboler.",
            "Om rammen kan dateres historisk uten kilder."
          ],
          "explanation": "Ramme og indre fortelling kan endre hverandres betydning."
        }
      ]
    }
  },
  "A84": {
    "id": "A84",
    "method": "Vurdering, sammenligning og kritikerstemme",
    "exercise": "Skriv en kort anmeldelse med tydelig vurderingskriterium og ett relevant motargument.",
    "criteria": [
      "Formuler vurdering med tekstbelegg",
      "prøv relevant motargument",
      "skill preferanse fra påstand om verket"
    ],
    "source": "spesialist/spesialist-litteraturkritikk.md",
    "model": "spesialist/spesialist-litteraturkritikk-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A84",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A84-1",
          "prompt": "En anmeldelse sier bare at boken er kjedelig. Hva styrker vurderingen?",
          "correct": "Vis hvilke tekstlige valg som gir reaksjonen, og vurder deres mulige funksjon.",
          "distractors": [
            "Legg inn flere synonymer for kjedelig.",
            "Oppgi forfatterens privatliv som årsak.",
            "Gjør egen reaksjon til alle leseres reaksjon."
          ],
          "explanation": "Kritisk vurdering trenger begrunnelse."
        },
        {
          "id": "fordypning-A84-2",
          "prompt": "En kritiker sammenligner en novelle og en roman. Hva er relevant?",
          "correct": "Et avgrenset sammenligningspunkt som perspektiv, motiv eller komposisjon.",
          "distractors": [
            "Bare sidetallet som kvalitetsmål.",
            "At forfatterne har samme alder.",
            "At begge må bruke identisk fortellerform."
          ],
          "explanation": "Sammenligning krever et begrunnet kriterium."
        },
        {
          "id": "fordypning-A84-3",
          "prompt": "En kritiker misliker en sjanger. Hva er redelig?",
          "correct": "Gjør kriteriene tydelige og undersøk om verket lykkes på egne premisser.",
          "distractors": [
            "Erklær alle verk i sjangeren mislykket.",
            "Utelat alle styrker.",
            "Tilskriv lesere av sjangeren dårlig dømmekraft."
          ],
          "explanation": "Preferanse er ikke alene en faglig vurdering."
        },
        {
          "id": "fordypning-A84-4",
          "prompt": "En positiv vurdering møter et godt begrunnet motargument. Hva bør kritikken gjøre?",
          "correct": "Undersøk om motargumentet avgrenser eller endrer vurderingen.",
          "distractors": [
            "Utelat motargumentet fordi konklusjonen er positiv.",
            "Gjør det til et angrep på kritikeren.",
            "Bytt vurderingskriterium uten forklaring."
          ],
          "explanation": "Kritisk redelighet innebærer reviderbare begrunnelser."
        },
        {
          "id": "fordypning-A84-5",
          "prompt": "En kritiker roser språklig økonomi, men mener en viktig scene blir uforståelig. Hva er en holdbar vurdering?",
          "correct": "Skille virksom knapphet fra manglende nødvendig orientering med konkrete eksempler.",
          "distractors": [
            "Kreve at alle scener er like lange.",
            "Trekke all ros tilbake uten å vurdere funksjonen.",
            "Bruke egen preferanse som universell norm."
          ],
          "explanation": "Kritikk kan identifisere ulike kvaliteter i samme grep."
        },
        {
          "id": "fordypning-A84-6",
          "prompt": "Et verk sammenlignes med et annet bare fordi begge er korte. Hva bør styrkes?",
          "correct": "Angi en relevant egenskap, eksempelvis hvordan begge organiserer et vendepunkt.",
          "distractors": [
            "Ranger verkene etter antall ord.",
            "Gi dem samme karakter uten analyse.",
            "Gjør lengden til bevis for samme sjanger."
          ],
          "explanation": "Sammenligning trenger et meningsfullt felles kriterium."
        }
      ]
    }
  },
  "A85": {
    "id": "A85",
    "method": "Avsluttende litteraturkritisk essay",
    "exercise": "Lever 800–1200 ord om et selvvalgt verk eller tydelig avgrenset utdrag. Inkluder tese, minst fire tekstbelegg, alternativ tolkning, begrunnet vurdering, revisjon og seks fagspørsmål.",
    "criteria": [
      "Dokumenter utgave og leseomfang",
      "argumenter med konkrete tekstbelegg og alternative lesninger",
      "begrunn estetisk vurdering og revisjon"
    ],
    "source": "spesialist/spesialist-litteraturkritikk.md",
    "model": "spesialist/spesialist-litteraturkritikk-verksted.md",
    "capstone": true,
    "test": {
      "id": "fordypning-A85",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A85-1",
          "prompt": "En kritiker finner ett tilbakevendende ord i et utdrag. Hva er mest redelig?",
          "correct": "Undersøk dets plassering og funksjon før det gjøres til hele verkets hovedmotiv.",
          "distractors": [
            "Fastslå umiddelbart forfatterens intensjon.",
            "Gjør ordet til en universell symbolfasit.",
            "Utelat all sammenheng."
          ],
          "explanation": "Motivtolkning krever tekstlig funksjon."
        },
        {
          "id": "fordypning-A85-2",
          "prompt": "En annen lesning passer bedre til to sentrale passasjer. Hva bør skje?",
          "correct": "Revider eller avgrens den første tolkningen med begrunnelse.",
          "distractors": [
            "Utelat passasjene.",
            "Behold begge som sikre fakta om forfatteren.",
            "Endre sitatene."
          ],
          "explanation": "Tolkningen skal tåle relevant motbelegg."
        },
        {
          "id": "fordypning-A85-3",
          "prompt": "En tekstkritikk gjelder bare et engelsk utdrag fra en fransk roman. Hva kan den ikke hevde?",
          "correct": "At hele den franske originalens ordvalg er selvstendig undersøkt.",
          "distractors": [
            "At utdraget har en konkret komposisjon.",
            "At oversettelsen kan analyseres som tekst.",
            "At tolkningen kan avgrenses til utdraget."
          ],
          "explanation": "Kildeomfang og språk må bevares."
        },
        {
          "id": "fordypning-A85-4",
          "prompt": "En anmeldelse beskriver en karakter som om vedkommende var en faktisk person. Hva bør skilles?",
          "correct": "Fiktiv fremstilling, kritikerens tolkning og eventuelle dokumenterte biografiske forhold.",
          "distractors": [
            "Bare bokas tittel og omslag.",
            "Karakter og forfatter som samme identitet.",
            "Fiksjon og fakta som samme dokumentasjonsstatus."
          ],
          "explanation": "Fiktiv karakter er ikke automatisk historisk dokumentasjon."
        },
        {
          "id": "fordypning-A85-5",
          "prompt": "En kritiker bruker et langt sitat som erstatning for analyse. Hva bør revideres?",
          "correct": "Velg nødvendige korte tekstbelegg og forklar hvordan de underbygger vurderingen.",
          "distractors": [
            "Gjør sitatet lengre.",
            "Fjern alle kildeangivelser.",
            "Bruk sitatet som eneste konklusjon."
          ],
          "explanation": "Nærlesning er begrunnet analyse, ikke reproduksjon."
        },
        {
          "id": "fordypning-A85-6",
          "prompt": "En vurdering av slutten motsies av et tidligere motiv som kritikeren overså. Hva er faglig riktig?",
          "correct": "Innarbeid motivet og vurder om komposisjonsanalysen må endres.",
          "distractors": [
            "Behold vurderingen uendret fordi teksten er ferdig.",
            "Skjul motivet i en fotnote uten analyse.",
            "Gi motivet en annen ordlyd."
          ],
          "explanation": "Kritikk er reviderbar i møte med tekstbelegg."
        },
        {
          "id": "fordypning-A85-7",
          "prompt": "En kritisk tese hevder at alle motivdetaljer uttrykker samme tema. En sentral detalj passer dårlig. Hva bør gjøres?",
          "correct": "Undersøk detaljens selvstendige funksjon og avgrens tesen hvis nødvendig.",
          "distractors": [
            "Tving detaljen inn i samme tolkning.",
            "Fjern detaljen fra tekstgrunnlaget.",
            "Erstatt den med et konstruert sitat."
          ],
          "explanation": "En tese må prøves mot relevante tekstlige moteksempler."
        },
        {
          "id": "fordypning-A85-8",
          "prompt": "En student har skrevet et langt essay, men bare lest utdrag. Hva er faglig riktig?",
          "correct": "Oppgi omfanget og begrens vurderingen til det leste materialet.",
          "distractors": [
            "Gi full verkdom fordi essayet oppfyller lengdekravet.",
            "Skjul at teksten er et utdrag.",
            "Bruk et sammendrag som erstatning for egen nærlesning."
          ],
          "explanation": "Lengde er ikke dokumentasjon på leseomfang."
        }
      ]
    },
    "deliverables": [
      {
        "id": "tekstgrunnlag",
        "label": "Utgave og leseomfang",
        "hint": "Forfatter, verk, utgave, eventuelt oversettelse og faktisk lest omfang"
      },
      {
        "id": "tekstbelegg",
        "label": "Tekstbelegg og alternativ lesning",
        "hint": "Minst fire henvisninger med forklaring, samt en konkurrerende tolkning"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Spørsmål, svaralternativer, fasit og forklaring"
      },
      {
        "id": "vurdering",
        "label": "Revisjons- og vurderingsnotat",
        "hint": "Kriterier, motbelegg og endret vurdering"
      }
    ],
    "fullModel": "spesialist/sluttarbeid-a85.md"
  },
  "A86": {
    "id": "A86",
    "method": "Visuell tese før motiv",
    "exercise": "Lag tre originale motivskisser med samme tese og velg én etter en leserprøve.",
    "criteria": [
      "Avgrens én visuell tese",
      "lag tre selvstendige ideer",
      "prøv lesbarhet uten tittel"
    ],
    "source": "spesialist/spesialist-avistegning.md",
    "model": "spesialist/spesialist-avistegning-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A86",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A86-1",
          "prompt": "Hva skiller emne fra visuell tese?",
          "correct": "Emnet er det bildet handler om; tesen er den bestemte sammenhengen eller motsetningen bildet fremstiller.",
          "distractors": [
            "Emnet er alltid en person og tesen alltid et sted.",
            "Tesen er bare tegningens tittel.",
            "Emnet må være identisk med illustrasjonens farger."
          ],
          "explanation": "Tesen gir retning til motivvalget."
        },
        {
          "id": "fordypning-A86-2",
          "prompt": "En tegning forstås bare når tittelen leses. Hva bør prøves først?",
          "correct": "Om handling og gjenstander kan gjøre hovedsituasjonen mer selvstendig lesbar.",
          "distractors": [
            "Om tittelen kan bli dobbelt så lang.",
            "Om alle detaljer kan få etiketter.",
            "Om tegningen kan gis flere temaer."
          ],
          "explanation": "Bildet bør bidra med selvstendig visuell mening."
        },
        {
          "id": "fordypning-A86-3",
          "prompt": "To ideer har samme tese. Hva er et egnet valgkriterium?",
          "correct": "Hvor presist og lesbart motivet uttrykker den konkrete motsetningen.",
          "distractors": [
            "Hvilken idé har flest gjenstander.",
            "Hvilken idé er mest lik en kjent tegning.",
            "Hvilken idé har lengst forklaring."
          ],
          "explanation": "Komposisjon skal tjene tesen."
        },
        {
          "id": "fordypning-A86-4",
          "prompt": "En skisse bygger på en annen kunstners verk. Hva bør gjøres?",
          "correct": "Utvikle et selvstendig motiv og avklar eventuelt bruksgrunnlag for faktisk gjenbruk.",
          "distractors": [
            "Kopier motivet og bytt bare signatur.",
            "Behandle all offentlig kunst som fri for alle bruksbegrensninger.",
            "Skjul inspirasjonen med et nytt navn."
          ],
          "explanation": "Originalitet og rettighetsgrunnlag må vurderes."
        },
        {
          "id": "fordypning-A86-5",
          "prompt": "En tegning om en stengt dør har et komplisert bakgrunnsmotiv uten forbindelse til tesen. Hva er best?",
          "correct": "Prøv å fjerne bakgrunnen og se om hovedmotivet blir mer lesbart.",
          "distractors": [
            "Gjør bakgrunnen enda mer detaljert.",
            "Flytt tesen til en lang bildetekst.",
            "Gi døren et mer dramatisk navn."
          ],
          "explanation": "Visuell idé må prioriteres gjennom komposisjonen."
        },
        {
          "id": "fordypning-A86-6",
          "prompt": "Tre motivforslag bruker samme klisjé med ulik farge. Hva bør studenten gjøre?",
          "correct": "Utvikle tre faktisk forskjellige visuelle relasjoner eller handlinger.",
          "distractors": [
            "Regne fargene som tre uavhengige ideer.",
            "Velge den mest mettede fargen.",
            "Kopiere et kjent motiv for å spare arbeid."
          ],
          "explanation": "Idévariasjon gjelder visuell løsning, ikke bare overflate."
        }
      ]
    }
  },
  "A87": {
    "id": "A87",
    "method": "Komposisjon, kontrast og billedøkonomi",
    "exercise": "Lag tre komposisjonsvarianter, prøv dem i miniatyr og begrunn revisjonen.",
    "criteria": [
      "Etabler tydelig blikkhierarki",
      "bruk kontrast med funksjon",
      "dokumenter revisjon etter leserprøve"
    ],
    "source": "spesialist/spesialist-avistegning.md",
    "model": "spesialist/spesialist-avistegning-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A87",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A87-1",
          "prompt": "En hovedfigur er tydelig, men handlingen er uforståelig. Hva bør revideres?",
          "correct": "Forbindelsen mellom figuren og de gjenstandene som bærer situasjonen.",
          "distractors": [
            "Bare figurens størrelse.",
            "Bare tegningens ramme.",
            "Alle farger samtidig uten å undersøke handlingen."
          ],
          "explanation": "Synlighet er ikke det samme som forståelse."
        },
        {
          "id": "fordypning-A87-2",
          "prompt": "Et symbol trekker mer oppmerksomhet enn tegningens tese. Hva bør vurderes?",
          "correct": "Reduser eller omplasser symbolet dersom det ikke har en nødvendig funksjon.",
          "distractors": [
            "Gjør symbolet større fordi det blir lagt merke til.",
            "Gi alle andre symboler samme størrelse.",
            "Flytt tesen til en lang bildetekst."
          ],
          "explanation": "Visuell økonomi krever prioritering."
        },
        {
          "id": "fordypning-A87-3",
          "prompt": "Hvorfor teste en avistegning i miniatyr?",
          "correct": "For å undersøke om hovedmotiv og kontrast overlever liten visningsflate.",
          "distractors": [
            "For å bevise at alle detaljer er historisk riktige.",
            "For å avgjøre kunstnerens intensjon.",
            "For å erstatte all faglig vurdering."
          ],
          "explanation": "Størrelsestest undersøker en konkret presentasjonsbetingelse."
        },
        {
          "id": "fordypning-A87-4",
          "prompt": "En leserprøve gir ulike tolkninger. Hva er mest nyttig?",
          "correct": "Undersøk hvilke visuelle holdepunkter som leder til tolkningene, og om hovedsituasjonen er tydelig.",
          "distractors": [
            "Krev at alle lesere har identisk politisk standpunkt.",
            "Avvis alle lesere som ikke forstår tittelen.",
            "Konkluder med at enhver tvetydighet er feil."
          ],
          "explanation": "Lesbarhet og tolkningsrom er ulike kvaliteter."
        },
        {
          "id": "fordypning-A87-5",
          "prompt": "En miniatyrtest viser at et lite rødt symbol overskygger handlingen. Hva er riktig revisjon?",
          "correct": "Juster kontrasten eller plasseringen i forhold til hovedhandlingen.",
          "distractors": [
            "Gjør alle symboler røde.",
            "Fjern tittelen og behold hierarkiet uendret.",
            "Øk antall detaljer."
          ],
          "explanation": "Kontrast skal styre oppmerksomhet mot tesen."
        },
        {
          "id": "fordypning-A87-6",
          "prompt": "Et motiv er lesbart stort, men linjene forsvinner i mobilvisning. Hva bør prøves?",
          "correct": "Forenkle detaljene og juster strektykkelse med ny størrelsestest.",
          "distractors": [
            "Øk bare bildeoppløsningen uten å vurdere visningsstørrelse.",
            "Legg inn en forklarende tekst over bildet.",
            "Gjør alle konturer tynnere."
          ],
          "explanation": "Visningsformat påvirker praktisk lesbarhet."
        }
      ]
    }
  },
  "A88": {
    "id": "A88",
    "method": "Satire, bildestatus og redaksjonelt ansvar",
    "exercise": "Utvikle én situasjonssatire og én nøytral illustrasjonsbeskrivelse. Vurder identifikasjon, påstandsinnhold og bildebruk.",
    "criteria": [
      "Skill satire fra dokumentasjon",
      "vurder personidentifikasjon og belastning",
      "merk illustrasjon og avklar faktisk bruksgrunnlag"
    ],
    "source": "spesialist/spesialist-avistegning.md",
    "model": "spesialist/spesialist-avistegning-verksted.md",
    "capstone": false,
    "test": {
      "id": "fordypning-A88",
      "version": 1,
      "attemptSize": 3,
      "questions": [
        {
          "id": "fordypning-A88-1",
          "prompt": "En tegning viser en navngitt person som stjeler penger, mens saken bare dokumenterer et budsjettavvik. Hva er problemet?",
          "correct": "Bildet tilfører en sterk faktisk beskyldning som ikke er belagt.",
          "distractors": [
            "Det er uproblematisk fordi det er en tegning.",
            "Budsjettavvik beviser alltid tyveri.",
            "En humoristisk tittel opphever påstandens innhold."
          ],
          "explanation": "Visuell kommentar kan også fremsette konkrete beskyldninger."
        },
        {
          "id": "fordypning-A88-2",
          "prompt": "En naturtro tegning viser et historisk bygg. Hva bør merkes hvis den kan forveksles med et foto?",
          "correct": "At det er en illustrasjon, med relevant avgrensning av rekonstruksjonen.",
          "distractors": [
            "At den er et autentisk arkivfoto.",
            "At alle detaljer er dokumentert uansett grunnlag.",
            "At bygget må ha sett nøyaktig slik ut."
          ],
          "explanation": "Bildestatus skal være redelig."
        },
        {
          "id": "fordypning-A88-3",
          "prompt": "En satirisk person er ikke navngitt, men lett gjenkjennelig lokalt. Hva må vurderes?",
          "correct": "Den samlede identifiseringsrisikoen og hva motivet faktisk tilskriver personen.",
          "distractors": [
            "Bare om fullt navn står i bildet.",
            "Om tegningen har signatur.",
            "Om tittelens skrifttype er nøytral."
          ],
          "explanation": "Identifisering kan skje uten navn."
        },
        {
          "id": "fordypning-A88-4",
          "prompt": "Et museum publiserer et verkbilde. Hva følger ikke automatisk?",
          "correct": "At enhver redaksjon kan gjenbruke bildet uten å undersøke bruksgrunnlaget.",
          "distractors": [
            "At museet kan være en kilde til objektidentitet.",
            "At katalogopplysninger kan undersøkes.",
            "At verket har et dokumentert medium."
          ],
          "explanation": "Tilgang og bruksrett er forskjellige forhold."
        },
        {
          "id": "fordypning-A88-5",
          "prompt": "En kommentar om ventetid viser en identifiserbar saksbehandler med et symbol for latskap. Hva må vurderes?",
          "correct": "Om bildet tilskriver personen et motiv eller en handling som ikke er belagt.",
          "distractors": [
            "Bare om personen er tegnet naturtro.",
            "Om tegningen blir morsommere med navn.",
            "At satire automatisk fritar fra faktakrav."
          ],
          "explanation": "Billedspråk kan fremsette belastende påstander."
        },
        {
          "id": "fordypning-A88-6",
          "prompt": "En illustrasjon av en restaurant bygger på en generell fasademodell, ikke det aktuelle lokalet. Hva er redelig?",
          "correct": "Merk den som generell illustrasjon og unngå å presentere den som dokumentasjon av fasaden.",
          "distractors": [
            "Bruk den som bekreftet bilde av avdelingen.",
            "Fjern merking fordi stilen er naturtro.",
            "Kall den et arkivfoto."
          ],
          "explanation": "Bildets faktiske dokumentasjonsstatus må være tydelig."
        }
      ]
    }
  },
  "A89": {
    "id": "A89",
    "method": "Avsluttende avistegningsmappe",
    "exercise": "Lag tre ferdige avistegninger, minst tre idéutkast per motiv, miniatyrtest, kort faglig begrunnelse og seks flervalgsspørsmål. Før opp kilder til konkrete faktapåstander, identifikasjonsrisiko og eventuelle rettigheter.",
    "criteria": [
      "Lever tre originale ferdige motiv",
      "dokumenter blikkbane og revisjon",
      "kontroller faktapåstander, identifikasjon og bildestatus"
    ],
    "source": "spesialist/spesialist-avistegning.md",
    "model": "spesialist/spesialist-avistegning-verksted.md",
    "capstone": true,
    "test": {
      "id": "fordypning-A89",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A89-1",
          "prompt": "En ferdig tegning har en utydelig tese. Hva bør gjøres før publisering?",
          "correct": "Revider motivets konkrete handling og test lesbarhet, ikke bare overskriften.",
          "distractors": [
            "Legg til tre nye temaer.",
            "Gi alle detaljer større kontrast.",
            "Behold tegningen fordi den er teknisk pen."
          ],
          "explanation": "Visuell kvalitet omfatter kommunikativ funksjon."
        },
        {
          "id": "fordypning-A89-2",
          "prompt": "En tegning overdriver antall papirer for å uttrykke dokumentert ventetid. Hva må vurderes?",
          "correct": "Om overdrivelsen er lesbar som kommentar og ikke gir en misvisende konkret faktapåstand.",
          "distractors": [
            "Om all overdrivelse automatisk er fotografisk dokumentasjon.",
            "Om satire gjør kildekontroll irrelevant.",
            "Om papirmengden skal presenteres som målt statistikk."
          ],
          "explanation": "Satirisk form må ikke forveksles med faktadokumentasjon."
        },
        {
          "id": "fordypning-A89-3",
          "prompt": "En gjenkjennelig person tilskrives et udokumentert motiv i en bildetekst. Hva bør skje?",
          "correct": "Fjern eller dokumenter tilskrivningen og vurder samlet bilde og tekst.",
          "distractors": [
            "Behold teksten fordi selve tegningen er anonym.",
            "Gjør motivet enda mer dramatisk.",
            "Publiser bare på delingsflaten."
          ],
          "explanation": "Bildetekst er også en redaksjonell påstand."
        },
        {
          "id": "fordypning-A89-4",
          "prompt": "En leser ser et motiv i miniatyr, men misforstår relasjonen mellom to figurer. Hva er neste steg?",
          "correct": "Prøv en tydeligere plassering, retning eller handling mellom figurene.",
          "distractors": [
            "Legg inn en lengre forklaring før bildet.",
            "Gjør begge figurene mindre uten annen endring.",
            "Konkluder med at testen beviser full lesbarhet."
          ],
          "explanation": "Leserprøven gir konkret revisjonsinformasjon."
        },
        {
          "id": "fordypning-A89-5",
          "prompt": "En tegning kopierer en kjent komposisjon og bytter bare én gjenstand. Hva bør studenten vurdere?",
          "correct": "Om egen billedidé er tilstrekkelig selvstendig, og om gjenbruk krever rettighetsavklaring.",
          "distractors": [
            "At én endret gjenstand automatisk gjør alt fritt.",
            "At originalitet bare gjelder tittel.",
            "At kilden bør skjules."
          ],
          "explanation": "Originalitet og bruksgrunnlag krever selvstendig vurdering."
        },
        {
          "id": "fordypning-A89-6",
          "prompt": "En serie har tre visuelt sterke tegninger, men alle bygger på en ubekreftet opplysning. Hva er riktig?",
          "correct": "Kontroller eller endre faktagrunnlaget før serien anses publiserbar.",
          "distractors": [
            "Behold dem fordi tegningene er gode.",
            "Gi alle tre samme humoristiske tittel.",
            "Skjul kildeloggen."
          ],
          "explanation": "Estetisk styrke opphever ikke dokumentasjonskrav."
        },
        {
          "id": "fordypning-A89-7",
          "prompt": "En sluttmappe har tre ferdige motiver og ingen dokumentert idéutvikling. Hva mangler?",
          "correct": "Skisseloggen og begrunnede komposisjonsvalg som oppgaven krever.",
          "distractors": [
            "Bare en fjerde ferdig tegning.",
            "En ny signatur på hvert bilde.",
            "En generell tekst om at kunst er subjektivt."
          ],
          "explanation": "Sluttarbeidet omfatter både produkt og prosess."
        },
        {
          "id": "fordypning-A89-8",
          "prompt": "En student oppgir at tegningene er testet, men har bare vurdert dem selv. Hva er presist?",
          "correct": "Oppgi egen miniatyrvurdering og skill den fra en faktisk leserprøve.",
          "distractors": [
            "Kall egenvurderingen en representativ leserundersøkelse.",
            "Gi den status som uavhengig kvalitetssikring.",
            "Slett alle opplysninger om testgrunnlaget."
          ],
          "explanation": "Egenprøve og ekstern leserobservasjon må skilles."
        }
      ]
    },
    "deliverables": [
      {
        "id": "motiv1",
        "label": "Ferdig avistegning 1",
        "hint": "Tittel, egen filreferanse og kort motivbeskrivelse"
      },
      {
        "id": "motiv2",
        "label": "Ferdig avistegning 2",
        "hint": "Tittel, egen filreferanse og kort motivbeskrivelse"
      },
      {
        "id": "motiv3",
        "label": "Ferdig avistegning 3",
        "hint": "Tittel, egen filreferanse og kort motivbeskrivelse"
      },
      {
        "id": "skisser",
        "label": "Idé- og skisselogg",
        "hint": "Minst tre idéutkast per motiv; miniatyrtest og begrunnet valg"
      },
      {
        "id": "integritet",
        "label": "Redaksjonell vurdering",
        "hint": "Kildestatus, identifikasjonsrisiko, bildestatus og eventuelt bruksgrunnlag"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Spørsmål, alternativer, fasit og forklaring"
      }
    ],
    "fullModel": "spesialist/sluttarbeid-a89.md"
  },
  "A90": {
    "id": "A90",
    "method": "Mandat- og diagnoseprøven",
    "exercise": "Lag et redaktørnotat til et manus på 150–250 ord. Angi sjanger, leser, mandat, tre prioriterte inngrep, spørsmål til forfatteren og hva som skal bevares.",
    "criteria": [
      "Avklar mandat og leserbehov",
      "Prioriter konkrete manusproblemer etter konsekvens",
      "Bevar forfatterens intensjon og begrunn åpne spørsmål"
    ],
    "source": "spesialist/spesialist-redaktor.md",
    "model": "spesialist/spesialist-redaktor-verksted.md",
    "test": {
      "id": "fordypning-A90",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A90-1",
          "prompt": "Et bestilt stedskort åpner med politisk anbefaling, mens oppdraget er en dokumentert historisk tekst. Hva bør redaktøren gjøre først?",
          "correct": "Avklare mandatet og skille historisk fremstilling fra anbefalingen før tekstinngrep.",
          "distractors": [
            "Omskrive anbefalingen til nøytral ordlyd uten å undersøke dens funksjon.",
            "Beholde åpningen fordi den er tydelig skrevet.",
            "Flytte anbefalingen til avslutningen uten å drøfte sjangeren."
          ],
          "explanation": "Mandatet bestemmer hva teksten skal gjøre."
        },
        {
          "id": "fordypning-A90-2",
          "prompt": "Et manus har uklart byggeår, gjentakelser og ujevn tegnsetting. Hva prioriteres?",
          "correct": "Avklar byggeåret og strukturen før detaljkorrektur.",
          "distractors": [
            "Rett tegnsetting først fordi det gir raskt synlig resultat.",
            "Fjern gjentakelsene og velg det mest sannsynlige byggeåret.",
            "Gjør alle endringer samtidig uten prioritering."
          ],
          "explanation": "Faktarisiko og helhet går foran kosmetiske rettelser."
        },
        {
          "id": "fordypning-A90-3",
          "prompt": "En forfatter bruker et særpreget uttrykk som fungerer godt i fortellerstemmen. Hva er redaktørens beste respons?",
          "correct": "Bevar uttrykket med mindre en konkret funksjons- eller forståelsesfeil tilsier endring.",
          "distractors": [
            "Normaliser det til redaksjonens vanligste formulering.",
            "Behold det bare dersom uttrykket står i en stilmanual.",
            "Fjern uttrykket for å sikre enhetlig setningsrytme."
          ],
          "explanation": "Stilpreferanse alene er ikke et tilstrekkelig inngrep."
        },
        {
          "id": "fordypning-A90-4",
          "prompt": "Hvilket redaktørnotat er mest handlingsrettet?",
          "correct": "Avsnitt 3 mangler kilde til årsaksforklaringen; undersøk referatet eller avgrens påstanden.",
          "distractors": [
            "Avsnitt 3 er svakt og bør få mer dybde.",
            "Forfatteren må skrive mer profesjonelt.",
            "Manuset trenger bedre flyt i alle deler."
          ],
          "explanation": "Notatet identifiserer sted, problem og mulig tiltak."
        },
        {
          "id": "fordypning-A90-5",
          "prompt": "Oppdragsgiver ønsker språkvask, men manusets hovedkonklusjon motsies av kildene. Hva gjør redaktøren?",
          "correct": "Varsler om substansproblemet og avklarer utvidet mandat før meningsendring.",
          "distractors": [
            "Omskriver konklusjonen uten å varsle.",
            "Fullfører språkvask og lar risikoen stå uomtalt.",
            "Stopper all redigering uten å forklare funnet."
          ],
          "explanation": "Mandatgrenser opphever ikke ansvaret for å flagge vesentlige feil."
        },
        {
          "id": "fordypning-A90-6",
          "prompt": "En tekst fungerer for fagfolk, men ikke for bestilte førstegangslesere. Hva bør diagnosen vise?",
          "correct": "Hvilke forkunnskaper teksten forutsetter og hvor nødvendig orientering mangler.",
          "distractors": [
            "At fagterminologi i seg selv er et kvalitetsproblem.",
            "At alle fagord må erstattes med hverdagsord.",
            "At teksten bør halveres uansett innhold."
          ],
          "explanation": "Leserbehov vurderes konkret, ikke etter mekaniske regler."
        },
        {
          "id": "fordypning-A90-7",
          "prompt": "En forfatter er uenig i et redigeringsforslag. Hva bør loggen inneholde?",
          "correct": "Begrunnelse, forfatterens innvending og hvem som avgjør innen mandatet.",
          "distractors": [
            "Bare den endelige versjonen.",
            "En vurdering av forfatterens samarbeidsvilje.",
            "Redaktørens preferanse som endelig fasit."
          ],
          "explanation": "Sporbarhet og ansvar gjør uenigheten håndterbar."
        },
        {
          "id": "fordypning-A90-8",
          "prompt": "Hva skiller en manusvurdering fra en ferdig publiseringsgodkjenning?",
          "correct": "Vurderingen identifiserer styrker, mangler og tiltak; godkjenningen krever at vesentlige kontroller er avklart.",
          "distractors": [
            "Manusvurderingen gjelder bare grammatikk.",
            "Godkjenning følger automatisk av et positivt manusnotat.",
            "Godkjenning krever at alle stilforslag gjennomføres."
          ],
          "explanation": "Et godt manusnotat er ikke i seg selv en publiseringsport."
        }
      ]
    }
  },
  "A91": {
    "id": "A91",
    "method": "Funksjonskartet",
    "exercise": "Lag disposisjon før og etter for en tekst med minst fem avsnittsfunksjoner. Flytt, stryk eller del avsnitt og skriv ny åpning og overgang.",
    "criteria": [
      "Identifiser avsnittenes faktiske funksjon",
      "Bygg en lesbar komposisjon tilpasset sjangeren",
      "Bevar kronologi, argument og nødvendig kontekst"
    ],
    "source": "spesialist/spesialist-redaktor.md",
    "model": "spesialist/spesialist-redaktor-verksted.md",
    "test": {
      "id": "fordypning-A91",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A91-1",
          "prompt": "Et avsnitt gjentar konklusjonen uten nytt belegg. Hva er et godt strukturgrep?",
          "correct": "Undersøk om gjentakelsen har funksjon; slå sammen eller stryk hvis ikke.",
          "distractors": [
            "Flytt det til innledningen for å forsterke tesen.",
            "Legg inn en ny overgang uten å endre innhold.",
            "Forkort hvert avsnitt like mye."
          ],
          "explanation": "Strukturredigering følger avsnittenes funksjon."
        },
        {
          "id": "fordypning-A91-2",
          "prompt": "En motinnvending gjør teksten lengre, men er vesentlig for konklusjonens holdbarhet. Hva bør skje?",
          "correct": "Bevar motinnvendingen og integrer svaret i argumentets struktur.",
          "distractors": [
            "Stryk den av hensyn til tempo.",
            "Flytt den til en usynlig arbeidslogg.",
            "Behold den bare hvis den støtter konklusjonen."
          ],
          "explanation": "Lesbarhet opphever ikke kravet om relevant motbelegg."
        },
        {
          "id": "fordypning-A91-3",
          "prompt": "Et historisk avsnitt flyttes foran hendelsen det omtaler som «dette vedtaket». Hva må kontrolleres?",
          "correct": "Referenten og tidsforbindelsen i ny plassering.",
          "distractors": [
            "Bare avsnittets lengde.",
            "Om vedtaket kan omtales med et mer variert synonym.",
            "Om alle avsnitt starter med årstall."
          ],
          "explanation": "Flytting kan bryte tekstens referanser."
        },
        {
          "id": "fordypning-A91-4",
          "prompt": "Hva viser en omvendt disposisjon?",
          "correct": "Hva hvert eksisterende avsnitt faktisk gjør i teksten.",
          "distractors": [
            "Den ideelle disposisjonen før manus skrives.",
            "En rangering av avsnittenes ordlengde.",
            "En liste over alle overskrifter uten innholdsanalyse."
          ],
          "explanation": "Metoden gjør faktisk komposisjon synlig."
        },
        {
          "id": "fordypning-A91-5",
          "prompt": "En nyhetssak åpner med tre historiske avsnitt før et aktuelt vedtak. Hva er beste første grep?",
          "correct": "Prøv å flytte vedtak og praktisk status frem, og behold relevant bakgrunn etterpå.",
          "distractors": [
            "Stryk all historie uavhengig av relevans.",
            "Gjør de historiske avsnittene mer dramatiske.",
            "Behold kronologi fordi den alltid er riktig."
          ],
          "explanation": "Sjanger og leserbehov avgjør rekkefølgen."
        },
        {
          "id": "fordypning-A91-6",
          "prompt": "En novelle avslører konflikt gradvis. Hva bør vurderes før en forklarende åpning settes inn?",
          "correct": "Om det vil ødelegge perspektiv, spenning eller vendepunkt.",
          "distractors": [
            "Om åpningen inneholder flest mulig fakta.",
            "Om den kan formuleres i nyhetsstil.",
            "Om alle lesere får samme fortolkning."
          ],
          "explanation": "Strukturprinsipper er sjangeravhengige."
        },
        {
          "id": "fordypning-A91-7",
          "prompt": "En romliste fra 1975 står under en beskrivelse av byggets oppføring i 1880. Hva er løsningen?",
          "correct": "Knytt romlisten til museumsfasen i 1975 og marker tidsforholdet.",
          "distractors": [
            "Bruk romlisten som dokumentasjon av opprinnelig bygg.",
            "Stryk datoen fra romlisten.",
            "Kombiner oppføring og museumsåpning i ett hendelsesfelt."
          ],
          "explanation": "Kilder må knyttes til riktig historisk fase."
        },
        {
          "id": "fordypning-A91-8",
          "prompt": "Et kapittel trenger både større omorganisering og språkvask. Hvilken rekkefølge er normalt mest effektiv?",
          "correct": "Avklar helheten først og bearbeid deretter de avsnittene som skal beholdes.",
          "distractors": [
            "Språkvask alle avsnitt før noe flyttes.",
            "Gjennomfør korrektur før strukturendring.",
            "Endre tegnsetting først for å finne disposisjonen."
          ],
          "explanation": "Arbeidsrekkefølgen reduserer unødvendig dobbeltarbeid."
        }
      ]
    }
  },
  "A92": {
    "id": "A92",
    "method": "Minste tilstrekkelige inngrep",
    "exercise": "Rediger en tekst på minst 120 ord eller et konstruert tilsvarende manus. Lag endringslogg med minst seks konkrete språkvalg og en stilprøve før/etter.",
    "criteria": [
      "Presiser syntaks, referenter og ordvalg",
      "Bevar sjanger og forfatterstemme",
      "Skill meningsendringer fra språklige rettelser"
    ],
    "source": "spesialist/spesialist-redaktor.md",
    "model": "spesialist/spesialist-redaktor-verksted.md",
    "test": {
      "id": "fordypning-A92",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A92-1",
          "prompt": "«Det antas at tiltaket kan redusere ventetiden.» Hvilken revisjon bevarer modaliteten?",
          "correct": "Tiltaket kan redusere ventetiden, ifølge den foreløpige vurderingen.",
          "distractors": [
            "Tiltaket reduserer ventetiden.",
            "Tiltaket har redusert ventetiden.",
            "Tiltaket skal redusere ventetiden for alle."
          ],
          "explanation": "Språkvask må ikke endre kunnskapsstatus."
        },
        {
          "id": "fordypning-A92-2",
          "prompt": "En tekst sier «det ble foretatt en vurdering av søknaden». Aktøren er kjent. Hva er presist?",
          "correct": "Utvalget vurderte søknaden.",
          "distractors": [
            "Søknaden ble godkjent av utvalget.",
            "Utvalget gjennomførte en omfattende analyse.",
            "Søknaden fikk en positiv vurdering."
          ],
          "explanation": "Presisering av subjekt og verb skal ikke tilføre resultat."
        },
        {
          "id": "fordypning-A92-3",
          "prompt": "Et skjønnlitterært avsnitt bruker en bevisst setningsgjentakelse. Hva undersøkes før den fjernes?",
          "correct": "Gjentakelsens rytmiske og fortellermessige funksjon.",
          "distractors": [
            "Om ordet forekommer mer enn én gang.",
            "Om den passer en nyhetsnotis.",
            "Om en synonymordbok gir alternativer."
          ],
          "explanation": "Stilistiske avvik kan være funksjonelle."
        },
        {
          "id": "fordypning-A92-4",
          "prompt": "To personer omtales med samme pronomen i et avsnitt. Hva er et godt inngrep?",
          "correct": "Navngi riktig referent der tvetydigheten oppstår.",
          "distractors": [
            "Erstatt alle pronomen med begge navn.",
            "Gjør alle setninger kortere uten å avklare hvem.",
            "Flytt problemet til en fotnote."
          ],
          "explanation": "Presis referanse løser den konkrete forståelsesfeilen."
        },
        {
          "id": "fordypning-A92-5",
          "prompt": "Et manus veksler mellom «forsøk» og «fast ordning» om samme vedtak. Hva er viktigst?",
          "correct": "Kontroller hva som er vedtatt og bruk riktig betegnelse konsekvent.",
          "distractors": [
            "Velg den mest elegante betegnelsen.",
            "Varier uttrykkene for å unngå gjentakelse.",
            "Bruk begge uten avklaring fordi leseren kan forstå konteksten."
          ],
          "explanation": "Terminologisk konsistens må bygge på faktisk status."
        },
        {
          "id": "fordypning-A92-6",
          "prompt": "Hva skal en stilside primært registrere?",
          "correct": "Avtalte valg for navn, tall, tegn, terminologi og andre relevante skrivemåter.",
          "distractors": [
            "Alle forfatterens antatte personlige preferanser.",
            "En liste over ord som alltid skal fjernes.",
            "Bare redaktørens favorittformuleringer."
          ],
          "explanation": "Stilsiden gjør konsekvente valg etterprøvbare."
        },
        {
          "id": "fordypning-A92-7",
          "prompt": "En setning er lang, men klar og rytmisk passende. Hva er mest faglig?",
          "correct": "Bevar den dersom den fyller sin funksjon.",
          "distractors": [
            "Del den alltid ved en bestemt ordgrense.",
            "Gjør den om til punktliste.",
            "Bytt ut lange ord uten å undersøke betydningen."
          ],
          "explanation": "Setningslengde er ikke et selvstendig kvalitetsmål."
        },
        {
          "id": "fordypning-A92-8",
          "prompt": "En redigering gjør «noen deltakere» til «deltakerne». Hva er problemet?",
          "correct": "Omfanget av påstanden er utvidet uten dokumentasjon.",
          "distractors": [
            "Bestemt form er alltid grammatisk feil.",
            "Setningen er nødvendigvis blitt for kort.",
            "Endringen er kun typografisk."
          ],
          "explanation": "Et lite språkgrep kan endre generaliseringens rekkevidde."
        }
      ]
    }
  },
  "A93": {
    "id": "A93",
    "method": "Påstand–flate-kontrollen",
    "exercise": "Lag en påstandslogg med minst seks rader, kontroller ett regnestykke, opprett en stilside og korrekturles en ferdig visningsversjon.",
    "criteria": [
      "Koble faktapåstander til relevant grunnlag",
      "Kontroller tall, enheter, navn og status",
      "Skill språkvask fra korrektur av publiseringsflaten"
    ],
    "source": "spesialist/spesialist-redaktor.md",
    "model": "spesialist/spesialist-redaktor-verksted.md",
    "test": {
      "id": "fordypning-A93",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A93-1",
          "prompt": "Registrerte besøk faller fra 250 til 225. Hvilken korrektur skal godkjennes?",
          "correct": "10 prosent færre registrerte besøk.",
          "distractors": [
            "25 prosent færre besøk.",
            "10 prosentpoeng færre besøk.",
            "Hver tiende bruker sluttet å komme."
          ],
          "explanation": "25/250 er 10 prosent; besøk er ikke personer."
        },
        {
          "id": "fordypning-A93-2",
          "prompt": "En meny viser 299 kroner per person for en hel meny. Hva må en produktoppføring bevare?",
          "correct": "Beløp, valuta, enhet, menytype og gyldighetsgrunnlag.",
          "distractors": [
            "Bare beløpet som pris på hovedretten.",
            "Prisen avrundet til en omtrentlig rettspris.",
            "Beløpet med en generell restaurantkategori."
          ],
          "explanation": "Enheten avgjør hva prisen gjelder."
        },
        {
          "id": "fordypning-A93-3",
          "prompt": "Kilden oppgir at en institusjon ble stiftet i 1900 og flyttet inn i 1912. Hva kontrolleres?",
          "correct": "At stiftelse, innflytting og eventuelt byggeår ikke blandes.",
          "distractors": [
            "At det tidligste årstallet brukes overalt.",
            "At alle årstall kan slås sammen til én tidsperiode.",
            "At innflytting registreres som byggeår."
          ],
          "explanation": "Ulike hendelser krever ulike påstander."
        },
        {
          "id": "fordypning-A93-4",
          "prompt": "Et sitat er språklig elegant etter redigering, men avviker vesentlig fra opptaket. Hva er riktig?",
          "correct": "Kontroller og gjenopprett meningen; bruk eventuell parafrase med korrekt attribusjon.",
          "distractors": [
            "Behold sitatet fordi meningen virker plausibel.",
            "Fjern anførselstegn uten å kontrollere innholdet.",
            "Behold det som sitat hvis kilden ikke har protestert."
          ],
          "explanation": "Ordlyd og meningsinnhold må ha dekning."
        },
        {
          "id": "fordypning-A93-5",
          "prompt": "En budsjettramme er dokumentert, men utgiftene er ukjente. Hva registreres i faktaloggen?",
          "correct": "Rammen som dokumentert; faktiske utgifter som uavklart.",
          "distractors": [
            "Begge som samme beløp.",
            "Utgiftene som forventet sikker kostnad.",
            "Rammen som et foreløpig regnskap."
          ],
          "explanation": "Budsjett og regnskap dokumenterer forskjellige forhold."
        },
        {
          "id": "fordypning-A93-6",
          "prompt": "Et korrekturlest manus får et nytt diagram etterpå. Hva krever det?",
          "correct": "Kontroll av diagrammets data, enhet, etiketter og berørte henvisninger.",
          "distractors": [
            "Bare ny stavekontroll.",
            "Ingen kontroll fordi teksten allerede er godkjent.",
            "Full omskriving av hele manuset."
          ],
          "explanation": "Endret publiseringsflate trenger relevant ny kontroll."
        },
        {
          "id": "fordypning-A93-7",
          "prompt": "Hva skiller korrektur fra faktaredigering?",
          "correct": "Korrektur undersøker ferdig visning og feil; faktaredigering prøver påstandenes belegg.",
          "distractors": [
            "Korrektur kan automatisk verifisere kildenes innhold.",
            "Faktaredigering gjelder bare regnefeil.",
            "Korrektur er alltid en full ny strukturredigering."
          ],
          "explanation": "Arbeidsoppgavene har ulike tyngdepunkt."
        },
        {
          "id": "fordypning-A93-8",
          "prompt": "En faktalogg har lenke til en rapport, men ingen dokumentdel. Hva bør forbedres?",
          "correct": "Angi konkret side, tabell eller avsnitt og hva som er dokumentert.",
          "distractors": [
            "Legg til flere lenker til samme rapport.",
            "Bruk rapportens tittel som bevis for alle detaljer.",
            "Fjern statusfeltet fordi kilden er offisiell."
          ],
          "explanation": "Påstandens sporbarhet krever mer enn en generell lenke."
        }
      ]
    }
  },
  "A94": {
    "id": "A94",
    "method": "Beslutnings- og ansvarsmatrisen",
    "exercise": "Lag en redaksjonell plan for fem saker med ansvar, kontrollbehov, prioritering, beslutningsfrist og tydelige stoppkriterier.",
    "criteria": [
      "Prioriter etter relevans, risiko og modenhet",
      "Fordel ansvar og beslutningsmyndighet",
      "Håndter interessepress og dokumenter beslutninger"
    ],
    "source": "spesialist/spesialist-redaktor.md",
    "model": "spesialist/spesialist-redaktor-verksted.md",
    "test": {
      "id": "fordypning-A94",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A94-1",
          "prompt": "En ferdig dokumentert kortnotis og en stor undersøkelse uten belegg konkurrerer om tid. Hva prioriteres?",
          "correct": "Publiser den modne notisen etter relevant kontroll og avgrens undersøkelsens neste steg.",
          "distractors": [
            "Publiser undersøkelsen først fordi den er større.",
            "Hold begge til undersøkelsen er ferdig.",
            "Gi begge samme kontrollplan uavhengig av risiko."
          ],
          "explanation": "Modenhet og alvorlighet må vurderes separat."
        },
        {
          "id": "fordypning-A94-2",
          "prompt": "En redaksjonell kø har mange saker uten tydelig eier. Hva er mest nyttig?",
          "correct": "Angi ansvarlig, neste kontrollpunkt, avhengighet og beslutningseier per sak.",
          "distractors": [
            "Øk antall samtidige oppgaver uten å endre ansvar.",
            "Sett én felles tidsfrist for alt.",
            "La hver skribent godkjenne egne risikopåstander."
          ],
          "explanation": "Tydelig ansvar gir fremdrift og kontroll."
        },
        {
          "id": "fordypning-A94-3",
          "prompt": "Eier ønsker å fjerne en relevant dokumentert opplysning av omdømmehensyn. Hva gjør redaktøren?",
          "correct": "Prøver opplysningen faglig og dokumenterer presset uten å la eierinteressen avgjøre konklusjonen.",
          "distractors": [
            "Fjerner den fordi eieren finansierer virksomheten.",
            "Beholder alle negative detaljer uansett relevans.",
            "Overlater publiseringsbeslutningen til eieren."
          ],
          "explanation": "Redaksjonell uavhengighet krever saklig utvalg og eget ansvar."
        },
        {
          "id": "fordypning-A94-4",
          "prompt": "En restaurantpris er sikker for én avdeling, men brukes på tre. Hva er egnet stoppkriterium?",
          "correct": "Uavklart avdelingstilknytning hindrer publisering av de to ukontrollerte oppføringene.",
          "distractors": [
            "Stopp alle restaurantartikler til hele byen er kartlagt.",
            "Publiser alle tre fordi kjeden er den samme.",
            "Kontroller bare logoen."
          ],
          "explanation": "Avgrenset risiko krever avgrenset kontroll."
        },
        {
          "id": "fordypning-A94-5",
          "prompt": "En lavrisiko språkendring er klar, mens en alvorlig beskyldning mangler svarmulighet. Hva bør gjøres?",
          "correct": "Håndter språkendringen separat og behold den relevante publiseringsstoppen for beskyldningen.",
          "distractors": [
            "Vent med alt for å unngå parallelle oppgaver.",
            "Publiser beskyldningen siden språket er godt.",
            "Behandle begge som teknisk korrektur."
          ],
          "explanation": "Køhåndtering må ikke svekke faglige porter."
        },
        {
          "id": "fordypning-A94-6",
          "prompt": "En redaktør har bare én time før en planlagt publisering. Hva er riktig prioriteringsprinsipp?",
          "correct": "Kontroller vesentlige påstander og stopp hvis nødvendig; flytt uviktige forbedringer til senere.",
          "distractors": [
            "Bruk tiden på overskrifter og layout uansett faktarisiko.",
            "Reduser alle kontroller med samme prosent.",
            "Publiser alt og regn senere rettelser som erstatning for kontroll."
          ],
          "explanation": "Tidsfrist gjør ikke uavklart belegg mindre vesentlig."
        },
        {
          "id": "fordypning-A94-7",
          "prompt": "Hva er hensikten med en beslutningslogg?",
          "correct": "Dokumentere grunnlag, ansvar, åpent kontrollbehov og beslutning.",
          "distractors": [
            "Erstatte kildedokumentasjon med redaktørens godkjenning.",
            "Registrere bare saker som ble publisert.",
            "Gi alle saker samme risikovurdering."
          ],
          "explanation": "Loggen gjør redaksjonelle valg sporbare."
        },
        {
          "id": "fordypning-A94-8",
          "prompt": "En fagredaktør og nyhetsredaktør er uenige om et årstall. Hva bør lederen gjøre?",
          "correct": "Avklar kildekonflikten og beslutningsansvaret før årstallet brukes som sikkert.",
          "distractors": [
            "Velg den mest erfarne redaktørens årstall.",
            "Bruk gjennomsnittet av årstallene.",
            "Skjul uenigheten med en mer dramatisk formulering."
          ],
          "explanation": "Autoritet erstatter ikke belegg."
        }
      ]
    }
  },
  "A95": {
    "id": "A95",
    "method": "Publiseringsporten",
    "exercise": "Vurder en konstruert sak med belastende påstand, tittel, illustrasjon og senere rettelse. Lag påstandskart, kontaktplan, beslutning og korrigerte publiseringsflater.",
    "criteria": [
      "Prøv påstandsdekning og identifikasjonsrisiko",
      "Planlegg reell samtidig imøtegåelse når relevant",
      "Korriger feil og avledede publiseringsflater"
    ],
    "source": "spesialist/spesialist-redaktor.md",
    "model": "spesialist/spesialist-redaktor-verksted.md",
    "test": {
      "id": "fordypning-A95",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A95-1",
          "prompt": "Brødteksten omtaler et uavklart regnskapsavvik, mens tittelen sier at en leder stjal penger. Hva kreves?",
          "correct": "Stopp eller revider tittelen slik at den ikke går lenger enn dokumentasjonen.",
          "distractors": [
            "Behold tittelen fordi brødteksten har forbehold.",
            "Legg inn et spørsmålstegn uten ny vurdering.",
            "Fjern personens navn, men behold beskyldningen som faktum."
          ],
          "explanation": "Presentasjonen må ha dekning i stoffet."
        },
        {
          "id": "fordypning-A95-2",
          "prompt": "En konkret sterk faktisk beskyldning vurderes publisert. Hva er en relevant foreleggelse?",
          "correct": "Oppgi den konkrete handlingen som påstås, relevant grunnlag og gi reell mulighet til å svare.",
          "distractors": [
            "Spør bare om den berørte ønsker å kommentere saken.",
            "Send en generell pressemelding etter publisering.",
            "Be om et ja eller nei uten å opplyse påstanden."
          ],
          "explanation": "Samtidig imøtegåelse må gjelde beskyldningens faktiske innhold."
        },
        {
          "id": "fordypning-A95-3",
          "prompt": "Den berørte svarer ikke innen en rimelig frist. Hva kan redaktøren konkludere?",
          "correct": "At svar ikke er mottatt; belegget må fortsatt prøves selvstendig.",
          "distractors": [
            "At beskyldningen dermed er bekreftet.",
            "At alle detaljer i kildens versjon er korrekte.",
            "At ny kontakt alltid er unødvendig."
          ],
          "explanation": "Taushet dokumenterer ikke skyld."
        },
        {
          "id": "fordypning-A95-4",
          "prompt": "Et generert bilde viser en fiktiv hendelse naturtro. Hva må redaksjonen gjøre?",
          "correct": "Vurder om bildet er egnet og merk tydelig at det er en illustrasjon, ikke dokumentarfoto.",
          "distractors": [
            "Publiser det som arkivfoto hvis motivet er realistisk.",
            "Merk bare filnavnet internt.",
            "Bruk det som bevis for at hendelsen skjedde."
          ],
          "explanation": "Bildets dokumentasjonsstatus må være redelig."
        },
        {
          "id": "fordypning-A95-5",
          "prompt": "Et tall korrigeres fra 120 000 til 110 000 mot ramme 100 000. Hva er nødvendig?",
          "correct": "Korriger både tallet og avledet differanse fra 20 000 til 10 000 på berørte flater.",
          "distractors": [
            "Rett bare regnskapstallet.",
            "Behold differansen som historisk fakta uten merking.",
            "Endre bare artikkelens publiseringsdato."
          ],
          "explanation": "Rettelse må omfatte konsekvensene av feilen."
        },
        {
          "id": "fordypning-A95-6",
          "prompt": "Et vedtak var korrekt omtalt som forslag mandag og blir vedtatt tirsdag. Hvordan håndteres dette?",
          "correct": "Oppdater status og tidspunkt; ikke kall korrekt mandagsopplysning en feil.",
          "distractors": [
            "Skriv at redaksjonen tok feil mandag.",
            "Overskriv all historikk slik at forslaget aldri nevnes.",
            "Behold mandagens status for alltid."
          ],
          "explanation": "Ny utvikling og faktisk rettelse er forskjellige."
        },
        {
          "id": "fordypning-A95-7",
          "prompt": "Et anonymisert bilde har arbeidssted og særegne kjennetegn. Hva bør vurderes?",
          "correct": "Om kombinasjonen gjør personen gjenkjennelig og om identifikasjonen er saklig begrunnet.",
          "distractors": [
            "Bare om navnet er fjernet.",
            "Om bildet har tilstrekkelig høy oppløsning.",
            "Om anonymiseringen er nevnt i filnavnet."
          ],
          "explanation": "Identifisering vurderes ut fra samlet presentasjon."
        },
        {
          "id": "fordypning-A95-8",
          "prompt": "En kilde har sterk egeninteresse, men fremlegger et relevant dokument. Hva er riktig?",
          "correct": "Vurder dokumentets ekthet, innhold og kildeinteresse uten automatisk avvisning eller aksept.",
          "distractors": [
            "Avvis dokumentet fordi kilden er part.",
            "Godta hele kildens fortolkning hvis dokumentet er ekte.",
            "Bruk bare utsagn som støtter den planlagte vinklingen."
          ],
          "explanation": "Kildekritikk skiller dokumentets bevisverdi fra avsenderens interesse."
        }
      ]
    }
  },
  "A96": {
    "id": "A96",
    "method": "Redaktørprøven",
    "exercise": "Rediger et konstruert eller dokumentert manus på 250–500 ord. Lever original, revidert manus, redaktørnotat, strukturkart, språklogg, påstandslogg, korrektur og publiseringsbeslutning. Lag seks flervalgsspørsmål.",
    "criteria": [
      "Vis sporbar revisjon fra original til ferdig manus",
      "Dokumenter faglige og redaksjonelle beslutninger",
      "Kontroller alle vesentlige påstander og publiseringsflater"
    ],
    "source": "spesialist/spesialist-redaktor.md",
    "model": "spesialist/spesialist-redaktor-verksted.md",
    "capstone": true,
    "fullModel": "spesialist/sluttarbeid-a96.md",
    "deliverables": [
      {
        "id": "original",
        "label": "Originalmanus",
        "hint": "250–500 ord, kildegrunnlag og avgrensning"
      },
      {
        "id": "revidert",
        "label": "Revidert manus",
        "hint": "Helhetlig redigert tekst"
      },
      {
        "id": "notat",
        "label": "Redaktørnotat",
        "hint": "Mandat, prioriteringer og forfatterspørsmål"
      },
      {
        "id": "struktur",
        "label": "Strukturkart",
        "hint": "Før og etter, begrunnede inngrep"
      },
      {
        "id": "sprak",
        "label": "Språklogg og stilside",
        "hint": "Minst seks konkrete språkvalg"
      },
      {
        "id": "fakta",
        "label": "Påstandslogg",
        "hint": "Kilde, dokumentdel, status og handling"
      },
      {
        "id": "korrektur",
        "label": "Korrektur og publiseringsbeslutning",
        "hint": "Berørte flater, status og eventuell stopp"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Fire alternativer, fasit og forklaring"
      }
    ],
    "test": {
      "id": "fordypning-A96",
      "version": 1,
      "attemptSize": 10,
      "questions": [
        {
          "id": "fordypning-A96-1",
          "prompt": "En redaktør får et manus med en ubelagt effektpåstand og svak rytme. Hva skal beslutningsloggen prioritere?",
          "correct": "Effektpåstandens dokumentasjon før stilforbedring.",
          "distractors": [
            "Rytmen først, fordi faktaproblemet kan tones ned.",
            "Begge som likestilte typografiske feil.",
            "Fjern påstanden uten å registrere inngrepet."
          ],
          "explanation": "Vesentlige substansinngrep skal dokumenteres."
        },
        {
          "id": "fordypning-A96-2",
          "prompt": "Hva må bevares når et manus revideres omfattende?",
          "correct": "En identifiserbar original og sporbar kobling til revidert versjon.",
          "distractors": [
            "Bare siste versjon.",
            "Bare de setningene som ble godkjent.",
            "Et sammendrag uten original ordlyd."
          ],
          "explanation": "Original og revisjon gjør inngrep etterprøvbare."
        },
        {
          "id": "fordypning-A96-3",
          "prompt": "En redigert artikkel har korrekt brødtekst, men feil delingstittel. Hva er status?",
          "correct": "Den berørte publiseringsflaten må korrigeres før endelig godkjenning.",
          "distractors": [
            "Klar fordi brødteksten er riktig.",
            "Klar hvis delingstittelen er kortere.",
            "Klar hvis feilen ikke er synlig i korrekturfilen."
          ],
          "explanation": "Alle vesentlige flater inngår i kontrollen."
        },
        {
          "id": "fordypning-A96-4",
          "prompt": "Forfatterens godkjenning mangler i et fiktivt øvingscase. Hvordan registreres dette?",
          "correct": "Som simulert spørsmål eller beslutning, uten å hevde reell godkjenning.",
          "distractors": [
            "Som godkjent fordi studenten skrev begge versjoner.",
            "Som ekstern redaktørvurdering.",
            "Som automatisk samtykke ved innlevering."
          ],
          "explanation": "Konstruerte arbeidsprosesser må merkes."
        },
        {
          "id": "fordypning-A96-5",
          "prompt": "En faktalogg viser bare 80 000 kroner i budsjettramme. Hvilken tittel er forsvarlig?",
          "correct": "Forsøket har en ramme på 80 000 kroner.",
          "distractors": [
            "Forsøket kostet 80 000 kroner.",
            "Forsøket sparte 80 000 kroner.",
            "Forsøket har dokumentert effekt til 80 000 kroner."
          ],
          "explanation": "Budsjett er ikke faktisk utgift eller effekt."
        },
        {
          "id": "fordypning-A96-6",
          "prompt": "Hva er et godt sluttarbeidsbevis for strukturendring?",
          "correct": "Før- og etterdisposisjon med begrunnelse og kontroll av referanser.",
          "distractors": [
            "Et dokument med flere overskrifter enn originalen.",
            "En påstand om at teksten flyter bedre.",
            "En liste over antall slettede ord."
          ],
          "explanation": "Strukturarbeid må kunne følges i teksten."
        },
        {
          "id": "fordypning-A96-7",
          "prompt": "Et regneeksempel er korrekt, men gjelder en annen periode enn artikkelen. Hva må gjøres?",
          "correct": "Avklar periodene og korriger eller fjern sammenligningen.",
          "distractors": [
            "Behold det fordi regnestykket er riktig.",
            "Flytt det til bildeteksten.",
            "Bytt periodens navn uten dokumentkontroll."
          ],
          "explanation": "Matematisk riktighet er ikke tilstrekkelig ved feil kontekst."
        },
        {
          "id": "fordypning-A96-8",
          "prompt": "En endring erstatter «kan gi» med «gir». Hva krever den?",
          "correct": "Belegg for sterkere kunnskapsstatus eller tilbakeføring av modaliteten.",
          "distractors": [
            "Ingen kontroll fordi bare ett ord endres.",
            "Bare en ny tegnsettingskontroll.",
            "En ny tittel uten vurdering av påstanden."
          ],
          "explanation": "Meningsendringer kan oppstå i små språkgrep."
        },
        {
          "id": "fordypning-A96-9",
          "prompt": "Et manus er faglig holdbart, men det mangler kontroll av faktisk ferdig layout. Hva er presis beslutning?",
          "correct": "Klar som redigert manus; avvent relevant korrektur av publiseringsflaten.",
          "distractors": [
            "Fullt publiseringsgodkjent uten forbehold.",
            "Ikke faglig holdbart fordi layout mangler.",
            "Eksternt sertifisert som ferdig produkt."
          ],
          "explanation": "Manuskvalitet og publiseringsklar visning er ulike statuser."
        },
        {
          "id": "fordypning-A96-10",
          "prompt": "En publiseringsplan har en viktig uavklart påstand. Hva bør sluttbeslutningen vise?",
          "correct": "Avgrenset stopp med ansvarlig, nødvendig belegg og neste beslutning.",
          "distractors": [
            "Godkjenning dersom tidsfristen er nær.",
            "En generell oppfordring om mer research uten ansvar.",
            "Fjern kontrollpunktet fra loggen."
          ],
          "explanation": "En stopp må være konkret og håndterbar."
        },
        {
          "id": "fordypning-A96-11",
          "prompt": "Hva viser et internt redaktørbevis i denne plattformen?",
          "correct": "Registrert praktisk egenarbeid og beståtte lokale prøver etter kurskravene.",
          "distractors": [
            "Ekstern akkreditering som ansvarlig redaktør.",
            "Uavhengig faglig vurdering av manus.",
            "Rett til å bruke en offentlig beskyttet yrkestittel."
          ],
          "explanation": "Bevisets faktiske dokumentasjonsnivå må være tydelig."
        },
        {
          "id": "fordypning-A96-12",
          "prompt": "Studenten har bestått sluttprøven, men endrer manus etter egenbekreftelsen. Hva bør skje?",
          "correct": "Praktisk arbeid må vurderes og bekreftes på nytt før fullført status.",
          "distractors": [
            "Beviset skal alltid stå uendret uansett endringer.",
            "Alle tidligere prøver skal slettes.",
            "Endringen trenger ikke registreres fordi testen er bestått."
          ],
          "explanation": "Revidert praktisk arbeid må fortsatt oppfylle kurskravene."
        }
      ]
    }
  },
  "A97": {
    "id": "A97",
    "method": "Vendepunktets funksjonsprøve",
    "exercise": "Skriv en novelle på 250–400 ord med en konkret konflikt, to forberedende detaljer og en avslutning som endrer situasjonen eller lesningen. Lag en strammere revisjon.",
    "criteria": [
      "Bygg en avgrenset konflikt med konkrete handlingsalternativer",
      "Forbered vendepunktet uten å forklare det på forhånd",
      "La avslutningen få en funksjon i helheten"
    ],
    "source": "spesialist/spesialist-forfatter.md",
    "model": "spesialist/spesialist-forfatter-verksted.md",
    "test": {
      "id": "fordypning-A97",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A97-1",
          "prompt": "En novelle slutter med at en nøkkel viser seg å åpne et annet rom enn leseren trodde. Hvilken åpning forbereder vendingen best?",
          "correct": "La nøkkelen ligge sammen med en kvittering med en adresse karakteren ennå ikke har lest.",
          "distractors": [
            "Oppgi i første setning hvilket rom nøkkelen åpner.",
            "Introduser den andre adressen først i siste setning uten tidligere holdepunkter.",
            "La fortelleren først bekrefte at nøkkelen åpner den opprinnelige døren."
          ],
          "explanation": "Detaljen kan få ny betydning uten at fortelleren villeder med et uriktig faktum."
        },
        {
          "id": "fordypning-A97-2",
          "prompt": "En novelle har ingen dramatisk ytre avsløring, men hovedpersonen endrer forståelsen av en tidligere replikk. Hva bør avgjøre om slutten fungerer?",
          "correct": "Om erkjennelsen er forberedt og endrer lesningen av helheten.",
          "distractors": [
            "Om slutten kan gjøres om til en fysisk konflikt.",
            "Om den inneholder en eksplisitt moral.",
            "Om hovedpersonen får alle sine ønsker oppfylt."
          ],
          "explanation": "En erkjennelsesvending kan gi avslutningen funksjon uten ytre sjokk."
        },
        {
          "id": "fordypning-A97-3",
          "prompt": "En scene bruker en stol både i første og siste avsnitt. Hva taler for å bevare gjentakelsen?",
          "correct": "Stolen får en ny funksjon når karakteren til slutt lar en annen ta den.",
          "distractors": [
            "Stolen er beskrevet med forskjellige adjektiver begge ganger.",
            "Gjentakelsen gjør teksten lengre og dermed mer litterær.",
            "Stolen representerer nødvendigvis samme symbol gjennom hele teksten."
          ],
          "explanation": "Virksom gjentakelse kan skape en forbindelse med endret betydning."
        },
        {
          "id": "fordypning-A97-4",
          "prompt": "To detaljer kan fjernes uten at handlingsforløpet endres. Hvordan velges mellom dem?",
          "correct": "Prøv også funksjonen i rytme, perspektiv og atmosfære før de strykes.",
          "distractors": [
            "Fjern begge fordi detaljer bare skal føre handlingen fram.",
            "Behold begge fordi miljøbeskrivelse alltid er nødvendig.",
            "Behold den lengste for å gi scenen mer litterær tyngde."
          ],
          "explanation": "Fortellerøkonomi omfatter mer enn ytre handling."
        },
        {
          "id": "fordypning-A97-5",
          "prompt": "En karakter må rekke en buss eller hjelpe en nabo. Forfatteren avslører at bussen er innstilt før valget. Hva endres?",
          "correct": "Valgets opprinnelige kostnad forsvinner, med mindre en ny reell motstand etableres.",
          "distractors": [
            "Konflikten blir sterkere fordi leseren vet mer.",
            "Karakteren får større ansvar fordi valget blir lettere.",
            "Valget beholder automatisk samme funksjon."
          ],
          "explanation": "Motstand og konsekvens gir valget betydning."
        },
        {
          "id": "fordypning-A97-6",
          "prompt": "En novelle åpner med tre sider om familiehistorie før en kort konfrontasjon. Hva er en egnet revisjonsprøve?",
          "correct": "Begynn ved konfrontasjonen og tilbakefør bare bakgrunn som får konkret funksjon.",
          "distractors": [
            "Stryk all fortid og la konfrontasjonen stå uten orientering.",
            "Utvid familiehistorien slik at alle motiver er forklart.",
            "Flytt bakgrunnen uendret til etter avslutningen."
          ],
          "explanation": "Prøven undersøker nødvendig kontekst, ikke et mekanisk krav om korthet."
        },
        {
          "id": "fordypning-A97-7",
          "prompt": "Et vendepunkt er overraskende, men avhenger av en opplysning fortelleren tidligere har motsagt. Hva er den mest målrettede revisjonen?",
          "correct": "Revider den tidligere påstanden til karakterens antakelse, og gi leseren et relevant holdepunkt.",
          "distractors": [
            "Forklar i slutten at fortelleren hadde glemt opplysningen.",
            "Legg inn enda en overraskelse som skjuler motsigelsen.",
            "Fjern alle tidligere opplysninger om situasjonen."
          ],
          "explanation": "Skillet mellom antakelse og fortellerfakta gjør vendingen redelig innen fiksjonens premiss."
        },
        {
          "id": "fordypning-A97-8",
          "prompt": "En åpen slutt lar leseren være usikker på hva karakteren gjør neste dag. Hvilket kriterium er relevant?",
          "correct": "Om den etablerte konflikten har fått en meningsfull forskyvning selv om framtiden er åpen.",
          "distractors": [
            "Om enhver framtidig handling kan utledes entydig.",
            "Om slutten har færre ord enn åpningen.",
            "Om forfatteren har forklart alle mulige fortolkninger."
          ],
          "explanation": "Åpenhet kan fungere når den avsluttede teksten har en lesbar helhet."
        }
      ]
    }
  },
  "A98": {
    "id": "A98",
    "method": "Bue- og konsekvenskartet",
    "exercise": "Lag en romanskisse med åtte scener fordelt på begynnelse, utvikling og avslutning, to sideforløp og en revisjon av én sceneovergang. Skriv en prøveåpning på 120–180 ord.",
    "criteria": [
      "Organiser handling som konsekvenser fremfor løs hendelsesliste",
      "Gi sideforløp selvstendig funksjon i hovedforløpet",
      "Hold tidslinje, perspektiv og informasjon lesbar"
    ],
    "source": "spesialist/spesialist-forfatter.md",
    "model": "spesialist/spesialist-forfatter-verksted.md",
    "test": {
      "id": "fordypning-A98",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A98-1",
          "prompt": "En romanskisse har åtte dramatiske hendelser, men ingen påvirker den neste. Hva er den viktigste revisjonen?",
          "correct": "Knytt karaktervalg og konsekvenser til endrede vilkår i neste scene.",
          "distractors": [
            "Legg inn større hendelser mellom de eksisterende.",
            "Ordne hendelsene etter økende ordlengde.",
            "Gi alle scener en ny cliffhanger uten å endre årsakssammenheng."
          ],
          "explanation": "En handlingsbue krever utvikling, ikke bare hendelsesrekkefølge."
        },
        {
          "id": "fordypning-A98-2",
          "prompt": "Et sideforløp om brorens salg av en trykkpresse skal integreres i hovedforløpet. Hvilket grep gir det selvstendig funksjon?",
          "correct": "La brorens frist endre hovedpersonens handlingsrom, samtidig som salget har et eget dilemma.",
          "distractors": [
            "La broren gjenta hovedpersonens mål i hver scene.",
            "Bruk salget bare som tilfeldig grunn til et sceneskifte.",
            "Avslutt salget i samme avsnitt som hovedkonflikten uansett funksjon."
          ],
          "explanation": "Et sideforløp kan ha egen konflikt og konkret forbindelse til helheten."
        },
        {
          "id": "fordypning-A98-3",
          "prompt": "Leseren får vite om en feilregistrering i kapittel 2; hovedpersonen først i kapittel 5. Hva bør informasjonskartet vise?",
          "correct": "Forskjellige kunnskapsposisjoner og hvordan de påvirker forventning og handling.",
          "distractors": [
            "At karakteren må få samme kunnskap som leseren samtidig.",
            "At feilen er en inkonsistens som må fjernes.",
            "At begge kapitler bør gjenta hele forklaringen."
          ],
          "explanation": "Kunnskapsforskjell kan være et bevisst kompositorisk grep."
        },
        {
          "id": "fordypning-A98-4",
          "prompt": "En ny scene begynner «Neste morgen», men foregående scene er tre dager tidligere i manusets tidslinje. Hva må avklares?",
          "correct": "Hvilken dag uttrykket viser til og om tidshoppet er lesbart.",
          "distractors": [
            "Bare om scenen har riktig antall avsnitt.",
            "Om ordet morgen kan erstattes med et synonym.",
            "Om tidshopp alltid bør fjernes fra romaner."
          ],
          "explanation": "Tidsreferanser må fungere også etter flytting."
        },
        {
          "id": "fordypning-A98-5",
          "prompt": "En karakter finner løsningen ved en tilfeldighet, mens tidligere valg ikke har betydning. Hvordan kan avslutningen styrkes?",
          "correct": "La tidligere handlinger skape eller begrense den muligheten som fører til løsningen.",
          "distractors": [
            "Legg inn en ny tilfeldig hendelse med større dramatisk verdi.",
            "Forklar i etterordet at løsningen var uunngåelig.",
            "La alle karakterer fortelle at utfallet var ventet."
          ],
          "explanation": "Konsekvenser av tidligere valg kan gi avslutningen kompositorisk forankring."
        },
        {
          "id": "fordypning-A98-6",
          "prompt": "En planlagt åttescenes struktur passer ikke lenger etter at en karakter har utviklet seg under skriving. Hva er faglig forsvarlig?",
          "correct": "Revider kartet etter manusets nye sammenhenger og prøv konsekvensene.",
          "distractors": [
            "Tving karakteren tilbake til den opprinnelige planen.",
            "Stryk alle uplanlagte scener uten å lese dem.",
            "Behold både gammelt og nytt forløp uendret."
          ],
          "explanation": "Planlegging er et revisjonsredskap, ikke en ufravikelig form."
        },
        {
          "id": "fordypning-A98-7",
          "prompt": "En scene er hovedsakelig en transportetappe til neste sted. Hva kan gjøre den mer virksom?",
          "correct": "La et relevant valg, en ny opplysning eller relasjonsendring oppstå der, eller komprimer transporten.",
          "distractors": [
            "Gjør transporten lengre med flere geografiske detaljer.",
            "Avslutt scenen med et vilkårlig dramatisk spørsmål.",
            "Flytt transporten til begynnelsen uansett kronologi."
          ],
          "explanation": "En scene kan ha selvstendig funksjon; ren transport kan også refereres kort."
        },
        {
          "id": "fordypning-A98-8",
          "prompt": "Hovedforløpet er avsluttet, men et sideforløp om en relasjon forblir åpent. Når kan det fungere?",
          "correct": "Når den åpne relasjonen har fått en lesbar utvikling og ikke etterlater et nødvendig handlingsledd uforklart.",
          "distractors": [
            "Bare dersom alle personene får en avsluttende replikk.",
            "Når sideforløpet ikke lenger nevnes etter midten av romanen.",
            "Bare dersom sideforløpet aldri påvirket hovedforløpet."
          ],
          "explanation": "Ulike forløp kan få ulike typer avslutning."
        }
      ]
    }
  },
  "A99": {
    "id": "A99",
    "method": "Valg–relasjon–konsekvens",
    "exercise": "Lag karakterkart for to personer med ulike mål. Skriv samme konflikt i to perspektivversjoner, 100–180 ord hver, og begrunn tre forskjeller i informasjonsutvalg.",
    "criteria": [
      "Utvikle karakter gjennom valg under motstand",
      "Skill karakterens kunnskap fra fortellerens og leserens",
      "La relasjoner forandre handlingsrommet uten å forklare alle motiver"
    ],
    "source": "spesialist/spesialist-forfatter.md",
    "model": "spesialist/spesialist-forfatter-verksted.md",
    "test": {
      "id": "fordypning-A99",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A99-1",
          "prompt": "To søsken vil begge rydde et verksted, men én vil bevare en gjenstand og den andre må levere nøkkelen. Hva gjør konflikten nyansert?",
          "correct": "Begge har legitime mål og valg med reelle konsekvenser.",
          "distractors": [
            "Den ene får et negativt personlighetstrekk som forklarer all motstand.",
            "Begge sier eksplisitt at de har samme mål.",
            "Fortelleren fastslår at den ene har rett før scenen begynner."
          ],
          "explanation": "Ulike legitime mål kan skape konflikt uten karikatur."
        },
        {
          "id": "fordypning-A99-2",
          "prompt": "En scene skrives i to perspektiver. Hva bør holdes stabilt i en kontrollert perspektivprøve?",
          "correct": "Det ytre hendelsesforløpet, mens kunnskap og oppmerksomhet varierer.",
          "distractors": [
            "Alle detaljer og setninger, bortsett fra navnene.",
            "Hver karakters fortolkning og følelser.",
            "Fortellerens tilgang til begge personers indre liv."
          ],
          "explanation": "Perspektivprøven undersøker informasjonsutvalg uten å endre hendelsen."
        },
        {
          "id": "fordypning-A99-3",
          "prompt": "Ada ser at Emil flytter trykkpressen. Hun vet ikke hvorfor. Hvilken setning holder hennes kunnskapsgrense?",
          "correct": "Emil hadde flyttet pressen mot døren. Kanskje kjøperen kom tidligere enn avtalt.",
          "distractors": [
            "Emil flyttet pressen fordi han ønsket å unngå Ada.",
            "Han fryktet at Ada skulle stanse salget, men hun skjønte det ikke.",
            "Ada visste at han løy om kjøperen, uten å ha fått noen opplysninger."
          ],
          "explanation": "Observasjon og karakterens antakelse må skilles."
        },
        {
          "id": "fordypning-A99-4",
          "prompt": "En karakter beskrives som modig, men møter aldri et valg med risiko. Hva bør revideres?",
          "correct": "Gi karakteren en konkret handling med et alternativ og en mulig kostnad.",
          "distractors": [
            "Gjenta adjektivet modig i ulike situasjoner.",
            "Gi karakteren en mer detaljert barndomsbiografi.",
            "La en annen karakter bekrefte at hun er modig."
          ],
          "explanation": "Karakterisering gjennom valg krever reell motstand."
        },
        {
          "id": "fordypning-A99-5",
          "prompt": "I andre perspektivversjon blir alle setningene identiske bortsett fra pronomen. Hva mangler?",
          "correct": "Et annet oppmerksomhetsmønster, kunnskapsgrunnlag og relevant fortolkning.",
          "distractors": [
            "En annen avslutning på den ytre handlingen.",
            "En ny sjanger i andre versjon.",
            "En forklaring av hele den andre karakterens liv."
          ],
          "explanation": "Perspektiv er mer enn grammatisk person."
        },
        {
          "id": "fordypning-A99-6",
          "prompt": "Emil har ikke fortalt Ada om overleveringsfristen. Hva kan den opplysningen gjøre i scenen?",
          "correct": "Forandre Adas handlingsrom og leserens forståelse av Emils tidligere valg.",
          "distractors": [
            "Bevise at Emil alltid er uærlig.",
            "Fjerne behovet for at Ada tar et eget valg.",
            "Gjøre hele den tidligere scenen overflødig."
          ],
          "explanation": "Ny kunnskap kan endre relasjonen uten en universell persondom."
        },
        {
          "id": "fordypning-A99-7",
          "prompt": "En karakter endrer mening etter en samtale. Hva gjør endringen troverdig innen fortellingen?",
          "correct": "At samtalen påvirker et etablert mål, en antakelse eller en relevant risiko.",
          "distractors": [
            "At fortelleren erklærer at karakteren har blitt et nytt menneske.",
            "At samtalen inneholder flest mulig argumenter.",
            "At karakterens tidligere valg aldri omtales."
          ],
          "explanation": "Utvikling bør ha forbindelse til det etablerte handlingsmønsteret."
        },
        {
          "id": "fordypning-A99-8",
          "prompt": "En karakter lyver om sin egen motivasjon. Hva kan teksten vise uten å gi leseren en full psykologisk forklaring?",
          "correct": "Avstand mellom utsagn, tidligere valg og observerbar handling.",
          "distractors": [
            "At karakteren har en bestemt diagnose.",
            "At alle replikker fra personen er falske.",
            "At fortelleren må avsløre det egentlige motivet umiddelbart."
          ],
          "explanation": "Motsetninger kan gi fortolkningsgrunnlag uten at hele motivasjonen forklares."
        }
      ]
    }
  },
  "A100": {
    "id": "A100",
    "method": "Scenens handlingsprøve",
    "exercise": "Skriv en dramatisk scene på minst tolv replikker med to uforenlige mål, spillbare sceneanvisninger, et vendepunkt og en revisjon som styrker undertekst.",
    "criteria": [
      "Gjør motstand og mål spillbare gjennom replikk og handling",
      "Bruk sceneanvisninger til det som kan realiseres på scenen",
      "La vendingen endre situasjonen og prøv dialogens undertekst"
    ],
    "source": "spesialist/spesialist-forfatter.md",
    "model": "spesialist/spesialist-forfatter-verksted.md",
    "test": {
      "id": "fordypning-A100",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A100-1",
          "prompt": "En sceneanvisning sier bare «Hun innser at broren har sviktet henne». Hva gir mer spillbart materiale?",
          "correct": "Hun legger kontrakten tilbake på bordet og trekker stolen bort fra ham.",
          "distractors": [
            "Hun føler en omfattende og vanskelig sorg.",
            "Hun har en indre konflikt som ikke kan sees.",
            "Hun forstår familiens historie på nytt."
          ],
          "explanation": "En konkret handling gir skuespilleren materiale; den indre tolkningen kan fortsatt være åpen."
        },
        {
          "id": "fordypning-A100-2",
          "prompt": "To figurer snakker om hvem som skal ta en kasse. Hvilken replikk skaper mest direkte motstand mot «Jeg tar den i kveld»?",
          "correct": "Jeg har lovet å levere den før sju.",
          "distractors": [
            "Kassen er laget av tre.",
            "Det har vært en lang dag.",
            "Jeg husker at vi brukte den i fjor."
          ],
          "explanation": "Replikken setter et konkurrerende mål og en frist."
        },
        {
          "id": "fordypning-A100-3",
          "prompt": "En scene har ti replikker som uttrykker samme krav. Hvordan kan dialogen utvikles?",
          "correct": "La figuren skifte strategi når kravet møter motstand, for eksempel fra overtaling til et nytt tilbud.",
          "distractors": [
            "Gjør alle replikkene lengre.",
            "La den andre gjenta kravet i andre ord.",
            "Legg inn en sceneanvisning som oppsummerer konflikten."
          ],
          "explanation": "Strategisk endring skaper scenisk fremdrift."
        },
        {
          "id": "fordypning-A100-4",
          "prompt": "En kvittering viser at verktøykassen er lånt. Hvilken vending gir opplysningen handlingsfunksjon?",
          "correct": "Sara oppdager at hun kan beholde sagen hun trenger uten å beholde den lånte kassen.",
          "distractors": [
            "Jon leser kvitteringen høyt og scenen fortsetter identisk.",
            "Fortelleren forklarer hvorfor kvitteringen er symbolsk viktig.",
            "Sara sier at hun nå kjenner hele familiens historie."
          ],
          "explanation": "Vendingen endrer tilgjengelige handlinger."
        },
        {
          "id": "fordypning-A100-5",
          "prompt": "Hva er en egnet dialogprøve for å undersøke undertekst?",
          "correct": "Les scenen høyt og prøv om replikk, pause og handling uttrykker konflikten uten forklaringen.",
          "distractors": [
            "Tell antall metaforer i hver replikk.",
            "Fjern alle pauser for å få raskere tempo.",
            "La hver figur uttale sitt underliggende motiv før hver replikk."
          ],
          "explanation": "Undertekst oppstår i forholdet mellom tale, situasjon og handling."
        },
        {
          "id": "fordypning-A100-6",
          "prompt": "En sceneanvisning krever et skifte mellom mange steder uten funksjon for konflikten. Hva kan prøves?",
          "correct": "Samle den spillbare handlingen i ett rom og la nødvendige hendelser utenfor få en lesbar funksjon.",
          "distractors": [
            "Krev alltid en realistisk scenografi for hvert sted.",
            "Fjern alle sceneanvisninger.",
            "La replikkene beskrive alle kulissene i detalj."
          ],
          "explanation": "Scenisk økonomi er et funksjonsvalg, ikke et absolutt romkrav."
        },
        {
          "id": "fordypning-A100-7",
          "prompt": "En scene slutter med at en figur legger nøkkelen på bordet uten replikk. Når er dette en virksom slutt?",
          "correct": "Når den tidligere konflikten har etablert nøkkelens betydning og handlingen endrer situasjonen.",
          "distractors": [
            "Når en etterfølgende monolog forklarer hver mulig betydning.",
            "Når nøkkelen er et generelt symbol uansett tidligere handling.",
            "Når alle andre gjenstander også blir lagt på bordet."
          ],
          "explanation": "Stillhet og fysisk handling kan bære en vending."
        },
        {
          "id": "fordypning-A100-8",
          "prompt": "Forfatteren har lest scenen alene og mener den fungerer. Hva er presis dokumentasjon?",
          "correct": "Egen høytlesning og faglig vurdering; en faktisk skuespillerprøve er ikke gjennomført.",
          "distractors": [
            "Godkjent av en uavhengig teatergruppe.",
            "Publikumsreaksjonen er dokumentert.",
            "Scenen er ferdig oppført."
          ],
          "explanation": "Egenprøve må skilles fra ekstern respons."
        }
      ]
    }
  },
  "A101": {
    "id": "A101",
    "method": "Stilkontrast og funksjonsprøve",
    "exercise": "Skriv tre versjoner av samme korte scene, hver på 70–120 ord: nøktern, rytmisk fortettet og sanseorientert. Velg en stil og begrunn minst fire konkrete språkvalg.",
    "criteria": [
      "Varier syntaks, rytme og detaljutvalg med funksjon",
      "Bevar hendelse og perspektiv gjennom stilprøven",
      "Begrunn valg uten å forveksle litterær kvalitet med pynt"
    ],
    "source": "spesialist/spesialist-forfatter.md",
    "model": "spesialist/spesialist-forfatter-verksted.md",
    "test": {
      "id": "fordypning-A101",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A101-1",
          "prompt": "Tre stilversjoner skal sammenlignes. Hvilken variabel bør bevares?",
          "correct": "Samme hendelse og perspektiv, mens rytme og detaljutvalg endres.",
          "distractors": [
            "Samme syntaks og alle ord, mens utfallet endres.",
            "Samme antall adjektiver, mens personene byttes.",
            "Samme sjangerbetegnelse, mens tid og konflikt endres."
          ],
          "explanation": "En kontrollert stilprøve avgrenser hva som faktisk varierer."
        },
        {
          "id": "fordypning-A101-2",
          "prompt": "En rytmisk fortettet scene bruker mange korte setninger. Hvorfor er det ikke tilstrekkelig å telle dem?",
          "correct": "Rytmens funksjon avhenger av kontrast, rekkefølge og situasjon.",
          "distractors": [
            "Korte setninger er bare egnet i sakprosa.",
            "Rytme bestemmes utelukkende av tegnsetting.",
            "Lange setninger gir alltid sterkere litterær kvalitet."
          ],
          "explanation": "Rytme er et mønster i lesningen, ikke bare en ordtelling."
        },
        {
          "id": "fordypning-A101-3",
          "prompt": "En sanseorientert scene beskriver lys, lukt og lyd, men leseren forstår ikke hvor figuren står. Hva bør revideres først?",
          "correct": "Etabler romlig orientering og behold de sansedetaljene som har funksjon.",
          "distractors": [
            "Legg til flere sanseinntrykk for å gjøre rommet rikere.",
            "Fjern alle stedsangivelser for å styrke subjektiviteten.",
            "Gjør hvert sanseinntrykk til en metafor."
          ],
          "explanation": "Sansning må ikke erstatte nødvendig orientering."
        },
        {
          "id": "fordypning-A101-4",
          "prompt": "En metafor tilfører et bilde som bryter med scenens øvrige konkrete motiver. Hva er beste prøve?",
          "correct": "Sammenlign passasjen med og uten metaforen og vurder funksjon og sammenheng.",
          "distractors": [
            "Behold metaforen fordi teksten ellers virker for nøktern.",
            "Legg til to nye metaforer i samme setning.",
            "Stryk alle bilder fra hele manuset."
          ],
          "explanation": "Stilprøven vurderer konkrete alternativer."
        },
        {
          "id": "fordypning-A101-5",
          "prompt": "En karakterforteller bruker et uvanlig ord som uttrykker hennes bakgrunn. Hva bør styre språkrevisjonen?",
          "correct": "Om ordet bidrar til stemmen og er lesbart i konteksten.",
          "distractors": [
            "Om ordet er vanligst i en redaksjonell stilmanual.",
            "Om det kan erstattes av et mer høytidelig ord.",
            "Om alle karakterer bruker samme ordforråd."
          ],
          "explanation": "Forfatterstemme og karakterstemme har funksjonelle særtrekk."
        },
        {
          "id": "fordypning-A101-6",
          "prompt": "En nøktern scene gjentar lyden av en dryppende kran. Hva kan gjentakelsen gjøre?",
          "correct": "Organisere oppmerksomhet og markere forskjellen når lyden stanses.",
          "distractors": [
            "Bare gi unødvendig redundans fordi lyden er kjent.",
            "Fastslå hovedpersonens følelser entydig.",
            "Gjøre en ytre konflikt overflødig i alle fortellinger."
          ],
          "explanation": "Gjentakelse kan få rytmisk og kompositorisk funksjon."
        },
        {
          "id": "fordypning-A101-7",
          "prompt": "Forfatteren vil skrive mer litterært og erstatter alle konkrete verb med abstrakte metaforer. Hva er en egnet kritisk kontroll?",
          "correct": "Prøv om handlingen fortsatt er lesbar og om bildene tilfører en relevant erfaring.",
          "distractors": [
            "Kontroller bare om metaforene er originale.",
            "Øk antallet bilder for å gjøre stilen konsekvent.",
            "Unngå konkrete substantiver i alle versjoner."
          ],
          "explanation": "Litterær kvalitet følger ikke automatisk av virkemiddelmengde."
        },
        {
          "id": "fordypning-A101-8",
          "prompt": "To stilvarianter har ulik virkning. Hvilken begrunnelse for valg er sterkest?",
          "correct": "Den nøkterne varianten passer fordi fraværet av møblene skal oppdages gjennom handling, ikke forklaring.",
          "distractors": [
            "Den lengste er best fordi den er mest gjennomarbeidet.",
            "Den med flest adjektiver er mest litterær.",
            "Den korteste er riktig fordi moderne litteratur bør være knapp."
          ],
          "explanation": "Stilvalg må knyttes til tekstens konkrete formål."
        }
      ]
    }
  },
  "A102": {
    "id": "A102",
    "method": "Revisjonsstigen",
    "exercise": "Revider et eget skjønnlitterært utdrag på minst 150 ord. Lever diagnose, en strukturell endring, minst fem begrunnede linjeinngrep og en motprøve der ett opprinnelig grep beholdes.",
    "criteria": [
      "Prioriter fortellingsfunksjon før detaljspråk",
      "Dokumenter strukturelle og språklige endringer",
      "Prøv alternativer og bevar virksomme trekk"
    ],
    "source": "spesialist/spesialist-forfatter.md",
    "model": "spesialist/spesialist-forfatter-verksted.md",
    "test": {
      "id": "fordypning-A102",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A102-1",
          "prompt": "Et manus har en avsløring som kommer for tidlig og flere svake setninger. Hva prioriteres i første revisjon?",
          "correct": "Prøv informasjonsrekkefølgen og vendingen før linjearbeidet.",
          "distractors": [
            "Rett alle komma før strukturen vurderes.",
            "Bytt tittelen og behold handlingen.",
            "Stryk alle detaljer som antyder avsløringen."
          ],
          "explanation": "Større inngrep kan endre hvilke setninger som skal bearbeides."
        },
        {
          "id": "fordypning-A102-2",
          "prompt": "En revisjon fjerner en gjentakelse som senere gjorde slutten forståelig. Hva viser dette?",
          "correct": "Kuttet må prøves mot helheten; detaljen kan ha en nødvendig forberedende funksjon.",
          "distractors": [
            "At alle opprinnelige gjentakelser bør beholdes.",
            "At kortere tekster ikke kan ha vendepunkt.",
            "At sluttavsnittet alltid må omskrives etter hvert kutt."
          ],
          "explanation": "Økonomi vurderes etter funksjon, ikke bare omfang."
        },
        {
          "id": "fordypning-A102-3",
          "prompt": "Et revisjonsnotat sier bare «teksten ble bedre». Hva mangler?",
          "correct": "Konkret tekststed, inngrep, begrunnelse og forventet virkning.",
          "distractors": [
            "En rangering av andre forfatteres stil.",
            "En liste over antall tegn i hver versjon.",
            "En karakteristikk av forfatterens personlighet."
          ],
          "explanation": "Sporbar revisjon gjør det faglige valget etterprøvbart."
        },
        {
          "id": "fordypning-A102-4",
          "prompt": "En forfatter er usikker på om en lang setning skal deles. Hvilken motprøve er best?",
          "correct": "Les begge versjoner i avsnittet og sammenlign rytme, orientering og trykk.",
          "distractors": [
            "Del setningen fordi den har mer enn tjue ord.",
            "Behold den fordi lange setninger viser erfaring.",
            "Tell komma og velg varianten med færrest."
          ],
          "explanation": "Motprøven undersøker faktisk tekstfunksjon."
        },
        {
          "id": "fordypning-A102-5",
          "prompt": "En leser opplever et motiv som uklart, men forfatteren vil bevare flertydighet. Hva bør undersøkes?",
          "correct": "Om leseren mangler nødvendig handlingsorientering eller bare en entydig fortolkning.",
          "distractors": [
            "Om leseren kan overtales til å gi positiv tilbakemelding.",
            "Om hele motivet må forklares uansett funksjon.",
            "Om alle andre lesere nødvendigvis vil være enige."
          ],
          "explanation": "Produktiv flertydighet og utilsiktet uklarhet er ulike problemer."
        },
        {
          "id": "fordypning-A102-6",
          "prompt": "Et manusutdrag revideres i flere omganger. Hvorfor bør originalen bevares?",
          "correct": "For å kunne sammenligne virkningen av inngrep og eventuelt tilbakeføre virksomme trekk.",
          "distractors": [
            "For å unngå at den nye versjonen noen gang kan brukes.",
            "For å dokumentere at førsteutkastet alltid er bedre.",
            "For å beregne en litterær kvalitetsscore fra ordantall."
          ],
          "explanation": "Originalen er et sammenligningsgrunnlag."
        },
        {
          "id": "fordypning-A102-7",
          "prompt": "En student skriver at leserne opplevde en scene som sterk, men ingen andre har lest den. Hva må korrigeres?",
          "correct": "Merk vurderingen som egen hypotese eller egenlesning.",
          "distractors": [
            "Gi vurderingen status som faktisk leserundersøkelse.",
            "Fjern all egenvurdering fra mappen.",
            "Anta at én framtidig leser vil bekrefte den."
          ],
          "explanation": "Dokumenter hva som faktisk er prøvd."
        },
        {
          "id": "fordypning-A102-8",
          "prompt": "En sluttrevisjon forbedrer rytmen, men gjør perspektivet inkonsekvent. Hva bør skje?",
          "correct": "Bevar det virksomme rytmegrepet der det er mulig, men reparer kunnskapsgrensen.",
          "distractors": [
            "Godta perspektivfeilen fordi stilen er bedre.",
            "Tilbakefør hele manus uten å undersøke alternativet.",
            "Legg til en forklaring om at alle fortellere kan vite alt."
          ],
          "explanation": "Revisjon kan skape nye problemer; prøv berørte funksjoner sammen."
        }
      ]
    }
  },
  "A103": {
    "id": "A103",
    "method": "Forfatterprøven",
    "exercise": "Skriv en original novelle på 700–1000 ord eller et originalt romanutdrag på 1000–1500 ord. Lever manus, tidligere utdrag, komposisjonskart, karakter- og perspektivnotat, stilprøve, revisjonslogg, egenvurdering og seks fagspørsmål.",
    "criteria": [
      "Skap en selvstendig litterær tekst med begrunnet komposisjon",
      "Vis sammenheng mellom karakter, perspektiv, stil og handling",
      "Dokumenter reell revisjon og kritisk egenvurdering"
    ],
    "source": "spesialist/spesialist-forfatter.md",
    "model": "spesialist/spesialist-forfatter-verksted.md",
    "capstone": true,
    "fullModel": "spesialist/sluttarbeid-a103.md",
    "deliverables": [
      {
        "id": "manus",
        "label": "Originalt sluttmanus",
        "hint": "Novelle 700–1000 ord eller romanutdrag 1000–1500 ord"
      },
      {
        "id": "tidligere",
        "label": "Tidligere utdrag",
        "hint": "Minst 150 ord fra samme manus"
      },
      {
        "id": "komposisjon",
        "label": "Komposisjonskart",
        "hint": "Scener, utvikling og avslutning"
      },
      {
        "id": "karakter",
        "label": "Karakter- og perspektivnotat",
        "hint": "Valg, motstand og kunnskapsposisjon"
      },
      {
        "id": "stil",
        "label": "Stilprøve",
        "hint": "Konkret alternativ med begrunnelse"
      },
      {
        "id": "revisjon",
        "label": "Revisjonslogg",
        "hint": "Ett større inngrep og minst fem linjevalg"
      },
      {
        "id": "vurdering",
        "label": "Faglig egenvurdering",
        "hint": "Styrker, svakheter og faktisk prøvd materiale"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Fire alternativer, fasit og forklaring"
      }
    ],
    "test": {
      "id": "fordypning-A103",
      "version": 1,
      "attemptSize": 10,
      "questions": [
        {
          "id": "fordypning-A103-1",
          "prompt": "En student leverer en synopsis på 1200 ord i stedet for et romanutdrag. Hva mangler?",
          "correct": "En faktisk sammenhengende skjønnlitterær tekst fra romanprosjektet.",
          "distractors": [
            "En lengre synopsis som dekker hele handlingen.",
            "Et ekstra karakterkart i stedet for prosa.",
            "En kortere tittel og en sjangerbetegnelse."
          ],
          "explanation": "Sammendrag og romanutdrag er forskjellige leveranser."
        },
        {
          "id": "fordypning-A103-2",
          "prompt": "En novelle har en åpen slutt. Hva må forfatterens komposisjonsnotat begrunne?",
          "correct": "Hvordan den etablerte situasjonen har endret seg og hvilke forbindelser slutten har til åpningen.",
          "distractors": [
            "Hvilken entydig moral alle lesere må finne.",
            "Hva alle karakterer gjør resten av livet.",
            "Hvor mange avsnitt en novelle skal ha."
          ],
          "explanation": "En åpen slutt kan fungere som helhet."
        },
        {
          "id": "fordypning-A103-3",
          "prompt": "Et tidligere utdrag er fra en annen fortelling enn sluttmanuset. Hva er problemet?",
          "correct": "Det dokumenterer ikke revisjonen av det aktuelle manuset.",
          "distractors": [
            "Det har feil litterær sjanger uansett innhold.",
            "Det kan aldri brukes som en separat øvelse.",
            "Det er bare et problem dersom utdraget er kort."
          ],
          "explanation": "Sammenligningsgrunnlaget må gjelde samme tekst."
        },
        {
          "id": "fordypning-A103-4",
          "prompt": "En stilprøve endrer hovedpersonens valg i tillegg til språkformen. Hva bør forfatteren gjøre?",
          "correct": "Lag også en variant som bevarer hendelsen, slik at stilens egen virkning kan prøves.",
          "distractors": [
            "Kall endret handling en ren rytmeendring.",
            "Fjern alle karaktervalg fra teksten.",
            "Velg den mest dramatiske varianten uten begrunnelse."
          ],
          "explanation": "Stilprøven bør skille språkvalg fra endret handlingsforløp."
        },
        {
          "id": "fordypning-A103-5",
          "prompt": "En karakterbeskrivelse sier at hovedpersonen er lojal, men teksten viser bare praktiske opplysninger. Hva bør notatet gjøre?",
          "correct": "Peke på konkrete valg som kan støtte tolkningen, eller avgrense påstanden.",
          "distractors": [
            "Legge til flere personlighetstrekk i notatet.",
            "Gjøre karakterbeskrivelsen til fortellerens fasit.",
            "Bruke forfatterens intensjon som eneste tekstbelegg."
          ],
          "explanation": "Notatet må knyttes til faktisk tekstfunksjon."
        },
        {
          "id": "fordypning-A103-6",
          "prompt": "En elevs tolkning av et motiv avviker fra modellens. Når er den faglig holdbar?",
          "correct": "Når den begrunnes med relevante tekstlige forbindelser og ikke motsier klare hendelser.",
          "distractors": [
            "Bare når den bruker modellens ordlyd.",
            "Når den er original uansett tekstbelegg.",
            "Når den har flest mulige symbolske betydninger."
          ],
          "explanation": "Litterær flertydighet krever begrunnet lesning, ikke identisk fasit."
        },
        {
          "id": "fordypning-A103-7",
          "prompt": "Hvilket spørsmål passer best til en faglig flervalgstest om egen novelle?",
          "correct": "Hvilken tidligere detalj forbereder den etablerte vendingen mest direkte?",
          "distractors": [
            "Hvilken av alle mulige tolkninger må være den eneste riktige?",
            "Hvilken karakter er moralsk best i alle situasjoner?",
            "Hvilken setning vil enhver leser like best?"
          ],
          "explanation": "Prøven kan undersøke konkrete tekstfunksjoner uten å gjøre smak til fasit."
        },
        {
          "id": "fordypning-A103-8",
          "prompt": "En forfatter bruker en faktisk historisk hendelse som ramme for en oppdiktet scene. Hva skal arbeidsnotatet skille?",
          "correct": "Dokumenterte forhold og bevisst fiktive personer, handlinger eller replikker.",
          "distractors": [
            "Bare lange og korte setninger.",
            "Fiksjon og fakta etter hvor realistiske de virker.",
            "Bare navn på virkelige og oppdiktede byer."
          ],
          "explanation": "Fiksjon kan ha historisk ramme uten å framstå som dokumentasjon."
        },
        {
          "id": "fordypning-A103-9",
          "prompt": "Sluttmanuset er ferdig, men forfatteren har ikke dokumentert fem linjeinngrep. Hva gjenstår?",
          "correct": "En sporbar revisjonslogg med konkrete før- og ettervalg og begrunnelser.",
          "distractors": [
            "En ny slutt som gir mer dramatikk.",
            "Fem nye metaforer i manuset.",
            "En lengre flervalgstest i stedet for loggen."
          ],
          "explanation": "Sluttarbeidet omfatter både produkt og prosess."
        },
        {
          "id": "fordypning-A103-10",
          "prompt": "En ekstern leser gir et kritisk forslag som forfatteren ikke følger. Hva er faglig forsvarlig?",
          "correct": "Registrer responsen og begrunn hvorfor tekstfunksjonen taler for et annet valg.",
          "distractors": [
            "Gjennomfør alle forslag for å vise revisjonsvilje.",
            "Slett leserens respons fra arbeidsloggen.",
            "Behandle kritikken som objektivt uriktig uten tekstprøve."
          ],
          "explanation": "Egenkritikk omfatter også begrunnet motstand mot forslag."
        },
        {
          "id": "fordypning-A103-11",
          "prompt": "Hva dokumenterer akademiets interne forfatterbevis?",
          "correct": "Registrert egenarbeid, vurderingskriterier og beståtte lokale prøver etter kursets krav.",
          "distractors": [
            "At et forlag har antatt manuset.",
            "At en ekstern komité har godkjent kunstnerisk kvalitet.",
            "En offentlig akkreditering som forfatter."
          ],
          "explanation": "Beviset må beskrive det faktiske kontrollnivået."
        },
        {
          "id": "fordypning-A103-12",
          "prompt": "Studenten endrer et obligatorisk manusfelt etter egenbekreftelse. Hva kreves før fullført status?",
          "correct": "Ny egenvurdering og bekreftelse av det reviderte praktiske arbeidet.",
          "distractors": [
            "Automatisk sletting av alle tidligere kursbevis.",
            "Ingen handling så lenge en prøve er bestått.",
            "Et nytt kurs med andre faglige læringsmål."
          ],
          "explanation": "Prøveresultat alene erstatter ikke oppdatert praktisk arbeid."
        }
      ]
    }
  },
  "A104": {
    "id": "A104",
    "method": "Verslinjens motprøve",
    "exercise": "Skriv ett dikt på 12–20 verslinjer. Lag en alternativ linjedeling med samme ordlyd, marker minst tre brudd og begrunn hvilken form du velger.",
    "criteria": [
      "Skill verslinje fra setning og strofe",
      "Prøv semantisk og rytmisk virkning av linjebrudd",
      "Begrunn formvalg gjennom konkret sammenligning"
    ],
    "source": "spesialist/spesialist-lyrikk.md",
    "model": "spesialist/spesialist-lyrikk-verksted.md",
    "test": {
      "id": "fordypning-A104",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A104-1",
          "prompt": "I «Jeg bar den tomme / kassen hjem» hva undersøker linjebruddet først?",
          "correct": "At «tomme» får en foreløpig sluttposisjon før substantivet kommer.",
          "distractors": [
            "At kassen nødvendigvis er et symbol.",
            "At en ny strofe oppstår etter «tomme».",
            "At verbet skifter tempus."
          ],
          "explanation": "Bruddet forskyver syntaktisk fullføring."
        },
        {
          "id": "fordypning-A104-2",
          "prompt": "En student leser alle linjeslutt med like lange pauser. Hva bør prøves?",
          "correct": "Les også syntaktisk sammenheng og sammenlign med markert linjeslutt.",
          "distractors": [
            "Fjern alle brudd før lesning.",
            "Gjør alle linjer grammatisk fullstendige.",
            "Tell bare stavelser."
          ],
          "explanation": "Linjebruddet gir ikke en obligatorisk pustelengde."
        },
        {
          "id": "fordypning-A104-3",
          "prompt": "Hva skiller et enjambement fra et sluttstopp?",
          "correct": "Syntaktisk eller meningsmessig fortsettelse over linjegrensen.",
          "distractors": [
            "Om linjen inneholder rim.",
            "Om linjen har flere enn åtte stavelser.",
            "Om det finnes et pronomen."
          ],
          "explanation": "Enjambement gjelder forholdet mellom verslinje og syntaks."
        },
        {
          "id": "fordypning-A104-4",
          "prompt": "Et dikt skifter fra kjøkken til havn. Hvilket grep kan tydeliggjøre overgangen uten forklaring?",
          "correct": "Prøv en strofegrense der rommet skifter.",
          "distractors": [
            "Behold samme strofe og øk alle linjer likt.",
            "La alle substantiv rime.",
            "Sett tankestrek etter hvert ord."
          ],
          "explanation": "Strofedeling kan artikulere et kompositorisk skifte."
        },
        {
          "id": "fordypning-A104-5",
          "prompt": "En ombrytning endrer både ord og linjer. Hvordan isoleres linjebruddets virkning?",
          "correct": "Lag en variant med identisk ordlyd.",
          "distractors": [
            "Velg korteste versjon.",
            "Gjør alle nye ord konkrete.",
            "Les bare den nye versjonen høyt."
          ],
          "explanation": "Kontrollert sammenligning avgrenser variabelen."
        },
        {
          "id": "fordypning-A104-6",
          "prompt": "Hva er fri versform i denne undervisningen?",
          "correct": "Vers uten krav om gjennomgående fast metrisk skjema, men med mulige formmønstre.",
          "distractors": [
            "Prosa som alltid mangler rytme.",
            "Vers som aldri har rim.",
            "Vers der alle linjer må ha ulik lengde."
          ],
          "explanation": "Frie vers kan være sterkt formet."
        },
        {
          "id": "fordypning-A104-7",
          "prompt": "Et dikt lar hver linje slutte på et preposisjonsord. Hva er en relevant motprøve?",
          "correct": "Flytt enkelte brudd og sammenlign spenning, lesbarhet og mønster.",
          "distractors": [
            "Gjør alle preposisjoner om til substantiv.",
            "Behold bruddene fordi enjambement alltid øker kvaliteten.",
            "Fjern tegnsetting for å bevare formen."
          ],
          "explanation": "Formgrep må prøves i sin sammenheng."
        },
        {
          "id": "fordypning-A104-8",
          "prompt": "En lang setning fordeles over fire verslinjer. Hvilket utsagn er holdbart?",
          "correct": "Én syntaktisk enhet kan omfatte flere verslinjer.",
          "distractors": [
            "Fire verslinjer betyr fire setninger.",
            "Hver linje må utgjøre en strofe.",
            "Setningen blir automatisk prosa."
          ],
          "explanation": "Vers og syntaks er ulike organiseringsnivåer."
        }
      ]
    }
  },
  "A105": {
    "id": "A105",
    "method": "Rytmisk variasjonsprøve",
    "exercise": "Skriv to strofer med hørbart gjentakende trykkmønster og én fri versvariant. Marker trykktopper, les høyt og begrunn minst tre avvik.",
    "criteria": [
      "Skill metrum fra faktisk rytme",
      "Prøv trykk, tempo, pauser og variasjon",
      "Knytt avvik til diktets betydning"
    ],
    "source": "spesialist/spesialist-lyrikk.md",
    "model": "spesialist/spesialist-lyrikk-verksted.md",
    "test": {
      "id": "fordypning-A105",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A105-1",
          "prompt": "Hva er forholdet mellom metrum og rytme?",
          "correct": "Metrum er et abstrakt mønster; rytmen er den konkrete språklige bevegelsen.",
          "distractors": [
            "Metrum er all faktisk framføring, rytme bare antall stavelser.",
            "De er identiske hvis diktet rimer.",
            "Rytme finnes bare i frie vers."
          ],
          "explanation": "En realisering kan variere fra mønsteret."
        },
        {
          "id": "fordypning-A105-2",
          "prompt": "En planlagt jambisk linje krever unaturlig ordtrykk. Hva er første motprøve?",
          "correct": "Les naturlig og vurder om ordvalg eller metrum bør justeres.",
          "distractors": [
            "Beton alle svake stavelser hardere.",
            "Endre bare tegnsettingen.",
            "Erstatt alle ord med enstavelsesord."
          ],
          "explanation": "Metrum bør prøves mot språkets faktiske trykk."
        },
        {
          "id": "fordypning-A105-3",
          "prompt": "Hvilket skjema beskriver en troké?",
          "correct": "Sterk–svak.",
          "distractors": [
            "Svak–sterk.",
            "Svak–svak–sterk.",
            "Sterk–svak–svak."
          ],
          "explanation": "Trokeen har sterk første posisjon."
        },
        {
          "id": "fordypning-A105-4",
          "prompt": "Hvilket skjema beskriver en anapest?",
          "correct": "Svak–svak–sterk.",
          "distractors": [
            "Sterk–svak.",
            "Svak–sterk.",
            "Sterk–svak–svak."
          ],
          "explanation": "Anapesten har to svake før en sterk."
        },
        {
          "id": "fordypning-A105-5",
          "prompt": "Et regelmessig dikt får en brå kort linje ved en ulykke. Hva bør analysen sammenligne?",
          "correct": "Den korte linjens funksjon mot forventningen tidligere linjer etablerte.",
          "distractors": [
            "Antall rimpar alene.",
            "Forfatterens biografi alene.",
            "Bare hvor raskt alle linjene kan leses."
          ],
          "explanation": "Avvik får virkning i forhold til et etablert mønster."
        },
        {
          "id": "fordypning-A105-6",
          "prompt": "To linjer har like mange stavelser. Hva kan likevel gi ulik rytme?",
          "correct": "Trykkfordeling, ordgrenser, pauser og tempo.",
          "distractors": [
            "Kun skrifttype.",
            "Kun strofenummer.",
            "Kun tittelens lengde."
          ],
          "explanation": "Stavelsestall alene beskriver ikke rytmen."
        },
        {
          "id": "fordypning-A105-7",
          "prompt": "Hva er en daktyl i den brukte trykkmodellen?",
          "correct": "Sterk–svak–svak.",
          "distractors": [
            "Svak–svak–sterk.",
            "Svak–sterk.",
            "Sterk–sterk–svak."
          ],
          "explanation": "Daktylen begynner med sterk posisjon."
        },
        {
          "id": "fordypning-A105-8",
          "prompt": "En student vil undersøke om gjentatt syntaks bærer rytmen. Hvilket forsøk passer?",
          "correct": "Les en variant der syntaksen endres, men situasjonen bevares.",
          "distractors": [
            "Bytt samtidig tema og stemme.",
            "Tell antall strofer uten lesning.",
            "Legg inn enderim i alle linjer og konkluder."
          ],
          "explanation": "Et avgrenset alternativ gjør rytmefunksjonen lettere å sammenligne."
        }
      ]
    }
  },
  "A106": {
    "id": "A106",
    "method": "Klangens funksjonsprøve",
    "exercise": "Skriv et dikt med to bevisste lydmønstre. Lag en mindre lydtett variant og forklar hvilke betydninger og rytmer som påvirkes.",
    "criteria": [
      "Skill rim, allitterasjon, assonans og konsonans",
      "Prøv lydbaserte virkemidler i naturlig språk",
      "Unngå at klangkrav tvinger fram uvedkommende innhold"
    ],
    "source": "spesialist/spesialist-lyrikk.md",
    "model": "spesialist/spesialist-lyrikk-verksted.md",
    "test": {
      "id": "fordypning-A106",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A106-1",
          "prompt": "Hvilket grep kjennetegner «sanden siger»?",
          "correct": "Allitterasjon med gjentatt begynnelseslyd.",
          "distractors": [
            "Omsluttende enderim.",
            "Metrisk jamb uansett framføring.",
            "Sammenfallende strofegrense."
          ],
          "explanation": "De betonte ordene begynner med samme lyd."
        },
        {
          "id": "fordypning-A106-2",
          "prompt": "Hvilken lydlikhet er sentral i assonans?",
          "correct": "Gjentatt vokallyd.",
          "distractors": [
            "Samme antall bokstaver.",
            "Gjentatt tegnsetting.",
            "Identisk verslengde."
          ],
          "explanation": "Assonans gjelder vokaler."
        },
        {
          "id": "fordypning-A106-3",
          "prompt": "Hva betyr rimskjemaet ABAB?",
          "correct": "Første og tredje linje rimer; andre og fjerde rimer.",
          "distractors": [
            "Alle fire linjer rimer på hverandre.",
            "Bare de to første linjene rimer.",
            "Første og fjerde linje danner par."
          ],
          "explanation": "ABAB er kryssrim."
        },
        {
          "id": "fordypning-A106-4",
          "prompt": "Et enderim passer lydlig, men innfører et irrelevant objekt. Hva bør prøves?",
          "correct": "Bytt rimord eller rimskjema og behold semantisk presisjon.",
          "distractors": [
            "Behold objektet fordi fullrim alltid må prioriteres.",
            "Fjern hele diktets motiv.",
            "Bytt skrifttype på rimordet."
          ],
          "explanation": "Rim har funksjon, men kan svekke motivet hvis det styrer innholdet vilkårlig."
        },
        {
          "id": "fordypning-A106-5",
          "prompt": "To ord har lik stavemåte i slutten, men ulik uttale. Hva avgjør om de rimer?",
          "correct": "Den relevante lydlikheten i faktisk uttale.",
          "distractors": [
            "Bokstavenes form på siden.",
            "Hvor vanlige ordene er.",
            "Om de står i samme strofe."
          ],
          "explanation": "Rim er et lydfenomen."
        },
        {
          "id": "fordypning-A106-6",
          "prompt": "En dikter gjentar k-lyder. Hvilken analyse er mest holdbar?",
          "correct": "Beskriv lydmønsteret og prøv det mot situasjon, rytme og ordvalg.",
          "distractors": [
            "Konkluder med at k alltid uttrykker sinne.",
            "Klassifiser allitterasjon som en type metafor.",
            "Tell k-bokstaver og vurder ikke uttalen."
          ],
          "explanation": "Lydvirkning er kontekstavhengig."
        },
        {
          "id": "fordypning-A106-7",
          "prompt": "Hvilket skjema betegner omsluttende rim?",
          "correct": "ABBA.",
          "distractors": [
            "ABAB.",
            "AABB.",
            "ABCD."
          ],
          "explanation": "Det ytre rimparet omslutter det indre."
        },
        {
          "id": "fordypning-A106-8",
          "prompt": "To verslinjer har gjentatte konsonantlyder inne i ordene. Hvilket begrep er relevant?",
          "correct": "Konsonans.",
          "distractors": [
            "Assonans alene.",
            "Enjambement alene.",
            "Strofedeling."
          ],
          "explanation": "Konsonans betegner gjentakelse av konsonantlyd."
        }
      ]
    }
  },
  "A107": {
    "id": "A107",
    "method": "Bildets presisjonsprøve",
    "exercise": "Skriv et dikt med ett gjennomgående motiv og minst to billedgrep. Lag en variant uten det mest opplagte bildet og analyser forskjellen.",
    "criteria": [
      "Skill metafor, sammenligning og metonymi",
      "Bygg en lesbar forbindelse mellom bilde og motiv",
      "Prøv flertydighet mot konkrete tekstlige holdepunkter"
    ],
    "source": "spesialist/spesialist-lyrikk.md",
    "model": "spesialist/spesialist-lyrikk-verksted.md",
    "test": {
      "id": "fordypning-A107",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A107-1",
          "prompt": "I «hele salen klappet» hvilken figur er mest presis når salen står for publikum?",
          "correct": "Metonymi.",
          "distractors": [
            "Enjambement.",
            "Enderim.",
            "Metrum."
          ],
          "explanation": "Uttrykket bygger på nærhet mellom rom og mennesker."
        },
        {
          "id": "fordypning-A107-2",
          "prompt": "Hva skiller «byen er en ovn» fra «byen er som en ovn»?",
          "correct": "Den første er en metafor, den andre en eksplisitt sammenligning.",
          "distractors": [
            "Den første er bokstavelig, den andre alltid symbolsk.",
            "Den første er rim, den andre rytme.",
            "De kan ikke undersøkes med samme billedfelt."
          ],
          "explanation": "Forbindelsen markeres ulikt."
        },
        {
          "id": "fordypning-A107-3",
          "prompt": "En poet skriver «trappa glemte føttene våre». Hvilket grep er tydelig?",
          "correct": "Personifikasjon.",
          "distractors": [
            "Parrim.",
            "Metonymi alene.",
            "Anapest."
          ],
          "explanation": "Trappa får en menneskelig egenskap."
        },
        {
          "id": "fordypning-A107-4",
          "prompt": "Et dikt gjentar en ubrukt kopp. Hva gjør en symboltolkning faglig holdbar?",
          "correct": "Knytt tolkningen til koppens plassering, endring og tekstlige sammenhenger.",
          "distractors": [
            "Vis at kopper alltid betyr ensomhet.",
            "Bruk bare poetens oppgitte alder.",
            "Tell forekomstene uten å lese omgivelsene."
          ],
          "explanation": "Symbolfunksjon trenger tekstbelegg."
        },
        {
          "id": "fordypning-A107-5",
          "prompt": "En metafor om et frø går over til et bilde av en maskin uten tydelig forbindelse. Hva bør undersøkes?",
          "correct": "Om skiftet skaper en meningsfull kontrast eller forstyrrer motivets utvikling.",
          "distractors": [
            "Om alle dikt må bruke ett eneste billedfelt.",
            "Om maskinordet rimer.",
            "Om frøet nevnes minst tre ganger."
          ],
          "explanation": "Billedskifte kan virke, men må prøves i sammenheng."
        },
        {
          "id": "fordypning-A107-6",
          "prompt": "Hva er forskjellen mellom motiv og tema i denne modellen?",
          "correct": "Motiv er et konkret eller gjenkjennelig tekstelement; tema er et overordnet meningsspørsmål.",
          "distractors": [
            "Motiv er alltid rim, tema alltid tittel.",
            "Motiv er bare forfatterens biografi.",
            "Tema er antall gjentakelser."
          ],
          "explanation": "De opererer på ulike abstraksjonsnivåer."
        },
        {
          "id": "fordypning-A107-7",
          "prompt": "En konkret detalj viser tap uten ordet «sorg». Hva er en relevant revisjon?",
          "correct": "Prøv om detaljen kan stå uten en forklarende abstrakt setning.",
          "distractors": [
            "Legg alltid til en følelsesforklaring.",
            "Erstatt detaljen med et tilfeldig symbol.",
            "Fjern detaljen fordi den ikke er metaforisk."
          ],
          "explanation": "Sansning kan bære betydning uten forklaring."
        },
        {
          "id": "fordypning-A107-8",
          "prompt": "To lesninger av et bilde er forskjellige, men begge støttes av teksten. Hva følger?",
          "correct": "Flertydigheten kan være holdbar; vurder styrken i hver begrunnelse.",
          "distractors": [
            "Bare den første lesningen er riktig.",
            "Begge må avvises fordi bildet er tvetydig.",
            "Den mest omfattende lesningen vinner automatisk."
          ],
          "explanation": "Litterær tolkning er ikke nødvendigvis entydig."
        }
      ]
    }
  },
  "A108": {
    "id": "A108",
    "method": "Komposisjonens vendepunkt",
    "exercise": "Skriv to dikt på 12–24 linjer med samme motiv, men ulike komposisjoner og lyriske stemmer. Prøv omplassering av strofer og begrunn avslutningen.",
    "criteria": [
      "Skill lyrisk jeg fra den empiriske forfatteren",
      "Prøv motivutvikling, gjentakelse og kompositorisk vending",
      "Vurder avslutningen mot diktets etablerte form"
    ],
    "source": "spesialist/spesialist-lyrikk.md",
    "model": "spesialist/spesialist-lyrikk-verksted.md",
    "test": {
      "id": "fordypning-A108",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A108-1",
          "prompt": "Et dikt sier «jeg mistet huset». Hva er det faglig tryggeste utsagnet?",
          "correct": "Diktets stemme forteller om tap; forfatterens biografi krever separat belegg.",
          "distractors": [
            "Forfatteren har nødvendigvis mistet et hus.",
            "Diktet kan ikke være fiktivt.",
            "Jeget må være en upålitelig forteller."
          ],
          "explanation": "Lyrisk jeg og empirisk forfatter er forskjellige nivåer."
        },
        {
          "id": "fordypning-A108-2",
          "prompt": "I et dikt står «Du, gamle bru, husk oss». Hvilket grep er tydelig?",
          "correct": "Apostrofe til brua.",
          "distractors": [
            "Kryssrim.",
            "Enjambement alene.",
            "En daktyl alene."
          ],
          "explanation": "Stemmen henvender seg direkte til et objekt."
        },
        {
          "id": "fordypning-A108-3",
          "prompt": "En gjentatt linje betyr noe annet i avslutningen. Hva bør analysen beskrive?",
          "correct": "Hvordan den nye sammenhengen forskyver tidligere forventninger.",
          "distractors": [
            "Bare antallet gjentakelser.",
            "Om gjentakelsen er grammatisk identisk.",
            "Forfatterens antatte livshendelse."
          ],
          "explanation": "Refreng kan endre funksjon gjennom kontekst."
        },
        {
          "id": "fordypning-A108-4",
          "prompt": "Hva beskriver volta i sonettradisjonen?",
          "correct": "En tankemessig eller kompositorisk vending.",
          "distractors": [
            "Et obligatorisk enderim i alle dikt.",
            "En bestemt vokallyd.",
            "En enkelt stavelses trykk."
          ],
          "explanation": "Vendingen forskyver diktets retning."
        },
        {
          "id": "fordypning-A108-5",
          "prompt": "Hvilket trekk kjennetegner den tradisjonelle sonetten?",
          "correct": "Fjorten verslinjer, med varierende historiske formmønstre.",
          "distractors": [
            "Alltid fire strofer på fire linjer.",
            "Ingen rim under noen omstendigheter.",
            "Obligatorisk identisk siste og første linje."
          ],
          "explanation": "Sonetttradisjonen har fjorten linjer, men flere former."
        },
        {
          "id": "fordypning-A108-6",
          "prompt": "En avsluttende strofe oppsummerer alt de tidligere bildene allerede viser. Hva kan prøves?",
          "correct": "Fjern oppsummeringen og vurder om motivene selv danner en avslutning.",
          "distractors": [
            "Legg til en forklaring av hvert bilde.",
            "Stryk de tidligere motivene før du sammenligner.",
            "Gjør oppsummeringen til tittel uten motprøve."
          ],
          "explanation": "En avslutning må vurderes etter funksjon, ikke forklaringsgrad."
        },
        {
          "id": "fordypning-A108-7",
          "prompt": "Et dikt åpner med resultatet av en hendelse og flytter årsaken sist. Hvilket kompositorisk spørsmål er relevant?",
          "correct": "Hvilke forventninger og nytolkninger rekkefølgen etablerer.",
          "distractors": [
            "Om alle dikt må følge kronologi.",
            "Om den siste strofen nødvendigvis er lengre.",
            "Om stemmen alltid er i første person."
          ],
          "explanation": "Rekkefølgen styrer informasjons- og betydningsutvikling."
        },
        {
          "id": "fordypning-A108-8",
          "prompt": "En du-form virker intim i ett dikt og anklagende i et annet. Hva bør sammenlignes?",
          "correct": "Henvendelsens ordvalg, situasjon, rytme og relasjon.",
          "distractors": [
            "Bare pronomenets stavemåte.",
            "Bare antall linjer.",
            "Forfatterens antatte personlighet."
          ],
          "explanation": "Stemme og adresse får virkning gjennom tekstlig sammenheng."
        }
      ]
    }
  },
  "A109": {
    "id": "A109",
    "method": "Samlingens sekvensprøve",
    "exercise": "Sett sammen fire egne dikt. Lag to rekkefølger, revider minst fem konkrete linjer, og dokumenter én bevart uregelmessighet og én motprøve.",
    "criteria": [
      "Vurder dikt både som enkeltverk og som del av en sekvens",
      "Dokumenter strukturelle og språklige revisjoner",
      "Skill egenlesning, prøvd alternativ og faktisk leserrespons"
    ],
    "source": "spesialist/spesialist-lyrikk.md",
    "model": "spesialist/spesialist-lyrikk-verksted.md",
    "test": {
      "id": "fordypning-A109",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A109-1",
          "prompt": "To dikt i en samling bruker samme nøkkelmotiv. Hva bør undersøkes før ett strykes?",
          "correct": "Om motivet endrer funksjon mellom diktene og bidrar til sekvensen.",
          "distractors": [
            "Om ordet finnes i tittelen på begge.",
            "Om alle gjentatte motiver alltid er feil.",
            "Om det andre diktet er kortere."
          ],
          "explanation": "Gjentakelse kan skape utvikling i en samling."
        },
        {
          "id": "fordypning-A109-2",
          "prompt": "En dikter bytter om første og siste dikt. Hva bør revisjonsloggen beskrive?",
          "correct": "Endret åpning, forventning og etterklang i samlingen.",
          "distractors": [
            "Bare nytt sidetall.",
            "At begge ordener er like fordi tekstene er uendret.",
            "Kun endrede titler."
          ],
          "explanation": "Rekkefølge er en egen kompositorisk variabel."
        },
        {
          "id": "fordypning-A109-3",
          "prompt": "En ujevn rytme virker nødvendig i en ellers regelmessig strofe. Hva bør gjøres?",
          "correct": "Prøv både utjevning og bevart avvik, og begrunn valget.",
          "distractors": [
            "Utjevn alltid rytmen.",
            "Bevar alle avvik uten å lese dem.",
            "Fjern strofen hvis den har avvik."
          ],
          "explanation": "Motprøven undersøker faktisk funksjon."
        },
        {
          "id": "fordypning-A109-4",
          "prompt": "En student har lest eget dikt høyt, men ingen annen har lest det. Hvordan registreres dette?",
          "correct": "Som egen høytlesning; ekstern respons er ikke innhentet.",
          "distractors": [
            "Som ekstern leserprøve.",
            "Som dokumentert publikumsreaksjon.",
            "Som uavhengig litterær godkjenning."
          ],
          "explanation": "Arbeidslogg må skille faktisk metode fra antakelse."
        },
        {
          "id": "fordypning-A109-5",
          "prompt": "Hva er en god revisjonsloggpost?",
          "correct": "Før- og etterlinje med begrunnelse og beskrivelse av konsekvens.",
          "distractors": [
            "Bare dato og antall endringer.",
            "Et påstått kvalitetsløft uten tekstbelegg.",
            "En liste over alle synonymer uten valg."
          ],
          "explanation": "Revisjon skal være sporbar."
        },
        {
          "id": "fordypning-A109-6",
          "prompt": "Samlingens siste dikt forklarer alle tidligere motiver. Hva bør sammenlignes?",
          "correct": "En alternativ avslutning som lar motivene virke uten full forklaring.",
          "distractors": [
            "Bare rim i det siste diktet.",
            "Antall dikt før og etter uten lesning.",
            "En lengre forklaring av alle motiver."
          ],
          "explanation": "En avslutning kan skape etterklang uten fasit."
        },
        {
          "id": "fordypning-A109-7",
          "prompt": "En leser mener et dikt er uklart, men kan ikke angi hvor. Hva er et nyttig neste grep?",
          "correct": "Be om konkret tekststed og prøv en avgrenset variant.",
          "distractors": [
            "Følg enhver generell respons uansett konsekvens.",
            "Avvis responsen fordi den ikke er en fagdom.",
            "Slett alle metaforer umiddelbart."
          ],
          "explanation": "Respons bør omsettes til etterprøvbare tekstspørsmål."
        },
        {
          "id": "fordypning-A109-8",
          "prompt": "En ny linje er mer musikalsk, men gjør den fysiske handlingen utydelig. Hva er faglig relevant?",
          "correct": "Vurder avveiningen mellom klang og betydningspresisjon i sammenheng.",
          "distractors": [
            "Velg automatisk den mest musikalske.",
            "Velg automatisk den korteste.",
            "Behandle klang og mening som uavhengige."
          ],
          "explanation": "Lyriske valg kan virke på flere nivåer samtidig."
        }
      ]
    }
  },
  "A110": {
    "id": "A110",
    "method": "Lyrikkprøven",
    "exercise": "Lever en original samling på seks dikt med til sammen 72–120 verslinjer, to tidligere diktversjoner, to alternative sekvenser, form- og motivnotat, klangprøve, revisjonslogg med minst fem linjeinngrep, egenvurdering og seks fagspørsmål.",
    "criteria": [
      "Skap en sammenhengende, variert original diktsamling",
      "Begrunn form, stemme, klang og komposisjon med tekstbelegg",
      "Dokumenter reell revisjon og avgrens vurderingsgrunnlaget"
    ],
    "source": "spesialist/spesialist-lyrikk.md",
    "model": "spesialist/spesialist-lyrikk-verksted.md",
    "capstone": true,
    "fullModel": "spesialist/sluttarbeid-a110.md",
    "deliverables": [
      {
        "id": "samling",
        "label": "Original diktsamling",
        "hint": "Seks dikt, 72–120 verslinjer uten titler og blanklinjer"
      },
      {
        "id": "tidligere",
        "label": "To tidligere diktversjoner",
        "hint": "Fra samme sluttmanus"
      },
      {
        "id": "sekvens",
        "label": "To alternative sekvenser",
        "hint": "Begrunn valgt orden"
      },
      {
        "id": "form",
        "label": "Form-, stemme- og motivnotat",
        "hint": "Konkrete tekststeder"
      },
      {
        "id": "klang",
        "label": "Klang- og formprøve",
        "hint": "Høytlesning og samme ordlyd med alternative linjebrudd"
      },
      {
        "id": "revisjon",
        "label": "Revisjonslogg",
        "hint": "Minst fem linjeinngrep med begrunnelser"
      },
      {
        "id": "vurdering",
        "label": "Faglig egenvurdering",
        "hint": "Styrker, svakheter, prøvd materiale og eventuell faktisk leserrespons"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Fire alternativer, fasit og forklaring"
      }
    ],
    "test": {
      "id": "fordypning-A110",
      "version": 1,
      "attemptSize": 10,
      "questions": [
        {
          "id": "fordypning-A110-1",
          "prompt": "En student leverer seks titler og et prosasammendrag. Hva mangler?",
          "correct": "Seks faktisk skrevne dikt innenfor linjekravet.",
          "distractors": [
            "Bare en lengre samlingstittel.",
            "Et ekstra motivnotat i stedet for dikt.",
            "En liste over rimord."
          ],
          "explanation": "Sluttarbeidet krever originaltekst."
        },
        {
          "id": "fordypning-A110-2",
          "prompt": "En samling har seks dikt på samlet 68 verslinjer uten titler. Hva gjenstår?",
          "correct": "Oppfylle kravet om minst 72 verslinjer uten å fylle mekanisk.",
          "distractors": [
            "Telle de seks titlene som verslinjer.",
            "Registrere blanklinjer som verslinjer.",
            "Erstatte linjekravet med antall ord."
          ],
          "explanation": "Omfanget må oppfylles etter den avtalte tellemetoden."
        },
        {
          "id": "fordypning-A110-3",
          "prompt": "To tidligere versjoner gjelder dikt som ikke finnes i sluttmanuset. Hva er problemet?",
          "correct": "De dokumenterer ikke revisjonen av de aktuelle sluttdiktene.",
          "distractors": [
            "De kan aldri være litterære tekster.",
            "De er automatisk plagiert.",
            "De må ha identisk tittel og ingen endrede linjer."
          ],
          "explanation": "Tidligere versjoner må være knyttet til de reviderte diktene."
        },
        {
          "id": "fordypning-A110-4",
          "prompt": "Hvilken formmotprøve undersøker linjebruddet mest direkte?",
          "correct": "Samme ordlyd med alternativ linjedeling.",
          "distractors": [
            "En ny tittel og et helt nytt motiv.",
            "Et nytt rimskjema med alle nye ord.",
            "En prosaanalyse uten tekstvariant."
          ],
          "explanation": "Samme ordlyd avgrenser sammenligningen."
        },
        {
          "id": "fordypning-A110-5",
          "prompt": "Hva er et holdbart fagspørsmål om studentens egen tekst?",
          "correct": "Hvilken tidligere linje forbereder den konkrete motivendringen mest direkte?",
          "distractors": [
            "Hvilken tolkning vil absolutt alle lesere foretrekke?",
            "Hvilket dikt er kunstnerisk best i alle situasjoner?",
            "Hvilken følelse hadde forfatteren i virkeligheten?"
          ],
          "explanation": "Spørsmål kan teste tekstfunksjon uten å fastsette smak."
        },
        {
          "id": "fordypning-A110-6",
          "prompt": "En student har alle prøver bestått, men mangler revisjonsloggen. Hva gjenstår?",
          "correct": "Registrere og egenvurdere den obligatoriske praktiske leveransen.",
          "distractors": [
            "Ingen ting fordi prøven erstatter manusarbeid.",
            "En ny tittel på kurset.",
            "En ekstra historisk eksamen."
          ],
          "explanation": "Praktisk arbeid og test er separate krav."
        },
        {
          "id": "fordypning-A110-7",
          "prompt": "Hva dokumenterer det interne lyrikkbeviset?",
          "correct": "Registrert egenarbeid og beståtte lokale prøver etter kursets krav.",
          "distractors": [
            "At en ekstern jury godkjente samlingen.",
            "At et forlag har antatt diktene.",
            "Offentlig akkreditering som poet."
          ],
          "explanation": "Beviset beskriver faktisk vurderingsnivå."
        },
        {
          "id": "fordypning-A110-8",
          "prompt": "En sluttmappe har bare frie vers uten hørbart gjentakende formmønster. Hva krever oppgaven?",
          "correct": "Prøve et dikt med et hørbart gjentakende formmønster i tillegg.",
          "distractors": [
            "Gjøre alle seks dikt til sonetter.",
            "Erstatte samlingen med én analyse.",
            "Legge inn tilfeldig rim i alle linjer."
          ],
          "explanation": "Oppgaven krever formvariasjon, ikke én bestemt form."
        },
        {
          "id": "fordypning-A110-9",
          "prompt": "Hva bør en begrunnelse for samlingens orden vise?",
          "correct": "Hvordan to alternative ordener påvirker forventning, motivutvikling og etterklang.",
          "distractors": [
            "Bare hvilken tittel som kommer alfabetisk først.",
            "At én orden er universelt riktig.",
            "At alle dikt har samme antall linjer."
          ],
          "explanation": "Sekvensen har en lesbar kompositorisk funksjon."
        },
        {
          "id": "fordypning-A110-10",
          "prompt": "Et dikt er endret etter praktisk egenbekreftelse. Hva bør gjøres før fullført status?",
          "correct": "Gjennomgå egenvurderingen og bekreft det reviderte arbeidet på nytt.",
          "distractors": [
            "Slett alle tidligere kurstester.",
            "Ikke gjør noe fordi flervalgstesten er bestått.",
            "Start hele grunnkurset om igjen."
          ],
          "explanation": "Praktisk godkjenning må gjelde den aktuelle leveransen."
        },
        {
          "id": "fordypning-A110-11",
          "prompt": "En modell bruker et annet bilde enn studentens dikt. Hva er riktig bruk av modellen?",
          "correct": "Sammenlign funksjon og metode uten å kreve identisk ordlyd.",
          "distractors": [
            "Kopier modellens bilde for å bestå.",
            "Erstatt eget dikt med modellen.",
            "Unngå alle litterære bilder i egen tekst."
          ],
          "explanation": "Modellen er et mulig svar, ikke en kreativ fasit."
        },
        {
          "id": "fordypning-A110-12",
          "prompt": "En student beskriver hypotetisk publikumsrespons i egenvurderingen. Hva skal presiseres?",
          "correct": "At responsen er en hypotese dersom ingen faktisk leserprøve ble gjort.",
          "distractors": [
            "At hypotesen er ekstern fagvurdering.",
            "At egenlesning er publikumsmåling.",
            "At all hypotetisk refleksjon skal slettes."
          ],
          "explanation": "Skill forestilt virkning fra dokumentert respons."
        }
      ]
    }
  },
  "A111": {
    "id": "A111",
    "method": "Den personlige erfaringens rekkevidde",
    "exercise": "Skriv et personlig essay på 350–500 ord med én konkret erfaring, ett undersøkende spørsmål og én motforestilling. Revider en generalisering.",
    "criteria": [
      "Forankre refleksjonen i en konkret erfaring",
      "Skill egen erfaring fra påstander om andre",
      "La en motforestilling endre eller avgrense undersøkelsen"
    ],
    "source": "spesialist/spesialist-essay.md",
    "model": "spesialist/spesialist-essay-verksted.md",
    "test": {
      "id": "fordypning-A111",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A111-1",
          "prompt": "Et essay åpner med at jeg glemmer en avtale, og konkluderer med at alle mennesker er upålitelige. Hva bør revideres?",
          "correct": "Avgrens slutningen til erfaringen, og undersøk om den gir grunn til et bredere spørsmål.",
          "distractors": [
            "Legg til flere beskrivelser av den samme avtalen for å bevise generaliseringen.",
            "Bytt jeg med vi for å utvide utsagnets rekkevidde.",
            "Stryk erfaringen og behold konklusjonen som essayets tese."
          ],
          "explanation": "En enkelt erfaring kan åpne en undersøkelse, men dokumenterer ikke en universell påstand."
        },
        {
          "id": "fordypning-A111-2",
          "prompt": "Hva skiller et undersøkende personlig essay fra en ren hendelsesberetning?",
          "correct": "Erfaringen bearbeides gjennom et spørsmål, refleksjon og prøving av forståelsen.",
          "distractors": [
            "Hendelsene må presenteres i omvendt kronologi.",
            "Alle personer må anonymiseres uansett relevans.",
            "Essayet må avsluttes med en allmenn livsregel."
          ],
          "explanation": "Det undersøkende arbeidet ligger i relasjonen mellom erfaring og refleksjon."
        },
        {
          "id": "fordypning-A111-3",
          "prompt": "En replikk fra barndommen huskes bare omtrent. Hva er redelig praksis?",
          "correct": "Gjengi innholdet som erindret eller indirekte, og unngå å hevde ordrett gjengivelse.",
          "distractors": [
            "Skriv den som ordrett fordi hendelsen var viktig.",
            "Gjør replikkens ordlyd mer elegant og behold anførselstegn.",
            "Erstatt den med en ny replikk som uttrykker samme følelse uten merking."
          ],
          "explanation": "Skillet mellom erindring og dokumentert sitat må bevares."
        },
        {
          "id": "fordypning-A111-4",
          "prompt": "Hva er en motforestilling med faglig funksjon?",
          "correct": "En innvending som faktisk kan utfordre eller avgrense essayets resonnement.",
          "distractors": [
            "En gjentakelse av hovedpoenget i en annen formulering.",
            "En karikatur av en posisjon som ingen trenger å forsvare.",
            "En innvending som straks avvises uten begrunnelse."
          ],
          "explanation": "En reell motforestilling prøver resonnementets holdbarhet."
        },
        {
          "id": "fordypning-A111-5",
          "prompt": "En scene handler om en ventende nabo, men essayet tillegger naboen bestemte tanker uten grunnlag. Hva er best?",
          "correct": "Beskriv handlingen og marker egen tolkning som tolkning.",
          "distractors": [
            "Fyll inn tankene slik at karakteren blir mer levende.",
            "Gjør naboens tanker til et generelt psykologisk faktum.",
            "Stryk alle observasjoner og behold bare følelsen."
          ],
          "explanation": "Sakprosa må skille observasjon fra slutninger om andres indre liv."
        },
        {
          "id": "fordypning-A111-6",
          "prompt": "Hva kan en god essayavslutning gjøre?",
          "correct": "Endre forståelsen av åpningsspørsmålet uten å late som alle sider er løst.",
          "distractors": [
            "Gjenta nødvendigvis innledningen med samme ord.",
            "Gi leseren én obligatorisk moralsk regel.",
            "Innlede en helt ny problemstilling uten forbindelse."
          ],
          "explanation": "Avslutningens funksjon vurderes mot undersøkelsen som faktisk er gjennomført."
        },
        {
          "id": "fordypning-A111-7",
          "prompt": "Et personlig essay har tre interessante minner, men bare ett belyser spørsmålet. Hva bør forfatteren prøve?",
          "correct": "En versjon der bare det relevante minnet beholdes, og vurdere sammenhengen.",
          "distractors": [
            "Behold alle minnene fordi de er selvopplevde.",
            "Gi hvert minne like mange ord før refleksjonen.",
            "Stryk spørsmålet slik at alle minnene passer."
          ],
          "explanation": "Selvbiografisk materiale må velges etter essayets funksjon."
        },
        {
          "id": "fordypning-A111-8",
          "prompt": "En forfatter vil bruke en konstruert scene som undervisningsmodell for personlig essay. Hvordan merkes den?",
          "correct": "Som konstruert eksempel, ikke dokumentert selvopplevd erfaring.",
          "distractors": [
            "Som sann erfaring dersom situasjonen er realistisk.",
            "Som kildebelagt observasjon fordi teksten er detaljert.",
            "Som anonymisert intervju uten intervjuobjekt."
          ],
          "explanation": "Fiktive øvingssituasjoner må ikke framstå som faktiske hendelser."
        }
      ]
    }
  },
  "A112": {
    "id": "A112",
    "method": "Begrepets grenseprøve",
    "exercise": "Skriv et essay på 350–500 ord om et begrep. Skill to betydninger, prøv et moteksempel og revider standpunktet.",
    "criteria": [
      "Definer arbeidsbegreper presist",
      "Bruk eksempler og moteksempler til å prøve en slutning",
      "Skill begrunnet standpunkt fra retorisk overbevisning"
    ],
    "source": "spesialist/spesialist-essay.md",
    "model": "spesialist/spesialist-essay-verksted.md",
    "test": {
      "id": "fordypning-A112",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A112-1",
          "prompt": "Hva er et relevant skille i ordet «ansvar»?",
          "correct": "Ansvar for å ha forårsaket noe og ansvar for å håndtere følgene.",
          "distractors": [
            "Ansvar i en lang setning og ansvar i en kort setning.",
            "Ansvar som substantiv og ansvar som tittel.",
            "Ansvar i innledning og ansvar i avslutning."
          ],
          "explanation": "Distinksjonen skiller opphav fra en handlingsplikt."
        },
        {
          "id": "fordypning-A112-2",
          "prompt": "Påstanden «alle gaver skaper en plikt til gjengjeld» prøves mot en anonym gave uten forventning om svar. Hva undersøkes?",
          "correct": "Om et relevant unntak svekker den universelle påstanden.",
          "distractors": [
            "Om gaven kan beskrives med flere adjektiv.",
            "Om anonymitet gjør alle gaver identiske.",
            "Om eksemplet automatisk beviser motsatt universell påstand."
          ],
          "explanation": "Et moteksempel kan avgrense en allmenn påstand uten å bevise dens motsetning."
        },
        {
          "id": "fordypning-A112-3",
          "prompt": "Hva er en normativ påstand?",
          "correct": "Offentlige rom bør være tilgjengelige også for dem som ikke kjøper noe.",
          "distractors": [
            "Dette rommet har tre stoler.",
            "Stolene står ved vinduet.",
            "Jeg så to mennesker i rommet."
          ],
          "explanation": "Normative utsagn handler om hva som bør være."
        },
        {
          "id": "fordypning-A112-4",
          "prompt": "En analogi sammenligner en samtale med et sjakkspill. Hva må essayet undersøke?",
          "correct": "Hvilke relevante relasjoner som ligner, og hvor analogien bryter sammen.",
          "distractors": [
            "Om begge ordene har samme grammatiske kjønn.",
            "Om samtaler alltid har en vinner fordi sjakk har det.",
            "Om analogien kan erstatte enhver begrunnelse."
          ],
          "explanation": "Analogiens rekkevidde avhenger av relevante likheter og forskjeller."
        },
        {
          "id": "fordypning-A112-5",
          "prompt": "Hva innebærer en velvillig rekonstruksjon av en motposisjon?",
          "correct": "Gjengi dens sterkeste relevante argument før du undersøker det.",
          "distractors": [
            "Velg den lettest tilbakeviselige formuleringen.",
            "Tilskriv motparten egne antakelser.",
            "Unngå å gjengi noen begrunnelse."
          ],
          "explanation": "Kritikken bør treffe en faktisk holdbar versjon av motposisjonen."
        },
        {
          "id": "fordypning-A112-6",
          "prompt": "En tekst argumenterer for at en regel er rettferdig fordi den er rettferdig. Hva er problemet?",
          "correct": "Begrunnelsen gjentar konklusjonen i stedet for å støtte den.",
          "distractors": [
            "Argumentet bruker en for kort setning.",
            "Påstanden er normativ og kan derfor ikke diskuteres.",
            "Begrepet må nødvendigvis fjernes fra hele essayet."
          ],
          "explanation": "En sirkulær begrunnelse tilfører ikke uavhengig støtte."
        },
        {
          "id": "fordypning-A112-7",
          "prompt": "Hva skjer når et moteksempel bare rammer en annen betydning av hovedbegrepet?",
          "correct": "Undersøk begrepsbruken før du trekker slutningen.",
          "distractors": [
            "Avvis hele hovedpåstanden uten å undersøke betydningen.",
            "Bruk eksemplet som bevis for begge betydningene.",
            "Bytt til et mer abstrakt ord uten definisjon."
          ],
          "explanation": "Et moteksempel må ramme påstanden slik begrepet er definert."
        },
        {
          "id": "fordypning-A112-8",
          "prompt": "Et resonnement viser at en regel virker i én situasjon, men ikke i en annen. Hva kan være en presis slutt?",
          "correct": "Angi vilkårene der regelen er holdbar og hvilke tilfeller som gjenstår.",
          "distractors": [
            "Påstå at regelen gjelder i alle situasjoner.",
            "Påstå at ingen regler kan begrunnes.",
            "Fjern forskjellen mellom situasjonene."
          ],
          "explanation": "En avgrenset konklusjon kan være mer presis enn en universell."
        }
      ]
    }
  },
  "A113": {
    "id": "A113",
    "method": "Verkets kontekstprøve",
    "exercise": "Skriv et kulturessay på 350–500 ord om et avgrenset verk eller kulturfenomen. Bruk tre observasjoner, én alternativ lesning og dokumentasjon for kontekstpåstander.",
    "criteria": [
      "Skill beskrivelse, tolkning og vurdering",
      "Knytt vurdering til konkrete trekk ved verket",
      "Dokumenter historiske og samfunnsmessige kontekstpåstander"
    ],
    "source": "spesialist/spesialist-essay.md",
    "model": "spesialist/spesialist-essay-verksted.md",
    "test": {
      "id": "fordypning-A113",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A113-1",
          "prompt": "En student ser en tom stol i en film og kaller den symbol på sorg. Hvilket steg styrker lesningen?",
          "correct": "Vis hvordan stolens plassering og gjentakelse knytter den til tap i filmen.",
          "distractors": [
            "Slå fast at alle tomme stoler betyr sorg.",
            "Vis til filmens popularitet alene.",
            "Oppgi regissørens antatte følelser uten kilde."
          ],
          "explanation": "Symboltolkning krever konkrete forbindelser i verket."
        },
        {
          "id": "fordypning-A113-2",
          "prompt": "Hva er en beskrivende observasjon av en scene?",
          "correct": "Kameraet viser den tomme gangen i ti sekunder før en dør åpnes.",
          "distractors": [
            "Scenen uttrykker nødvendigvis fremmedgjøring.",
            "Regissøren forakter bygningens brukere.",
            "Scenen er dårlig fordi den er langsom."
          ],
          "explanation": "Beskrivelse registrerer det synlige; tolkning og vurdering følger særskilt."
        },
        {
          "id": "fordypning-A113-3",
          "prompt": "Et essay hevder at et verk var dårlig mottatt ved utgivelsen. Hva kreves?",
          "correct": "Kilder til faktisk mottakelse i den relevante perioden.",
          "distractors": [
            "Bare egen nåtidig vurdering av verket.",
            "En liste over andre verk i samme sjanger.",
            "En hypotese om kunstnerens intensjon."
          ],
          "explanation": "Mottakelseshistorie er en empirisk påstand."
        },
        {
          "id": "fordypning-A113-4",
          "prompt": "En kulturkritiker mener et verk mislykkes. Hva bør begrunnelsen vise?",
          "correct": "Kriterier og konkrete trekk som forklarer vurderingen.",
          "distractors": [
            "At alle lesere nødvendigvis er enige.",
            "At verket har få tilhengere uansett form.",
            "At forfatteren har en bestemt sosial bakgrunn."
          ],
          "explanation": "Vurdering må forankres i materialet og avklarte kriterier."
        },
        {
          "id": "fordypning-A113-5",
          "prompt": "Hva er en begrensning ved å bruke én roman som belegg for en samfunnstrend?",
          "correct": "Romanen kan belyse et tema, men dokumenterer ikke alene trendens omfang.",
          "distractors": [
            "Romaner kan ikke belyse samfunnsspørsmål.",
            "En roman er alltid statistisk representativ.",
            "Romanens lengde avgjør trendens utbredelse."
          ],
          "explanation": "Verksanalyse og empirisk samfunnsdokumentasjon er forskjellige oppgaver."
        },
        {
          "id": "fordypning-A113-6",
          "prompt": "To tolkninger av et fotografi støttes av forskjellige detaljer. Hva bør essayet gjøre?",
          "correct": "Prøve begge mot utsnitt, komposisjon og relevant kontekst.",
          "distractors": [
            "Avvise den ene bare fordi den er nyere.",
            "Velge den mest dramatiske fortolkningen uten belegg.",
            "Gjøre begge til faktiske opplysninger om fotografens intensjon."
          ],
          "explanation": "Alternative lesninger kan vurderes uten å late som intensjonen er dokumentert."
        },
        {
          "id": "fordypning-A113-7",
          "prompt": "En student lager en fiktiv utstilling som øvingscase. Hva skal framgå?",
          "correct": "At utstillingen er konstruert og ikke en faktisk kulturhendelse.",
          "distractors": [
            "At den fant sted dersom tittelen er plausibel.",
            "At en virkelig kunstner står bak uten kilde.",
            "At alle oppdiktede anmeldelser er publiserte."
          ],
          "explanation": "Konstruerte case må være tydelig merket."
        },
        {
          "id": "fordypning-A113-8",
          "prompt": "Et essay siterer en kurator som beskriver verkets formål. Hva kan sitatet støtte?",
          "correct": "Kuratorens uttalte forståelse, ikke automatisk alle publikums fortolkninger.",
          "distractors": [
            "At alle besøkende hadde samme opplevelse.",
            "At verket må vurderes positivt.",
            "At kuratoren selv laget alle verkene."
          ],
          "explanation": "En kildes utsagn har avgrenset rekkevidde."
        }
      ]
    }
  },
  "A114": {
    "id": "A114",
    "method": "Scenens dokumentasjonsprøve",
    "exercise": "Skriv en litterær reportasje på 350–500 ord fra en faktisk observert situasjon eller et eksplisitt konstruert øvingscase. Lever observasjonslogg og marker opplysninger som krever kilde.",
    "criteria": [
      "Bruk dokumentert scene og sansedetaljer uten oppdiktet dokumentasjon",
      "Skill observasjon, sitat, rekonstruksjon og tolkning",
      "Avgrens faktapåstander og vurder hensynet til identifiserbare personer"
    ],
    "source": "spesialist/spesialist-essay.md",
    "model": "spesialist/spesialist-essay-verksted.md",
    "test": {
      "id": "fordypning-A114",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A114-1",
          "prompt": "En reporter husker innholdet i en samtale, men ikke ordlyden. Hva er den sikreste løsningen?",
          "correct": "Gjengi innholdet indirekte dersom minnet er tilstrekkelig, eller verifiser ordlyden.",
          "distractors": [
            "Sett inn en sannsynlig replikk i anførselstegn.",
            "Legg til et uttrykk som passer personens stil.",
            "Oppgi et oppdiktet opptak som kilde."
          ],
          "explanation": "Direkte sitat krever grunnlag for ordlyden."
        },
        {
          "id": "fordypning-A114-2",
          "prompt": "Hva skiller en dokumentarisk scene fra en fiktiv scene?",
          "correct": "Den dokumentariske scenens relevante faktiske detaljer må ha et redelig grunnlag.",
          "distractors": [
            "Den dokumentariske scenen kan ikke bruke dialog.",
            "Den fiktive scenen kan aldri inneholde virkelige steder.",
            "Den dokumentariske scenen må alltid være kronologisk."
          ],
          "explanation": "Litterære virkemidler opphever ikke dokumentasjonskravet."
        },
        {
          "id": "fordypning-A114-3",
          "prompt": "En person ser ned under et intervju. Hva kan reporteren skrive som observasjon?",
          "correct": "Personen ser ned; eventuelle forklaringer på motivet må avgrenses eller dokumenteres.",
          "distractors": [
            "Personen skammer seg nødvendigvis.",
            "Personen innrømmer skyld uten å si det.",
            "Personen forsøker bevisst å skjule en bestemt opplysning."
          ],
          "explanation": "En observerbar bevegelse er ikke bevis for et bestemt indre motiv."
        },
        {
          "id": "fordypning-A114-4",
          "prompt": "En scene rekonstrueres med to uavhengige kilder. Hvordan bør teksten håndtere dette?",
          "correct": "Angi rekonstruksjonsgrunnlaget og vesentlig usikkerhet der den har betydning.",
          "distractors": [
            "Presenter alt som reporterens egen øyenvitneobservasjon.",
            "Velg de mest dramatiske detaljene uavhengig av kildene.",
            "Fjern uenighet mellom kildene fra dokumentasjonen."
          ],
          "explanation": "Rekonstruksjon må ikke forveksles med direkte observasjon."
        },
        {
          "id": "fordypning-A114-5",
          "prompt": "Reporteren anslår 200 besøkende uten å ha telt. Hva er et presist grep?",
          "correct": "Beskriv det observerte, eller innhent et dokumentert tall med relevant avgrensning.",
          "distractors": [
            "Bruk 200 som eksakt tall fordi rommet virket fullt.",
            "Skriv 201 for å gjøre anslaget presist.",
            "Påstå at arrangøren bekreftet tallet uten kontakt."
          ],
          "explanation": "Numerisk presisjon krever faktisk grunnlag."
        },
        {
          "id": "fordypning-A114-6",
          "prompt": "Navnet fjernes, men en sjelden stilling og bosted gjør en person gjenkjennelig. Hva må prøves?",
          "correct": "Om identifisering fortsatt er mulig og nødvendig, og om detaljer bør avgrenses.",
          "distractors": [
            "Om navnet er erstattet med et kort nok pseudonym.",
            "Om teksten kan få flere persondetaljer for litterær effekt.",
            "Om alle identifiserbare opplysninger automatisk er offentlige."
          ],
          "explanation": "Anonymisering må vurderes i lys av kombinerte opplysninger."
        },
        {
          "id": "fordypning-A114-7",
          "prompt": "Hva bør en observasjonslogg skille?",
          "correct": "Direkte observasjon, dokumenterte sitater, andre kilder og egne fortolkninger.",
          "distractors": [
            "Lange og korte setninger uten kildeskille.",
            "Alle detaljer etter litterær skjønnhet.",
            "Bare godkjente og forkastede overskrifter."
          ],
          "explanation": "Loggen gjør dokumentasjonsgrunnlaget sporbart."
        },
        {
          "id": "fordypning-A114-8",
          "prompt": "En undervisningsreportasje bruker en oppdiktet busstur. Hva er forsvarlig?",
          "correct": "Merk den som konstruert øvelse, og skill de fiktive observasjonene fra virkelige fakta.",
          "distractors": [
            "Publiser den som faktisk reise dersom ruten finnes.",
            "Oppgi en virkelig passasjer som kilde uten samtykke eller kontakt.",
            "Fjern merking for å styrke innlevelsen."
          ],
          "explanation": "En modell kan være oppdiktet, men ikke utgi seg for dokumentert journalistikk."
        }
      ]
    }
  },
  "A115": {
    "id": "A115",
    "method": "Overgangens funksjonsprøve",
    "exercise": "Skriv et essay på 350–500 ord med tre ulike materialtyper, to begrunnede overganger og en tilbakevending til et åpningsmotiv. Lag en alternativ disposisjon.",
    "criteria": [
      "Bygg lesbare forbindelser mellom assosiasjoner",
      "Styr vekslingen mellom scene, refleksjon og eksempel",
      "Prøv rytme og tilbakevending uten mekanisk mønster"
    ],
    "source": "spesialist/spesialist-essay.md",
    "model": "spesialist/spesialist-essay-verksted.md",
    "test": {
      "id": "fordypning-A115",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A115-1",
          "prompt": "En tekst går fra et busstopp til et begrep om venting. Hva gir en funksjonell overgang?",
          "correct": "En konkret detalj ved stoppet som åpner spørsmålet om hva venting betyr.",
          "distractors": [
            "En generell opplysning om et helt annet tema uten forbindelse.",
            "En identisk overskrift over begge avsnitt.",
            "En tilfeldig ny metafor bare fordi den er original."
          ],
          "explanation": "En overgang etablerer en lesbar forbindelse mellom materialtypene."
        },
        {
          "id": "fordypning-A115-2",
          "prompt": "Hva kjennetegner en produktiv digresjon?",
          "correct": "Den vender tilbake med en innsikt som endrer hovedspørsmålet.",
          "distractors": [
            "Den øker tekstens omfang uten å påvirke undersøkelsen.",
            "Den gjør alle avsnitt like lange.",
            "Den introduserer flest mulig nye fagord."
          ],
          "explanation": "En digresjon får funksjon gjennom det den tilfører undersøkelsen."
        },
        {
          "id": "fordypning-A115-3",
          "prompt": "Et essay åpner med en tom stol og avslutter med samme stol etter en samtale. Hva bør undersøkes?",
          "correct": "Hvordan mellomleddene endrer stolens betydning ved tilbakekomsten.",
          "distractors": [
            "Om stolen må beskrives med identisk ordlyd.",
            "Om motivet kan erstatte all refleksjon.",
            "Om to forekomster automatisk gjør komposisjonen sirkulær i betydning."
          ],
          "explanation": "Tilbakevending kan forskyve et etablert motiv."
        },
        {
          "id": "fordypning-A115-4",
          "prompt": "Et avsnitt med fire assosiasjoner virker tilfeldig. Hvilken revisjon prøver forbindelsene mest direkte?",
          "correct": "Formuler relasjonen mellom hvert ledd og stryk eller flytt ledd uten funksjon.",
          "distractors": [
            "Gi hvert ledd en lengre beskrivelse uten å endre rekkefølge.",
            "Gjør alle assosiasjoner til spørsmål uten svar.",
            "Behold alle ledd fordi essayet har fri form."
          ],
          "explanation": "Assosiativ form trenger lesbare relasjoner."
        },
        {
          "id": "fordypning-A115-5",
          "prompt": "Hva bør sammenlignes mellom en scenisk og en reflekterende versjon?",
          "correct": "Hvordan nærhet, tempo og analytisk avstand påvirker forståelsen.",
          "distractors": [
            "Bare antall komma i hver versjon.",
            "Om all refleksjon kan fjernes uansett formål.",
            "Om scenen har flest adjektiv."
          ],
          "explanation": "Scene og refleksjon har forskjellige funksjoner."
        },
        {
          "id": "fordypning-A115-6",
          "prompt": "En lang setning bærer tre betingelser i et argument. Hva prøves før den deles?",
          "correct": "Om deling tydeliggjør eller svekker forbindelsene mellom betingelsene.",
          "distractors": [
            "Del alltid ved hvert komma.",
            "Behold alltid lengden fordi essayet er litterært.",
            "Erstatt alle betingelsene med ett abstrakt ord."
          ],
          "explanation": "Syntaks må vurderes etter tanke- og rytmefunksjon."
        },
        {
          "id": "fordypning-A115-7",
          "prompt": "En alternativ disposisjon plasserer motforestillingen før hovedpåstanden. Hva bør forfatteren sammenligne?",
          "correct": "Hva leseren vet og forventer før og etter omplasseringen.",
          "distractors": [
            "Om avsnittene får like mange ord.",
            "Om motforestillingen alltid må stå til slutt.",
            "Om hovedpåstanden endrer grammatisk kjønn."
          ],
          "explanation": "Rekkefølge styrer forståelsen av resonnementet."
        },
        {
          "id": "fordypning-A115-8",
          "prompt": "Et essay skifter register fra hverdagslig til faglig. Hva er en god stilprøve?",
          "correct": "Undersøk om skiftet har en tydelig funksjon og om sentrale begreper forblir forståelige.",
          "distractors": [
            "Standardiser alltid alt til hverdagsspråk.",
            "Gjør alle ord mest mulig akademiske.",
            "Fjern alle eksempler for å bevare registeret."
          ],
          "explanation": "Register kan variere dersom tanken og lesningen bærer skiftet."
        }
      ]
    }
  },
  "A116": {
    "id": "A116",
    "method": "Påstandens og manusets revisjonsprøve",
    "exercise": "Revider et eget essay på minst 250 ord. Klassifiser fem påstander, kontroller relevante faktapåstander, gjennomfør ett strukturelt inngrep og minst fem linjeinngrep.",
    "criteria": [
      "Skille kildebehov fra erfaring, tolkning og normative påstander",
      "Dokumenter strukturell og språklig revisjon",
      "Kontroller at endret ordlyd ikke overdriver kildegrunnlaget"
    ],
    "source": "spesialist/spesialist-essay.md",
    "model": "spesialist/spesialist-essay-verksted.md",
    "test": {
      "id": "fordypning-A116",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A116-1",
          "prompt": "En kilde viser at noen respondenter var misfornøyde, mens essayet sier at de fleste var det. Hva skal endres?",
          "correct": "Ordlyden må avgrenses til det kilden faktisk viser, eller støttes med bedre data.",
          "distractors": [
            "Behold de fleste fordi det gir sterkere prosa.",
            "Erstatt kilden med en annen tekst om samme tema.",
            "Stryk kildehenvisningen og behold påstanden."
          ],
          "explanation": "Kildens faktiske rekkevidde setter grense for faktapåstanden."
        },
        {
          "id": "fordypning-A116-2",
          "prompt": "Hvilket utsagn er en tolkning?",
          "correct": "Jeg leser det gjentatte dørmotivet som uttrykk for avstand.",
          "distractors": [
            "Boken har 180 sider, ifølge den aktuelle utgaven.",
            "Boken ble utgitt i 2020, ifølge kolofonen.",
            "Jeg leste kapitlet ved kjøkkenbordet."
          ],
          "explanation": "Tolkning foreslår mening ut fra materiale."
        },
        {
          "id": "fordypning-A116-3",
          "prompt": "En student skriver at en praksis er urettferdig. Hvilket arbeid er viktigst?",
          "correct": "Gjør vurderingsgrunnlaget eksplisitt og kontroller faktiske premisser.",
          "distractors": [
            "Finn en kilde som alene avgjør alle normative spørsmål.",
            "Bytt urettferdig med upopulær uten begrunnelse.",
            "Fjern alle normative vurderinger fra essayet."
          ],
          "explanation": "Normative resonnementer trenger begrunnelse og korrekte faktapremisser."
        },
        {
          "id": "fordypning-A116-4",
          "prompt": "Hva bør en strukturell revisjon dokumentere?",
          "correct": "Hvordan endret rekkefølge, utvalg eller argumentforløp påvirker helheten.",
          "distractors": [
            "Bare antall rettede skrivefeil.",
            "Bare hvilken fil som er nyest.",
            "Alle ord som er skrevet med stor bokstav."
          ],
          "explanation": "Strukturelle inngrep gjelder forbindelsene mellom større deler."
        },
        {
          "id": "fordypning-A116-5",
          "prompt": "En linjerevisjon endrer «kan ha bidratt» til «førte til». Hva skal kontrolleres?",
          "correct": "Om dokumentasjonen støtter den sterkere årsakspåstanden.",
          "distractors": [
            "Bare om den nye setningen er kortere.",
            "Om begge formuleringer har samme rytme.",
            "Om avsnittet får et tydeligere subjekt uansett kilde."
          ],
          "explanation": "Språklig stramming kan endre faktapåstandens styrke."
        },
        {
          "id": "fordypning-A116-6",
          "prompt": "Hva gjør en revisjonslogg etterprøvbar?",
          "correct": "Identifiserbar førtekst, ettertekst og begrunnelse knyttet til funksjon.",
          "distractors": [
            "En generell forsikring om bedre kvalitet.",
            "En liste over synonymer uten valgte formuleringer.",
            "En oversikt over antatt leserreaksjon uten faktisk lesning."
          ],
          "explanation": "Loggen må gjøre de konkrete inngrepene synlige."
        },
        {
          "id": "fordypning-A116-7",
          "prompt": "En modell har ingen faktiske eksterne lesere. Hva skal egenvurderingen oppgi?",
          "correct": "At det er gjennomført egenanalyse, ikke uavhengig leserprøve.",
          "distractors": [
            "At en forestilt leser teller som ekstern vurdering.",
            "At teksten er faglig godkjent fordi prøvene er bestått.",
            "At dokumentasjon av leserrespons er irrelevant i alle essay."
          ],
          "explanation": "Arbeidet må ikke tillegges en kontroll som ikke er utført."
        },
        {
          "id": "fordypning-A116-8",
          "prompt": "Et essay har ett nødvendig forbehold gjentatt fire ganger. Hva er en målrettet revisjon?",
          "correct": "Bevar avgrensningen der den trengs, og fjern overflødige gjentakelser.",
          "distractors": [
            "Fjern alle forbehold så teksten virker sikker.",
            "Gjør hvert forbehold til et eget avsnitt.",
            "Erstatt avgrensningen med en sterkere påstand."
          ],
          "explanation": "God revisjon bevarer presisjon uten unødig gjentakelse."
        }
      ]
    }
  },
  "A117": {
    "id": "A117",
    "method": "Essayprøven",
    "exercise": "Lever et originalt undersøkende essay på 800–1200 ord, tidligere utdrag på minst 150 ord, to disposisjoner, påstands- og kilderegister, motforestillingsnotat, revisjonslogg med minst fem linjeinngrep, egenvurdering og seks fagspørsmål.",
    "criteria": [
      "Utvikle en selvstendig litterær sakprosatekst med reell undersøkelse",
      "Begrunn komposisjon, stemme, begrepsarbeid og dokumentasjon",
      "Dokumenter revisjon og avgrens hva egenvurderingen viser"
    ],
    "source": "spesialist/spesialist-essay.md",
    "model": "spesialist/spesialist-essay-verksted.md",
    "capstone": true,
    "fullModel": "spesialist/sluttarbeid-a117.md",
    "deliverables": [
      {
        "id": "manus",
        "label": "Originalt essay",
        "hint": "800–1200 ord, uten vedlegg"
      },
      {
        "id": "tidligere",
        "label": "Tidligere utdrag",
        "hint": "Minst 150 ord fra samme essay"
      },
      {
        "id": "disposisjon",
        "label": "To disposisjoner",
        "hint": "Prøv ulik rekkefølge"
      },
      {
        "id": "kilder",
        "label": "Påstands- og kilderegister",
        "hint": "Minst fem klassifiserte påstander og dokumentasjon for eksterne fakta"
      },
      {
        "id": "motforestilling",
        "label": "Motforestillingsnotat",
        "hint": "Sterk innvending og konsekvens for argumentet"
      },
      {
        "id": "revisjon",
        "label": "Revisjonslogg",
        "hint": "Ett større grep og minst fem linjevalg"
      },
      {
        "id": "vurdering",
        "label": "Faglig egenvurdering",
        "hint": "Styrker, svakheter og faktisk utførte kontroller"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Fire alternativer, fasit og forklaring"
      }
    ],
    "test": {
      "id": "fordypning-A117",
      "version": 1,
      "attemptSize": 10,
      "questions": [
        {
          "id": "fordypning-A117-1",
          "prompt": "En student leverer et sammendrag på 950 ord i stedet for essayet. Hva mangler?",
          "correct": "Den faktiske sammenhengende essayteksten med utviklet undersøkelse.",
          "distractors": [
            "En tittel med et filosofisk begrep.",
            "Et lengre sammendrag med alle vedlegg.",
            "En liste med mulige framtidige avsnitt."
          ],
          "explanation": "Sluttoppgaven krever et manus, ikke bare en plan."
        },
        {
          "id": "fordypning-A117-2",
          "prompt": "Essaymanuset er 760 ord, mens vedleggene har 400 ord. Hva er status for lengdekravet?",
          "correct": "Manuset må utvides til minst 800 ord gjennom relevant faglig arbeid.",
          "distractors": [
            "Ordkravet er oppfylt fordi alle vedlegg teller.",
            "Studenten kan telle tittelen flere ganger.",
            "Ordkravet gjelder bare kilderegisteret."
          ],
          "explanation": "Omfanget gjelder selve essayet."
        },
        {
          "id": "fordypning-A117-3",
          "prompt": "Et tidligere utdrag kommer fra et annet essay om samme emne. Hva mangler?",
          "correct": "En tidligere versjon fra det samme sluttmanuset.",
          "distractors": [
            "En ny tittel til det tidligere essayet.",
            "Et felles tema for de to tekstene.",
            "En lengre biografisk innledning."
          ],
          "explanation": "Revisjon må kunne sammenlignes med det aktuelle manuset."
        },
        {
          "id": "fordypning-A117-4",
          "prompt": "Hva viser et godt påstands- og kilderegister?",
          "correct": "Utsagnets type, dokumentasjonsbehov, relevant grunnlag og eventuelle avgrensninger.",
          "distractors": [
            "Bare en liste over nettadresser uten påstandskobling.",
            "Bare antall kilder per side.",
            "En generell vurdering av kildenes litterære stil."
          ],
          "explanation": "Registeret skal gjøre konkrete utsagn etterprøvbare."
        },
        {
          "id": "fordypning-A117-5",
          "prompt": "En konstruert øvingsscene er realistisk. Hvordan skal den behandles?",
          "correct": "Merk den som konstruert og unngå å framstille den som faktisk observasjon.",
          "distractors": [
            "Oppgi den som dokumentert hvis den kunne ha skjedd.",
            "Tilskriv den et anonymt virkelig vitne uten kontakt.",
            "Bruk et fiktivt kildebelegg uten merking."
          ],
          "explanation": "Realistisk form gjør ikke fiktivt materiale dokumentarisk."
        },
        {
          "id": "fordypning-A117-6",
          "prompt": "En motforestilling får ingen konsekvens i teksten eller notatet. Hva bør prøves?",
          "correct": "Undersøk dens sterkeste begrunnelse og vis hva den faktisk endrer eller hvorfor den avvises.",
          "distractors": [
            "Legg til enda en svak motforestilling.",
            "Stryk alle innvendinger og behold påstanden.",
            "Gjør motforestillingen til en ny tittel uten begrunnelse."
          ],
          "explanation": "Motforestillinger må ha en reell funksjon i undersøkelsen."
        },
        {
          "id": "fordypning-A117-7",
          "prompt": "Hva bør en sammenligning av to disposisjoner vise?",
          "correct": "Hvordan rekkefølgen påvirker spørsmål, forventning og argumentforløp.",
          "distractors": [
            "At én disposisjon alltid må være kronologisk.",
            "At begge har identisk avsnittslengde.",
            "At den lengste nødvendigvis er best."
          ],
          "explanation": "Alternative disposisjoner prøver komposisjonens funksjon."
        },
        {
          "id": "fordypning-A117-8",
          "prompt": "Hva er et egnet selvlaget flervalgsspørsmål om essayet?",
          "correct": "Hvilken setning avgrenser hovedpåstanden etter moteksemplet?",
          "distractors": [
            "Hvilken tekst må alle lesere foretrekke?",
            "Hvilken forfatter er best uten kriterier?",
            "Hvilken reaksjon vil alle lesere ha?"
          ],
          "explanation": "Prøven kan teste tekstlige og faglige funksjoner."
        },
        {
          "id": "fordypning-A117-9",
          "prompt": "Studenten endrer manuset etter egenbekreftelse. Hva kreves?",
          "correct": "Oppdater relevant dokumentasjon og bekreft revidert arbeid på nytt.",
          "distractors": [
            "Slett alle tidligere kursresultater.",
            "Behold egenbekreftelsen uendret fordi tittelen er lik.",
            "Erstatt revisjonsloggen med en ny prøve."
          ],
          "explanation": "Bekreftelsen skal gjelde det aktuelle arbeidet."
        },
        {
          "id": "fordypning-A117-10",
          "prompt": "En student har bestått sluttprøven, men mangler kilderegisteret. Hva er status?",
          "correct": "Sluttarbeidet er ikke komplett før den obligatoriske leveransen er oppfylt.",
          "distractors": [
            "Spesialistbeviset er opptjent på grunnlag av testen alene.",
            "Kilderegisteret kan erstattes av enda en quiz.",
            "Alle tidligere fagtrinn må tas på nytt."
          ],
          "explanation": "Praktiske leveranser og prøve er separate krav."
        },
        {
          "id": "fordypning-A117-11",
          "prompt": "En sluttmappe nevner en leserprøve som ikke er gjennomført. Hva skal korrigeres?",
          "correct": "Skill planlagt respons fra faktisk egenlesning og faktisk ekstern respons.",
          "distractors": [
            "Beskriv den planlagte prøven som utført hvis den virker nyttig.",
            "Erstatt leserprøven med en oppdiktet fagvurdering.",
            "Oppgi en sikker universell leserreaksjon."
          ],
          "explanation": "Vurderingsnivået må beskrives korrekt."
        },
        {
          "id": "fordypning-A117-12",
          "prompt": "Hva dokumenterer akademiets interne essaybevis?",
          "correct": "Registrert egenarbeid, oppfylte interne kriterier og beståtte lokale prøver.",
          "distractors": [
            "At et tidsskrift har antatt essayet.",
            "At et universitet har akkreditert utdanningen.",
            "At en uavhengig fagjury har godkjent litterær kvalitet."
          ],
          "explanation": "Beviset er et internt selvstudiebevis."
        }
      ]
    }
  },
  "A118": {
    "id": "A118",
    "method": "Bildets handlingsprøve",
    "exercise": "Skriv en ordløs scene på 100–180 ord med et synlig mål, hindring og endret situasjon. Revider tre forklarende formuleringer til filmbar handling.",
    "criteria": [
      "Skill filmbar handling fra uformidlet indre tilstand",
      "Bruk bilde, lyd og gjenstand med konkret funksjon",
      "Skriv lesbar sceneoverskrift og handlingsbeskrivelse"
    ],
    "source": "spesialist/spesialist-manus.md",
    "model": "spesialist/spesialist-manus-verksted.md",
    "test": {
      "id": "fordypning-A118",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A118-1",
          "prompt": "Hva er en vanlig funksjon for «INT. VERKSTED – DAG»?",
          "correct": "Angi innendørs scenested og tid på døgnet.",
          "distractors": [
            "Angi hvem som snakker først.",
            "Angi objektiv og brennvidde.",
            "Angi scenens fortolkning."
          ],
          "explanation": "Sceneoverskriften orienterer leser og produksjon."
        },
        {
          "id": "fordypning-A118-2",
          "prompt": "Hvilken formulering gir mest direkte filmbar handling?",
          "correct": "Liv skyver konvolutten inn under døra.",
          "distractors": [
            "Liv innser i sitt indre at fortiden er tapt.",
            "Liv forstår hele sammenhengen uten synlig reaksjon.",
            "Liv føler en udefinerbar fremmedhet."
          ],
          "explanation": "Den første gir en konkret handling som kan vises."
        },
        {
          "id": "fordypning-A118-3",
          "prompt": "En person hører en nøkkel i låsen uten at nøkkelen vises. Hva kan manuset gjøre?",
          "correct": "Angi den hørbare lyden og personens eventuelle reaksjon.",
          "distractors": [
            "Utelate lyden fordi fortellingen er visuell.",
            "Beskrive låsen som synlig uansett kamerabilde.",
            "Erstatte lyden med en påstand om personens barndom."
          ],
          "explanation": "Lyd utenfor bildet kan gi informasjon og spenning."
        },
        {
          "id": "fordypning-A118-4",
          "prompt": "Hva skiller en sceneoverskrift fra et kamerautsnitt?",
          "correct": "Overskriften etablerer scenens sted og tid; utsnittet angir hvordan bildet avgrenses.",
          "distractors": [
            "Overskriften bestemmer alltid objektivets brennvidde.",
            "Et kamerautsnitt krever alltid nytt scenested.",
            "De er to navn på replikkens plassering."
          ],
          "explanation": "Manusformat og bildeplan er ulike informasjonsnivåer."
        },
        {
          "id": "fordypning-A118-5",
          "prompt": "En karakter legger en billett i lomma. Hva avgjør om handlingen formidler nøling?",
          "correct": "Kontekst, forberedelse, timing og alternativet karakteren har.",
          "distractors": [
            "At alle billetter symboliserer nøling.",
            "At handlingen står med store bokstaver.",
            "At scenen foregår utendørs."
          ],
          "explanation": "Handlingens betydning oppstår i sammenheng."
        },
        {
          "id": "fordypning-A118-6",
          "prompt": "En manuslinje sier at et rom er preget av ensomhet. Hva er en nyttig revisjonsprøve?",
          "correct": "Prøv konkrete synlige eller hørbare detaljer som kan bære stemningen.",
          "distractors": [
            "Legg til flere abstrakte følelsesord.",
            "Gjør alle møbler til symboler uten funksjon.",
            "Forklar rommets betydning i hver replikk."
          ],
          "explanation": "Sansbart materiale gjør filmens formidling mulig."
        },
        {
          "id": "fordypning-A118-7",
          "prompt": "Når bør et manus nevne et bestemt utsnitt?",
          "correct": "Når en visuell relasjon eller avsløring avhenger av det, ikke nødvendigvis ved hver handling.",
          "distractors": [
            "Ved alle verb i handlingsbeskrivelsen.",
            "Aldri, selv om informasjonen avhenger av utsnittet.",
            "Bare når scenen har dialog."
          ],
          "explanation": "Manuset kan være presist uten overflødig instruksjon."
        },
        {
          "id": "fordypning-A118-8",
          "prompt": "En ordløs scene har ingen replikker, men en avgjørende lyd. Er den forenlig med oppgaven?",
          "correct": "Ja; ordløs betyr her uten dialog, ikke uten lyd.",
          "distractors": [
            "Nei; alle filmfortellinger må ha dialog.",
            "Nei; lyd gjør scenen til radiodrama.",
            "Ja, men bare dersom lyden beskrives som musikk."
          ],
          "explanation": "Audiovisuell handling kan utvikles uten talte ord."
        }
      ]
    }
  },
  "A119": {
    "id": "A119",
    "method": "Scenens vendingsprøve",
    "exercise": "Skriv to sammenhengende scener på totalt 200–320 ord. Angi mål, hindring, valg og konsekvens; prøv en alternativ inngang i første scene.",
    "criteria": [
      "Gi scenen en konkret dramatisk funksjon",
      "Utvikle hindring og valg gjennom handling",
      "La konsekvensen påvirke neste scene"
    ],
    "source": "spesialist/spesialist-manus.md",
    "model": "spesialist/spesialist-manus-verksted.md",
    "test": {
      "id": "fordypning-A119",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A119-1",
          "prompt": "En karakter vil hente en pakke, men skranken er stengt. Hva er hindringen?",
          "correct": "Den stengte skranken som gjør målet vanskelig å nå.",
          "distractors": [
            "At karakteren står i en sceneoverskrift.",
            "At pakken er scenens rekvisitt.",
            "At publikum ser karakteren."
          ],
          "explanation": "Hindringen virker mot det lokale målet."
        },
        {
          "id": "fordypning-A119-2",
          "prompt": "Hva gjør et valg dramatisk betydningsfullt?",
          "correct": "Alternativene har forskjellige konsekvenser for karakterens mål eller relasjoner.",
          "distractors": [
            "Valget må være voldelig.",
            "Karakteren nevner alle alternativer i dialog.",
            "Valget forekommer alltid i siste bilde."
          ],
          "explanation": "Konsekvenser gir valget dramatisk vekt."
        },
        {
          "id": "fordypning-A119-3",
          "prompt": "En scene ender med at karakteren mister nøkkelen, men neste scene åpner med at hun låser opp som vanlig. Hva må undersøkes?",
          "correct": "Om nøkkeltapets konsekvens er håndtert, eller om kontinuiteten brytes.",
          "distractors": [
            "Om neste scene har en lengre overskrift.",
            "Om alle scener må ende med et spørsmål.",
            "Om nøkkelen kan ha en mer symbolsk farge."
          ],
          "explanation": "Handlingsendringen må være forenlig med fortsettelsen."
        },
        {
          "id": "fordypning-A119-4",
          "prompt": "En samtale bruker to sider før det egentlige ærendet kommer frem. Hva er en relevant motprøve?",
          "correct": "Begynn nær ærendet og tilbakefør nødvendig orientering og forberedelse.",
          "distractors": [
            "Stryk alltid de første to sidene uansett funksjon.",
            "Gjør alt før ærendet til fortellerstemme.",
            "Flytt ærendet til slutten uten å lese virkningen."
          ],
          "explanation": "En sen sceneinngang er et forsøk, ikke en absolutt regel."
        },
        {
          "id": "fordypning-A119-5",
          "prompt": "Hva kan være en vending i en stille scene?",
          "correct": "En ny opplysning som endrer karakterens forståelse av situasjonen.",
          "distractors": [
            "Bare en fysisk konfrontasjon.",
            "Bare et skifte fra dag til natt.",
            "Bare en ny skuespiller i bildet."
          ],
          "explanation": "Vendinger kan være informasjonsmessige eller relasjonelle."
        },
        {
          "id": "fordypning-A119-6",
          "prompt": "Publikum ser at en mappe byttes, men karakteren gjør ikke det. Hva oppstår?",
          "correct": "En forskjell mellom publikums og karakterens kunnskap.",
          "distractors": [
            "En automatisk fortellerfeil.",
            "En sikker indikasjon på tilbakeblikk.",
            "Et krav om å forklare byttet umiddelbart i dialog."
          ],
          "explanation": "Kunnskapsasymmetri kan gi dramatisk spenning."
        },
        {
          "id": "fordypning-A119-7",
          "prompt": "En scene uten direkte konflikt etablerer et rom som senere forsvinner. Hvordan vurderes den?",
          "correct": "Undersøk motiv, orientering og senere kontrast før den strykes.",
          "distractors": [
            "Stryk den fordi alle scener må ha verbal konflikt.",
            "Legg inn en krangel uavhengig av sammenheng.",
            "Behold den bare hvis den er lengst i manuset."
          ],
          "explanation": "En scene kan ha kompositorisk funksjon uten åpen konflikt."
        },
        {
          "id": "fordypning-A119-8",
          "prompt": "Hvilken kontroll prøver årsakssammenhengen mellom to scener?",
          "correct": "Undersøk om utfallet av den første endrer handling eller muligheter i den neste.",
          "distractors": [
            "Tell antall personer i begge.",
            "Kontroller at de har identisk scenested.",
            "Gjør begge scenene like lange."
          ],
          "explanation": "Scenekjeden styrkes når endringer får konsekvenser."
        }
      ]
    }
  },
  "A120": {
    "id": "A120",
    "method": "Replikkens handlingsprøve",
    "exercise": "Skriv en dialogscene med 12–20 replikker. Gi partene ulike mål, legg inn én handling som endrer forhandlingen, og revider minst tre replikker.",
    "criteria": [
      "Gi replikkene ulike handlingsfunksjoner",
      "Bygg undertekst gjennom situasjon og motstridende mål",
      "Bevar karakterenes særpreg og kunnskapsgrenser"
    ],
    "source": "spesialist/spesialist-manus.md",
    "model": "spesialist/spesialist-manus-verksted.md",
    "test": {
      "id": "fordypning-A120",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A120-1",
          "prompt": "En person spør «Har du nøkkelen?» for å undersøke om den andre planlegger å dra. Hva kan dette vise?",
          "correct": "En konkret replikk kan ha en underliggende handlingsfunksjon.",
          "distractors": [
            "Alle spørsmål er bokstavelige uten undertekst.",
            "Nøkkelen må nødvendigvis symbolisere død.",
            "Replikken gir sikker tilgang til forfatterens tanker."
          ],
          "explanation": "Undertekst avhenger av mål og situasjon."
        },
        {
          "id": "fordypning-A120-2",
          "prompt": "To søsken forklarer hverandre hele sin felles familiehistorie uten situasjonsgrunn. Hva bør prøves?",
          "correct": "Gi nødvendig informasjon en aktuell konflikt eller handlingsfunksjon.",
          "distractors": [
            "Gjør forklaringen dobbelt så lang.",
            "Flytt alt til en ny replikk fra samme person.",
            "Fjern alle opplysninger om fortiden uansett relevans."
          ],
          "explanation": "Eksposisjon blir mer naturlig når den tjener karakterenes aktuelle handling."
        },
        {
          "id": "fordypning-A120-3",
          "prompt": "En karakter svarer ved å lukke en koffert i stedet for å snakke. Hva kan handlingen gjøre?",
          "correct": "Fungere som svar og endre den andres handlingsrom.",
          "distractors": [
            "Oppheve dialogens sammenheng.",
            "Bevise én bestemt følelse i alle kontekster.",
            "Kreve at alle replikker fjernes fra manuset."
          ],
          "explanation": "Fysisk handling kan være en dramatisk ytring."
        },
        {
          "id": "fordypning-A120-4",
          "prompt": "Hva gir karakterstemmer særpreg?",
          "correct": "Ordvalg, syntaks, rytme og strategi i relasjon til situasjonen.",
          "distractors": [
            "At alle karakterer har ulik aksent uansett bakgrunn.",
            "At alle bruker hver sin obligatoriske metafor.",
            "At de alltid har like lange replikker."
          ],
          "explanation": "Stemmer kan skilles gjennom flere språklige og handlingsmessige trekk."
        },
        {
          "id": "fordypning-A120-5",
          "prompt": "En person avslører en opplysning hun ikke har fått i noen scene. Hva må kontrolleres?",
          "correct": "Hvordan hun kan vite opplysningen, og om et informasjonsledd mangler.",
          "distractors": [
            "Om replikken er skrevet med store bokstaver.",
            "Om karakteren har for få replikker totalt.",
            "Om alle andre også må få opplysningen samtidig."
          ],
          "explanation": "Karakterenes kunnskap må følge fortellingens etablerte informasjon."
        },
        {
          "id": "fordypning-A120-6",
          "prompt": "En replikk er direkte: «Jeg vil at du går.» Må den skrives om til undertekst?",
          "correct": "Nei; direkte språk kan være nødvendig og dramatisk virksomt.",
          "distractors": [
            "Ja; alle gode replikker må skjule målet.",
            "Ja; en karakter kan aldri uttrykke et ønske.",
            "Nei, men bare hvis scenen er komisk."
          ],
          "explanation": "Undertekst er et virkemiddel, ikke et absolutt krav."
        },
        {
          "id": "fordypning-A120-7",
          "prompt": "En høytlesning viser at replikkene er vanskelige å uttale. Hva prøves?",
          "correct": "Sammenlign rytme og ordvalg med karakterens mål og nødvendige informasjon.",
          "distractors": [
            "Fjern alle pauser uten å prøve.",
            "Gjør alle setninger grammatisk identiske.",
            "Registrer en ekstern skuespillerprøve som ikke er utført."
          ],
          "explanation": "Høytlesning gir konkret grunnlag for lokal revisjon."
        },
        {
          "id": "fordypning-A120-8",
          "prompt": "To karakterer er enige om målet, men ønsker forskjellige løsninger. Hva kan dialogen utvikle?",
          "correct": "En forhandling om strategi, kostnad og ansvar.",
          "distractors": [
            "Ingen konflikt fordi målet er felles.",
            "En obligatorisk ny antagonist.",
            "Bare en forklaring av tidligere hendelser."
          ],
          "explanation": "Ulike strategier kan skape dramatisk motstand."
        }
      ]
    }
  },
  "A121": {
    "id": "A121",
    "method": "Fortellingens informasjonskart",
    "exercise": "Lag et scenekart på 6–8 scener for en kortfilm. Prøv to rekkefølger, marker hva publikum og hovedpersonen vet, og skriv en alternativ avslutning.",
    "criteria": [
      "Bygg handlingsforløp med konsekvenser og kompositoriske forbindelser",
      "Styr publikums og karakterenes kunnskap",
      "Prøv kronologi, ellipse og avslutning funksjonelt"
    ],
    "source": "spesialist/spesialist-manus.md",
    "model": "spesialist/spesialist-manus-verksted.md",
    "test": {
      "id": "fordypning-A121",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A121-1",
          "prompt": "Hva er en ellipse i filmfortelling?",
          "correct": "Et utelatt tidsrom eller handlingsledd mellom framstilte hendelser.",
          "distractors": [
            "Enhver scene med en rund gjenstand.",
            "En replikk som gjentas ordrett.",
            "En obligatorisk tilbakevending til åpningen."
          ],
          "explanation": "Ellipsen komprimerer fortelling ved å utelate ledd."
        },
        {
          "id": "fordypning-A121-2",
          "prompt": "En film viser to handlinger vekselvis. Hva må undersøkes før de beskrives som samtidige?",
          "correct": "Om filmen etablerer at de skjer på samme tid.",
          "distractors": [
            "Om begge har like mange bilder.",
            "Om de foregår på samme sted.",
            "Om hovedpersonen er med i begge."
          ],
          "explanation": "Veksling kan også knytte sammen ulike tider."
        },
        {
          "id": "fordypning-A121-3",
          "prompt": "En avsløring avhenger av en opplysning manuset tidligere motsier som sikker. Hva bør prøves?",
          "correct": "Revider den tidligere informasjonen til en begrenset antakelse eller etabler en holdbar forklaring.",
          "distractors": [
            "Behold motsigelsen fordi overraskelse er viktigst.",
            "Legg til musikk som forklarer den bort.",
            "Fjern alle tidlige holdepunkter."
          ],
          "explanation": "En avsløring bør tåle kontroll av fortellingens etablerte fakta."
        },
        {
          "id": "fordypning-A121-4",
          "prompt": "Hva bør et scenekart registrere om publikums kunnskap?",
          "correct": "Hvilken informasjon som er tilgjengelig før og etter hver scene.",
          "distractors": [
            "Hvor mange skuespillere publikum kjenner privat.",
            "Hvilken tolkning alle tilskuere må ha.",
            "Bare filmens totale spilletid."
          ],
          "explanation": "Informasjonskartet gjør forventninger og avsløringer etterprøvbare."
        },
        {
          "id": "fordypning-A121-5",
          "prompt": "En åpen slutt viser at en karakter tar en beslutning, men ikke hvordan livet senere blir. Hva kan gjøre den helhetlig?",
          "correct": "Beslutningen svarer på eller forskyver den etablerte konflikten.",
          "distractors": [
            "Alle framtidige konsekvenser må forklares i tekstplakat.",
            "En åpen slutt kan aldri ha dramatisk fullføring.",
            "En ny konflikt må introduseres uten forberedelse."
          ],
          "explanation": "Åpenhet om framtiden er forenlig med avsluttet dramatisk bevegelse."
        },
        {
          "id": "fordypning-A121-6",
          "prompt": "En film flytter en tidlig scene til slutten. Hva bør forfatteren undersøke?",
          "correct": "Endringen i orientering, forventning, perspektiv og motivets funksjon.",
          "distractors": [
            "Bare om filnavnet endres.",
            "Om scenen får identisk betydning uansett plassering.",
            "Om hver akt må ha like mange scener."
          ],
          "explanation": "Rekkefølge påvirker informasjon og betydning."
        },
        {
          "id": "fordypning-A121-7",
          "prompt": "Hva skiller en handlingsbue fra en obligatorisk tre-akt-oppskrift?",
          "correct": "En handlingsbue beskriver utvikling og konsekvenser; aktmodeller er mulige organiseringsverktøy.",
          "distractors": [
            "Handlingsbuer krever alltid nøyaktig tre akter.",
            "Aktmodeller kan aldri være nyttige.",
            "Handlingsbuer gjelder bare TV-serier."
          ],
          "explanation": "Komposisjon kan beskrives uten å gjøre én modell universell."
        },
        {
          "id": "fordypning-A121-8",
          "prompt": "Et tilbakeblikk viser hvorfor karakteren kjenner en adresse. Hva må være lesbart?",
          "correct": "At hendelsen tilhører en tidligere tid, og hvordan den påvirker nåtidshandlingen.",
          "distractors": [
            "At alle tilbakeblikk må vises i svart-hvitt.",
            "At fortellingen stanser i nøyaktig ett minutt.",
            "At karakteren forklarer hele tilbakeblikket i dialog."
          ],
          "explanation": "Tidsorientering og funksjon kan formidles på flere måter."
        }
      ]
    }
  },
  "A122": {
    "id": "A122",
    "method": "Seriens fortsettelsesprøve",
    "exercise": "Utvikle et originalt seriekonsept med logline, hovedkonflikt, seks episodebeskrivelser og en pilotscene på 120–200 ord. Skill episodisk avslutning fra sesongbue.",
    "criteria": [
      "Definer et seriebærende premiss og tilbakevendende handlingsmuligheter",
      "Knytt episodekonflikter til karakter- og sesongutvikling",
      "Skill pilotens funksjon fra forklaring av hele serien"
    ],
    "source": "spesialist/spesialist-manus.md",
    "model": "spesialist/spesialist-manus-verksted.md",
    "test": {
      "id": "fordypning-A122",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A122-1",
          "prompt": "Hva er et seriebærende premiss?",
          "correct": "En situasjon eller konflikt som kan generere flere forskjellige episoder.",
          "distractors": [
            "Et sammendrag av bare siste scene.",
            "En regel om identiske hendelser i alle episoder.",
            "En liste over alle kameraer i produksjonen."
          ],
          "explanation": "Premisset gir tilbakevendende fortellingsmuligheter."
        },
        {
          "id": "fordypning-A122-2",
          "prompt": "Hva bør en pilot først og fremst etablere?",
          "correct": "Verden, sentrale relasjoner og seriens handlingsmuligheter gjennom konkret fortelling.",
          "distractors": [
            "En uttømmende forklaring av alle fremtidige episoder.",
            "Alle karakterers fullstendige barndom.",
            "En avslutning som gjør videre episoder umulige."
          ],
          "explanation": "Piloten åpner serien gjennom handling og forventning."
        },
        {
          "id": "fordypning-A122-3",
          "prompt": "Hva skiller episodekonflikt fra sesongbue?",
          "correct": "Episodekonflikten utvikles lokalt, mens sesongbuen samler endringer over flere episoder.",
          "distractors": [
            "Episodekonflikt må alltid være komisk.",
            "Sesongbuen må være uendret gjennom hele sesongen.",
            "De er identiske dersom samme hovedperson deltar."
          ],
          "explanation": "De beskriver ulike kompositoriske omfang."
        },
        {
          "id": "fordypning-A122-4",
          "prompt": "En episode løser sitt lokale problem, men karakterens relasjon forverres. Hva kan dette gjøre?",
          "correct": "Gi lokal avslutning samtidig som sesongens relasjonsbue utvikles.",
          "distractors": [
            "Gjøre episoden uforenlig med alle serieformer.",
            "Kreve at det lokale problemet åpnes igjen umiddelbart.",
            "Fjerne muligheten for videre handling."
          ],
          "explanation": "Episode- og sesongutvikling kan gå i ulike retninger."
        },
        {
          "id": "fordypning-A122-5",
          "prompt": "Hva er en cliffhanger?",
          "correct": "En avslutning som holder et viktig utfall eller spørsmål åpent for fortsettelsen.",
          "distractors": [
            "Enhver avslutning som foregår utendørs.",
            "Et krav om vold i hver episode.",
            "En fullstendig forklaring av sesongens konflikt."
          ],
          "explanation": "Cliffhanger er en forventningsskapende avslutningsform."
        },
        {
          "id": "fordypning-A122-6",
          "prompt": "Seks episoder har samme problem og identisk løsning. Hva bør revideres?",
          "correct": "Varier motstand, strategi og konsekvens innenfor det seriebærende premisset.",
          "distractors": [
            "Endre alle episoder til forskjellige sjangre uten forbindelse.",
            "Legg til samme replikk på slutten av alle.",
            "Fjern enhver gjenkjennelig struktur."
          ],
          "explanation": "Serieformatet trenger både gjenkjennelighet og utvikling."
        },
        {
          "id": "fordypning-A122-7",
          "prompt": "Hva bør en episodematrise vise?",
          "correct": "Lokale mål, hindringer, endringer og forbindelser til videre forløp.",
          "distractors": [
            "Bare episodenes ordtelling.",
            "Alle skuespilleres private kontaktopplysninger.",
            "Kun planlagt sendetid uten handlingsinnhold."
          ],
          "explanation": "Matrisen gjør utvikling på flere nivåer oversiktlig."
        },
        {
          "id": "fordypning-A122-8",
          "prompt": "En pilot åpner med fem sider bakgrunnsforklaring. Hva er en relevant motprøve?",
          "correct": "Start med en konkret situasjon som demonstrerer premisset og tilbakefør nødvendig informasjon.",
          "distractors": [
            "Fjern all bakgrunn også når den er nødvendig.",
            "Flytt forklaringen uendret til siste episode.",
            "Gjør bakgrunnsteksten til en obligatorisk voiceover."
          ],
          "explanation": "Piloten kan etablere verden gjennom dramatisk handling."
        }
      ]
    }
  },
  "A123": {
    "id": "A123",
    "method": "Manusets kontinuitetsprøve",
    "exercise": "Revider et manusutdrag på minst 180 ord. Lever ett strukturelt inngrep, fem linjeinngrep, kontinuitetskontroll og et alternativ med færre produksjonsbehov.",
    "criteria": [
      "Prioriter fortellingsfunksjon og kontinuitet før språkvask",
      "Dokumenter scene- og linjerevisjon med begrunnelser",
      "Skill manusets produksjonsbehov fra estetisk vurdering"
    ],
    "source": "spesialist/spesialist-manus.md",
    "model": "spesialist/spesialist-manus-verksted.md",
    "test": {
      "id": "fordypning-A123",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A123-1",
          "prompt": "En karakter bærer en rød mappe inn, men den blir blå uten forklaring. Hvilken kontroll er relevant?",
          "correct": "Rekvisittkontinuitet og eventuell synlig overgang.",
          "distractors": [
            "Om alle karakterer bør bruke samme farge.",
            "Om replikkene har samme stavelsestall.",
            "Om scenen er skrevet i presens alene."
          ],
          "explanation": "Kontinuitet gjelder etablerte fysiske forhold."
        },
        {
          "id": "fordypning-A123-2",
          "prompt": "En scene krever en stor folkemengde, men konflikten er mellom to personer. Hva bør prøves?",
          "correct": "En enklere location eller utsnitt som bevarer konfliktens funksjon.",
          "distractors": [
            "Fjern konflikten for å spare alle kostnader.",
            "Anta at folkemengden kan skaffes gratis.",
            "Kall scenen ferdig budsjettert uten beregning."
          ],
          "explanation": "Produksjonsalternativet må vurderes mot fortellingen."
        },
        {
          "id": "fordypning-A123-3",
          "prompt": "Hva er forskjellen på bordlesning og ferdig film?",
          "correct": "Bordlesning prøver blant annet dialog og manusforløp, men realiserer ikke hele den audiovisuelle formen.",
          "distractors": [
            "Bordlesning er identisk med ferdig klipping.",
            "Ferdig film kan alltid vurderes fullt ut fra bordlesning.",
            "Bordlesning dokumenterer automatisk publikumsreaksjon."
          ],
          "explanation": "Prøveformer har forskjellige vurderingsgrunnlag."
        },
        {
          "id": "fordypning-A123-4",
          "prompt": "En linjeendring gjør at karakteren plutselig vet hemmeligheten før avsløringen. Hva må kontrolleres?",
          "correct": "Informasjonsforløpet i alle berørte scener.",
          "distractors": [
            "Bare setningens lengde.",
            "Om manusfonten endres.",
            "Om hemmeligheten nevnes i tittelen."
          ],
          "explanation": "Lokal revisjon kan skape globale kontinuitetsfeil."
        },
        {
          "id": "fordypning-A123-5",
          "prompt": "Hva bør en konkret revisjonslogg vise?",
          "correct": "Tidligere og ny formulering eller sceneplassering, med funksjonell begrunnelse.",
          "distractors": [
            "Bare datoen for siste fil.",
            "At alle endringer er forbedringer uten eksempler.",
            "En oppdiktet anmeldelse av filmen."
          ],
          "explanation": "Sporbarhet krever sammenlignbare versjoner."
        },
        {
          "id": "fordypning-A123-6",
          "prompt": "Et ordløst manus har få ord, men flere langvarige handlinger. Hva kan sluttes om spilletiden?",
          "correct": "Ordantallet alene fastslår ikke varigheten; den må anslås og prøves i realisering.",
          "distractors": [
            "Filmen varer nøyaktig ett minutt per hundre ord.",
            "Alle ordløse scener varer under ti sekunder.",
            "Filmen er ferdig tidsmålt fordi den har sceneoverskrifter."
          ],
          "explanation": "Spilletid avhenger av handling, tempo, bilde og klipp."
        },
        {
          "id": "fordypning-A123-7",
          "prompt": "En regissør foreslår å fjerne et tidligere motiv. Hva er en faglig revisjonsprøve?",
          "correct": "Undersøk om senere avsløring eller motivforbindelse fortsatt fungerer uten det.",
          "distractors": [
            "Følg alltid forslaget uten å lese resten.",
            "Avvis alle innspill fra regi.",
            "Legg motivet inn i alle replikker."
          ],
          "explanation": "Revisjon prøver både endring og bevaring mot helheten."
        },
        {
          "id": "fordypning-A123-8",
          "prompt": "En student har skrevet et produksjonsalternativ, men ikke innhentet priser. Hva kan notatet hevde?",
          "correct": "At alternativet reduserer identifiserte behov, ikke at et bestemt beløp er spart.",
          "distractors": [
            "At budsjettet er godkjent av produsent.",
            "At alle kostnader er dokumentert.",
            "At opptaket er sikkerhetsgodkjent."
          ],
          "explanation": "Et konseptuelt produksjonsnotat er ikke et faktisk budsjett."
        }
      ]
    }
  },
  "A124": {
    "id": "A124",
    "method": "Manusprøven",
    "exercise": "Lever et originalt kortfilmmanus med 6–9 scener og 650–1000 ord i sceneoverskrifter, handling, talernavn og replikker. Lever tidligere utdrag på minst 150 ord, scenekart, karakter- og informasjonsnotat, visuelt produksjonsnotat, revisjonslogg, egenvurdering og seks fagspørsmål.",
    "criteria": [
      "Skap et sammenhengende filmmanus med synlig og hørbar handling",
      "Begrunn sceneutvikling, dialog, perspektiv og komposisjon",
      "Dokumenter kontinuitet, produksjonsalternativ og reell revisjon"
    ],
    "source": "spesialist/spesialist-manus.md",
    "model": "spesialist/spesialist-manus-verksted.md",
    "capstone": true,
    "fullModel": "spesialist/sluttarbeid-a124.md",
    "deliverables": [
      {
        "id": "manus",
        "label": "Originalt kortfilmmanus",
        "hint": "6–9 scener, 650–1000 ord, uten tittel og vedlegg"
      },
      {
        "id": "tidligere",
        "label": "Tidligere manusutdrag",
        "hint": "Minst 150 ord fra samme manus"
      },
      {
        "id": "scenekart",
        "label": "Scenekart",
        "hint": "Endringer, årsaksforbindelser og alternativ komposisjon"
      },
      {
        "id": "karakter",
        "label": "Karakter- og informasjonsnotat",
        "hint": "Mål, relasjon, kunnskap og publikum"
      },
      {
        "id": "produksjon",
        "label": "Visuelt produksjonsnotat",
        "hint": "Bilde, lyd og ett enklere produksjonsalternativ"
      },
      {
        "id": "revisjon",
        "label": "Revisjonslogg og kontinuitetskontroll",
        "hint": "Ett større inngrep, fem linjevalg og kontinuitet"
      },
      {
        "id": "vurdering",
        "label": "Faglig egenvurdering",
        "hint": "Faktisk utførte prøver, styrker og uløste problemer"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Fire alternativer, fasit og forklaring"
      }
    ],
    "test": {
      "id": "fordypning-A124",
      "version": 1,
      "attemptSize": 10,
      "questions": [
        {
          "id": "fordypning-A124-1",
          "prompt": "En student leverer et treatment på 800 ord uten scener eller dialogformat. Hva mangler?",
          "correct": "Et faktisk kortfilmmanus med scenisk handling og relevant manusstruktur.",
          "distractors": [
            "Bare en ny tittel.",
            "En ekstra synopsis på 200 ord.",
            "En liste over planlagte skuespillere."
          ],
          "explanation": "Treatment kan forberede manus, men erstatter det ikke."
        },
        {
          "id": "fordypning-A124-2",
          "prompt": "Manuset har fem scener og 800 ord. Hva gjenstår etter oppgavens formkrav?",
          "correct": "Utvikle minst seks scener gjennom et begrunnet sceneforløp.",
          "distractors": [
            "Telle alle vedleggsoverskrifter som scener.",
            "Forkorte manuset til 500 ord.",
            "Erstatte scenekartet med en ekstra test."
          ],
          "explanation": "Både sceneomfang og ordkrav gjelder."
        },
        {
          "id": "fordypning-A124-3",
          "prompt": "Hva kan et manus på 800 ord fastslå om filmens varighet?",
          "correct": "Ingen eksakt spilletid uten videre prøve eller realisering.",
          "distractors": [
            "Nøyaktig åtte minutter.",
            "At filmen varer under ett minutt.",
            "At filmen alltid er lengre enn en TV-episode."
          ],
          "explanation": "Ordkravet er pedagogisk, ikke en tidsmåling."
        },
        {
          "id": "fordypning-A124-4",
          "prompt": "Et tidligere utdrag gjelder en annen film med samme tema. Hva mangler?",
          "correct": "En tidligere versjon fra det aktuelle sluttmanuset.",
          "distractors": [
            "En felles tittel på de to filmene.",
            "En plan for å publisere begge.",
            "En ny rollebeskrivelse uten manus."
          ],
          "explanation": "Sporbar revisjon krever samme arbeid."
        },
        {
          "id": "fordypning-A124-5",
          "prompt": "Hva bør karakter- og informasjonsnotatet skille?",
          "correct": "Hva karakterene ønsker og vet, og hva publikum får vite.",
          "distractors": [
            "Bare hvilke skuespillere som er mest kjente.",
            "Alle replikkers antall ord.",
            "Alle locations etter størrelse."
          ],
          "explanation": "Notatet klargjør motivasjon og kunnskapsgrenser."
        },
        {
          "id": "fordypning-A124-6",
          "prompt": "Et visuelt notat foreslår én location i stedet for tre. Hva bør begrunnes?",
          "correct": "Hvilke produksjonsbehov endres og hvordan fortellingsfunksjonen bevares.",
          "distractors": [
            "At filmen automatisk blir kunstnerisk bedre.",
            "At den sparer et eksakt beløp uten kalkyle.",
            "At all visuell variasjon må fjernes."
          ],
          "explanation": "Produksjonsalternativet må vurderes konkret."
        },
        {
          "id": "fordypning-A124-7",
          "prompt": "Hva er en relevant kontinuitetskontroll?",
          "correct": "Følg en viktig rekvisitt og karakterenes kunnskap gjennom scenerekken.",
          "distractors": [
            "Tell bare antall sceneoverskrifter.",
            "Kontroller at alle scener varer like lenge.",
            "Slett alle objekter som vises flere ganger."
          ],
          "explanation": "Kontinuitet omfatter fysiske og informasjonsmessige forbindelser."
        },
        {
          "id": "fordypning-A124-8",
          "prompt": "Hvilket fagspørsmål om eget manus har mest etterprøvbart grunnlag?",
          "correct": "Hvilken tidligere handling gjør avsløringen i siste scene mulig?",
          "distractors": [
            "Hvilken film vil alle seere foretrekke?",
            "Hvilken skuespiller vil garantert vinne en pris?",
            "Hvilken tolkning må alle ha av hovedpersonen?"
          ],
          "explanation": "Prøven undersøker konkrete manusfunksjoner."
        },
        {
          "id": "fordypning-A124-9",
          "prompt": "Studenten har bestått sluttprøven, men mangler revisjonsloggen. Hva er status?",
          "correct": "Sluttarbeidet må fullføres og egenvurderes før bevis.",
          "distractors": [
            "Beviset er opptjent på testresultatet alene.",
            "Alle tidligere kursresultater må slettes.",
            "Loggen kan erstattes av en ekstra replikk."
          ],
          "explanation": "Praktisk arbeid og prøve er separate krav."
        },
        {
          "id": "fordypning-A124-10",
          "prompt": "Studenten endrer en avgjørende scene etter egenbekreftelse. Hva kreves?",
          "correct": "Oppdater berørt dokumentasjon og bekreft det reviderte arbeidet på nytt.",
          "distractors": [
            "Behold bekreftelsen fordi filnavnet er likt.",
            "Slett alle tidligere studiemerker.",
            "Registrer automatisk ekstern godkjenning."
          ],
          "explanation": "Egenvurderingen skal gjelde aktuell versjon."
        },
        {
          "id": "fordypning-A124-11",
          "prompt": "En modell er skrevet og skriftlig kontrollert, men ikke filmet. Hva kan den kalles?",
          "correct": "En manusmodell, ikke en ferdig kortfilm eller gjennomført opptaksprøve.",
          "distractors": [
            "En ferdig produsert film.",
            "En dokumentert festivalvisning.",
            "En godkjent produksjonsplan med faktisk budsjett."
          ],
          "explanation": "Arbeidsstadiene må beskrives korrekt."
        },
        {
          "id": "fordypning-A124-12",
          "prompt": "Hva dokumenterer det interne manusbeviset?",
          "correct": "Registrert egenarbeid, interne kriterier og beståtte prøver.",
          "distractors": [
            "At en produsent har kjøpt manuset.",
            "At en filmskole har akkreditert utdanningen.",
            "At en ekstern jury har vurdert den ferdige filmen."
          ],
          "explanation": "Beviset må beskrive det faktiske kontrollnivået."
        }
      ]
    }
  },
  "A125": {
    "id": "A125",
    "method": "Livsløpets utvalgsprøve",
    "exercise": "Lag en tidslinje med minst åtte hendelser og skriv et biografisk utdrag på 350–500 ord. Velg en tydelig periode og begrunn tre utelatelser.",
    "criteria": [
      "Avgrens livsperiode og undersøkelsesspørsmål",
      "Skill livshendelse fra biografisk betydning",
      "Unngå å gjøre senere utfall til forutbestemt utvikling"
    ],
    "source": "spesialist/spesialist-biografi.md",
    "model": "spesialist/spesialist-biografi-verksted.md",
    "test": {
      "id": "fordypning-A125",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A125-1",
          "prompt": "Hva skiller en kronologi fra en biografisk komposisjon?",
          "correct": "Kronologien ordner hendelser i tid; komposisjonen velger og organiserer dem for en framstilling.",
          "distractors": [
            "Kronologien må inneholde fortolkning, mens komposisjonen ikke kan det.",
            "Begge må alltid ha nøyaktig samme rekkefølge.",
            "Komposisjon betyr bare sidetall."
          ],
          "explanation": "En tidslinje er grunnmateriale som kan organiseres på flere måter."
        },
        {
          "id": "fordypning-A125-2",
          "prompt": "En kjent musiker lekte med en gryte som barn. Hva er problemet med å kalle dette begynnelsen på karrieren uten mer belegg?",
          "correct": "Senere utfall brukes til å tillegge en tidligere hendelse forutbestemt betydning.",
          "distractors": [
            "Barndom kan aldri være relevant i en biografi.",
            "Musikere kan ikke beskrives gjennom hverdagslige detaljer.",
            "Biografier må begynne med voksenlivet."
          ],
          "explanation": "Et senere livsutfall forklarer ikke automatisk tidligere hendelser."
        },
        {
          "id": "fordypning-A125-3",
          "prompt": "To dokumenter angir ulike år for en flytting. Hva bør tidslinjen gjøre?",
          "correct": "Registrere begge dateringer og undersøke hvilken hendelse og hvilket grunnlag de gjelder.",
          "distractors": [
            "Velge det tidligste året uten kontroll.",
            "Slå sammen årene til et gjennomsnitt.",
            "Fjerne flyttingen uten å undersøke relevansen."
          ],
          "explanation": "Uavklart datering skal ikke gjøres sikkert ved vilkårlig valg."
        },
        {
          "id": "fordypning-A125-4",
          "prompt": "Hva er en faglig holdbar avgrensning?",
          "correct": "Undersøke hvordan et dokumentert yrkesskifte utviklet seg i en bestemt periode.",
          "distractors": [
            "Beskrive alle hendelser i et helt liv med like mye plass.",
            "Forklare hele personligheten gjennom ett sitat.",
            "Velge bare hendelser som bekrefter konklusjonen."
          ],
          "explanation": "En avgrensning gjør undersøkelsen gjennomførbar og presis."
        },
        {
          "id": "fordypning-A125-5",
          "prompt": "En hendelse er godt dokumentert, men uten forbindelse til tekstens spørsmål. Hva kan forfatteren gjøre?",
          "correct": "Utelate den etter en begrunnet relevansvurdering.",
          "distractors": [
            "Ta den med fordi alle dokumenterte detaljer er obligatoriske.",
            "Endre detaljen så den passer spørsmålet.",
            "Bruke den som bevis for en annen hendelse."
          ],
          "explanation": "Dokumentasjon alene avgjør ikke litterær relevans."
        },
        {
          "id": "fordypning-A125-6",
          "prompt": "Hva er en fare ved å velge bare livshendelser som bekrefter en fast tese?",
          "correct": "Motstridende materiale kan bli oversett og portrettet ensidig.",
          "distractors": [
            "Tidslinjen blir automatisk mer presis.",
            "Leseren får for mye dokumentasjon.",
            "Teksten blir nødvendigvis kronologisk."
          ],
          "explanation": "Utvalget må prøves mot materiale som utfordrer fortolkningen."
        },
        {
          "id": "fordypning-A125-7",
          "prompt": "En biografi handler om fem arbeidsår. Hva bør innledningen klargjøre?",
          "correct": "Perioden, hovedspørsmålet og hvorfor disse årene er relevante.",
          "distractors": [
            "At alle andre deler av livet var uten betydning.",
            "At personen bare hadde én identitet.",
            "At biografien dokumenterer hele livsløpet."
          ],
          "explanation": "Perioden avgrenser hva framstillingen kan hevde."
        },
        {
          "id": "fordypning-A125-8",
          "prompt": "Hvordan kan et dokumentert vendepunkt vurderes?",
          "correct": "Undersøk situasjonen før og etter, og hvilke alternativer som faktisk var tilgjengelige.",
          "distractors": [
            "Anta at personen på forhånd kjente alle følger.",
            "Definer enhver ny adresse som et vendepunkt.",
            "Bruk ordet vendepunkt i hver overskrift."
          ],
          "explanation": "En vending må knyttes til endrede vilkår eller handlinger."
        }
      ]
    }
  },
  "A126": {
    "id": "A126",
    "method": "Erindringens dobbeltperspektiv",
    "exercise": "Skriv et erindringsutdrag på 350–500 ord med fortidens og nåtidens perspektiv. Marker to usikre detaljer og prøv en versjon uten rekonstruert dialog.",
    "criteria": [
      "Skill opplevelsesøyeblikk fra senere fortolkning",
      "Avgrens erindringens sikkerhet og rekonstruerte detaljer",
      "Utvikle en litterær jegstemme uten å dikte dokumentasjon"
    ],
    "source": "spesialist/spesialist-biografi.md",
    "model": "spesialist/spesialist-biografi-verksted.md",
    "test": {
      "id": "fordypning-A126",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A126-1",
          "prompt": "Hva er forskjellen på det opplevende og det fortellende jeget?",
          "correct": "Det opplevende jeget er i hendelsen; det fortellende jeget framstiller den senere.",
          "distractors": [
            "Det fortellende jeget må alltid være en annen person.",
            "Det opplevende jeget kjenner nødvendigvis framtiden.",
            "Forskjellen gjelder bare grammatisk person."
          ],
          "explanation": "Tidsavstanden gir ulike kunnskapsposisjoner."
        },
        {
          "id": "fordypning-A126-2",
          "prompt": "En replikk fra ungdomstiden huskes bare omtrent. Hva er redelig?",
          "correct": "Gjengi meningen indirekte og marker usikkerheten hvis den er vesentlig.",
          "distractors": [
            "Forbedre ordlyden og kall den ordrett.",
            "Bruk en oppdiktet lydfil som kilde.",
            "Tilskriv replikken en annen person for å gjøre den troverdig."
          ],
          "explanation": "Manglende ordlyd skal ikke erstattes av et falskt direkte sitat."
        },
        {
          "id": "fordypning-A126-3",
          "prompt": "Et fotografi viser et barn med en koffert. Hva dokumenterer det alene?",
          "correct": "Det som er synlig i bildet, med forbehold om identitet, tid og kontekst.",
          "distractors": [
            "At barnet gledet seg til reisen.",
            "At barnet aldri kom tilbake.",
            "At familien eide kofferten."
          ],
          "explanation": "Et bilde viser ikke nødvendigvis motiv, årsak eller hele forløpet."
        },
        {
          "id": "fordypning-A126-4",
          "prompt": "Hva kan en eldre forteller gjøre med en misforståelse fra barndommen?",
          "correct": "Vise både den tidligere forståelsen og hva som senere ble kjent.",
          "distractors": [
            "Gi barnet den voksnes kunnskap i alle scener.",
            "Fjerne misforståelsen for å virke konsekvent.",
            "Påstå at alle barn tolker situasjonen likt."
          ],
          "explanation": "Dobbeltperspektivet gir rom for erkjennelse."
        },
        {
          "id": "fordypning-A126-5",
          "prompt": "En dagbok og et senere minne motsier hverandre. Hva bør forfatteren gjøre?",
          "correct": "Undersøke forskjellen i tid, formål og kunnskapsgrunnlag og gjengi den redelig.",
          "distractors": [
            "Anta at dagboken alltid er ufeilbarlig.",
            "Velge den mest dramatiske versjonen uten merking.",
            "Slette begge spor fra eget arbeidsregister."
          ],
          "explanation": "Samtidighet er relevant, men gir ingen automatisk sannhetsgaranti."
        },
        {
          "id": "fordypning-A126-6",
          "prompt": "En sansedetalj er usikker og uviktig for hendelsen. Hva er et mulig litterært valg?",
          "correct": "Utelate den eller beskrive det som faktisk huskes.",
          "distractors": [
            "Oppfinne en mer presis farge.",
            "Presentere usikkerheten som sikker for å få flyt.",
            "Gjøre detaljen til bevis for en bestemt følelse."
          ],
          "explanation": "Litterær økonomi og redelighet kan forenes."
        },
        {
          "id": "fordypning-A126-7",
          "prompt": "Hva er en selvkritisk fortellerhandling?",
          "correct": "Prøve egen tidligere tolkning mot det man faktisk vet nå.",
          "distractors": [
            "Tillegge alle andre negative motiver.",
            "Gjenta at jeget alltid hadde rett.",
            "Erstatte alle minner med en moralsk regel."
          ],
          "explanation": "Selvkritikk undersøker egne forståelsesrammer."
        },
        {
          "id": "fordypning-A126-8",
          "prompt": "Et øvingsminne er skrevet av en oppdiktet forteller. Hvordan presenteres det?",
          "correct": "Som tydelig merket fiktiv modell, ikke faktisk selvbiografi.",
          "distractors": [
            "Som forfatterens dokumenterte barndom.",
            "Som anonymisert intervju uten intervju.",
            "Som historisk kilde fordi det virker realistisk."
          ],
          "explanation": "En pedagogisk fiksjon kan ikke fungere som faktisk erindringskilde."
        }
      ]
    }
  },
  "A127": {
    "id": "A127",
    "method": "Portrettets perspektivprøve",
    "exercise": "Skriv et portrett på 350–500 ord fra et avtalt intervju eller et tydelig merket modellcase. Lag seks åpne spørsmål og skill sitat, observasjon og tolkning.",
    "criteria": [
      "Bruk presise observasjoner og personens egne utsagn",
      "Still åpne spørsmål og følg opp konkret",
      "Avgrens tolkning, identifikasjon og representasjon"
    ],
    "source": "spesialist/spesialist-biografi.md",
    "model": "spesialist/spesialist-biografi-verksted.md",
    "test": {
      "id": "fordypning-A127",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A127-1",
          "prompt": "Hvilket spørsmål er mest åpent?",
          "correct": "Hvordan opplevde du overgangen til det nye arbeidet?",
          "distractors": [
            "Du var vel lettet da du sluttet?",
            "Du angrer sikkert på valget?",
            "Var den andre personen problemet?"
          ],
          "explanation": "Åpne spørsmål gir rom for personens egne beskrivelser."
        },
        {
          "id": "fordypning-A127-2",
          "prompt": "En informant sier «jeg sluttet fordi jeg var ferdig med oppgaven». Hva kan sitatet støtte?",
          "correct": "Personens uttalte forklaring på beslutningen.",
          "distractors": [
            "At forklaringen er den eneste faktiske årsaken.",
            "At alle kollegaer var enige.",
            "At arbeidsplassen nødvendigvis var dårlig."
          ],
          "explanation": "Et intervju dokumenterer utsagn, ikke automatisk hele årsaksbildet."
        },
        {
          "id": "fordypning-A127-3",
          "prompt": "En person tar en lang pause. Hva kan portrettet hevde direkte?",
          "correct": "At personen tok en pause, dersom den ble observert.",
          "distractors": [
            "At personen skjulte en løgn.",
            "At personen følte skyld.",
            "At personen hadde et bestemt traume."
          ],
          "explanation": "Observerbar atferd og indre motiv er forskjellige."
        },
        {
          "id": "fordypning-A127-4",
          "prompt": "Et intervju er planlagt, men ikke gjennomført. Hva er forsvarlig i en modell?",
          "correct": "Merk eventuelt oppdiktet dialog som konstruert og ikke som faktisk intervju.",
          "distractors": [
            "Lag sitater og tilskriv dem den virkelige personen.",
            "Oppgi en fiktiv opptaksdato som dokumentasjon.",
            "Kall planen et ordrett referat."
          ],
          "explanation": "Planlagt arbeid er ikke innhentet kildemateriale."
        },
        {
          "id": "fordypning-A127-5",
          "prompt": "Hva bør et oppfølgingsspørsmål etter en generell påstand gjøre?",
          "correct": "Be om et konkret eksempel eller avklare hva personen mener.",
          "distractors": [
            "Legge ønsket svar inn i spørsmålet.",
            "Gjenta påstanden som dokumentert faktum.",
            "Avslutte alle spørsmål om temaet."
          ],
          "explanation": "Oppfølging kan gi presisjon og konkret materiale."
        },
        {
          "id": "fordypning-A127-6",
          "prompt": "Et direkte sitat forkortes slik at et viktig forbehold forsvinner. Hva er problemet?",
          "correct": "Forkortelsen kan endre utsagnets mening og må rettes.",
          "distractors": [
            "Sitatet blir alltid mer korrekt når det blir kortere.",
            "Forbehold er aldri relevante i portretter.",
            "Anførselstegn gjør endringen redelig."
          ],
          "explanation": "Sitatredigering må bevare meningen."
        },
        {
          "id": "fordypning-A127-7",
          "prompt": "En portrettert person kan gjenkjennes uten navn gjennom yrke og familieopplysninger. Hva bør vurderes?",
          "correct": "Om kombinasjonen identifiserer personen og om detaljene er relevante og forsvarlige.",
          "distractors": [
            "Bare om pseudonymet har riktig antall bokstaver.",
            "Om flere private detaljer gir bedre litterær effekt.",
            "Om fjerning av navn automatisk løser risikoen."
          ],
          "explanation": "Identifisering kan skje gjennom flere opplysninger samlet."
        },
        {
          "id": "fordypning-A127-8",
          "prompt": "Hva gjør et personportrett mindre ensidig?",
          "correct": "Prøve flere relevante situasjoner og perspektiver uten å dikte motsetninger.",
          "distractors": [
            "Tillegge personen flest mulig skjulte motiver.",
            "Velge bare sitater som bekrefter tittelen.",
            "Gi alle situasjoner samme moralske betydning."
          ],
          "explanation": "Et sammensatt portrett bygger på relevant variasjon i materialet."
        }
      ]
    }
  },
  "A128": {
    "id": "A128",
    "method": "Kildens rekkeviddeprøve",
    "exercise": "Bygg et register med minst seks utsagn fra tre kilder. Skriv 350–500 ord som bruker materialet, inkludert en reell kildekonflikt og en avgrenset rekonstruksjon.",
    "criteria": [
      "Registrer opphav, datering og kildetype",
      "Prøv uavhengighet, samtidighet, formål og motstrid",
      "Knytt hver faktisk påstand til relevant dokumentasjon"
    ],
    "source": "spesialist/spesialist-biografi.md",
    "model": "spesialist/spesialist-biografi-verksted.md",
    "test": {
      "id": "fordypning-A128",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A128-1",
          "prompt": "Hva kan en møteprotokoll normalt dokumentere direkte?",
          "correct": "Den protokollførte beslutningen eller det registrerte møtet.",
          "distractors": [
            "At alle deltakerne privat støttet beslutningen.",
            "At beslutningen alltid ble gjennomført.",
            "Alle uuttalte årsaker til vedtaket."
          ],
          "explanation": "Formell registrering og praktisk handling er ikke identiske."
        },
        {
          "id": "fordypning-A128-2",
          "prompt": "To artikler bygger på samme intervju. Hva betyr det for kildeuavhengigheten?",
          "correct": "De er ikke to uavhengige bekreftelser av intervjuets påstand.",
          "distractors": [
            "De blir uavhengige hvis titlene er ulike.",
            "De beviser påstanden fordi de er publisert to steder.",
            "Den nyeste blir automatisk en primærkilde."
          ],
          "explanation": "Kildeavhengighet må undersøkes før triangulering."
        },
        {
          "id": "fordypning-A128-3",
          "prompt": "Et brev forsøker å få en mottaker til å gi penger. Hva er relevant ved kildekritikken?",
          "correct": "Brevets formål og hva avsenderen kan ha ønsket å framheve.",
          "distractors": [
            "At brev alltid er mer troverdige enn protokoller.",
            "At alle påstander i brevet derfor er usanne.",
            "At mottakerens navn avgjør alle faktaspørsmål."
          ],
          "explanation": "Formålet påvirker hvordan kilden bør leses."
        },
        {
          "id": "fordypning-A128-4",
          "prompt": "En kildes datering er sikker, men hendelsen omtales som «for lenge siden». Hva bør gjøres?",
          "correct": "Skill dokumentets dato fra den omtalte hendelsens usikre dato.",
          "distractors": [
            "Bruk dokumentets dato som hendelsesdato.",
            "Velg et tilfeldig år før dokumentet.",
            "Registrer hendelsen som samtidig med brevet."
          ],
          "explanation": "Dokumenttid og hendelsestid må holdes fra hverandre."
        },
        {
          "id": "fordypning-A128-5",
          "prompt": "Et arkiv inneholder ingen opplysning om et møte. Hva kan det alene vise?",
          "correct": "At møtet ikke er dokumentert i det undersøkte materialet.",
          "distractors": [
            "At møtet sikkert aldri fant sted.",
            "At alle deltakerne løy.",
            "At arkivet er fullstendig."
          ],
          "explanation": "Fravær av opplysning er ikke uten videre bevis for fravær av hendelse."
        },
        {
          "id": "fordypning-A128-6",
          "prompt": "Hva gjør et påstandsregister etterprøvbart?",
          "correct": "En konkret påstand kobles til identifiserbar kilde og sted i materialet.",
          "distractors": [
            "Alle kilder listes uten kobling til teksten.",
            "Bare datoen for siste søk oppgis.",
            "Forfatterens tillit til personen erstatter kilde-ID."
          ],
          "explanation": "Påstandskobling gjør kontroll av rekkevidde mulig."
        },
        {
          "id": "fordypning-A128-7",
          "prompt": "En rekonstruksjon har dokumentert sted og tid, men ingen ordrett dialog. Hva er forsvarlig?",
          "correct": "Gjengi de belagte forholdene og la dialogen være uoppgitt eller tydelig hypotetisk.",
          "distractors": [
            "Skriv sannsynlig dialog som faktisk sitat.",
            "Oppgi en kilde som aldri ble funnet.",
            "Bruk anførselstegn for å vise at dialogen må ha skjedd."
          ],
          "explanation": "Rekonstruksjon skal ikke utvide dokumentasjon i det skjulte."
        },
        {
          "id": "fordypning-A128-8",
          "prompt": "To kilder motsier hverandre om en avgangsdato. Ingen avgjør saken. Hva er riktig?",
          "correct": "Presenter den vesentlige uenigheten og avgrens hva som kan fastslås.",
          "distractors": [
            "Velg den datoen som gir finest komposisjon.",
            "Gjør begge til sikre datoer for samme hendelse.",
            "Skjul uenigheten i en generell kildeoversikt."
          ],
          "explanation": "Kildekonflikter kan være en del av kunnskapsgrunnlaget."
        }
      ]
    }
  },
  "A129": {
    "id": "A129",
    "method": "Livsfortellingens motprøve",
    "exercise": "Skriv to alternative åpninger til samme livsfortelling, 150–220 ord hver. Lag to disposisjoner og prøv hvordan et motiv eller en livsrolle endrer betydning.",
    "criteria": [
      "Skill personens selvfortelling fra forfatterens tolkningsramme",
      "Bygg motiver og tidsbevegelser med dokumentert grunnlag",
      "Prøv alternative fortolkninger uten å redusere livet til én tese"
    ],
    "source": "spesialist/spesialist-biografi.md",
    "model": "spesialist/spesialist-biografi-verksted.md",
    "test": {
      "id": "fordypning-A129",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A129-1",
          "prompt": "Hva betyr narrativ identitet i dette kursets arbeidsramme?",
          "correct": "Hvordan mennesker forteller og skaper sammenheng i egne livserfaringer.",
          "distractors": [
            "En sikker diagnose ut fra tekststil.",
            "En fullstendig biologisk forklaring av personlighet.",
            "En regel om at alle liv må følge tre akter."
          ],
          "explanation": "Begrepet gjelder selvfortelling og meningsdannelse."
        },
        {
          "id": "fordypning-A129-2",
          "prompt": "En person beskriver samme jobb ulikt i et brev og et senere intervju. Hva bør undersøkes?",
          "correct": "Situasjon, formål, tidspunkt og forskjeller i ordlyd før en forklaring gis.",
          "distractors": [
            "Hvilken beskrivelse som er lengst, og dermed sann.",
            "Om personen nødvendigvis løy i brevet.",
            "Om alle forskjeller bør slettes."
          ],
          "explanation": "Ulike selvframstillinger kan ha ulike sammenhenger."
        },
        {
          "id": "fordypning-A129-3",
          "prompt": "Et arbeidsredskap gjentas i flere scener. Hva kan det fungere som?",
          "correct": "Et kompositorisk motiv dersom forbindelsene har grunnlag i materialet.",
          "distractors": [
            "Bevis på én bestemt ubevisst konflikt.",
            "En garanti for at alle hendelser er samtidige.",
            "Erstatning for kildedokumentasjon."
          ],
          "explanation": "Motiver organiserer framstillingen, ikke psykologisk bevis."
        },
        {
          "id": "fordypning-A129-4",
          "prompt": "En tematisk biografi flytter mellom flere år. Hva er viktig?",
          "correct": "Gi tilstrekkelige tidsmarkører og tydelige forbindelser.",
          "distractors": [
            "Fjern alle dateringer for å skape flyt.",
            "Lat som alle hendelsene skjer samme dag.",
            "Bruk bare framtidsform."
          ],
          "explanation": "Tematisk struktur krever lesbar tidsorientering."
        },
        {
          "id": "fordypning-A129-5",
          "prompt": "Hvorfor prøve to åpninger til samme livsfortelling?",
          "correct": "For å undersøke hvordan utvalg, perspektiv og forventning påvirker lesningen.",
          "distractors": [
            "For å avgjøre hvilken åpning alle lesere vil foretrekke.",
            "For å kunne endre kildenes ordlyd.",
            "For å sikre at begge har identisk antall ord."
          ],
          "explanation": "Komposisjon kan prøves uten å endre faktagrunnlaget."
        },
        {
          "id": "fordypning-A129-6",
          "prompt": "En biografi fremstiller en person utelukkende som arbeidstaker. Hva er en relevant motprøve?",
          "correct": "Undersøk andre dokumenterte roller dersom de har betydning for spørsmålet.",
          "distractors": [
            "Legg til oppdiktede familiekonflikter.",
            "Anta at arbeid alltid forklarer alt.",
            "Fjern alle opplysninger om arbeidet."
          ],
          "explanation": "Flere relevante roller kan gi et mer sammensatt portrett."
        },
        {
          "id": "fordypning-A129-7",
          "prompt": "Hva er en holdbar slutt i en periodebiografi?",
          "correct": "Avslutt den valgte undersøkelsen uten å late som resten av livet er forklart.",
          "distractors": [
            "Fastslå hva personen vil gjøre resten av livet.",
            "Gjenta alle datoene i en ny liste.",
            "Tillegge personen en siste tanke uten kilde."
          ],
          "explanation": "En avgrenset biografi trenger ikke totalforklaring."
        },
        {
          "id": "fordypning-A129-8",
          "prompt": "En forfatter bruker en annens selvbeskrivelse som hovedtolkning. Hva bør markeres?",
          "correct": "At selvbeskrivelsen tilhører personen og ikke automatisk er forfatterens dokumenterte konklusjon.",
          "distractors": [
            "At selvbeskrivelsen beviser alle ytre fakta.",
            "At personen aldri kan endre sin fortelling.",
            "At enhver annen kilde er irrelevant."
          ],
          "explanation": "Kildens stemme og biografens stemme må holdes fra hverandre."
        }
      ]
    }
  },
  "A130": {
    "id": "A130",
    "method": "Framstillingens redelighetsprøve",
    "exercise": "Revider et utdrag på minst 250 ord. Gjennomfør ett større kompositorisk grep, fem linjeinngrep og en vurdering av identifisering, sitatbruk, usikkerhet og berørte personer.",
    "criteria": [
      "Vurder nødvendighet og mulig skade ved personopplysninger",
      "Bevar presis forskjell mellom dokumentasjon og fortolkning",
      "Dokumenter revisjon uten å fjerne vesentlig motmateriale"
    ],
    "source": "spesialist/spesialist-biografi.md",
    "model": "spesialist/spesialist-biografi-verksted.md",
    "test": {
      "id": "fordypning-A130",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A130-1",
          "prompt": "En privat detalj er dokumentert, men uten betydning for tekstens spørsmål. Hva er et forsvarlig valg?",
          "correct": "Vurder å utelate den fordi den ikke er nødvendig.",
          "distractors": [
            "Publiser den automatisk fordi den er dokumentert.",
            "Gjør den mer dramatisk ved å legge til nye detaljer.",
            "Bruk den som bevis for hele personligheten."
          ],
          "explanation": "Dokumentasjon og publiseringsrelevans er forskjellige vurderinger."
        },
        {
          "id": "fordypning-A130-2",
          "prompt": "En person godtar et intervju om arbeid. Hva følger ikke automatisk?",
          "correct": "Tillatelse til enhver senere bruk av følsomme familieopplysninger.",
          "distractors": [
            "At intervjuet kan handle om den avtalte tematikken.",
            "At forfatteren bør registrere datoen.",
            "At intervjuets faktiske utsagn kan kontrolleres."
          ],
          "explanation": "Formål og bruksrammer må vurderes konkret."
        },
        {
          "id": "fordypning-A130-3",
          "prompt": "Hva er en relevant faktakontroll med en portrettert person?",
          "correct": "Be personen korrigere konkrete faktiske feil og registrere vesentlig uenighet.",
          "distractors": [
            "Be personen garantere alle leseres fortolkning.",
            "La personen slette alle ubehagelige, relevante fakta automatisk.",
            "La en oppdiktet respons fungere som godkjenning."
          ],
          "explanation": "Faktakontroll og redaksjonell vurdering har ulike funksjoner."
        },
        {
          "id": "fordypning-A130-4",
          "prompt": "Et utdrag kaller en person manipulerende uten konkret belegg. Hva bør revideres?",
          "correct": "Beskriv dokumenterte handlinger og avgrens tolkningen.",
          "distractors": [
            "Tilføye en diagnose for å styrke påstanden.",
            "Gjenta merkelappen flere ganger.",
            "Bytte til en like ubestemt negativ merkelapp."
          ],
          "explanation": "Presis handling er mer etterprøvbar enn ubegrunnet karakterdom."
        },
        {
          "id": "fordypning-A130-5",
          "prompt": "En alvorlig beskyldning framgår av bare én ukontrollert kilde. Hva bør skje før eventuell publisering?",
          "correct": "Undersøk dokumentasjon, relevant svarmulighet og redaksjonelt ansvar.",
          "distractors": [
            "Publiser beskyldningen som faktum fordi den er interessant.",
            "Fjern kildehenvisningen for å beskytte flyten.",
            "Tillegg andre beskyldninger for balanse."
          ],
          "explanation": "Høy skade- og feilrisiko krever særlig grundig vurdering."
        },
        {
          "id": "fordypning-A130-6",
          "prompt": "En omskriving fjerner ordet «ifølge» fra et omstridt utsagn. Hva må kontrolleres?",
          "correct": "Om omskrivingen feilaktig gjør et kildeutsagn til etablert faktum.",
          "distractors": [
            "Bare om setningen blir kortere.",
            "Om ordet har tre stavelser.",
            "Om avsnittet har riktig antall linjer."
          ],
          "explanation": "Språklig stramming må ikke endre utsagnets status."
        },
        {
          "id": "fordypning-A130-7",
          "prompt": "Hva bør revisjonsloggen vise ved fjerning av et privat avsnitt?",
          "correct": "Hvilket materiale som ble fjernet og den relevante begrunnelsen, uten å spre unødige detaljer.",
          "distractors": [
            "Alle private opplysninger på nytt i offentlig logg.",
            "At enhver fjerning er sensur.",
            "Bare tidspunktet for endringen."
          ],
          "explanation": "Også revisjonsdokumentasjon bør være proporsjonal."
        },
        {
          "id": "fordypning-A130-8",
          "prompt": "En modell er gjennomgått av forfatteren, men ingen portrettert person har lest den. Hva skal egenvurderingen si?",
          "correct": "At egenkontroll er utført, men ingen faktisk personrespons foreligger.",
          "distractors": [
            "At faktakontroll med personen er fullført.",
            "At forestilt respons er dokumentert samtykke.",
            "At modellen er godkjent for offentlig publisering."
          ],
          "explanation": "Kontrollnivå og samtykke må ikke overdrives."
        }
      ]
    }
  },
  "A131": {
    "id": "A131",
    "method": "Biografiprøven",
    "exercise": "Lever et originalt biografisk eller selvbiografisk manus på 800–1200 ord, tidligere utdrag på minst 150 ord, tidslinje med åtte hendelser, to disposisjoner, kilde- og påstandsregister med minst seks utsagn, etikk- og perspektivnotat, revisjonslogg med egenvurdering og seks fagspørsmål.",
    "criteria": [
      "Utvikle en sammenhengende livsfortelling med presis avgrensning",
      "Begrunn komposisjon, kildebruk, perspektiv og etiske valg",
      "Dokumenter reell revisjon og faktisk kontrollnivå"
    ],
    "source": "spesialist/spesialist-biografi.md",
    "model": "spesialist/spesialist-biografi-verksted.md",
    "capstone": true,
    "fullModel": "spesialist/sluttarbeid-a131.md",
    "deliverables": [
      {
        "id": "manus",
        "label": "Originalt biografisk manus",
        "hint": "800–1200 ord uten vedlegg"
      },
      {
        "id": "tidligere",
        "label": "Tidligere utdrag",
        "hint": "Minst 150 ord fra samme manus"
      },
      {
        "id": "tidslinje",
        "label": "Biografisk tidslinje",
        "hint": "Minst åtte hendelser med kildegrunnlag"
      },
      {
        "id": "disposisjon",
        "label": "To disposisjoner",
        "hint": "Sammenlign åpning og rekkefølge"
      },
      {
        "id": "kilder",
        "label": "Kilde- og påstandsregister",
        "hint": "Minst seks utsagn, tre kilder/materialdeler og en konflikt eller vesentlig begrensning"
      },
      {
        "id": "etikk",
        "label": "Etikk- og perspektivnotat",
        "hint": "Identifisering, sitater, privatliv og tolkning"
      },
      {
        "id": "revisjon",
        "label": "Revisjonslogg og egenvurdering",
        "hint": "Ett større grep, fem linjevalg og faktisk utførte kontroller"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Fire alternativer, begrunnet fasit"
      }
    ],
    "test": {
      "id": "fordypning-A131",
      "version": 1,
      "attemptSize": 10,
      "questions": [
        {
          "id": "fordypning-A131-1",
          "prompt": "En student leverer en liste over et livs hendelser på 900 ord. Hva mangler?",
          "correct": "En sammenhengende biografisk framstilling med utvalg, perspektiv og komposisjon.",
          "distractors": [
            "En ny tittel på tidslinjen.",
            "En niende kilde uten tekst.",
            "Et løfte om senere manus."
          ],
          "explanation": "Tidslinjen er et vedlegg, ikke selve manusarbeidet."
        },
        {
          "id": "fordypning-A131-2",
          "prompt": "Manuset er på 770 ord, mens vedleggene er på 500 ord. Hva er status?",
          "correct": "Manuset må nå minst 800 ord gjennom relevant tekstutvikling.",
          "distractors": [
            "Ordkravet er oppfylt med vedlegg.",
            "Tidslinjen kan telles to ganger.",
            "Sluttprøven erstatter lengdekravet."
          ],
          "explanation": "Ordkravet gjelder selve framstillingen."
        },
        {
          "id": "fordypning-A131-3",
          "prompt": "En modell bruker oppdiktede brev og dagbøker. Hva må framgå?",
          "correct": "At kildene er konstruerte og ikke faktisk historisk dokumentasjon.",
          "distractors": [
            "At de er funnet i et offentlig arkiv.",
            "At de er ekte fordi datoene er realistiske.",
            "At de dokumenterer en virkelig persons liv."
          ],
          "explanation": "Fiktive kilder må være tydelig merket."
        },
        {
          "id": "fordypning-A131-4",
          "prompt": "Hva bør en biografisk tidslinje gjøre med en usikker dato?",
          "correct": "Registrere den som usikker med relevant kildegrunnlag.",
          "distractors": [
            "Gjøre den eksakt for å få penere kronologi.",
            "Flytte hendelsen til en tilfeldig dato.",
            "Fjerne alle kildehenvisninger."
          ],
          "explanation": "Tidslinjen må gjengi kunnskapsstatus."
        },
        {
          "id": "fordypning-A131-5",
          "prompt": "Hva viser et godt register over kildekonflikter?",
          "correct": "Hvilke konkrete utsagn som er motstridende, og hva som kan og ikke kan avgjøres.",
          "distractors": [
            "Bare at én kilde ble valgt uten begrunnelse.",
            "At alle motstridende utsagn er usanne.",
            "At den lengste kilden alltid vinner."
          ],
          "explanation": "Konflikten skal analyseres, ikke skjules."
        },
        {
          "id": "fordypning-A131-6",
          "prompt": "Et tidligere utdrag kommer fra en annen biografi. Hva gjenstår?",
          "correct": "Levere en tidligere versjon fra det aktuelle sluttmanuset.",
          "distractors": [
            "Gi begge biografiene samme tittel.",
            "Erstatte revisjonsloggen med en ekstra quiz.",
            "Legge til en ny person i tidslinjen."
          ],
          "explanation": "Sporbar revisjon må gjelde samme tekst."
        },
        {
          "id": "fordypning-A131-7",
          "prompt": "Hva bør et etikk- og perspektivnotat vise?",
          "correct": "Relevans, identifisering, sitatgrunnlag, berørte personer og tolkningsgrenser.",
          "distractors": [
            "Bare forfatterens foretrukne sjanger.",
            "At alle private opplysninger må brukes.",
            "At ingen faktiske kilder kan kontrolleres."
          ],
          "explanation": "Notatet synliggjør sentrale framstillingsvalg."
        },
        {
          "id": "fordypning-A131-8",
          "prompt": "Hva er et holdbart fagspørsmål om egen biografi?",
          "correct": "Hvilken kilde dokumenterer den formelle avgjørelsen uten å dokumentere praktisk gjennomføring?",
          "distractors": [
            "Hvilken person er objektivt mest interessant?",
            "Hvilken forfatter vil alle lesere like?",
            "Hvilket skjult motiv hadde personen sikkert?"
          ],
          "explanation": "Fagspørsmål tester etterprøvbare tekst- og kildefunksjoner."
        },
        {
          "id": "fordypning-A131-9",
          "prompt": "En student består sluttprøven, men mangler kilde- og påstandsregisteret. Hva er status?",
          "correct": "Den obligatoriske leveransen og egenvurderingen gjenstår før bevis.",
          "distractors": [
            "Beviset er opptjent fordi prøven er bestått.",
            "Alle tidligere prøver må tas om.",
            "Registeret kan erstattes av flere titler."
          ],
          "explanation": "Praktiske leveranser er selvstendige krav."
        },
        {
          "id": "fordypning-A131-10",
          "prompt": "Studenten endrer en kildebelagt påstand etter egenbekreftelse. Hva bør skje?",
          "correct": "Oppdater register og egenvurdering, og bekreft den aktuelle versjonen på nytt.",
          "distractors": [
            "Behold bekreftelsen uansett endring.",
            "Slett alle tidligere kursresultater.",
            "Gjør påstanden umerket."
          ],
          "explanation": "Dokumentasjonen må gjelde gjeldende tekst."
        },
        {
          "id": "fordypning-A131-11",
          "prompt": "En student har ikke fått respons fra en virkelig intervjuet person. Hva kan egenvurderingen ikke hevde?",
          "correct": "At personen har godkjent framstillingen.",
          "distractors": [
            "At en skriftlig egenkontroll er gjort hvis den er gjort.",
            "At intervjuet er gjennomført hvis det faktisk er gjennomført.",
            "At videre faktakontroll kan være nyttig."
          ],
          "explanation": "En forestilt respons er ikke en faktisk godkjenning."
        },
        {
          "id": "fordypning-A131-12",
          "prompt": "Hva dokumenterer akademiets interne biografibevis?",
          "correct": "Registrert egenarbeid, interne kriterier og beståtte prøver.",
          "distractors": [
            "En ekstern historikers godkjenning.",
            "At en biografi er antatt av et forlag.",
            "Offentlig akkreditering eller juridisk publiseringsklarering."
          ],
          "explanation": "Beviset må avgrenses til faktisk vurdering."
        }
      ]
    }
  },
  "A132": {
    "id": "A132",
    "method": "Leserens orienteringsprøve",
    "exercise": "Skriv samme hendelse i to versjoner på 180–250 ord: én for en tenkt høytlesningssituasjon og én for selvstendig lesning. Begrunn tre endringer.",
    "criteria": [
      "Tilpass språklige og narrative krav til en definert lesesituasjon",
      "Bevar barnets handlingsrom og kunnskapsposisjon",
      "Prøv konkret språk uten å forenkle bort fortellingens konflikt"
    ],
    "source": "spesialist/spesialist-barn-ungdom.md",
    "model": "spesialist/spesialist-barn-ungdom-verksted.md",
    "test": {
      "id": "fordypning-A132",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A132-1",
          "prompt": "Hva er en presis målgruppebeskrivelse?",
          "correct": "En tenkt høytlesningssituasjon med bilde, voksen stemme og barnets mulighet til å følge handlingen.",
          "distractors": [
            "Alle barn på samme alder har identisk ordforråd.",
            "Barn må alltid lese korte setninger.",
            "Alle unge lesere foretrekker samme sjanger."
          ],
          "explanation": "Lesesituasjonen gir mer konkret grunnlag enn alder alene."
        },
        {
          "id": "fordypning-A132-2",
          "prompt": "Et barn i fortellingen vet ikke hvorfor en venn er borte. Hva bør kontrolleres?",
          "correct": "Hvilken informasjon barnet faktisk har, og hva fortelleren eventuelt vet utover dette.",
          "distractors": [
            "At barnet straks forklarer vennens indre motiv.",
            "At alle usikre opplysninger fjernes.",
            "At leseren aldri kan vite mer enn barnet."
          ],
          "explanation": "Kunnskapsposisjoner kan være forskjellige, men må være konsistente."
        },
        {
          "id": "fordypning-A132-3",
          "prompt": "Hva kan en høytleser bidra med som en selvstendig leser ikke nødvendigvis får?",
          "correct": "Stemme, betoning og støtte til orientering i tekst og bilde.",
          "distractors": [
            "En garanti for at alle ord blir forstått.",
            "En erstatning for enhver fortellingsstruktur.",
            "En sikker måling av litterær kvalitet."
          ],
          "explanation": "Høytlesning er en egen formidlingssituasjon."
        },
        {
          "id": "fordypning-A132-4",
          "prompt": "En tekst har korte setninger, men uklare pronomen. Hva bør revideres?",
          "correct": "Gjør referansene tydelige og prøv sammenhengen mellom setningene.",
          "distractors": [
            "Forkort alle setningene ytterligere.",
            "Fjern alle navn fra teksten.",
            "Bruk samme pronomen om alle personer."
          ],
          "explanation": "Lesbarhet avhenger også av referanser og sammenheng."
        },
        {
          "id": "fordypning-A132-5",
          "prompt": "Hva kan et konkret ordvalg gjøre i en sammensatt konflikt?",
          "correct": "Gi leseren tilgang til handlingen uten at motsetningene må fjernes.",
          "distractors": [
            "Gjøre alle konflikter enkle å løse.",
            "Erstatte karakterens valg.",
            "Garantere at alle lesere tolker likt."
          ],
          "explanation": "Språklig tilgjengelighet er ikke det samme som tematisk enkelhet."
        },
        {
          "id": "fordypning-A132-6",
          "prompt": "En voksen har selv lest en tekst rettet mot barn. Hva er dokumentert?",
          "correct": "Voksen egenlesning, ikke faktisk respons fra målgruppen.",
          "distractors": [
            "At alle barn vil forstå teksten.",
            "At teksten er prøvd i en skoleklasse.",
            "At ingen revisjon kan være nødvendig."
          ],
          "explanation": "Prøveform og faktisk deltakergruppe må beskrives riktig."
        },
        {
          "id": "fordypning-A132-7",
          "prompt": "En forfatter endrer bare vanskelige ord for å tilpasse en fortelling. Hva bør også prøves?",
          "correct": "Fortellingsorientering, kunnskapskrav, tempo og karakterens handling.",
          "distractors": [
            "Bare bokstavstørrelsen.",
            "Om fortelleren kan forklare alle tanker.",
            "Om slutten kan fjernes."
          ],
          "explanation": "Tilpasning handler om mer enn enkeltord."
        },
        {
          "id": "fordypning-A132-8",
          "prompt": "Hva bevarer barnets handlingsrom?",
          "correct": "La barnets valg få en reell konsekvens innenfor den etablerte situasjonen.",
          "distractors": [
            "La voksne alltid løse alle problemer uten barnets medvirkning.",
            "Gjør alle barns valg riktige.",
            "Fjern enhver motstand i handlingen."
          ],
          "explanation": "Handlingsrom innebærer at karakteren kan påvirke forløpet."
        }
      ]
    }
  },
  "A133": {
    "id": "A133",
    "method": "Oppslagets samspillsprøve",
    "exercise": "Planlegg åtte oppslag med original tekst, bildebeskrivelse og sidevending. Skriv to alternative versjoner av ett oppslag der bildet gir ulik informasjon.",
    "criteria": [
      "Fordel informasjon mellom tekst og bilde",
      "Bruk oppslag og sidevending til fortellingsutvikling",
      "Begrunn visuelle motiver, utsnitt og forholdet mellom tekst og illustrasjon"
    ],
    "source": "spesialist/spesialist-barn-ungdom.md",
    "model": "spesialist/spesialist-barn-ungdom-verksted.md",
    "test": {
      "id": "fordypning-A133",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A133-1",
          "prompt": "Hva betegner ikonotekst i kurset?",
          "correct": "Meningen som oppstår gjennom samspillet mellom ord og bilde.",
          "distractors": [
            "Bare all tekst trykt under et bilde.",
            "Illustrasjonens filformat.",
            "En bok uten fortelling."
          ],
          "explanation": "Tekst og bilde kan i fellesskap skape betydning."
        },
        {
          "id": "fordypning-A133-2",
          "prompt": "Teksten sier «ingen kom», mens bildet viser en figur bak et tre. Hva kan samspillet gi?",
          "correct": "Leseren får informasjon som den tekstlige stemmen ikke nødvendigvis har.",
          "distractors": [
            "Bildet må alltid fjernes fordi teksten er fasit.",
            "Figuren er automatisk en trykkfeil.",
            "Teksten må beskrive alle detaljer i bildet."
          ],
          "explanation": "Forskjell i informasjon kan gi spenning eller ironi."
        },
        {
          "id": "fordypning-A133-3",
          "prompt": "Hva kan en sidevending gjøre?",
          "correct": "Holde tilbake en avsløring til neste oppslag.",
          "distractors": [
            "Garantere at alle lesere blir overrasket.",
            "Gjøre all tidligere informasjon irrelevant.",
            "Erstatte et nødvendig årsaksledd uansett sammenheng."
          ],
          "explanation": "Sidevendingen kan organisere forventning og avsløring."
        },
        {
          "id": "fordypning-A133-4",
          "prompt": "Når kan gjentakelse mellom tekst og bilde være nyttig?",
          "correct": "Når den støtter orientering, rytme eller gjenkjenning.",
          "distractors": [
            "Aldri, fordi all gjentakelse er feil.",
            "Bare når illustrasjonen ikke har noen funksjon.",
            "Bare når boken er skrevet for voksne."
          ],
          "explanation": "Samspillet vurderes etter funksjon, ikke en absolutt regel."
        },
        {
          "id": "fordypning-A133-5",
          "prompt": "Hva bør en bildebeskrivelse først og fremst angi?",
          "correct": "Hvilken fortellingsinformasjon og visuell funksjon oppslaget trenger.",
          "distractors": [
            "Alle penselstrøk en illustratør må bruke.",
            "At alle bilder skal ha samme utsnitt.",
            "En bestemt farge uten sammenheng med handlingen."
          ],
          "explanation": "Bildeplanen gir rom for illustratørens kunstneriske løsning."
        },
        {
          "id": "fordypning-A133-6",
          "prompt": "En figur har en rød pose i ett oppslag og en blå i det neste uten forklaring. Hva undersøkes?",
          "correct": "Om endringen er en tilsiktet fortellingsopplysning eller en kontinuitetsfeil.",
          "distractors": [
            "Om alle poser må være røde.",
            "Om teksten kan få flere rim.",
            "Om alle oppslag må vise posen."
          ],
          "explanation": "Visuell kontinuitet må være lesbar i sammenheng."
        },
        {
          "id": "fordypning-A133-7",
          "prompt": "Et manus har åtte bildebeskrivelser uten tegninger. Hva kan det kalles?",
          "correct": "Et bildebokmanus med bildeplan, ikke en ferdig illustrert bok.",
          "distractors": [
            "En ferdig trykt bildebok.",
            "En dokumentert illustratørleveranse.",
            "En ferdig publisert digital bok."
          ],
          "explanation": "Arbeidsstadiet skal beskrives presist."
        },
        {
          "id": "fordypning-A133-8",
          "prompt": "Hvordan kan et oppslag med lite tekst være dramatisk viktig?",
          "correct": "Bildet kan vise et avgjørende valg eller en konsekvens.",
          "distractors": [
            "Et oppslag uten mange ord kan ikke endre handlingen.",
            "Det må erstattes av en forklarende dialog.",
            "Det kan bare fungere som dekorasjon."
          ],
          "explanation": "Visuell handling kan bære et sentralt fortellingsledd."
        }
      ]
    }
  },
  "A134": {
    "id": "A134",
    "method": "Den muntlige fortellingsprøven",
    "exercise": "Skriv en høytlesningsfortelling på 300–450 ord med tre funksjonelle gjentakelser og en endring i den siste. Marker pauser og prøv en alternativ rytme.",
    "criteria": [
      "Bruk setningsrytme og gjentakelse med fortellingsfunksjon",
      "Bygg forventning gjennom variasjon og pauser",
      "Dokumenter egenlesning eller faktisk høytlesningsprøve presist"
    ],
    "source": "spesialist/spesialist-barn-ungdom.md",
    "model": "spesialist/spesialist-barn-ungdom-verksted.md",
    "test": {
      "id": "fordypning-A134",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A134-1",
          "prompt": "En fortelling gjentar «Ikke ennå» tre ganger, men den siste gangen endres svaret. Hva kan dette skape?",
          "correct": "En vending gjennom etablert forventning og variasjon.",
          "distractors": [
            "En sikker feil fordi alle gjentakelser må være identiske.",
            "Et krav om å fjerne handlingen.",
            "En garanti for at alle lyttere ler."
          ],
          "explanation": "Mønsterbrudd kan få betydning når mønsteret er etablert."
        },
        {
          "id": "fordypning-A134-2",
          "prompt": "Et rim gjør at karakteren utfører en uforklarlig handling. Hva bør prøves?",
          "correct": "En urimet eller omarbeidet variant som bevarer fortellingens sammenheng.",
          "distractors": [
            "Behold rimet uansett handling.",
            "Fjern karakterens mål.",
            "Legg til flere rim uten funksjon."
          ],
          "explanation": "Rytme og lyd bør vurderes sammen med handling."
        },
        {
          "id": "fordypning-A134-3",
          "prompt": "Hva kan en markert pause gjøre?",
          "correct": "Gi plass til forventning, orientering eller en reaksjon før neste ledd.",
          "distractors": [
            "Bestemme nøyaktig lesetid for alle framførere.",
            "Gjøre enhver setning dramatisk.",
            "Erstatte alle tekstlige forbindelser."
          ],
          "explanation": "Pauser er fleksible muntlige virkemidler."
        },
        {
          "id": "fordypning-A134-4",
          "prompt": "En student leser bare teksten lydløst. Hva kan ikke hevdes?",
          "correct": "At en faktisk muntlig høytlesningsprøve er gjennomført.",
          "distractors": [
            "At teksten er skrevet.",
            "At en skriftlig rytmevurdering er mulig.",
            "At en videre prøve kan planlegges."
          ],
          "explanation": "Skriftlig og muntlig prøve er forskjellige."
        },
        {
          "id": "fordypning-A134-5",
          "prompt": "Hvilket virkemiddel kan gi rytme uten enderim?",
          "correct": "Gjentatt setningsstruktur med kontrollert variasjon.",
          "distractors": [
            "Bare større skrift.",
            "En tilfeldig sideinndeling.",
            "En liste over alle figurene."
          ],
          "explanation": "Syntaks, lyder og gjentakelser kan skape muntlig rytme."
        },
        {
          "id": "fordypning-A134-6",
          "prompt": "En lytter vet ikke hvem «hun» viser til etter en pause. Hva er et relevant grep?",
          "correct": "Prøv en tydeligere referanse før eller etter pausen.",
          "distractors": [
            "Legg inn en lengre pause uten å endre referansen.",
            "Erstatt alle navn med pronomen.",
            "Fjern alle tegn fra setningen."
          ],
          "explanation": "Orientering må fungere i den muntlige sammenhengen."
        },
        {
          "id": "fordypning-A134-7",
          "prompt": "Hva bør en faktisk høytlesningslogg registrere?",
          "correct": "Hvem som leste, hva som ble prøvd og konkrete steder der framføringen ga ny informasjon.",
          "distractors": [
            "En oppdiktet reaksjon fra et barn.",
            "Bare forfatterens forventede suksess.",
            "At alle fremtidige lesninger blir like."
          ],
          "explanation": "Prøveloggen skal gjengi faktisk arbeid."
        },
        {
          "id": "fordypning-A134-8",
          "prompt": "Gjentakelsene er morsomme, men fører aldri handlingen videre. Hva bør undersøkes?",
          "correct": "Om de har en annen funksjon, eller om variasjon kan gi nye konsekvenser.",
          "distractors": [
            "At hver gjentakelse må være dobbelt så lang.",
            "At humoren alltid er tilstrekkelig.",
            "At alle lydord må fjernes."
          ],
          "explanation": "Gjentakelse bør prøves mot fortellingens helhet."
        }
      ]
    }
  },
  "A135": {
    "id": "A135",
    "method": "Kapittelets konsekvensprøve",
    "exercise": "Skriv et romanutdrag på 400–600 ord fordelt på to kapitler. Lag et kart over seks kapitler med valg, konsekvenser og et motiv som utvikles.",
    "criteria": [
      "Bygg et sammenhengende handlingsforløp gjennom kapitler",
      "Gi hovedpersonen handlekraft innenfor troverdige begrensninger",
      "Bruk kapittelavslutning, motiv og relasjon med funksjon"
    ],
    "source": "spesialist/spesialist-barn-ungdom.md",
    "model": "spesialist/spesialist-barn-ungdom-verksted.md",
    "test": {
      "id": "fordypning-A135",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A135-1",
          "prompt": "Hva er en funksjonell kapittelavslutning?",
          "correct": "En avslutning som gir en meningsfull overgang, forventning eller lokal fullføring.",
          "distractors": [
            "Alltid en fare uten løsning.",
            "Alltid et nytt navn uten forberedelse.",
            "Alltid en oppsummering av hele romanen."
          ],
          "explanation": "Kapitler kan avsluttes på flere virksomme måter."
        },
        {
          "id": "fordypning-A135-2",
          "prompt": "En voksen gir hovedpersonen et redskap, men barnet velger selv hvordan det brukes. Hva kan dette vise?",
          "correct": "Hjelp og barnets egen handlekraft kan eksistere samtidig.",
          "distractors": [
            "At voksne alltid har overtatt handlingen.",
            "At barnet må løse alt uten hjelp.",
            "At redskapet ikke kan få konsekvens."
          ],
          "explanation": "Handlekraft innebærer meningsfulle valg, ikke absolutt uavhengighet."
        },
        {
          "id": "fordypning-A135-3",
          "prompt": "Hva bør et kapittelkart vise?",
          "correct": "Lokale hendelser, valg, konsekvenser og forbindelser til helheten.",
          "distractors": [
            "Bare antall sider per kapittel.",
            "Alle ord som begynner på samme bokstav.",
            "At hvert kapittel har identisk handling."
          ],
          "explanation": "Kartet gjør den større utviklingen synlig."
        },
        {
          "id": "fordypning-A135-4",
          "prompt": "Et kart introduseres først i samme øyeblikk som det løser hele problemet. Hva bør prøves?",
          "correct": "Etabler kartet tidligere og prøv at løsningen følger av karakterens valg.",
          "distractors": [
            "Gi kartet en lengre beskrivelse i siste setning.",
            "Fjern alle tidligere gjenstander.",
            "La en ukjent figur forklare løsningen uten forberedelse."
          ],
          "explanation": "Forberedelse kan gjøre en løsning sammenhengende."
        },
        {
          "id": "fordypning-A135-5",
          "prompt": "En sidehandling om vennskap endrer hovedpersonens valg i neste kapittel. Hva kan den bidra med?",
          "correct": "En relasjonell konsekvens som knytter sidehandlingen til hovedforløpet.",
          "distractors": [
            "Et sikkert brudd med alle romanformer.",
            "Bare unødvendig informasjon.",
            "En regel om at alle vennskap må ende likt."
          ],
          "explanation": "Sidehandlinger kan ha både tematisk og kausal funksjon."
        },
        {
          "id": "fordypning-A135-6",
          "prompt": "Et rolig kapittel etablerer en relasjon som senere blir prøvd. Hva er riktig vurdering?",
          "correct": "Undersøk relasjonens funksjon før kapitlet eventuelt forkortes.",
          "distractors": [
            "Stryk kapitlet fordi det ikke har en jakt.",
            "Behold det bare hvis det har flest sider.",
            "Gjør alle relasjoner til direkte konflikt."
          ],
          "explanation": "Dramatisk funksjon kan bygges uten høy ytre intensitet."
        },
        {
          "id": "fordypning-A135-7",
          "prompt": "Hva kjennetegner et motiv som utvikler seg?",
          "correct": "En tilbakevendende detalj får ny funksjon eller betydning gjennom hendelsene.",
          "distractors": [
            "Detaljen gjentas uten noen forbindelse til handlingen.",
            "Alle figurer forklarer motivets symbolikk.",
            "Motivet byttes tilfeldig ut i hvert kapittel."
          ],
          "explanation": "Motivutvikling knytter sammen ulike deler av fortellingen."
        },
        {
          "id": "fordypning-A135-8",
          "prompt": "Et romanutdrag lar barnet handle på informasjon det aldri har fått. Hva må rettes?",
          "correct": "Etabler informasjonsgrunnlaget eller endre barnets handling.",
          "distractors": [
            "Gjør handlingen mer dramatisk uten forklaring.",
            "Fjern alle tidligere kapitler.",
            "La fortelleren hevde at barn alltid vet dette."
          ],
          "explanation": "Kunnskapskontinuitet må bevares."
        }
      ]
    }
  },
  "A136": {
    "id": "A136",
    "method": "Perspektivets spenningsprøve",
    "exercise": "Skriv to scener på til sammen 400–600 ord med en ungdommelig hovedperson, motstridende lojaliteter og et valg. Prøv en alternativ replikk og et annet perspektiv.",
    "criteria": [
      "Utvikle en sammensatt karakter med egne mål og motstridende hensyn",
      "Bygg relasjoner, dialog og perspektiv uten stereotypier",
      "Unngå moraliserende forklaring som erstatter dramatisk utvikling"
    ],
    "source": "spesialist/spesialist-barn-ungdom.md",
    "model": "spesialist/spesialist-barn-ungdom-verksted.md",
    "test": {
      "id": "fordypning-A136",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A136-1",
          "prompt": "Hva gjør et ungdommelig dilemma sammensatt?",
          "correct": "Karakteren må velge mellom hensyn som begge har en forståelig verdi eller kostnad.",
          "distractors": [
            "Alle valg har samme konsekvens.",
            "En voksen oppgir alltid riktig svar på forhånd.",
            "Hovedpersonen har ingen egne mål."
          ],
          "explanation": "Motstridende hensyn skaper et konkret handlingsproblem."
        },
        {
          "id": "fordypning-A136-2",
          "prompt": "En forfatter legger samme slang i alle ungdomsreplikker. Hva bør prøves?",
          "correct": "Ulike karakterstemmer som følger relasjon, sted og situasjon.",
          "distractors": [
            "Mer av den samme slangen i alle setninger.",
            "Fjern alle replikker fra ungdomsfigurer.",
            "La alle snakke identisk med fortelleren."
          ],
          "explanation": "Språkvariasjon kan bygge person og relasjon."
        },
        {
          "id": "fordypning-A136-3",
          "prompt": "En tett jegforteller mener en venn er sint. Hva kan teksten tydeliggjøre?",
          "correct": "At dette er fortellerens tolkning med et begrenset kunnskapsgrunnlag.",
          "distractors": [
            "At alle fortellerens antakelser er objektive fakta.",
            "At vennen sikkert har en bestemt diagnose.",
            "At perspektivet aldri kan ta feil."
          ],
          "explanation": "Tett perspektiv gir tilgang til en posisjon, ikke allvitende sannhet."
        },
        {
          "id": "fordypning-A136-4",
          "prompt": "En karakter tar et vanskelig valg, og slutten forklarer hva alle lesere bør mene. Hva kan prøves?",
          "correct": "La valgets konsekvenser og relasjoner bære en del av betydningen.",
          "distractors": [
            "Fjern alle konsekvenser og behold budskapet.",
            "Gjør forklaringen enda mer detaljert.",
            "Gjør alle andre karakterer enige med fortelleren."
          ],
          "explanation": "Dramatisk utvikling kan formidle mening uten påtvunget fasit."
        },
        {
          "id": "fordypning-A136-5",
          "prompt": "Hva kan en alternativ synsvinkel undersøke?",
          "correct": "Hvordan den samme situasjonen kan oppleves fra en annen kunnskapsposisjon.",
          "distractors": [
            "Hvilken person som nødvendigvis har rett i alt.",
            "At alle tidligere fakta må endres.",
            "At fortellingen alltid må ha flere fortellere."
          ],
          "explanation": "Perspektivprøver kan avdekke blindsoner uten å kreve bestemt form."
        },
        {
          "id": "fordypning-A136-6",
          "prompt": "En ungdomsroman bruker en følsom erfaring som eneste kjennetegn ved en figur. Hva bør vurderes?",
          "correct": "Gi figuren andre konkrete mål, relasjoner og sider som er relevante for handlingen.",
          "distractors": [
            "Gjør erfaringen mer grafisk uansett funksjon.",
            "La figuren forklare alle andres liv.",
            "Fjern alle relasjoner fra fortellingen."
          ],
          "explanation": "En person bør ikke reduseres til én erfaring."
        },
        {
          "id": "fordypning-A136-7",
          "prompt": "En vennskapsscene endrer seg når hovedpersonen velger å si sannheten. Hva bør fortsettelsen vise?",
          "correct": "Hvordan valget påvirker relasjonen eller karakterens muligheter.",
          "distractors": [
            "At vennskapet automatisk blir bedre i alle tilfeller.",
            "At den samme konflikten forsvinner uten konsekvens.",
            "At alle personer får samme reaksjon."
          ],
          "explanation": "Konsekvensen må utvikles ut fra den konkrete situasjonen."
        },
        {
          "id": "fordypning-A136-8",
          "prompt": "Hva er en holdbar vurdering av ungdomslitteraturens tema?",
          "correct": "Identitet og tilhørighet er mulige temaer, ikke obligatoriske krav til alle verk.",
          "distractors": [
            "Alle ungdomsromaner må handle om identitet på samme måte.",
            "Ungdomsromaner kan aldri være fantastiske fortellinger.",
            "Alle ungdomslesere foretrekker samme konflikt."
          ],
          "explanation": "Sjangeren rommer ulike estetiske og tematiske valg."
        }
      ]
    }
  },
  "A137": {
    "id": "A137",
    "method": "Lesbarhets- og representasjonsprøven",
    "exercise": "Revider minst 200 ord fra et eget manus og to bildeplaner. Dokumenter fem linjevalg, ett større grep, referanse- og bildekontinuitet og en vurdering av representasjon.",
    "criteria": [
      "Bevar sammenheng mellom handling, språk og bildeplan",
      "Prøv representasjon uten å redusere karakterer til merkelapper",
      "Dokumenter konkrete revisjoner og faktisk kontrollnivå"
    ],
    "source": "spesialist/spesialist-barn-ungdom.md",
    "model": "spesialist/spesialist-barn-ungdom-verksted.md",
    "test": {
      "id": "fordypning-A137",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A137-1",
          "prompt": "Et bilde viser at en karakter har forlatt rommet, men neste tekst lar henne svare fra rommet uten overgang. Hva må undersøkes?",
          "correct": "Kontinuiteten mellom tekst, bilde og handlingsforløp.",
          "distractors": [
            "Om bildet kan få flere farger.",
            "Om alle replikker må rime.",
            "Om karakteren har et kort navn."
          ],
          "explanation": "Informasjon på tvers av uttrykksformene må henge sammen."
        },
        {
          "id": "fordypning-A137-2",
          "prompt": "En figur beskrives bare med en gruppemerking. Hva kan styrke framstillingen?",
          "correct": "Gi figuren konkrete mål, handlinger og relasjoner uten å bruke gruppetilhørighet som automatisk forklaring.",
          "distractors": [
            "Tillegg flere merkelapper i stedet for handling.",
            "La figuren representere alle i gruppen.",
            "Fjern alle individuelle trekk."
          ],
          "explanation": "Karakterarbeid gir rom for individuell variasjon."
        },
        {
          "id": "fordypning-A137-3",
          "prompt": "En kompetent leser påpeker en mulig stereotypi. Hva er en god revisjonsprøve?",
          "correct": "Undersøk konkret tekstgrunnlag, relevante kilder og alternative formuleringer eller scener.",
          "distractors": [
            "Anta at én leser godkjenner alle mulige framstillinger.",
            "Avvis innspillet fordi teksten er fiksjon.",
            "Erstatt alle karakterer med abstrakte typer."
          ],
          "explanation": "Tilbakemelding gir materiale for begrunnet revisjon, ikke universell fasit."
        },
        {
          "id": "fordypning-A137-4",
          "prompt": "Et manus er skrevet, men ikke lest av barn. Hva skal egenvurderingen si?",
          "correct": "At målgruppehypotesen er prøvd gjennom egenanalyse, ikke faktisk barnelesning.",
          "distractors": [
            "At alle barn har godkjent manuset.",
            "At en forestilt reaksjon er dokumentert respons.",
            "At barnelesning alltid er påkrevd for enhver øvelse."
          ],
          "explanation": "Faktisk kontroll og planlagt prøve skal holdes adskilt."
        },
        {
          "id": "fordypning-A137-5",
          "prompt": "En student vil prøve teksten med en gruppe barn. Hva er et grunnleggende hensyn?",
          "correct": "Et frivillig, alderspassende og forsvarlig opplegg uten unødvendig innsamling av personopplysninger.",
          "distractors": [
            "Samle mest mulig privat informasjon for å tolke reaksjonene.",
            "Kreve at alle gir samme tilbakemelding.",
            "Publisere navn og reaksjoner uten avklaring."
          ],
          "explanation": "Prøveopplegget må ta hensyn til deltakerne."
        },
        {
          "id": "fordypning-A137-6",
          "prompt": "Hva bør en linjerevisjon dokumentere?",
          "correct": "Førtekst, ettertekst og konkret endring i språk- eller fortellingsfunksjon.",
          "distractors": [
            "Bare at forfatteren likte ny versjon bedre.",
            "En fiktiv anmeldelse fra en elev.",
            "Antall tegn uten tekstsammenligning."
          ],
          "explanation": "Sporbar revisjon krever sammenlignbart materiale."
        },
        {
          "id": "fordypning-A137-7",
          "prompt": "En tekst er lett å avkode, men leseren kan ikke forstå hvorfor figuren går. Hva bør prioriteres?",
          "correct": "Handlingsgrunnlag og årsaksforbindelse før ytterligere ordforenkling.",
          "distractors": [
            "Fjern flere korte ord.",
            "Gjør alle kapitler like lange.",
            "Legg inn en tilfeldig illustrasjon uten funksjon."
          ],
          "explanation": "Lesbarhet omfatter forståelse av fortellingens sammenheng."
        },
        {
          "id": "fordypning-A137-8",
          "prompt": "En bildeplan har ikke ferdige illustrasjoner. Hva bør leveransen kalles?",
          "correct": "Bildeplan eller skissegrunnlag, med tydelig avgrensning av utført arbeid.",
          "distractors": [
            "En ferdig illustrert bok.",
            "Et faktisk trykkeksemplar.",
            "En ekstern illustratørgodkjenning."
          ],
          "explanation": "Presis status skiller plan og ferdig kunstnerisk realisering."
        }
      ]
    }
  },
  "A138": {
    "id": "A138",
    "method": "Forfattermappens målgruppeprøve",
    "exercise": "Lever enten et bildebokmanus med 10–12 oppslag og 250–450 ord fortellingstekst, eller et barne-/ungdomsromanutdrag på 800–1200 ord fordelt på minst to kapitler. Lever tidligere tekst (minst 100 ord), to disposisjoner, målgruppe- og perspektivnotat, bilde-/motivplan, revisjonslogg, egenvurdering og seks fagspørsmål.",
    "criteria": [
      "Skap en sammenhengende original fortelling for en begrunnet lesesituasjon",
      "Begrunn perspektiv, komposisjon og bilde- eller motivfunksjon",
      "Dokumenter reell revisjon og avgrens faktisk leser- og fagkontroll"
    ],
    "source": "spesialist/spesialist-barn-ungdom.md",
    "model": "spesialist/spesialist-barn-ungdom-verksted.md",
    "capstone": true,
    "fullModel": "spesialist/sluttarbeid-a138.md",
    "deliverables": [
      {
        "id": "manus",
        "label": "Originalt bildebokmanus eller romanutdrag",
        "hint": "10–12 oppslag, 250–450 tekstord; eller 800–1200 ord i minst to kapitler"
      },
      {
        "id": "tidligere",
        "label": "Tidligere tekstversjon",
        "hint": "Minst 100 ord fra samme arbeid"
      },
      {
        "id": "disposisjon",
        "label": "To disposisjoner",
        "hint": "Roman: også minst seks planlagte kapitler"
      },
      {
        "id": "maalgruppe",
        "label": "Målgruppe- og perspektivnotat",
        "hint": "Begrunn lesesituasjon og kunnskapsposisjon"
      },
      {
        "id": "bilde",
        "label": "Bilde- eller motivplan",
        "hint": "Bildebok: alle oppslag; roman: motivutvikling"
      },
      {
        "id": "revisjon",
        "label": "Revisjonslogg",
        "hint": "Minst ett større grep og fem linjevalg"
      },
      {
        "id": "vurdering",
        "label": "Egenvurdering",
        "hint": "Lesbarhet, representasjon og faktisk utført kontroll"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Fire alternativer og begrunnet fasit"
      }
    ],
    "test": {
      "id": "fordypning-A138",
      "version": 1,
      "attemptSize": 10,
      "questions": [
        {
          "id": "fordypning-A138-1",
          "prompt": "Et bildebokmanus har 11 oppslag og 190 ord fortellingstekst. Hva gjenstår?",
          "correct": "Oppfylle minstekravet på 250 ord gjennom relevant tekstutvikling.",
          "distractors": [
            "Telle alle bildebeskrivelser som fortellingstekst.",
            "Erstatte teksten med en lang tittel.",
            "Redusere antall oppslag til fem."
          ],
          "explanation": "Ordkravet gjelder fortellingsteksten alene."
        },
        {
          "id": "fordypning-A138-2",
          "prompt": "Hva kreves i romanvarianten?",
          "correct": "800–1200 ord i minst to kapitler og en plan for minst seks kapitler.",
          "distractors": [
            "En ferdig roman på nøyaktig 100 sider.",
            "Ti bildebokoppslag uansett sjanger.",
            "Bare et sammendrag av seks kapitler."
          ],
          "explanation": "Romanutdrag og kapittelplan har forskjellige funksjoner."
        },
        {
          "id": "fordypning-A138-3",
          "prompt": "En student leverer bildebeskrivelser for alle oppslag, men ingen ferdige bilder. Hva er riktig status?",
          "correct": "Bildebokmanus med bildeplan; ferdig illustrasjon er ikke påstått.",
          "distractors": [
            "Ferdig illustrert bok.",
            "En publisert bokutgave.",
            "En gjennomført trykkprøve."
          ],
          "explanation": "Sluttarbeidet kan oppfylle manuskrav uten ferdige illustrasjoner."
        },
        {
          "id": "fordypning-A138-4",
          "prompt": "Hva skal målgruppenotatet begrunne?",
          "correct": "En tenkt lesesituasjon og hvordan språklige og narrative valg støtter den.",
          "distractors": [
            "At alle barn på samme alder reagerer identisk.",
            "At alder alene avgjør litterær kvalitet.",
            "At alle ungdomsromaner må ha samme tema."
          ],
          "explanation": "Målgruppevalget er en begrunnet arbeidshypotese."
        },
        {
          "id": "fordypning-A138-5",
          "prompt": "Et tidligere utdrag er fra en annen fortelling. Hva må endres?",
          "correct": "Lever en tidligere versjon fra samme sluttarbeid.",
          "distractors": [
            "Bruk samme tittel på begge fortellinger.",
            "Erstatt revisjonen med en ny oppgave.",
            "Oppgi et antatt reaksjonstall."
          ],
          "explanation": "Revisjonen må være sporbar til det aktuelle manuset."
        },
        {
          "id": "fordypning-A138-6",
          "prompt": "Hva kan bilde-/motivplanen for et romanutdrag inneholde?",
          "correct": "Hvordan en tilbakevendende gjenstand eller situasjon endrer funksjon gjennom kapitlene.",
          "distractors": [
            "En obligatorisk ferdig illustrasjon for hver setning.",
            "Bare en tilfeldig liste med farger.",
            "En liste over alle ord i teksten."
          ],
          "explanation": "Romanvarianten kan bruke motivkart i stedet for illustrasjonsplan."
        },
        {
          "id": "fordypning-A138-7",
          "prompt": "Hva bør en dokumentert sidevendingsprøve sammenligne?",
          "correct": "Hvordan alternativ plassering av informasjon påvirker forventning og orientering.",
          "distractors": [
            "Bare papirets pris uten å se teksten.",
            "Hvilken versjon alle lesere vil foretrekke sikkert.",
            "Om alle oppslag får identisk ordantall."
          ],
          "explanation": "Komposisjonsprøven undersøker konkrete funksjoner."
        },
        {
          "id": "fordypning-A138-8",
          "prompt": "Ingen barn har lest manuset. Hva er riktig etter kursets krav?",
          "correct": "Egenanalyse kan brukes, men ingen faktisk barneleserrespons skal hevdes.",
          "distractors": [
            "Kurset kan aldri fullføres.",
            "En oppdiktet barnereaksjon må skrives inn.",
            "En voksen leser teller automatisk som barn."
          ],
          "explanation": "Faktisk barnelesning er ikke en obligatorisk leveranse."
        },
        {
          "id": "fordypning-A138-9",
          "prompt": "En student består sluttprøven, men mangler motiv- eller bildeplanen. Hva gjenstår?",
          "correct": "Den obligatoriske praktiske leveransen før bevis.",
          "distractors": [
            "Ingen ting fordi testen er bestått.",
            "Alle tidligere kapitler må slettes.",
            "En ny boktittel erstatter planen."
          ],
          "explanation": "Praktiske krav og flervalgsprøve er separate."
        },
        {
          "id": "fordypning-A138-10",
          "prompt": "Et egnet fagspørsmål om eget bildebokmanus spør om hva?",
          "correct": "Hvilket oppslag etablerer informasjonen som får ny betydning ved en sidevending?",
          "distractors": [
            "Hvilken bok alle barn må like best?",
            "Hvilket bilde alle foreldre vil kjøpe?",
            "Hva alle lesere nødvendigvis føler?"
          ],
          "explanation": "Spørsmålet prøver en konkret kompositorisk funksjon."
        },
        {
          "id": "fordypning-A138-11",
          "prompt": "En student reviderer avslutningen etter egenbekreftelsen. Hva skal gjøres?",
          "correct": "Oppdater relevante planer og egenvurdering og bekreft den aktuelle teksten.",
          "distractors": [
            "Behold alle bekreftelser uansett endring.",
            "Slett alle tidligere prøver.",
            "Registrer en ekstern godkjenning."
          ],
          "explanation": "Dokumentasjonen skal gjelde gjeldende versjon."
        },
        {
          "id": "fordypning-A138-12",
          "prompt": "Hva dokumenterer det interne beviset?",
          "correct": "Registrert egenarbeid, oppfylte interne krav og beståtte prøver.",
          "distractors": [
            "At et forlag har antatt boka.",
            "At barn har testet teksten dersom det ikke er gjort.",
            "Offentlig akkreditering eller en ferdig bokutgivelse."
          ],
          "explanation": "Beviset avgrenses til akademiets interne læringsløp."
        }
      ]
    }
  },
  "A139": {
    "id": "A139",
    "method": "Handlingens romprøve",
    "exercise": "Skriv en scene på 250–400 ord der en rekvisitt, avstand og en fysisk handling endrer forholdet mellom to personer. Prøv to romlige disposisjoner.",
    "criteria": [
      "Gjør handling spillbar i et konkret teaterrom",
      "Bruk plassering og rekvisitt dramaturgisk",
      "Skill dramatisk tekst fra en bestemt regiløsning"
    ],
    "source": "spesialist/spesialist-dramatikk.md",
    "model": "spesialist/spesialist-dramatikk-verksted.md",
    "test": {
      "id": "fordypning-A139",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A139-1",
          "prompt": "To personer griper samme stol. Hva gjør rekvisitten dramatisk virksom?",
          "correct": "Den blir del av en konflikt om hvem som kan bruke plassen.",
          "distractors": [
            "Den har en bestemt farge uavhengig av handling.",
            "Den beskrives i en lang fotnote.",
            "Den står alltid midt på scenen."
          ],
          "explanation": "Rekvisittens funksjon oppstår gjennom bruk og konflikt."
        },
        {
          "id": "fordypning-A139-2",
          "prompt": "Hva skiller en spillbar handling fra en ren indre forklaring?",
          "correct": "Den gir utøverne noe konkret å gjøre eller formidle på scenen.",
          "distractors": [
            "Den må alltid være uten ord.",
            "Den krever alltid realistisk scenografi.",
            "Den kan aldri uttrykke følelse."
          ],
          "explanation": "Spillbarhet omfatter kropp, stemme og situasjon."
        },
        {
          "id": "fordypning-A139-3",
          "prompt": "En skuespiller vender ryggen til den andre under en replikk. Hva kan dette undersøke?",
          "correct": "Hvordan plassering og avstand påvirker replikkens relasjonelle funksjon.",
          "distractors": [
            "Om replikkens grammatikk automatisk blir feil.",
            "Om alle publikummere tolker likt.",
            "Om scenen må flyttes utendørs."
          ],
          "explanation": "Romlig handling kan endre betydningen av ord."
        },
        {
          "id": "fordypning-A139-4",
          "prompt": "Hva bør en nødvendig sceneanvisning angi?",
          "correct": "En hendelse eller betingelse som fortellingen avhenger av.",
          "distractors": [
            "Samtlige bevegelser uansett funksjon.",
            "En garanti for publikums reaksjon.",
            "Alle utøvernes private følelser."
          ],
          "explanation": "Anvisningen kan presisere det nødvendige og åpne for regi."
        },
        {
          "id": "fordypning-A139-5",
          "prompt": "Hva er en nyttig romlig motprøve?",
          "correct": "Prøv samme handling med endret avstand og plassering, og sammenlign relasjonen.",
          "distractors": [
            "Endre alle replikker samtidig uten sammenligning.",
            "Fjern all handling og behold møbler.",
            "Avgjør at ett rom alltid passer alle stykker."
          ],
          "explanation": "En avgrenset endring gjør virkningen lettere å undersøke."
        },
        {
          "id": "fordypning-A139-6",
          "prompt": "Et manus krever at publikum ser en liten lapp. Hva må vurderes?",
          "correct": "Om informasjonen faktisk kan oppfattes fra det valgte publikumsrommet.",
          "distractors": [
            "Bare om lappen er realistisk stor.",
            "At alle tilskuere kan lese enhver skriftstørrelse.",
            "At en fotnote løser det sceniske problemet."
          ],
          "explanation": "Publikums orientering er et konkret scenisk vilkår."
        },
        {
          "id": "fordypning-A139-7",
          "prompt": "Hva er status for en tegnet scenografi uten prøve?",
          "correct": "Et romlig forslag, ikke dokumentert realisering.",
          "distractors": [
            "En gjennomført forestilling.",
            "En verifisert sikkerhetsgodkjenning.",
            "En ferdig regiproduksjon."
          ],
          "explanation": "Plan og faktisk prøve er forskjellige stadier."
        },
        {
          "id": "fordypning-A139-8",
          "prompt": "Hva bør en prøve med fysisk berøring ta hensyn til?",
          "correct": "Avtalte grenser, samtykke og trygg gjennomføring.",
          "distractors": [
            "At manus alltid overstyrer utøverens grenser.",
            "At improvisasjon ikke trenger avklaringer.",
            "At skriftlig plan erstatter all praktisk kontroll."
          ],
          "explanation": "Faktisk scenearbeid krever forsvarlige rammer."
        }
      ]
    }
  },
  "A140": {
    "id": "A140",
    "method": "Replikkens motstands-prøve",
    "exercise": "Skriv en dialogscene på 300–450 ord med to ulike mål, minst ett strategisk skifte og en taus handling. Revider fire replikker.",
    "criteria": [
      "Gi hver replikk en situert handlingsfunksjon",
      "Utvikle konflikt gjennom strategisk motstand og statusendring",
      "Bevar ulike stemmer uten overforklarende dialog"
    ],
    "source": "spesialist/spesialist-dramatikk.md",
    "model": "spesialist/spesialist-dramatikk-verksted.md",
    "test": {
      "id": "fordypning-A140",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A140-1",
          "prompt": "En person spør om klokka for å få den andre til å avslutte et møte. Hva er replikkens mulige funksjon?",
          "correct": "Å presse fram avslutning gjennom et tilsynelatende enkelt spørsmål.",
          "distractors": [
            "Å fastslå alle personens skjulte motiver.",
            "Å gi nøyaktig tid uten annen betydning i alle sammenhenger.",
            "Å erstatte enhver konflikt med scenografi."
          ],
          "explanation": "Replikkens handling avhenger av situasjonen."
        },
        {
          "id": "fordypning-A140-2",
          "prompt": "Hva menes med status i denne arbeidsmetoden?",
          "correct": "En skiftende posisjon i situasjonens makt- og relasjonsforhold.",
          "distractors": [
            "En uforanderlig rang som person.",
            "Skuespillerens lønn.",
            "Antall replikker i hele stykket."
          ],
          "explanation": "Status kan skifte gjennom handling."
        },
        {
          "id": "fordypning-A140-3",
          "prompt": "En karakter får avslag og forsøker deretter å inngå en avtale. Hva skjer?",
          "correct": "Strategien endres som følge av motstand.",
          "distractors": [
            "Konflikten blir nødvendigvis borte.",
            "Karakterens mål må være helt nytt.",
            "Dialogen kan ikke lenger være dramatisk."
          ],
          "explanation": "Nytt handlingsmiddel kan tjene samme mål."
        },
        {
          "id": "fordypning-A140-4",
          "prompt": "Hva kan taushet etter et spørsmål gjøre?",
          "correct": "Avvise, utsette eller forskyve svaret avhengig av konteksten.",
          "distractors": [
            "Ha én sikker betydning i alle stykker.",
            "Alltid bety skyld.",
            "Oppheve alle tidligere replikker."
          ],
          "explanation": "Taushet er et scenisk virkemiddel med situert betydning."
        },
        {
          "id": "fordypning-A140-5",
          "prompt": "To personer forteller hverandre noe begge vet. Hva bør prøves?",
          "correct": "Gi opplysningen en aktuell handlingsfunksjon eller formidle den på annen måte.",
          "distractors": [
            "Fjern alltid alle bakgrunnsopplysninger.",
            "Gjør alle replikker dobbelt så lange.",
            "La begge gjenta samme forklaring ordrett."
          ],
          "explanation": "Eksposisjon bør tjene scenens handling."
        },
        {
          "id": "fordypning-A140-6",
          "prompt": "Hva er en god replikkmotprøve?",
          "correct": "Prøv en direkte og en indirekte formulering med samme mål, og sammenlign konsekvensene.",
          "distractors": [
            "Endre karakterenes mål, rom og alle replikker samtidig.",
            "Tell bare antall vokaler.",
            "Anta at indirekte tale alltid er bedre."
          ],
          "explanation": "Sammenlign virkemåter i en avgrenset situasjon."
        },
        {
          "id": "fordypning-A140-7",
          "prompt": "Begge personer vil beholde rommet, men på ulike vilkår. Hva kan dette gi?",
          "correct": "Konflikt mellom strategier selv om det overordnede målet er felles.",
          "distractors": [
            "Ingen mulig konflikt fordi målet ligner.",
            "Et krav om en tredje antagonist.",
            "En automatisk lykkelig slutt."
          ],
          "explanation": "Ulike interesser kan ligge innenfor felles mål."
        },
        {
          "id": "fordypning-A140-8",
          "prompt": "Hva kan en bordlesning dokumentere?",
          "correct": "Konkrete observasjoner av replikk, tempo og forståelse under lesningen.",
          "distractors": [
            "Den ferdige forestillingens publikumsrespons.",
            "At alle regiløsninger er prøvd.",
            "At stykket er antatt av et teater."
          ],
          "explanation": "Bordlesning prøver et avgrenset arbeidsstadium."
        }
      ]
    }
  },
  "A141": {
    "id": "A141",
    "method": "Adressatens perspektivprøve",
    "exercise": "Skriv en monolog på 250–400 ord med tydelig adressat, et skifte i strategi og en konkret scenisk handling. Lag en variant med endret adressat.",
    "criteria": [
      "Etabler hvem talen er rettet mot og hvorfor",
      "Utvikle tankebevegelse og scenisk konsekvens",
      "Skille karakterens utsagn fra etablerte fakta"
    ],
    "source": "spesialist/spesialist-dramatikk.md",
    "model": "spesialist/spesialist-dramatikk-verksted.md",
    "test": {
      "id": "fordypning-A141",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A141-1",
          "prompt": "Hva kan endret adressat gjøre med en monolog?",
          "correct": "Endre ordvalg, fortrolighet, strategi og hvilke opplysninger som sies.",
          "distractors": [
            "Bare endre manusets skrifttype.",
            "Garantere identisk mening.",
            "Gjøre talen til et faktisk intervju."
          ],
          "explanation": "Adressaten påvirker talens situasjon."
        },
        {
          "id": "fordypning-A141-2",
          "prompt": "Hva betegner soliloquium i dette kurset?",
          "correct": "En scenisk framstilling av tanker uten ordinær samtalepartner.",
          "distractors": [
            "Enhver dialog med fire personer.",
            "En scene uten tale.",
            "En ferdig scenografi."
          ],
          "explanation": "Begrepet beskriver en form for scenisk tale."
        },
        {
          "id": "fordypning-A141-3",
          "prompt": "Hvordan kan en monolog få dramatisk bevegelse?",
          "correct": "La karakterens strategi eller forståelse endres under talen.",
          "distractors": [
            "La alle avsnitt gjenta samme påstand uten endring.",
            "Fjern alle konkrete handlinger.",
            "Bruk bare opplysninger om fortiden."
          ],
          "explanation": "Tankebevegelse kan være handling."
        },
        {
          "id": "fordypning-A141-4",
          "prompt": "En karakter sier at hun aldri lyver, mens hun skjuler et brev. Hva kan oppstå?",
          "correct": "En spenning mellom selvframstilling og synlig handling.",
          "distractors": [
            "Sikkert bevis for at hun aldri har løyet.",
            "Et krav om å fjerne brevet.",
            "En regel om at alle monologer er falske."
          ],
          "explanation": "Ord og handling kan utfordre hverandre."
        },
        {
          "id": "fordypning-A141-5",
          "prompt": "Hva er en funksjonell fysisk handling under en monolog?",
          "correct": "En handling som endrer situasjonen eller talens retning.",
          "distractors": [
            "Tilfeldig bevegelse uten forbindelse til teksten.",
            "En obligatorisk dans i alle monologer.",
            "En scenebeskrivelse som ingen kan oppfatte."
          ],
          "explanation": "Fysisk handling kan organisere talens utvikling."
        },
        {
          "id": "fordypning-A141-6",
          "prompt": "En monolog henvender seg til salen. Hva kan det bety?",
          "correct": "Forholdet mellom scene og publikum blir en del av formen.",
          "distractors": [
            "Alle tilskuere må svare høyt.",
            "Alle tilskuere er enige med figuren.",
            "Stykket mister nødvendigvis fiksjonskarakteren."
          ],
          "explanation": "Direkte adresse kan ha ulike dramaturgiske funksjoner."
        },
        {
          "id": "fordypning-A141-7",
          "prompt": "Hva bør en monolog med mye bakgrunnsstoff undersøke?",
          "correct": "Hvorfor karakteren forteller dette akkurat nå og til denne adressaten.",
          "distractors": [
            "Hvor mange ekstra årstall som kan legges inn.",
            "Om alt kan sies uten nåsituasjon.",
            "At bakgrunn alltid er irrelevant."
          ],
          "explanation": "Talens nåværende funksjon gir stoffet retning."
        },
        {
          "id": "fordypning-A141-8",
          "prompt": "En karakter endrer fortelling etter å ha sett en gjenstand. Hva kan det være?",
          "correct": "Et tankeskifte motivert av en konkret scenisk hendelse.",
          "distractors": [
            "En automatisk kontinuitetsfeil.",
            "Et krav om ny akt.",
            "Et bevis for at gjenstanden har én universell symbolbetydning."
          ],
          "explanation": "Gjenstanden kan utløse ny forståelse."
        }
      ]
    }
  },
  "A142": {
    "id": "A142",
    "method": "Enakterens komposisjonsprøve",
    "exercise": "Lag en plan for en enakter med fire til seks spillsekvenser. Skriv to alternative overganger og én alternativ slutt.",
    "criteria": [
      "Bygg scenisk utvikling gjennom endrede vilkår og valg",
      "Prøv tid, rom og publikumsinformasjon i helheten",
      "Bruk sjanger som mulighet, ikke mekanisk oppskrift"
    ],
    "source": "spesialist/spesialist-dramatikk.md",
    "model": "spesialist/spesialist-dramatikk-verksted.md",
    "test": {
      "id": "fordypning-A142",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A142-1",
          "prompt": "Hva er en enakter i kursets arbeidsramme?",
          "correct": "Et sammenhengende dramatisk arbeid uten planlagt aktpause.",
          "distractors": [
            "Et stykke med nøyaktig én replikk.",
            "Et stykke som bare har én rolle.",
            "Et manus som alltid varer én time."
          ],
          "explanation": "En enakter kan romme flere sekvenser eller scener."
        },
        {
          "id": "fordypning-A142-2",
          "prompt": "Hva kan utgjøre en dramatisk vending?",
          "correct": "En ny opplysning som endrer personenes mulige valg.",
          "distractors": [
            "Bare et nytt kostyme uten funksjon.",
            "Bare et scenenummer.",
            "At alle ord blir lengre."
          ],
          "explanation": "Vendingen endrer situasjonens vilkår."
        },
        {
          "id": "fordypning-A142-3",
          "prompt": "Hva kan en gjentakelse med avvik gjøre i en komisk sekvens?",
          "correct": "Bryte en etablert forventning.",
          "distractors": [
            "Garantere at alle i salen ler.",
            "Oppheve karakterenes mål.",
            "Kreve at alle scener blir komiske."
          ],
          "explanation": "Mønster og avvik kan skape komisk virkning."
        },
        {
          "id": "fordypning-A142-4",
          "prompt": "Hva er en mulig funksjon for fragmentarisk form?",
          "correct": "Undersøke brudd i kommunikasjon eller tid gjennom komposisjonen.",
          "distractors": [
            "Bevise at ingen sammenheng er nødvendig.",
            "Fjerne all mulighet for fortolkning.",
            "Erstatte alle praktiske scenevalg."
          ],
          "explanation": "Brudd kan være et organisert virkemiddel."
        },
        {
          "id": "fordypning-A142-5",
          "prompt": "En opplysning gis til publikum før karakteren oppdager den. Hva oppstår?",
          "correct": "Et informasjonsforsprang som kan påvirke forventning og tolkning.",
          "distractors": [
            "En feil i enhver dramatisk tekst.",
            "Et krav om filmklipp.",
            "En garanti for samme reaksjon hos alle."
          ],
          "explanation": "Fordeling av kunnskap er dramaturgisk."
        },
        {
          "id": "fordypning-A142-6",
          "prompt": "Hva bør to alternative slutter sammenlignes etter?",
          "correct": "Hvordan de viderefører eller endrer den etablerte konflikten og motivene.",
          "distractors": [
            "Bare antall replikker.",
            "Hvilken som alle kritikere vil foretrekke.",
            "Hvilken som krever flest møbler."
          ],
          "explanation": "Sluttens funksjon vurderes i helheten."
        },
        {
          "id": "fordypning-A142-7",
          "prompt": "Hva kan lys eller lyd bidra med i en overgang?",
          "correct": "Markere endret tid, rom, stemning eller fokus når det er lesbart.",
          "distractors": [
            "Erstatte all sammenheng automatisk.",
            "Gjøre alle stykker til musikaler.",
            "Fastslå figurens indre tanker sikkert."
          ],
          "explanation": "Overgangsvirkemidler kan organisere publikums orientering."
        },
        {
          "id": "fordypning-A142-8",
          "prompt": "Hva er en holdbar bruk av sjangerbegreper?",
          "correct": "Bruke dem som arbeidsredskaper for forventning og form, ikke ufravikelige regler.",
          "distractors": [
            "Kreve at alle stykker følger identisk aktstruktur.",
            "Forby blanding av komiske og alvorlige trekk.",
            "Avgjøre kvalitet ut fra etiketten alene."
          ],
          "explanation": "Sjanger åpner muligheter uten å fastsette kvalitet."
        }
      ]
    }
  },
  "A143": {
    "id": "A143",
    "method": "Ensemblets handlingskart",
    "exercise": "Skriv en scene på 300–450 ord med tre roller, individuelle mål og minst to statusforskyvninger. Lag et handlingskart og en prøvevariant.",
    "criteria": [
      "Gi alle roller relevante handlinger og individuelle mål",
      "Styr oppmerksomhet, rytme og relasjonsendring i ensemblet",
      "Prøv dramaturgiske og romlige alternativer med tydelig begrunnelse"
    ],
    "source": "spesialist/spesialist-dramatikk.md",
    "model": "spesialist/spesialist-dramatikk-verksted.md",
    "test": {
      "id": "fordypning-A143",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A143-1",
          "prompt": "Tre roller har svært ulikt antall replikker. Hva avgjør om scenen kan fungere?",
          "correct": "Om rollene har lesbar dramatisk funksjon og relevant handlingsrom.",
          "distractors": [
            "At alle må ha nøyaktig like mange ord.",
            "At den tause rollen må fjernes.",
            "At alle må ha samme mål."
          ],
          "explanation": "Ensemblefunksjon er ikke bare replikkmengde."
        },
        {
          "id": "fordypning-A143-2",
          "prompt": "En taus person holder en nødvendig nøkkel. Hva kan rollen gjøre?",
          "correct": "Påvirke situasjonen gjennom handling eller tilbakeholdelse.",
          "distractors": [
            "Ikke ha noen dramaturgisk betydning.",
            "Automatisk bli stykkets antagonist.",
            "Kreve at alle andre slutter å snakke."
          ],
          "explanation": "Fysisk handling kan endre maktforhold."
        },
        {
          "id": "fordypning-A143-3",
          "prompt": "Hva bør et handlingskart for tre roller angi?",
          "correct": "Mål, kunnskap, virkemidler og endringer for hver rolle.",
          "distractors": [
            "Bare rollelisten alfabetisk.",
            "Hvilken skuespiller er best uten prøve.",
            "Alle mulige publikumsreaksjoner."
          ],
          "explanation": "Kartet hjelper med å prøve ensemblets utvikling."
        },
        {
          "id": "fordypning-A143-4",
          "prompt": "To personer danner en allianse, men en tredje får ny informasjon. Hva kan skje?",
          "correct": "Alliansen og statusforholdet kan endres.",
          "distractors": [
            "Alle må automatisk ha samme mening.",
            "Scenen kan ikke fortsette.",
            "En ny akt er alltid påkrevd."
          ],
          "explanation": "Kunnskapsendring kan forskyve relasjoner."
        },
        {
          "id": "fordypning-A143-5",
          "prompt": "Hva er en relevant romlig ensembleprøve?",
          "correct": "Sammenlign hvem som får oppmerksomhet når plassering og bevegelse endres.",
          "distractors": [
            "Flytt alle møbler uten å vurdere handlingen.",
            "Anta at midtplassen alltid er viktigst.",
            "Gjør all scenehandling lik i alle varianter."
          ],
          "explanation": "Oppmerksomhet kan styres gjennom romlig komposisjon."
        },
        {
          "id": "fordypning-A143-6",
          "prompt": "En improvisasjon gir en ny replikk fra en medvirkende. Hva bør avklares?",
          "correct": "Bidragets bruk og kreditering før eventuell publisering.",
          "distractors": [
            "At forfatteren alltid eier alt uten avtale.",
            "At medvirkende aldri kan krediteres.",
            "At improvisasjonen må skjules fra revisjonsloggen."
          ],
          "explanation": "Skapende bidrag krever redelig håndtering."
        },
        {
          "id": "fordypning-A143-7",
          "prompt": "Hva gjør dramaturgisk tilbakemelding konkret?",
          "correct": "Den peker på en bestemt scene eller forbindelse og prøver en alternativ løsning.",
          "distractors": [
            "Den sier bare at stykket er dårlig.",
            "Den gir alle personer samme private motiv.",
            "Den fastsetter en universell rangering av sjangre."
          ],
          "explanation": "Tilbakemelding kan knyttes til observerbar tekstfunksjon."
        },
        {
          "id": "fordypning-A143-8",
          "prompt": "En ensembleprøve er bare beskrevet som en plan. Hva kan dokumenteres?",
          "correct": "En planlagt prøve, ikke faktisk utøverrespons.",
          "distractors": [
            "En gjennomført improvisasjon.",
            "Et opptak av en forestilling.",
            "En dokumentert publikumsreaksjon."
          ],
          "explanation": "Arbeidsstadiene må holdes fra hverandre."
        }
      ]
    }
  },
  "A144": {
    "id": "A144",
    "method": "Manusets spillbarhetsprøve",
    "exercise": "Revider minst 250 ord fra eget dramatisk manus. Dokumenter ett strukturelt grep, fem lokale endringer, rom- og rekvisittkontinuitet og en bordlesningsplan.",
    "criteria": [
      "Prioriter dramatisk helhet, konflikt og spillbarhet før språkvask",
      "Dokumenter førtekst, ettertekst og begrunnet scenisk funksjon",
      "Skill manusvurdering, praktisk prøve og ferdig oppsetning"
    ],
    "source": "spesialist/spesialist-dramatikk.md",
    "model": "spesialist/spesialist-dramatikk-verksted.md",
    "test": {
      "id": "fordypning-A144",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A144-1",
          "prompt": "En rolle har forlatt scenen, men svarer uten ny entré eller lydanvisning. Hva må kontrolleres?",
          "correct": "Om romlig kontinuitet og talens plassering er lesbar.",
          "distractors": [
            "Bare om replikken rimer.",
            "Om alle roller trenger flere replikker.",
            "Om scenografien har riktig farge."
          ],
          "explanation": "Entré, sorti og lydplassering må henge sammen."
        },
        {
          "id": "fordypning-A144-2",
          "prompt": "Hva skiller bordlesning fra sceneprøve?",
          "correct": "Sceneprøven kan i tillegg undersøke kroppslig handling og rom.",
          "distractors": [
            "Bordlesning dokumenterer alltid all scenografi.",
            "De er nødvendigvis identiske aktiviteter.",
            "Sceneprøve krever alltid publikum."
          ],
          "explanation": "De prøver ulike sider ved manuset."
        },
        {
          "id": "fordypning-A144-3",
          "prompt": "En replikk forklarer en handling som publikum nettopp så. Hva bør prøves?",
          "correct": "Om replikken tilfører et mål eller ny informasjon, eller kan strykes.",
          "distractors": [
            "At enhver gjentakelse alltid er feil.",
            "At handlingen må fjernes for å beholde forklaringen.",
            "At alle replikker må fordobles."
          ],
          "explanation": "Repetisjon vurderes etter dramatisk funksjon."
        },
        {
          "id": "fordypning-A144-4",
          "prompt": "Hva bør en revisjonslogg vise?",
          "correct": "Sammenlignbar førtekst, ettertekst og konkret begrunnelse.",
          "distractors": [
            "Bare datoen på siste fil.",
            "At alle endringer er forbedringer uten tekstbelegg.",
            "En oppdiktet teateranmeldelse."
          ],
          "explanation": "Sporbarhet krever konkrete endringer."
        },
        {
          "id": "fordypning-A144-5",
          "prompt": "Et stykke kan bruke én dør i stedet for tre rom. Hva bør vurderes?",
          "correct": "Om endringen bevarer nødvendig orientering og dramatisk funksjon.",
          "distractors": [
            "At det automatisk blir kunstnerisk bedre.",
            "At kostnaden er kjent uten kalkyle.",
            "At alle romlige skiller må fjernes."
          ],
          "explanation": "Produksjonsalternativer må prøves mot handlingen."
        },
        {
          "id": "fordypning-A144-6",
          "prompt": "Et manus har 900 ord og lange pauser. Hva vet vi sikkert om spilletid?",
          "correct": "Ordantallet fastslår ikke nøyaktig varighet uten praktisk tidsprøve.",
          "distractors": [
            "Det varer nøyaktig ni minutter.",
            "Det varer alltid under fem minutter.",
            "Pausene har ingen betydning."
          ],
          "explanation": "Tempo og handling påvirker spilletid."
        },
        {
          "id": "fordypning-A144-7",
          "prompt": "En faktisk bordlesning avdekker at en vending er uklar. Hva er et godt neste grep?",
          "correct": "Prøv en tydeligere forberedelse og sammenlign den med originalen.",
          "distractors": [
            "Slett hele stykket umiddelbart.",
            "Lat som vendingen var forstått av alle.",
            "Legg inn et tilfeldig ekstra rollebytte."
          ],
          "explanation": "Tilbakemelding gir grunnlag for målrettet revisjon."
        },
        {
          "id": "fordypning-A144-8",
          "prompt": "Hva kan et utestet scenografiutkast dokumentere?",
          "correct": "Et foreslått romlig arrangement med identifiserte behov.",
          "distractors": [
            "En ferdig sikkerhetsgodkjenning.",
            "En verifisert budsjettbesparelse.",
            "En gjennomført publikumsprøve."
          ],
          "explanation": "Plan og faktisk produksjonskontroll er forskjellige."
        }
      ]
    }
  },
  "A145": {
    "id": "A145",
    "method": "Dramatikerprøven",
    "exercise": "Lever en original enakter på 800–1200 ord med fire til seks spillsekvenser, minst to roller, tidligere utdrag på minst 150 ord, komposisjonskart, rolle- og undertekstnotat, sceneplan, revisjonslogg, egenvurdering med prøveplan og seks fagspørsmål.",
    "criteria": [
      "Skap et sammenhengende spillbart enaktermanus med relasjonell utvikling",
      "Begrunn dramatisk komposisjon, replikkhandling, rom og publikumsinformasjon",
      "Dokumenter reell revisjon og avgrens praktisk kontrollnivå"
    ],
    "source": "spesialist/spesialist-dramatikk.md",
    "model": "spesialist/spesialist-dramatikk-verksted.md",
    "capstone": true,
    "fullModel": "spesialist/sluttarbeid-a145.md",
    "deliverables": [
      {
        "id": "manus",
        "label": "Original enakter",
        "hint": "800–1200 ord, 4–6 spillsekvenser, minst to roller"
      },
      {
        "id": "tidligere",
        "label": "Tidligere utdrag",
        "hint": "Minst 150 ord fra samme arbeid"
      },
      {
        "id": "komposisjon",
        "label": "Komposisjonskart",
        "hint": "Sekvensutvikling og alternativ slutt eller rekkefølge"
      },
      {
        "id": "roller",
        "label": "Rolle- og undertekstnotat",
        "hint": "Mål, strategier, kunnskap og relasjon"
      },
      {
        "id": "scene",
        "label": "Sceneplan",
        "hint": "Rom, rekvisitter, entré/sorti og enklere alternativ"
      },
      {
        "id": "revisjon",
        "label": "Revisjonslogg",
        "hint": "Ett større grep og minst fem lokale endringer"
      },
      {
        "id": "vurdering",
        "label": "Egenvurdering og prøveplan",
        "hint": "Faktisk utført kontroll og plan for bordlesning eller sceneprøve"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Fire alternativer, fasit og begrunnelse"
      }
    ],
    "test": {
      "id": "fordypning-A145",
      "version": 1,
      "attemptSize": 10,
      "questions": [
        {
          "id": "fordypning-A145-1",
          "prompt": "En student leverer en synopsis på 950 ord. Hva mangler?",
          "correct": "Faktisk enaktermanus med replikker og spillbare sceneanvisninger.",
          "distractors": [
            "Bare en lengre tittel.",
            "En ny plakat.",
            "En ekstra synopsis på 500 ord."
          ],
          "explanation": "Synopsis erstatter ikke skrevet dramatisk tekst."
        },
        {
          "id": "fordypning-A145-2",
          "prompt": "Manuset har 760 ord og 400 ord i vedlegg. Hva er status?",
          "correct": "Selve manuset må oppfylle minstekravet på 800 ord.",
          "distractors": [
            "Vedleggene kan telles som replikker.",
            "Ordkravet bortfaller ved to roller.",
            "Det er nok å legge til en tittel."
          ],
          "explanation": "Omfanget gjelder manusdelen."
        },
        {
          "id": "fordypning-A145-3",
          "prompt": "Hva krever oppgaven av spillsekvensene?",
          "correct": "Fire til seks sekvenser med lokal utvikling, som kan foregå i samme rom.",
          "distractors": [
            "Nøyaktig seks fysiske scenografier.",
            "En aktpause mellom hver sekvens.",
            "Et krav om filmklipp."
          ],
          "explanation": "Spillsekvenser organiserer dramatisk utvikling."
        },
        {
          "id": "fordypning-A145-4",
          "prompt": "Et tidligere utdrag gjelder et annet stykke. Hva må leveres?",
          "correct": "En tidligere versjon fra samme enakter.",
          "distractors": [
            "En rolle med samme navn i begge.",
            "En ekstra prøve uten tekst.",
            "En plan om fremtidig revisjon."
          ],
          "explanation": "Sporbar revisjon krever samme arbeid."
        },
        {
          "id": "fordypning-A145-5",
          "prompt": "Hva bør rolle- og undertekstnotatet registrere?",
          "correct": "Mål, strategier, kunnskapsgrenser og forhold mellom ord og handling.",
          "distractors": [
            "Bare skuespillernes alder.",
            "En sikker psykologisk diagnose av hver rolle.",
            "At alle replikker har én universell mening."
          ],
          "explanation": "Notatet analyserer konkrete sceniske funksjoner."
        },
        {
          "id": "fordypning-A145-6",
          "prompt": "Hva bør en alternativ sceneplan begrunne?",
          "correct": "Hvordan enklere rom eller rekvisitter kan bevare fortellingens nødvendige funksjon.",
          "distractors": [
            "At oppsetningen er budsjettert uten kalkyle.",
            "At alle skuespillere er valgt.",
            "At scenen er sikkerhetsgodkjent uten prøve."
          ],
          "explanation": "Alternativer er forslag, ikke produksjonsgodkjenning."
        },
        {
          "id": "fordypning-A145-7",
          "prompt": "Hva er en relevant kontinuitetskontroll?",
          "correct": "Følge nøkkelrekvisitter, entréer, sortier og personenes kunnskap.",
          "distractors": [
            "Bare telle overskrifter.",
            "Kreve samme replikklengde for alle.",
            "Fjerne alle gjentatte gjenstander."
          ],
          "explanation": "Kontinuitet omfatter fysiske og informasjonsmessige vilkår."
        },
        {
          "id": "fordypning-A145-8",
          "prompt": "En student har bestått sluttprøven, men mangler revisjonsloggen. Hva gjenstår?",
          "correct": "Den obligatoriske praktiske leveransen før bevis.",
          "distractors": [
            "Ingenting; testen erstatter manuset.",
            "Alle tidligere kurs må slettes.",
            "En ekstra tittel er nok."
          ],
          "explanation": "Praktiske leveranser og prøve er separate krav."
        },
        {
          "id": "fordypning-A145-9",
          "prompt": "Hvilket eget fagspørsmål passer til enakteren?",
          "correct": "Hvilken tidligere handling forbereder statusendringen i siste sekvens?",
          "distractors": [
            "Hvilket stykke vil alle mennesker foretrekke?",
            "Hvilken rolle må alle tilskuere like best?",
            "Hvilken oppsetning vil sikkert vinne en pris?"
          ],
          "explanation": "Prøven undersøker konkrete dramaturgiske forbindelser."
        },
        {
          "id": "fordypning-A145-10",
          "prompt": "Manuset endres etter egenbekreftelse. Hva kreves?",
          "correct": "Oppdater dokumentasjonen og bekreft den aktuelle versjonen på nytt.",
          "distractors": [
            "Behold alltid gammel bekreftelse.",
            "Slett alle tidligere prøver.",
            "Registrer en ekstern jurygodkjenning."
          ],
          "explanation": "Egenvurderingen skal gjelde gjeldende tekst."
        },
        {
          "id": "fordypning-A145-11",
          "prompt": "En bordlesning er planlagt, men ikke utført. Hva er korrekt status?",
          "correct": "Skriftlig manus og prøveplan foreligger, ikke gjennomført bordlesning.",
          "distractors": [
            "Oppsetningen er ferdig.",
            "Publikumsreaksjon er verifisert.",
            "Skuespillerne har godkjent stykket."
          ],
          "explanation": "Planlagt og utført arbeid er forskjellige."
        },
        {
          "id": "fordypning-A145-12",
          "prompt": "Hva dokumenterer akademiets interne dramatikerbevis?",
          "correct": "Registrert egenarbeid, interne kriterier og beståtte prøver.",
          "distractors": [
            "At et teater har antatt stykket.",
            "Offentlig akkreditering som dramatiker.",
            "At en ekstern jury har vurdert en oppsetning."
          ],
          "explanation": "Beviset må avgrenses til faktisk vurdering."
        }
      ]
    }
  },
  "A146": {
    "id": "A146",
    "method": "Betydningens motprøve",
    "exercise": "Velg en tillatt litterær kildetekst på 150–220 ord. Lag en nær og en mer idiomatisk oversettelse. Begrunn fem forskjeller i betydning, funksjon og form.",
    "criteria": [
      "Analyser kildetekstens konkrete betydning og litterære funksjon",
      "Skill idiomatisk oversettelse fra ubegrunnet meningsendring",
      "Begrunn strategier med tekstnære sammenligninger"
    ],
    "source": "spesialist/spesialist-oversettelse.md",
    "model": "spesialist/spesialist-oversettelse-verksted.md",
    "test": {
      "id": "fordypning-A146",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A146-1",
          "prompt": "Hva er ekvivalens i denne arbeidsrammen?",
          "correct": "En begrunnet forbindelse mellom kilde- og måltekst på relevante språklige og litterære nivåer.",
          "distractors": [
            "Identisk ordstilling i alle språk.",
            "En garanti for identiske leserreaksjoner.",
            "Fri adgang til å endre handlingen."
          ],
          "explanation": "Ekvivalens beskriver hva oversettelsen forsøker å ivareta."
        },
        {
          "id": "fordypning-A146-2",
          "prompt": "Hva er første oppgave før valg av enkeltord?",
          "correct": "Forstå situasjon, perspektiv og funksjon i kildeteksten.",
          "distractors": [
            "Bytt hvert ord med det første ordboktreffet.",
            "Slett alle tvetydigheter.",
            "Tilpass alle steder til Norge."
          ],
          "explanation": "Helhetslesning gir grunnlag for lokale valg."
        },
        {
          "id": "fordypning-A146-3",
          "prompt": "Kilden sier at en person kanskje kommer. Oversettelsen sier at hun kommer. Hva er endret?",
          "correct": "Graden av sikkerhet i utsagnet.",
          "distractors": [
            "Bare ordlengden.",
            "Bare typografien.",
            "Personens navn, men ikke meningen."
          ],
          "explanation": "Modalitet er en betydningsbærende del av teksten."
        },
        {
          "id": "fordypning-A146-4",
          "prompt": "Når kan en idiomatisk formulering være bedre enn en ordrett?",
          "correct": "Når den gjengir uttrykkets mening og funksjon mer presist i målspråket.",
          "distractors": [
            "Når den innfører en ny hendelse uten grunn.",
            "Når den alltid fjerner kulturelle forskjeller.",
            "Når den utelater alle vanskelige ord."
          ],
          "explanation": "Naturlig målspråk kan ivareta kildens mening."
        },
        {
          "id": "fordypning-A146-5",
          "prompt": "Hvorfor lage to oversettelsesvarianter?",
          "correct": "For å sammenligne hvilke språklige og litterære trekk som bevares eller forskyves.",
          "distractors": [
            "For å bevise at bare én ordstilling er mulig.",
            "For å skjule kildebruken.",
            "For å telle flest mulige synonymer uten kontekst."
          ],
          "explanation": "Motprøver gjør valgene tydeligere."
        },
        {
          "id": "fordypning-A146-6",
          "prompt": "Et uttrykk har flere mulige betydninger. Hva bør undersøkes?",
          "correct": "Sammenhengen, oppslagsgrunnlaget og om flertydigheten bør bevares.",
          "distractors": [
            "Hvilket ord som er kortest uansett mening.",
            "Hvordan uttrykket kan erstattes med en oppdiktet detalj.",
            "At første ordboktreff alltid er fasit."
          ],
          "explanation": "Kontekst og tvetydighet må vurderes konkret."
        },
        {
          "id": "fordypning-A146-7",
          "prompt": "Hva bør en kildebeskrivelse oppgi?",
          "correct": "Identifiserbar tekst, versjon, språk og grunnlag for bruk.",
          "distractors": [
            "Bare oversetterens navn.",
            "En kilde som aldri er lest.",
            "At alle tekster på nettet kan publiseres fritt."
          ],
          "explanation": "Kilde og bruksgrunnlag må kunne etterprøves."
        },
        {
          "id": "fordypning-A146-8",
          "prompt": "En student har brukt maskinoversettelse som førsteutkast. Hva er korrekt dokumentasjon?",
          "correct": "Oppgi faktisk hjelpemiddel og beskriv eget revisjonsarbeid.",
          "distractors": [
            "Kall arbeidet uassistert uansett bruk.",
            "Skjul alle maskinelle bidrag.",
            "Påstå at verktøyet har godkjent litterær kvalitet."
          ],
          "explanation": "Arbeidsmåte og eget bidrag må beskrives redelig."
        }
      ]
    }
  },
  "A147": {
    "id": "A147",
    "method": "Stemmeoverføringens prøve",
    "exercise": "Oversett et utdrag på 180–250 ord. Kartlegg fem stiltrekk og prøv to varianter av samme avsnitt med forskjellig syntaks eller register.",
    "criteria": [
      "Identifiser fortellerstemme og register før lokal språkvask",
      "Bevar funksjonelle kontraster i rytme og syntaks",
      "Unngå standardisering som visker ut særpreg"
    ],
    "source": "spesialist/spesialist-oversettelse.md",
    "model": "spesialist/spesialist-oversettelse-verksted.md",
    "test": {
      "id": "fordypning-A147",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A147-1",
          "prompt": "Hva kan en lang setning gjøre litterært?",
          "correct": "Organisere tempo, oppmerksomhet og sammenheng gjennom syntaks.",
          "distractors": [
            "Alltid være dårligere enn en kort setning.",
            "Alltid uttrykke den samme følelsen.",
            "Gjøre fortellerperspektivet irrelevant."
          ],
          "explanation": "Setningslengde får funksjon i sammenheng."
        },
        {
          "id": "fordypning-A147-2",
          "prompt": "En oversettelse gjør to svært ulike karakterstemmer identiske. Hva bør prøves?",
          "correct": "Gjenskap relevante kontraster i register, rytme og ordvalg.",
          "distractors": [
            "Gjør begge enda mer ensartede.",
            "Legg identisk slang i alle replikker.",
            "Fjern alle talermarkører uten grunn."
          ],
          "explanation": "Stemmeforskjeller kan bære karakter og relasjon."
        },
        {
          "id": "fordypning-A147-3",
          "prompt": "Hva betyr register i denne sammenhengen?",
          "correct": "Språkets stilnivå og situasjonsbundne bruk.",
          "distractors": [
            "En liste over alle bokstaver.",
            "En sikker måling av karakterens intelligens.",
            "Bare grammatisk tid."
          ],
          "explanation": "Register påvirkes av relasjon, formål og situasjon."
        },
        {
          "id": "fordypning-A147-4",
          "prompt": "Kilden gjentar ett enkelt ord tre ganger. Hva bør oversetteren undersøke?",
          "correct": "Om gjentakelsen bygger rytme, motiv eller understrekning.",
          "distractors": [
            "At alle gjentakelser alltid må erstattes med synonymer.",
            "At ordet må oversettes ulikt hver gang.",
            "At gjentakelsen er en trykkfeil."
          ],
          "explanation": "Variasjon kan ødelegge en bevisst gjentakelse."
        },
        {
          "id": "fordypning-A147-5",
          "prompt": "En kopiert kildeordstilling virker utilsiktet stiv på norsk. Hva er en relevant motprøve?",
          "correct": "Prøv norsk syntaks som ivaretar mening og stilfunksjon.",
          "distractors": [
            "Behold alltid ordstillingen uansett virkning.",
            "Fjern hele setningen.",
            "Legg til et nytt motiv for å kompensere tilfeldig."
          ],
          "explanation": "Form og funksjon må vurderes sammen."
        },
        {
          "id": "fordypning-A147-6",
          "prompt": "Hva kan selvstendig lesning av målteksten avdekke?",
          "correct": "Uklare referanser, unaturlig rytme og stemmebrudd.",
          "distractors": [
            "At kildeteksten ikke lenger trenger kontroll.",
            "At alle ordvalg er korrekte uten sammenligning.",
            "At oversettelsen er ekstern godkjent."
          ],
          "explanation": "Måltekstlesning er ett av flere kontrolltrinn."
        },
        {
          "id": "fordypning-A147-7",
          "prompt": "En figur veksler fra formell til fortrolig tale. Hva kan endringen vise?",
          "correct": "En relasjonell eller situasjonsbetinget forskyvning.",
          "distractors": [
            "At figuren nødvendigvis er to forskjellige personer.",
            "At all formell tale er ironisk.",
            "At register ikke har litterær funksjon."
          ],
          "explanation": "Registerendring kan være en del av handlingsutviklingen."
        },
        {
          "id": "fordypning-A147-8",
          "prompt": "Hva er en god stilkommentar?",
          "correct": "Sammenlign konkret kildetrekk, oversettelsesvalg og funksjon.",
          "distractors": [
            "Si bare at teksten lyder bedre.",
            "Oppgi en fiktiv leseranmeldelse.",
            "Ranger språkene etter verdi."
          ],
          "explanation": "Tekstnær begrunnelse gjør stilvalg etterprøvbare."
        }
      ]
    }
  },
  "A148": {
    "id": "A148",
    "method": "Referansens kontekstprøve",
    "exercise": "Lag et register over seks uttrykk eller referanser fra et tillatt utdrag. Prøv minst to løsninger for hver av tre krevende enheter og begrunn endelig valg.",
    "criteria": [
      "Undersøk kulturell og språklig kontekst uten generalisering",
      "Bevar betydningsbærende fremmedhet og flertydighet",
      "Vurder forklaring, bevaring og tilpasning proporsjonalt"
    ],
    "source": "spesialist/spesialist-oversettelse.md",
    "model": "spesialist/spesialist-oversettelse-verksted.md",
    "test": {
      "id": "fordypning-A148",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A148-1",
          "prompt": "Hva bør undersøkes før en kulturell referanse tilpasses?",
          "correct": "Hva den betyr og gjør i kildens konkrete situasjon.",
          "distractors": [
            "Hvilken norsk detalj som ligner mest visuelt uten kontekst.",
            "Om alle fremmede navn kan fjernes.",
            "Om referansen kan få en tilfeldig ny betydning."
          ],
          "explanation": "Referansens funksjon styrer strategien."
        },
        {
          "id": "fordypning-A148-2",
          "prompt": "Et navn på en lokal institusjon erstattes med en norsk institusjon med andre oppgaver. Hva kan problemet være?",
          "correct": "Miljøet og den faktiske referansen forskyves.",
          "distractors": [
            "Alle institusjoner betyr det samme.",
            "Oversettelsen blir automatisk mer presis.",
            "Navn har aldri fortellingsfunksjon."
          ],
          "explanation": "Tilpasning kan endre saklig og kulturell informasjon."
        },
        {
          "id": "fordypning-A148-3",
          "prompt": "Hva er en mulig funksjon for en kort innvevd forklaring?",
          "correct": "Gi nødvendig orientering uten å erstatte selve referansen.",
          "distractors": [
            "Garantere at alle lesere forstår alle kulturelle nyanser.",
            "Fjerne all fremmedhet fra kilden.",
            "Gjøre forklaringen til et dokumentert sitat fra forfatteren."
          ],
          "explanation": "Forklaring kan støtte lesning, men må ikke forvrenge."
        },
        {
          "id": "fordypning-A148-4",
          "prompt": "Et idiom betyr noe annet enn ordene isolert. Hva bør oversettes?",
          "correct": "Uttrykkets situerte mening og relevante stilfunksjon.",
          "distractors": [
            "Alltid bare ordets første bokstavelige betydning.",
            "Et tilfeldig norsk ord med samme lengde.",
            "Alle mulige betydninger samtidig uansett sammenheng."
          ],
          "explanation": "Idiom krever kontekstuell lesning."
        },
        {
          "id": "fordypning-A148-5",
          "prompt": "Et ordspill lar seg ikke overføre med samme lyd og mening. Hva er en faglig løsning?",
          "correct": "Prøv alternativer, prioriter relevante funksjoner og dokumenter eventuelt tap.",
          "distractors": [
            "Påstå at ingen egenskaper går tapt uansett løsning.",
            "Slett hele scenen uten vurdering.",
            "Legg inn et helt nytt handlingsforløp."
          ],
          "explanation": "Ordspill kan kreve en begrunnet avveining."
        },
        {
          "id": "fordypning-A148-6",
          "prompt": "En referanse er oppdiktet i en øvingsfortelling. Hva skal notatet si?",
          "correct": "At den er fiktiv, og at analysen gjelder den etablerte modellkonteksten.",
          "distractors": [
            "At den er historisk dokumentert.",
            "At en virkelig institusjon er kontrollert uten oppslag.",
            "At fiksjon ikke trenger intern kontinuitet."
          ],
          "explanation": "Modellgrunnlag må ikke forveksles med faktisk dokumentasjon."
        },
        {
          "id": "fordypning-A148-7",
          "prompt": "Når kan en fotnote være en relevant løsning?",
          "correct": "Når utgaven og lesesituasjonen gir rom for nødvendig forklaring uten å svekke fortellingens funksjon.",
          "distractors": [
            "Alltid etter hvert fremmedord.",
            "Aldri i noen litterær oversettelse.",
            "Når den kan erstatte all oversettelse."
          ],
          "explanation": "Merknader vurderes ut fra tekst og utgave."
        },
        {
          "id": "fordypning-A148-8",
          "prompt": "Hva bør et referanseregister vise?",
          "correct": "Kildeuttrykk, kontekst, alternativer, valgt løsning og kontrollgrunnlag.",
          "distractors": [
            "Bare alfabetisk liste over fremmede ord.",
            "En liste med antatte kulturelle egenskaper.",
            "En garanti for korrekthet uten oppslag."
          ],
          "explanation": "Registeret gjør prioriteringer og usikkerhet synlige."
        }
      ]
    }
  },
  "A149": {
    "id": "A149",
    "method": "Diktets form- og meningsprøve",
    "exercise": "Oversett et eget eller tillatt dikt på 12–20 verslinjer i to fullstendige versjoner. Prøv rytme, linjebrudd og klang, og kommenter minst fem valg.",
    "criteria": [
      "Bevar diktets sentrale bilder og semantiske forbindelser",
      "Prøv klang, rytme og versform uten tvungen mening",
      "Begrunn formtap og kompensasjon med konkrete linjer"
    ],
    "source": "spesialist/spesialist-oversettelse.md",
    "model": "spesialist/spesialist-oversettelse-verksted.md",
    "test": {
      "id": "fordypning-A149",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A149-1",
          "prompt": "Hva kan et linjebrudd gjøre i et dikt?",
          "correct": "Forsinke en syntaktisk forbindelse eller skape en midlertidig lesning.",
          "distractors": [
            "Bare bestemme papirets størrelse.",
            "Alltid avslutte en hel setning.",
            "Fjerne ordenes betydning."
          ],
          "explanation": "Linjeorganisering kan påvirke mening og rytme."
        },
        {
          "id": "fordypning-A149-2",
          "prompt": "Hva er enjambement i denne arbeidsrammen?",
          "correct": "Syntaktisk fortsettelse over et verslinjebrudd.",
          "distractors": [
            "Et obligatorisk enderim.",
            "Et dikt uten linjer.",
            "En liste over stavelser uten syntaks."
          ],
          "explanation": "Linje og grammatisk enhet kan være forskjellige."
        },
        {
          "id": "fordypning-A149-3",
          "prompt": "Et tvunget rim innfører en fugl som ikke finnes i kilden. Hva bør prøves?",
          "correct": "En annen rim- eller rytmeløsning som ikke endrer det sentrale bildet uten grunn.",
          "distractors": [
            "Behold fuglen uansett funksjon.",
            "Legg til flere dyr for å skjule endringen.",
            "Fjern alle kildehenvisninger."
          ],
          "explanation": "Klangvalg må prøves mot semantisk innhold."
        },
        {
          "id": "fordypning-A149-4",
          "prompt": "Hva er en mulig kompensasjonsstrategi?",
          "correct": "Gjenskap en viktig lydeffekt et annet relevant sted og begrunn forskyvningen.",
          "distractors": [
            "Endre enhver hendelse til et motsatt utfall.",
            "Påstå identisk form uten kontroll.",
            "Bytt alle bilder tilfeldig."
          ],
          "explanation": "Kompensasjon søker funksjonell forbindelse, ikke vilkårlighet."
        },
        {
          "id": "fordypning-A149-5",
          "prompt": "Hvorfor lage to fullstendige diktoversettelser?",
          "correct": "For å undersøke sammenhengen mellom ulike prioriteringer gjennom hele diktet.",
          "distractors": [
            "For å unngå å kontrollere noen av versjonene.",
            "For å bevise at alle lesere foretrekker rim.",
            "For å oversette bare første linje to ganger."
          ],
          "explanation": "Helhetsvarianter viser følger for komposisjonen."
        },
        {
          "id": "fordypning-A149-6",
          "prompt": "Hva bør kontrolleres før identisk metrum hevdes?",
          "correct": "Trykkmønster, stavelser og rytmisk organisering i begge tekster.",
          "distractors": [
            "Bare antall avsnitt.",
            "Bare ordets fargeassosiasjoner.",
            "Om tittelen har samme lengde."
          ],
          "explanation": "Metrisk likhet krever faktisk formkontroll."
        },
        {
          "id": "fordypning-A149-7",
          "prompt": "En student har ikke lest diktet høyt. Hva kan sies?",
          "correct": "Skriftlig rytmeanalyse er utført dersom den er gjort; muntlig prøve gjenstår.",
          "distractors": [
            "Opplesningen er dokumentert.",
            "En skuespiller har godkjent klangen.",
            "Publikum har reagert positivt."
          ],
          "explanation": "Arbeidsstadiet skal beskrives presist."
        },
        {
          "id": "fordypning-A149-8",
          "prompt": "Kildediktet gjentar samme bilde i siste linje med en liten endring. Hva bør oversettelsen undersøke?",
          "correct": "Om både gjenkjennelsen og endringen ivaretas.",
          "distractors": [
            "Om alle bilder bør byttes ut.",
            "Om gjentakelsen automatisk er overflødig.",
            "Om slutten kan gjøres til en forklarende moral."
          ],
          "explanation": "Motivets variasjon kan bære diktets komposisjon."
        }
      ]
    }
  },
  "A150": {
    "id": "A150",
    "method": "Prosaens kontinuitetsprøve",
    "exercise": "Oversett et prosautdrag på 300–450 kildeord. Lag en oversikt over perspektiv, tidsforløp, tre motivord og dialogregister; prøv en alternativ avsnittsoversettelse.",
    "criteria": [
      "Bevar fortellerens kunnskap, tidsstruktur og handlingsforbindelser",
      "Utvikle en naturlig måltekst med differensiert dialog",
      "Kontroller kontinuitet i motiver, pronomen og betydning"
    ],
    "source": "spesialist/spesialist-oversettelse.md",
    "model": "spesialist/spesialist-oversettelse-verksted.md",
    "test": {
      "id": "fordypning-A150",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A150-1",
          "prompt": "En forteller skriver at hun antok at døra var åpen. Hva må målteksten unngå?",
          "correct": "Å gjøre antakelsen til sikker kunnskap uten grunn.",
          "distractors": [
            "Å bevare forskjellen mellom antakelse og faktum.",
            "Å bruke en naturlig norsk formulering.",
            "Å beholde døra som gjenstand."
          ],
          "explanation": "Perspektiv kan endres når kunnskapsstatus endres."
        },
        {
          "id": "fordypning-A150-2",
          "prompt": "Hva bør undersøkes når grammatisk tid ikke har direkte parallell?",
          "correct": "Hvordan rekkefølge, varighet og fullføring formidles i sammenhengen.",
          "distractors": [
            "At alle verb må ha identisk endelse.",
            "At tidsforløpet kan fjernes.",
            "At alle hendelser må bli samtidige."
          ],
          "explanation": "Språk uttrykker tid og aspekt på ulike måter."
        },
        {
          "id": "fordypning-A150-3",
          "prompt": "To personer omtales med samme pronomen. Hva er en nyttig motprøve?",
          "correct": "Tydeliggjør referansen uten å innføre ny informasjon.",
          "distractors": [
            "Fjern alle navn fra målteksten.",
            "Gjør alle personer til én figur.",
            "La pronomenet alltid vise til den siste personen uansett kilde."
          ],
          "explanation": "Referansekontroll ivaretar handlingen."
        },
        {
          "id": "fordypning-A150-4",
          "prompt": "Et motivord gjentas i ulik betydning. Hva bør oversetteren gjøre?",
          "correct": "Prøv både semantisk presisjon og motivgjenkjennelse i kontekst.",
          "distractors": [
            "Bruk alltid identisk norsk ord uansett mening.",
            "Erstatt alle gjentakelser med tilfeldige synonymer.",
            "Fjern motivet fra alle avsnitt."
          ],
          "explanation": "Konsekvens må vurderes sammen med faktisk betydning."
        },
        {
          "id": "fordypning-A150-5",
          "prompt": "Hva bør dialogoversettelse unngå uten kildegrunnlag?",
          "correct": "Å tillegge en figur ny geografisk eller sosial identitet gjennom dialektvalg.",
          "distractors": [
            "Å bevare replikkens funksjon.",
            "Å undersøke registerforskjeller.",
            "Å bruke idiomatisk måltekst."
          ],
          "explanation": "Stemmeoverføring må ikke dikte karakterbakgrunn."
        },
        {
          "id": "fordypning-A150-6",
          "prompt": "Hva kan en kontroll av negasjoner avdekke?",
          "correct": "At en handling eller påstand utilsiktet har fått motsatt betydning.",
          "distractors": [
            "Bare forskjeller i tegnsetting.",
            "At alle setninger er like lange.",
            "At en karakter nødvendigvis lyver."
          ],
          "explanation": "Små grammatiske ord kan bære avgjørende mening."
        },
        {
          "id": "fordypning-A150-7",
          "prompt": "Hvorfor lese målteksten sammenhengende før ny kildekontroll?",
          "correct": "For å undersøke om flyt, perspektiv og forbindelser fungerer som litterær tekst.",
          "distractors": [
            "For å slippe å sjekke kilden senere.",
            "For å bevise at kilden ikke er nødvendig.",
            "For å måle alle leseres reaksjoner."
          ],
          "explanation": "Måltekstlesning og kildekontroll utfyller hverandre."
        },
        {
          "id": "fordypning-A150-8",
          "prompt": "Hva er en relevant prosakontinuitetsliste?",
          "correct": "Motiver, tidsledd, talere, gjenstander og karakterenes kunnskap.",
          "distractors": [
            "Bare forfatterens private opplysninger.",
            "Kun filstørrelse og skrifttype.",
            "En liste over alle mulige synonymer uten sammenheng."
          ],
          "explanation": "Kontinuitetslisten knytter lokale valg til helheten."
        }
      ]
    }
  },
  "A151": {
    "id": "A151",
    "method": "Oversettelsens sammenligningsprøve",
    "exercise": "Revider minst 250 kildeord fra eget oversettelsesarbeid. Dokumenter ett større grep, minst fem lokale valg, kilde- og måltekstkontroll og faktisk bruk av hjelpemidler.",
    "criteria": [
      "Prioriter meningsfeil og kompositoriske forskyvninger før språkvask",
      "Dokumenter førtekst, ettertekst og kildegrunnlag",
      "Avgrens kvalitetssikring, opphavsgrunnlag og faktisk bistand"
    ],
    "source": "spesialist/spesialist-oversettelse.md",
    "model": "spesialist/spesialist-oversettelse-verksted.md",
    "test": {
      "id": "fordypning-A151",
      "version": 1,
      "attemptSize": 5,
      "questions": [
        {
          "id": "fordypning-A151-1",
          "prompt": "Hva bør kontrolleres først i en omfattende revisjon?",
          "correct": "Meningsforbindelser, utelatelser, tillegg og større perspektiv- eller handlingsforskyvninger.",
          "distractors": [
            "Bare komma og skrifttype.",
            "Alle tilfeldige synonymer før kilden leses.",
            "Antall bokstaver i tittelen."
          ],
          "explanation": "Større betydningsfeil må fanges før detaljpolering."
        },
        {
          "id": "fordypning-A151-2",
          "prompt": "To oversettelser velger ulike, men forsvarlige rytmer. Hva er en faglig vurdering?",
          "correct": "Sammenlign deres konkrete prioriteringer og virkninger mot kilden.",
          "distractors": [
            "Kall automatisk den lengste feil.",
            "Påstå at bare én norsk formulering kan eksistere.",
            "Velg etter oversetterens navn alene."
          ],
          "explanation": "Estetiske valg kan være ulike uten å være meningsfeil."
        },
        {
          "id": "fordypning-A151-3",
          "prompt": "Hva bør en revisjonslogg inneholde?",
          "correct": "Kildeutdrag, førversjon, etterversjon og tekstnær begrunnelse.",
          "distractors": [
            "Bare en dato og ordet forbedret.",
            "En oppdiktet ekstern vurdering.",
            "Målteksten uten mulighet for sammenligning."
          ],
          "explanation": "Sporbarhet krever sammenlignbart materiale."
        },
        {
          "id": "fordypning-A151-4",
          "prompt": "En oversetter har brukt en ordbok og en språkmodell. Hva skal dokumenteres?",
          "correct": "Den faktiske bruken og hvilke valg oversetteren selv har kontrollert.",
          "distractors": [
            "At ingen hjelpemidler er brukt.",
            "At språkmodellen er ekstern litterær jury.",
            "At alle forslag automatisk er riktige."
          ],
          "explanation": "Hjelpemidler må beskrives uten å overdrive kontrollnivå."
        },
        {
          "id": "fordypning-A151-5",
          "prompt": "En bok finnes gratis på nettet. Hva kan ikke sluttes alene?",
          "correct": "At enhver publisering av en oversettelse er tillatt.",
          "distractors": [
            "At teksten kan identifiseres som kilde hvis opphavet er kjent.",
            "At tilgang og publiseringsrett er forskjellige spørsmål.",
            "At bruksgrunnlaget bør undersøkes."
          ],
          "explanation": "Tilgjengelighet alene avgjør ikke alle rettigheter."
        },
        {
          "id": "fordypning-A151-6",
          "prompt": "Hva er forskjellen på en meningsfeil og et estetisk valg?",
          "correct": "En meningsfeil forvansker relevant kildeinnhold; et estetisk valg kan være begrunnet innenfor tekstens rammer.",
          "distractors": [
            "Alle stilvalg er meningsfeil.",
            "Alle endringer er like gode.",
            "Meningsfeil kan bare finnes i tittelen."
          ],
          "explanation": "Kritikk må knyttes til konkrete tekstforhold."
        },
        {
          "id": "fordypning-A151-7",
          "prompt": "En ekstern leser er ikke kontaktet. Hva kan ikke hevdes?",
          "correct": "At en ekstern kompetent leser har godkjent oversettelsen.",
          "distractors": [
            "At egenkontroll er gjort hvis den er gjort.",
            "At videre lesning kan planlegges.",
            "At oversetteren har skrevet to versjoner hvis de finnes."
          ],
          "explanation": "Planlagt eller forestilt respons er ikke faktisk respons."
        },
        {
          "id": "fordypning-A151-8",
          "prompt": "Hva er et godt siste kontrolltrinn?",
          "correct": "Les målteksten som helhet og sammenlign deretter kritiske steder på nytt med kilden.",
          "distractors": [
            "Slett alle tidligere versjoner.",
            "Skjul usikre uttrykk uten å kontrollere dem.",
            "Registrer publisering som gjennomført uten faktisk publisering."
          ],
          "explanation": "Avsluttende kontroll kombinerer lesbarhet og kildepresisjon."
        }
      ]
    }
  },
  "A152": {
    "id": "A152",
    "method": "Oversetterprøven",
    "exercise": "Lever et originalt oversettelsesarbeid fra et valgt språkpar: prosa 350–550 kildeord i full oversettelse og poesi 12–20 verslinjer i to fullstendige oversettelser. Lever kildetekster og bruksgrunnlag, tidligere prosaversjon på minst 120 kildeord, stil- og referansenotat, revisjonslogg, egenvurdering med hjelpemidler og seks fagspørsmål.",
    "criteria": [
      "Overfør sentrale betydninger, perspektiv, stemme og form på en dokumentert måte",
      "Begrunn forskjeller mellom prosa- og poesistrategier med tekstnære eksempler",
      "Dokumenter reell revisjon, kilder, hjelpemidler og faktisk kontrollnivå"
    ],
    "source": "spesialist/spesialist-oversettelse.md",
    "model": "spesialist/spesialist-oversettelse-verksted.md",
    "capstone": true,
    "fullModel": "spesialist/sluttarbeid-a152.md",
    "deliverables": [
      {
        "id": "prosa",
        "label": "Fullstendig prosaoversettelse",
        "hint": "350–550 kildeord og full måltekst"
      },
      {
        "id": "poesi",
        "label": "To fullstendige diktoversettelser",
        "hint": "12–20 kildeverslinjer, to begrunnede versjoner"
      },
      {
        "id": "kilder",
        "label": "Kildetekster og bruksgrunnlag",
        "hint": "Språkpar, opphav, versjon og nødvendig tillatelse"
      },
      {
        "id": "tidligere",
        "label": "Tidligere prosaversjon",
        "hint": "Minst 120 kildeord fra samme arbeid"
      },
      {
        "id": "notat",
        "label": "Stil-, referanse- og kontinuitetsnotat",
        "hint": "Minst seks konkrete valg"
      },
      {
        "id": "revisjon",
        "label": "Revisjonslogg",
        "hint": "Ett større grep og fem lokale endringer"
      },
      {
        "id": "vurdering",
        "label": "Egenvurdering og hjelpemidler",
        "hint": "Faktisk bistand, kontroller og begrensninger"
      },
      {
        "id": "quiz",
        "label": "Seks fagspørsmål",
        "hint": "Fire alternativer, begrunnet fasit"
      }
    ],
    "test": {
      "id": "fordypning-A152",
      "version": 1,
      "attemptSize": 10,
      "questions": [
        {
          "id": "fordypning-A152-1",
          "prompt": "En student leverer bare målteksten uten identifiserbar kilde. Hva mangler?",
          "correct": "Kildetekst og opplysninger om opphav, versjon og bruksgrunnlag.",
          "distractors": [
            "Bare en ny tittel.",
            "En ekstra flervalgstest i stedet for kilden.",
            "En garanti om at ingen kilde finnes."
          ],
          "explanation": "Sammenligning krever tilgjengelig kildegrunnlag."
        },
        {
          "id": "fordypning-A152-2",
          "prompt": "Prosakilden har 310 ord, målteksten 410. Hva er status etter oppgaven?",
          "correct": "Kilden oppfyller ikke minstekravet på 350 ord.",
          "distractors": [
            "Måltekstens lengde erstatter kildekravet.",
            "Ordkravet gjelder bare tittelen.",
            "Poesiversjonen kan telles som prosa."
          ],
          "explanation": "Omfanget er definert i kildeord."
        },
        {
          "id": "fordypning-A152-3",
          "prompt": "Diktet har 16 linjer og bare én oversettelse. Hva gjenstår?",
          "correct": "En andre fullstendig oversettelse med begrunnet alternativ prioritering.",
          "distractors": [
            "En ekstra strofe i kilden uten grunn.",
            "En prosasynopsis i stedet for andre versjon.",
            "En liste over mulige titler."
          ],
          "explanation": "To helhetsvarianter er en del av oppgaven."
        },
        {
          "id": "fordypning-A152-4",
          "prompt": "En tidligere oversettelse gjelder en annen novelle. Hva må endres?",
          "correct": "Lever en tidligere versjon av minst 120 kildeord fra den aktuelle prosakilden.",
          "distractors": [
            "Bruk samme tittel på begge noveller.",
            "Erstatt loggen med en ny prøve.",
            "Skriv bare et løfte om senere revisjon."
          ],
          "explanation": "Sporbar revisjon gjelder samme kilde."
        },
        {
          "id": "fordypning-A152-5",
          "prompt": "Hva skal stil- og referansenotatet gjøre?",
          "correct": "Koble konkrete kilde- og måltekstvalg til betydning, stil og funksjon.",
          "distractors": [
            "Bare rangere språkene etter skjønnhet.",
            "Oppgi et salgstall for en upublisert bok.",
            "Påstå at alle ord er entydige."
          ],
          "explanation": "Notatet begrunner litterære oversettelsesvalg."
        },
        {
          "id": "fordypning-A152-6",
          "prompt": "Hva er et godt kontinuitetsgrep i prosaoversettelsen?",
          "correct": "Følg motivord, tid, perspektiv og negasjoner gjennom hele utdraget.",
          "distractors": [
            "Bytt alle gjentakelser tilfeldig.",
            "Slett alle tidsuttrykk.",
            "Gi fortelleren mer kunnskap enn i kilden."
          ],
          "explanation": "Lokale valg må kontrolleres i helheten."
        },
        {
          "id": "fordypning-A152-7",
          "prompt": "Hva bør egenvurderingen oppgi om språkmodellbruk?",
          "correct": "Hvordan hjelpemiddelet faktisk inngikk og hva som er kontrollert.",
          "distractors": [
            "At arbeidet alltid er uassistert.",
            "At språkmodellen har autorisert oversetteren.",
            "At alle forslag er verifisert uten gjennomgang."
          ],
          "explanation": "Arbeidsmåten må beskrives redelig."
        },
        {
          "id": "fordypning-A152-8",
          "prompt": "En student består sluttprøven, men mangler andre diktoversettelse. Hva er status?",
          "correct": "Den obligatoriske praktiske leveransen gjenstår før bevis.",
          "distractors": [
            "Beviset er opptjent på prøvepoeng alene.",
            "Alle tidligere trinn må slettes.",
            "En tittel kan erstatte oversettelsen."
          ],
          "explanation": "Praktiske leveranser og prøve er separate krav."
        },
        {
          "id": "fordypning-A152-9",
          "prompt": "Hva er et egnet fagspørsmål om egen oversettelse?",
          "correct": "Hvilket konkret valg bevarer usikkerheten i fortellerens utsagn?",
          "distractors": [
            "Hvilken oversettelse vil alle lesere elske?",
            "Hvilket språk er objektivt best?",
            "Hvilket forlag vil garantert kjøpe teksten?"
          ],
          "explanation": "Spørsmålet bør prøve etterprøvbare tekstforbindelser."
        },
        {
          "id": "fordypning-A152-10",
          "prompt": "Målteksten endres etter egenbekreftelse. Hva bør skje?",
          "correct": "Oppdater relevant sammenligning og bekreft aktuell versjon på nytt.",
          "distractors": [
            "Behold alltid den gamle bekreftelsen.",
            "Slett alle tidligere prøver.",
            "Registrer ekstern godkjenning."
          ],
          "explanation": "Dokumentasjonen skal gjelde den nye teksten."
        },
        {
          "id": "fordypning-A152-11",
          "prompt": "En modell bruker egne fiktive kildetekster. Hva kan sies?",
          "correct": "Den viser oversettelsesarbeid med et identifisert konstruert kildegrunnlag.",
          "distractors": [
            "Den er en dokumentert oversettelse av en kjent forfatters verk.",
            "Den er vurdert av et forlag uten kontakt.",
            "Den er offentlig autorisert."
          ],
          "explanation": "Modellens faktiske opphav må framgå."
        },
        {
          "id": "fordypning-A152-12",
          "prompt": "Hva dokumenterer det interne oversetterbeviset?",
          "correct": "Registrert egenarbeid, interne krav og beståtte prøver.",
          "distractors": [
            "Offentlig autorisasjon som translatør.",
            "At et forlag har utgitt oversettelsen.",
            "Ekstern godkjenning av alle språkpar."
          ],
          "explanation": "Beviset avgrenses til akademiets læringsløp."
        }
      ]
    }
  }
};
