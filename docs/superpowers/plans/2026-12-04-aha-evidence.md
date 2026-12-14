# AHA kildebelegg: første serverkontroll

> Utfør test først, implementer avgrenset, og verifiser før PR.

**Mål:** Avvis synteseforslag der ordrette sitater ikke har noe faglig anker i påstanden, uten å fjerne gode kandidater eller svekke personverngrensene.

**Design:** Bruk eksisterende serverkontroll og eksisterende begrensede valideringsforsøk. Sammenlign påstandens sentrale ord (ikke usikkerhetsfeltet) mot ordrette sitater markert som støtte. Et forbehold er ikke positivt belegg. Ordlikhet er kun en avvisningsregel for åpenbar frakobling, ikke bevis på at en slutning er riktig.

- [ ] Test eksamenspåstanden med bakeri-/biblioteksitat, gyldig to-sitat-syntese, relevante forbehold uten relevant støtte, og avgrenset modellretry uten livekall.
- [ ] Integrer kontrollen i `server/ahaInsightSynthesisStabilityV2.js`. Bruk `semanticContentTokens` fra eksisterende syntesekontrakt; ikke endre responsformat, klientport, lagring, modellbudsjett eller publisering.
- [ ] Kjør målrettede regresjoner og hele Node-suiten; sjekk at eksisterende sky-/write-sperrer er intakte.

**Avgrensning:** V2 validerer i dag én `source_text`. Separat proveniens for et ekte notat/artikkel-par og fysisk iPad-pilot krever videre arbeid. Ikke slå to kilder sammen og fremstill dem som én kilde. Ingen betalte kall.
