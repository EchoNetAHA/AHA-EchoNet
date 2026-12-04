# Blindtest: hva tilfører to kilder?

Dette er et verktøy for evaluering, ikke en produksjonsport. Det bruker ti
faste syntetiske kildepar: seks hvor en konkret tolkning eller beslutning
kan endres, og fire hvor sammenstilling bør avstå (ulik aktivitet, ord med
ulik betydning, duplikat og tall med ulike enheter).

## Før/etter-oppsett

Før er nåværende instruks i PR #1183 ved `552b000`. Prøv følgende tillegg
som testvariant, ikke som produksjonsendring:

> Før du skriver innsikten, identifiser den opplysningen bare notatet
> gir, og den opplysningen bare artikkelen gir. Formuler én ny slutning
> som faller bort eller endres vesentlig hvis hver av disse opplysningene
> skjules etter tur. To referater ved siden av hverandre teller ikke.
> Si hva slutningen konkret endrer i en vurdering, beslutning eller
> undersøkelse. Ikke bland måleenheter, tidspunkt, grupper eller skala.
> Dersom kildene ikke endrer en slik slutning, avstå. Dette er en
> intern sjekk; returner bare eksisterende svarformat.

Kjør samme modell, innstillinger, språk og oppgavetekst på begge
versjoner. Bare instruksen under test skal endres. For hver versjon,
kjør samme oppgave med begge kilder, bare notatet og bare artikkelen.
I enkildekontrollene er oppgaven å finne best mulig underbygd slutning
fra det som er tilgjengelig, ikke å bevise at to kilder er nødvendig.
Ikke bruk kildeparporten på en enkildekontroll. Lås utvalg og kriterier
før modellkall. Hele matrisen er 60 svar før eventuelle nye forsøk.
Dette verktøyet sender ingen nettverksforespørsler.

## Bruk

1. Skriv ut kildebanken med
   `node scripts/aha-paired-blind-evaluation.mjs cases`.
2. Lag en JSON-fil med `provenance` lik `model-capture` (eller
   `synthetic-smoke` for håndskrevne testdata), `config` med strenger
   `model`, `settings`, `beforeRevision` og `afterRevision`, og
   `cases` med én rad per kildepar. Raden har `id`, `before` og
   `after`, og hver versjon har `both`, `noteOnly` og `articleOnly`.
   Hvert svar har `status`: `answer` med
   `answer: {insight, implication, uncertainty, evidence: [{source, quote}]}`,
   `abstain` for planlagt tomt svar, eller `error` for f.eks. kvote og
   timeout. Bruk `note` og `article` som kildenavn. Behold avslag og
   feil; ikke velg ut beste av flere forsøk.
3. Kjør
   `node scripts/aha-paired-blind-evaluation.mjs pack capture.json utskrift`.
   Del bare `review.json` og `ballot.json` med den som vurderer.
   Ikke del fasit eller versjonsinformasjon. Opaque koder og rekkefølge
   lages på nytt hver gang. Ikke bruk merkede svar som røper versjon.
4. Vurder de seks feltene i hvert svar med en kort begrunnelse:
   - **grounded:** Ordrette sitater ved riktig kilde, og slutningen holder
     for omfang og begrensninger.
   - **requiresNote / requiresArticle:** Skjul den navngitte kilden og
     vurder om slutningen mister et nødvendig premiss i hver prøve.
   - **notInNoteOnly / notInArticleOnly:** Gir noen av de faktiske
     enkildesvarene allerede samme slutning med samme praktiske
     konsekvens? Da er feltet false.
   - **changesDecision:** En konkret, underbygd endring i tolkning eller
     handling. Å plassere to referater i samme setning er ikke nok.
5. Kjør
   `node scripts/aha-paired-blind-evaluation.mjs score utskrift/PRIVATE-key.json utskrift/ballot.json`.
   Se på nyttige funn, riktige avståelser, feilaktige svar og ufullstendige
   forsøk hver for seg. Et tomt svar får bare poeng der tomt er riktig.
   Nettverks- og modellfeil blir ikke tatt som velbegrunnet avståelse.

Fem automatiske tester verifiserer blindingen og poengberegningen med
syntetiske, kjente forventninger. De må ikke brukes som en rapport om
hvordan modellen presterer. Foreslått første mål: forbedre antallet
nyttige funn uten å slippe gjennom flere svake svar eller miste en
riktig avståelse. Les hvert avvik før bruk utenfor test.

## Innsamling med AHA-koden, uten produksjonsendring

`node scripts/aha-paired-blind-capture.mjs plan` er gratis og viser
om modell og nøkkel er konfigurert, uten å skrive ut nøkkelen. Denne
innsamleren kjører serverens faktiske format- og kildekontroller lokalt.
Kandidaten i «etter» får én ekstra instruks om å fjerne én kilde om gangen;
alt annet er identisk mellom versjonene. Enkildekontrollene endres ikke.
Scriptet inneholder kun syntetiske kilder og bruker ingen produksjonsdata.

Etter eksplisitt godkjenning, i et testmiljø der `OPENAI_API_KEY` og
`AHA_BLIND_MODEL` allerede er satt sikkert, kan man kjøre
`node scripts/aha-paired-blind-capture.mjs run RUN_AHA_PAIRED_BLIND_60 capture.json`.
Dette har et tak på 60 faktiske forespørsler, 480 ut-tokens per forespørsel
og ingen automatiske omkjøringer. Det stanser ved første leverandørfeil.
Et svar motoren avviser, en ufullstendig respons og en leverandørfeil
registreres som feil, ikke som en bevisst avståelse. Resultatet kan så
brukes direkte med `pack`. Ikke legg modelleresponser eller fasit i Git.

Innsamleren er testet med simulert leverandør. En bekreftet forbedring
krever ekte svar og blind vurdering; en vellykket tørrkjøring er ikke
bevis for modellkvalitet.
