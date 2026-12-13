# Innsiktsmotor: modellstyrt kjerne – isolert forsøk

Dette er ikke V3 i produksjon. Ingen eksisterende ruter, biblioteker, personvernvalg,
innsiktsarkiv eller PR #1183 endres. Utgangspunkt er main 72a5c2f.

## Hypotese
En modell som leser begge kilder, formulerer en ny slutning, og får en separat
kritisk vurdering kan gi bedre innsikter enn en voksende katalog med særregler.
Dette er en hypotese, ikke et resultat. Eksakte sitater er nødvendige, ikke
tilstrekkelige. Modellens egen vurdering er ikke uavhengig faglig fasit.

## Forsøk
- Samme kildepar, spørsmål og konfigurerte modell i begge armer.
- Baseline: enkelt direkte svar. Ikke det faktiske ChatGPT-produktet.
- Forsøksarm: modellstyrt kandidat, eksakt kilde-ID/sitat, separat modellkritikk.
- Ingen temaspesifikke regexer, forhåndsproduserte svar eller automatisk omforsøk.
- Maks tre providerkall per sak, inkludert baseline. Ingen SDK-retries.
- Ingen automatisk lagring i AHA. store:false på modellforespørsler er ikke
  en garanti om leverandørens øvrige datahåndtering. Kun offentlige kilder.

## Måling før integrasjon
Frys 100 kildepar med URL, hentet dato, problemstilling og faglig vurderingsgrunnlag.
Fordel over eksempelvis historie, samfunn, økonomi, natur, språk, utdanning og
tverrfaglige problemstillinger. Inkluder irrelevante, motstridende og ufullstendige
par, og bytt én kilde i utvalgte kontrasttilfeller.
Hold minst 40 saker utilgjengelige for promptjustering.
Blind vurdering av begge arms svar, uten etiketter og i randomisert rekkefølge:
nyhetsverdi relativt til kildene, faktisk kildeavhengighet, faglig korrekthet,
avgrensning/usikkerhet og praktisk eller intellektuell betydning.
Gi hvert kriterium 0–2 og registrer alvorlige feil separat.
Avståelse på meningsløse par er positiv; på gode par er det tapt nytte.
Forslag til port: minst 80 % nyttige, korrekte på positive holdout-par,
ingen alvorlig ubegrunnet påstand, og minst 15 prosentpoeng mer nyttige svar
enn baseline. Rapporter også alle feil, antall avståelser, kostnad og ventetid.
Terskler er forslag, ikke målt resultat. Sammenlign også eksisterende V2 som egen arm
før erstatning, med samme kilder og modell der det er mulig.
Hvis hypotesen faller, behold eksisterende system og undersøk annen arkitektur.

## Kjøring
Offline kontrakt: node --test experiments/insight-reasoning/core.test.mjs
Reell modell: installer repoets avhengigheter, konfigurer AHA_RESEARCH_MODEL og
OPENAI_API_KEY uten å committe nøkkelen, sett AHA_PUBLIC_RESEARCH_OPT_IN=yes,
og kjør node experiments/insight-reasoning/run.mjs <corpus.json>.
Format: array av {id, public_sources:true, question, sources:[{id:"A",text,url},{id:"B",text,url}]}.
Utdata går til stdout for separat blind vurdering; ikke publiser rålogger.
Ingen modellkall eller faglig benchmark utført ved opprettelse.
