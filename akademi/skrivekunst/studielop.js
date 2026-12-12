// Pedagogiske studieløp som refererer til eksisterende undervisningskapitler.
const studyPlans = [
  {
    "fag": "skrivekunst",
    "stages": [
      {
        "title": "Språk og leser",
        "goal": "Velg detaljer og form som tjener tekstens hensikt.",
        "from": 1,
        "to": 4,
        "tasks": [
          "s01"
        ]
      },
      {
        "title": "Fortelling og perspektiv",
        "goal": "Skap scener, karakterer og dialog med funksjonell undertekst.",
        "from": 5,
        "to": 8,
        "tasks": [
          "s02"
        ]
      },
      {
        "title": "Komposisjon og revisjon",
        "goal": "Bygg et sammenhengende litterært arbeid og revider det.",
        "from": 9,
        "to": 12,
        "tasks": []
      }
    ],
    "project": {
      "title": "Novelle eller litterær sakprosa",
      "brief": "Skriv 1000–1800 ord. Velg fortellerperspektiv, et gjennomgående motiv og en komposisjon som utvikler leserens forståelse. Ved sakprosa må påstandene dokumenteres.",
      "evidence": "Noter tre redaksjonelle valg, og før kildelogg ved sakprosa.",
      "criteria": [
        "Perspektiv og fortalt tid er konsekvente.",
        "Scener, detaljer og motiv har en funksjon.",
        "Komposisjon og avslutning utvikler forståelsen.",
        "Revisjonen har gjort konkrete forbedringer."
      ]
    }
  },
  {
    "fag": "retorikk",
    "stages": [
      {
        "title": "Situasjon og overbevisning",
        "goal": "Avgrens publikum, formål og påstand.",
        "from": 1,
        "to": 4,
        "tasks": [
          "r01"
        ]
      },
      {
        "title": "Argumentets holdbarhet",
        "goal": "Vurder slutninger, belegg og relevante innvendinger.",
        "from": 5,
        "to": 10,
        "tasks": [
          "r02"
        ]
      },
      {
        "title": "Form og fremføring",
        "goal": "Komponer en tydelig og redelig argumentasjon.",
        "from": 11,
        "to": 14,
        "tasks": []
      }
    ],
    "project": {
      "title": "Argumenterende tekst eller tale",
      "brief": "Skriv en argumenterende tekst på 800–1200 ord, eller manus til en tale på omtrent fem minutter. Velg et avgrenset standpunkt og en konkret målgruppe.",
      "evidence": "Lever argumentkart, kildelogg og det sterkeste motargumentet med begrunnet respons.",
      "criteria": [
        "Hovedpåstand, premisser og slutninger er tydelige.",
        "Belegget dekker de faktiske påstandene.",
        "Motargumentet behandles redelig.",
        "Form, språk og disposisjon passer mottakeren."
      ]
    }
  },
  {
    "fag": "journalistikk",
    "stages": [
      {
        "title": "Nyhet og kildearbeid",
        "goal": "Avgrens, dokumenter og formuler en nyhet.",
        "from": 1,
        "to": 6,
        "tasks": [
          "j01"
        ]
      },
      {
        "title": "Undersøkelse og forklaring",
        "goal": "Bruk observasjon, intervju og tall på en etterprøvbar måte.",
        "from": 7,
        "to": 12,
        "tasks": [
          "j02"
        ]
      },
      {
        "title": "Sjanger og redaksjonelt ansvar",
        "goal": "Rediger nyhetsprosa og meningsstoff etter ulike krav.",
        "from": 13,
        "to": 16,
        "tasks": []
      }
    ],
    "project": {
      "title": "Redaksjonell artikkelmappe",
      "brief": "Skriv tre arbeider: én nyhetssak, én reportasje eller ett intervju, og ett essay eller én kommentar. Merk tekstene med sjanger. Bruk bare redelig dokumentasjon eller tydelig konstruerte øvingspremisser.",
      "evidence": "Lever kildelogg, sjangerbegrunnelse, revisjonslogg og presseetisk vurdering. Ikke legg inn fortrolige kildeopplysninger.",
      "criteria": [
        "Fakta, tolkning og mening er tydelig skilt.",
        "Kilder og tidsstatus er dokumentert.",
        "Form og vinkling passer hver sjanger.",
        "Presseetiske spørsmål og eventuell imøtegåelse er håndtert."
      ]
    }
  },
  {
    "fag": "historieskriving",
    "stages": [
      {
        "title": "Historisk metode",
        "goal": "Avgrens emne, belegg, kronologi og årsak.",
        "from": 1,
        "to": 6,
        "tasks": [
          "h01",
          "h02"
        ]
      },
      {
        "title": "Fortelling og historiske sjangre",
        "goal": "Komponer biografi, stedshistorie og offentlig historie.",
        "from": 7,
        "to": 12,
        "tasks": []
      },
      {
        "title": "Historiefaglig integritet og revisjon",
        "goal": "Rediger historisk sakprosa uten å miste dokumentasjonen.",
        "from": 13,
        "to": 16,
        "tasks": []
      }
    ],
    "project": {
      "title": "Historisk artikkel",
      "brief": "Velg et sted, en person eller en institusjon og skriv en historisk artikkel på 800–1500 ord. Bruk konkrete hendelser, sammenhengende komposisjon og presise dateringer der kildene tillater det. Omfanget er akademiets anbefalte øvingsramme.",
      "evidence": "Lever påstandsregister, kildeoversikt med side eller avsnitt der mulig, og revisjonslogg.",
      "criteria": [
        "Kronologi og historiske begreper er presise.",
        "Påstandene dekkes av dokumentasjonen.",
        "Usikkerhet og årsakssammenhenger behandles redelig.",
        "Leserprosaen er selvstendig og konkret."
      ]
    }
  },
  {
    "fag": "avistegning",
    "stages": [
      {
        "title": "Visuell retorikk og tradisjon",
        "goal": "Utform et motiv med en lesbar idé og relevant kontekst.",
        "from": 1,
        "to": 6,
        "tasks": [
          "a01"
        ]
      },
      {
        "title": "Virkemidler, materialer og komposisjon",
        "goal": "Prøv visuelle grep, blikkbane og ulike kunstneriske uttrykk.",
        "from": 7,
        "to": 14,
        "tasks": []
      },
      {
        "title": "Originalitet, undertekst og kritikk",
        "goal": "Utvikle og kritiser en selvstendig billedtanke.",
        "from": 15,
        "to": 19,
        "tasks": [
          "a02"
        ]
      }
    ],
    "project": {
      "title": "Tre visuelle ytringer",
      "brief": "Utvikle tre originale avistegninger om ett avgrenset tema med ulike visuelle grep. Skisser på papir eller i eget tegneverktøy. Skriv en motivbeskrivelse og begrunnelse for hver; plattformen lagrer foreløpig bare tekst.",
      "evidence": "Noter visuell tese, skissevalg, kildegrunnlag ved faktiske påstander, og hva du endret etter egenkritikk. Oppgi illustrasjonsstatus.",
      "criteria": [
        "Motivet formidler en selvstendig idé.",
        "Komposisjon og virkemidler har tydelig funksjon.",
        "Visuelle påstander og illustrasjonsstatus er redelige.",
        "Alternativer er prøvd og revisjonen er begrunnet."
      ]
    }
  }
];
