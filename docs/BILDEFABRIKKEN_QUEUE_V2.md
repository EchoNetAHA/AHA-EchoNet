# Bildefabrikken V2 — lokal vedvarende kø

`scripts/bildefabrikken-queue.mjs` er en server-side prototype med én worker, ikke en nettlesertjeneste. Den kaller ingen bilde-API.

- Eksklusiv lås hindrer to prosesser fra å åpne samme lokale kø. Alle oppdateringer serialiseres; snapshot skrives til en midlertidig fil og erstatter den gamle atomisk.
- Stabil prosjekt-/motiv-ID reserveres på tvers av jobber. Kun avbrutte, ubestilte oppgaver kan planlegges på nytt.
- Standard arbeidsvindu er 120 minutter fra første claim. Tidsgrense og Stop hindrer nye bestillinger, men avbryter ikke en allerede sendt bestilling.
- Uavklarte bestillinger beholdes reservert. En tidligere running-oppgave blir uncertain ved gjenåpning. Ved prosesskrasj må operatør kontrollere at prosessen virkelig er avsluttet før en foreldet lås fjernes manuelt. Ingen automatisk låsovertakelse.
- Ready krever en referanse til et lagret resultat; selve filens eksistens og kvalitet må verifiseres i fremtidig adapter.
- Jobben inneholder ikke brukeridentitet, tilgangsstyring, verifisert prisgrunnlag eller økonomisk autorisasjon. Ikke eksponer modulen over HTTP før disse er på plass.
- Lokal lagring må være privat og vedvarende på server; ikke bruk midlertidige eller delte filsystemer. Ingen garanti for overlevelse av diskfeil eller strømbrudd.

Test: `node --test tests/bildefabrikken-queue.test.mjs`.

Neste: autentisert jobb-API, pris- og budsjettreservasjon, ekte prosjektinventar, sikker resultatlagring og leverandøradapter. Ingen kostnader eller publisering før autorisasjon og validering.
