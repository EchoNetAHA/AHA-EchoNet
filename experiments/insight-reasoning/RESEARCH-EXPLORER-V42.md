# V42 – interaktive forskningstankekart og tankestier

Viderefører det eksisterende V32/V41-forskningspanelet. Ny lokal utforsker åpnes ved brukerklikk. Velg tema, filtrer etter en faktisk foreldrekilde og velg forskningsspørsmål. Kartet viser valgt spørsmål og de foreldrekildene som allerede inngår i eksportert medlemskap. Kildeknappene filtrerer spørsmål; lenker åpner de allerede validerte RFC-kildene. Fullt og delvis medlemskap skilles. Ingen semantisk eller kausal kobling utledes fra likhet, og ingen nye kilder legges til.

Tankestien er kronologisk vurderingshistorikk for det valgte spørsmålet, med forrige/neste, posisjonsvalg, tidspunkt, vurderingsutfall og eventuell tilbaketrekking. Historiske vurderingskilder som ikke er foreldrekilder vises som hendelser, ikke som nye kildekanter eller etablert belegg. Vurderingene er ikke uavhengig verifisert. Dette er et fokusert forskningskart, ikke et fullstendig graf-atlas over all AHA-kunnskap. Eksisterende lister og historikk beholdes.

Ingen ny snapshot-kontrakt, lagring, backend, modellkall, automatisk kildeinnhenting eller skriving. Gamle V32-eksporter fungerer. Filen er fortsatt et datert øyeblikksbilde. Visningen forsvinner når eksisterende panel tømmes eller autentisert snapshot utløper. Filtrering og navigasjon bruker bare lokal, validert eksport. Responsivt oppsett med native select, knapper, fokusgjenoppretting og range. Ingen nye avhengigheter.

Node-integrasjon med faktisk generator-/historikkeksport, og ett nytt Playwright-scenario i eksisterende Chromium- og iPad/WebKit-prosjekt: kildefilter, tidsrekkefølge, tilbaketrekking, tomme resultater, temabytte, bredde og nullstilling. CI, produksjonsaktivering og uavhengig faglig evaluering gjenstår.
