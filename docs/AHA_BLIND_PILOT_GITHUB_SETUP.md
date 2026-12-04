# Isolert GitHub-kjøring for AHA-blindtesten

Dette oppsettet ligger bare på `test/aha-blind-20261204`. Det
er ikke en deploy, endrer ikke `main` og bruker ikke AHA-produksjonsnøkkelen,
databaser, brukernotater eller andre private kilder. Ikke merge testgrenen.

## Ett steg som krever eierens tilgang

I [repoets miljøinnstillinger](https://github.com/EchoNetAHA/AHA-EchoNet/settings/environments)
opprett miljøet `aha-insight-blind-pilot`. Under Deployment branches and tags,
velg Selected branches and tags og tillat bare grenen `test/aha-blind-20261204`.
Legg en dedikert OpenAI-testnøkkel i **Environment secrets** med navnet
`AHA_BLIND_OPENAI_API_KEY`. Ikke bruk en produksjonsnøkkel eller et
repository secret. Ikke send nøkkelen til andre eller legg den i Git.
Bruk et eget testprosjekt med passende tilgang og kostnadskontroll.

## Selve kjøringen

Oppsettet gjør ingen modellkall før den særskilte markørfilen blir lagt til
via en ny commit på testgrenen. Legg den til **én gang** etter at miljøet er
konfigurert. Ikke slett og gjenopprett grenen, og ikke omkjør arbeidsflyten.
Arbeidsflyten kontrollerer gren, repo, hendelse, forsøk og at markøren ikke
fantes på forrige commit. Den stopper hvis testnøkkelen mangler. Ingen
GitHub-skrivetilgang, ingen modell-omkjøringer og maks 60 kall.

Hent `aha-blind-review` (svar og utfyllingsfil) til vurderingen. Åpne
`aha-blind-unblinding-key` først når vurderingen er låst. Begge artefaktene
inneholder bare syntetiske tekster og modellens svar på disse tekstene.
Tilgang følger repoets GitHub-regler, så bruk aldri private data her.
Rydd opp ved å fjerne den dedikerte testnøkkelen etter testen.

[GitHubs veiledning for miljøer og miljøhemmeligheter](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments).
