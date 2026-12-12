// Originale, konstruerte undervisningscase. Ikke faktiske nyheter eller hendelser.
const revisionTasks = [
  {
    "id": "s01",
    "fag": "skrivekunst",
    "chapter": 2,
    "title": "Fra vurdering til observasjon",
    "level": "Grunnleggende",
    "before": "Det var et trist og ubehagelig venterom. Mannen var svært nervøs.",
    "task": "Skriv 40–80 ord. La to konkrete detaljer og en handling formidle situasjonen uten å navngi følelsen.",
    "after": "Klokken over døren hadde stanset på kvart over ni. Han brettet innkallingen langs den samme kanten for tredje gang. Da døren gikk opp, reiste han seg før navnet ble lest.",
    "why": "Handling og utvalgte detaljer gjør følelsen tilgjengelig uten at fortelleren forklarer den. Det stoppede uret kan også være en distraksjon; vurder funksjonen.",
    "criteria": [
      "Detaljene kan observeres.",
      "Handlingen gir leseren grunnlag for en slutning.",
      "Hver detalj bidrar til situasjonen."
    ],
    "methods": [
      "M04",
      "M08",
      "M15"
    ]
  },
  {
    "id": "s02",
    "fag": "skrivekunst",
    "chapter": 8,
    "title": "Dialog med undertekst",
    "level": "Videregående",
    "before": "«Jeg er sint fordi du ikke kom», sa hun sint. «Jeg vil at du skal innrømme at du glemte meg.»",
    "task": "Skriv en kort scene med 4–8 replikker. La konflikten komme frem gjennom det personene sier og unnlater å si.",
    "after": "«Jeg satte frem to tallerkener.»\n«Bussen var forsinket.»\n«Det var den i går også.»\nHan tok av seg jakken.\n«Skal jeg varme maten?»\n«Jeg har satt den bort.»",
    "why": "Replikkene har både et praktisk innhold og en relasjonell konflikt. Jakken skaper en pause. Forsinkelsen er en karakterpåstand, ikke et bekreftet faktum.",
    "criteria": [
      "Replikkene har en funksjon utover informasjon.",
      "Konflikten fremgår uten forklarende følelsesord.",
      "Fortellerens kunnskap og handlingene henger sammen."
    ],
    "methods": [
      "M01",
      "M02",
      "M15"
    ]
  },
  {
    "id": "r01",
    "fag": "retorikk",
    "chapter": 4,
    "title": "Påstand og belegg",
    "level": "Grunnleggende",
    "before": "Alle ønsker lengre bibliotekåpning, så kommunen må utvide åpningstiden permanent.",
    "facts": "Fiktivt grunnlag: 18 av 30 svar på en frivillig nettundersøkelse ønsker lengre åpningstid. Driftskostnad er ikke kjent.",
    "task": "Formuler et begrunnet forslag som ikke gjør nettundersøkelsen representativ. Oppgi hvilket belegg som mangler.",
    "after": "I en frivillig nettundersøkelse ønsket 18 av 30 respondenter lengre åpningstid. Kommunen bør undersøke etterspørselen og kostnadene ved et avgrenset forsøk før den vurderer permanent utvidelse.",
    "why": "Forslaget følger av et begrenset signal om interesse, ikke en påstand om alle innbyggerne.",
    "criteria": [
      "Utvalg og tall er riktig gjengitt.",
      "Konklusjonen går ikke lenger enn belegget.",
      "Manglende kunnskap har en konkret betydning."
    ],
    "methods": [
      "M03",
      "M19"
    ]
  },
  {
    "id": "r02",
    "fag": "retorikk",
    "chapter": 10,
    "title": "Det sterkeste motargumentet",
    "level": "Videregående",
    "before": "Bare folk som ikke bryr seg om sentrum, kan være mot å stenge gaten for biler.",
    "facts": "Fiktivt grunnlag: Et forslag gjelder bilfri gate på lørdager. Butikker trenger varelevering; beboere trenger adkomst.",
    "task": "Skriv et argument for forsøket som tar hensynet til adkomst på alvor. Gi en betingelse som kan endre standpunktet.",
    "after": "En bilfri lørdag kan gi mer plass til gående. Forsøket bør likevel ha avklart varelevering og nødvendig adkomst for beboere. Dersom disse behovene ikke kan løses, bør tidspunkt eller avgrensning endres før forsøket starter.",
    "why": "Motargumentet får påvirke forslaget. Teksten unngår å tillegge motstandere dårlige motiver.",
    "criteria": [
      "Innvendingen gjengis saklig.",
      "Forslaget har et konkret vilkår.",
      "Standpunkt og empirisk virkning skilles."
    ],
    "methods": [
      "M10",
      "M13"
    ]
  },
  {
    "id": "j01",
    "fag": "journalistikk",
    "chapter": 6,
    "title": "Nyheten først",
    "level": "Grunnleggende",
    "before": "Endelig får alle et fantastisk bibliotektilbud som kommer til å revolusjonere lokalsamfunnet.",
    "facts": "Fiktivt grunnlag: Et bibliotekutvalg vedtok 3. juni 2026 én ekstra åpningstime på torsdager i seks uker fra 10. september. Ingen virkningsmåling foreligger.",
    "task": "Skriv en tittel og ingress på til sammen høyst 55 ord. Gjengi vedtak, startdato og varighet.",
    "after": "Biblioteket prøver lengre åpningstid\nFra 10. september 2026 holder biblioteket åpent én time lenger på torsdager. Bibliotekutvalget vedtok 3. juni å prøve ordningen i seks uker.",
    "why": "Leseren får vedtaket og tidsrammen. Den oppdiktede saken er undervisningsstoff, ikke publiserbar nyhet.",
    "criteria": [
      "Tittelen gjengir hovednyheten.",
      "Dato og varighet stemmer.",
      "Ingen udokumenterte virkninger."
    ],
    "methods": [
      "M03",
      "M04"
    ]
  },
  {
    "id": "j02",
    "fag": "journalistikk",
    "chapter": 12,
    "title": "Statistikk uten årsakssprang",
    "level": "Videregående",
    "before": "Fredag den 13. gir 25 prosent flere ulykker.",
    "facts": "Fiktivt grunnlag: Ett forsikringsselskap mottok 100 skademeldinger på én fredag den 13., mot gjennomsnittlig 80 på de øvrige fredagene i perioden. Ingen kontroll for vær eller trafikk.",
    "task": "Skriv en notis på 40–80 ord. Skill skademeldinger fra ulykker og sammenheng fra årsak.",
    "after": "Et forsikringsselskap mottok 100 skademeldinger fredag den 13., mot et gjennomsnitt på 80 de øvrige fredagene i perioden. Det er 25 prosent flere meldinger. Tallene gjelder selskapets kunder og viser ikke at datoen var årsaken.",
    "why": "Tallforholdet er korrekt, men verken alle ulykker eller årsaken kan utledes av dette utvalget.",
    "criteria": [
      "Riktig nevner og prosent.",
      "Datagrunnlaget er avgrenset.",
      "Ingen kausal konklusjon uten belegg."
    ],
    "methods": [
      "M03",
      "M11",
      "M19"
    ]
  },
  {
    "id": "h01",
    "fag": "historieskriving",
    "chapter": 4,
    "title": "Bygning og institusjon",
    "level": "Grunnleggende",
    "before": "Den gamle skolen forteller om en lang utvikling og har i generasjoner vært viktig for byen.",
    "facts": "Konstruerte arkivopplysninger: Skolen ble opprettet i 1842. Nåværende hovedbygg åpnet i 1891. Et tilbygg åpnet i 1934.",
    "task": "Skriv en ingress og et kort avsnitt. Skill institusjonens grunnleggelse fra bygningenes alder.",
    "after": "Skolen ble opprettet i 1842. Dagens hovedbygning åpnet i 1891, og i 1934 fikk skolen et tilbygg. Hovedbygningen er dermed nesten femti år yngre enn skolen som institusjon.",
    "why": "Tre daterte hendelser erstatter generelle karakteristikker. Ingen årsak til utbyggingen er oppgitt.",
    "criteria": [
      "Alle tre datoene er korrekte.",
      "Institusjon og bygning holdes fra hverandre.",
      "Ingen oppdiktet forklaring på utbyggingen."
    ],
    "methods": [
      "M03",
      "M04",
      "M11"
    ]
  },
  {
    "id": "h02",
    "fag": "historieskriving",
    "chapter": 5,
    "title": "Kronologi er ikke årsak",
    "level": "Videregående",
    "before": "Fabrikken stengte fordi den nye jernbanen ødela det lokale næringslivet.",
    "facts": "Konstruerte arkivopplysninger: Jernbanen åpnet i 1908. Fabrikken stengte i 1912. Eierens motiv og regnskap er ikke tilgjengelige.",
    "task": "Skriv et historisk avsnitt uten å konstruere årsaksforklaring. Noter separat hvilken dokumentasjon som trengs.",
    "after": "Jernbanen åpnet i 1908. Fire år senere opphørte driften ved fabrikken.\n\nKildelogg: Undersøk regnskap, styreprotokoller, handelsdata og samtidige omtaler før årsaken til nedleggelsen fastslås.",
    "why": "Historieteksten forteller det som er dokumentert. Den separate loggen gjør usikkerheten håndterbar uten å fylle artikkelen med metode.",
    "criteria": [
      "Tidsrekkefølgen er riktig.",
      "Ukjent årsak blir ikke antydet som faktum.",
      "Researchbehov er adskilt fra leserprosa."
    ],
    "methods": [
      "M03",
      "M11",
      "M16"
    ]
  },
  {
    "id": "a01",
    "fag": "avistegning",
    "chapter": 2,
    "title": "Fra slagord til billedtanke",
    "level": "Grunnleggende",
    "before": "Skissebeskrivelse: To personer står ved siden av en plakat med teksten «Det er for lite plass». Ingen synlig konflikt om plassen.",
    "task": "Beskriv eller tegn en ny komposisjon som viser knapphet uten slagord. Skriv kort hva betrakteren skal kunne se. Skisser på papir om ønskelig.",
    "after": "To ulike dører åpner seg inn mot den samme smale gangen. To personer med hver sin store gjenstand forsøker å passere samtidig.",
    "why": "Rommet og handlingen formidler en fysisk motsetning. Motivet er konstruert og kan ikke brukes som dokumentasjon på faktisk arealmangel.",
    "criteria": [
      "Motsetningen kan ses uten forklarende plakat.",
      "Motivet har et tydelig blikkfang.",
      "Illustrasjonens status er klar."
    ],
    "methods": [
      "M05",
      "M17"
    ]
  },
  {
    "id": "a02",
    "fag": "avistegning",
    "chapter": 16,
    "title": "Undertekst uten overforklaring",
    "level": "Videregående",
    "before": "Skissebeskrivelse: En figur står ved et stort ur. Tekst: «Jeg har ventet lenge og er frustrert over ventetiden».",
    "task": "Utvikle en billedidé som viser venting og endring over tid med færre ord. Beskriv hva som er synlig, og hva leseren må slutte selv.",
    "after": "En person sitter med en kølapp. På veggen henger et lite tre i en ramme merket «Da du kom». Gjennom vinduet er det samme treet blitt stort. Ingen replikk.",
    "why": "Kontrasten mellom de to trærne gjør tidsforløpet til en overdrivelse i bildet. Betrakteren må selv tolke frustrasjonen; dette er satire, ikke måling av ventetid.",
    "criteria": [
      "Billedideen fungerer uten forklarende replikk.",
      "Overdrivelsen er lesbar som kunstnerisk grep.",
      "Ingen oppdiktet statistikk eller dokumentarisk påstand."
    ],
    "methods": [
      "M05",
      "M07",
      "M17"
    ]
  }
];
