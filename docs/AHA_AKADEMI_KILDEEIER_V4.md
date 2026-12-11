# Akademiets kildeeierskap – overgang V4

AHA er valgt som akademiets fremtidige faglige hjem. Denne PR-en flytter siste kontrollerte øyeblikksbilde av Dikotomiatlaset inn i AHA og endrer kun den aktive AHA-visningen; tidligere snapshots forblir intakte.

- Dikotomiatlaset: History-Go PR #7801, commit 2643d94f7ba9a13e8e02c68ef57fe7a0200c982b, 954 artikler, 819 øvingsspørsmål, 3302 kandidatpar, 4 flerleddede kandidater, 14330 forekomster. 24 nye/oppdaterte kildefiler med verifiserte Git-blobhasher. Ingen gamle artikkel-ID-er eller artikkeltekster fjernet.
- Klisjétidslinjen: 1000 punkter og 187 vandringer i AHA V2; filhash er fortsatt identisk med Paradisavisas main 4b10f6642b064acf30643902d3e915e976eb1fd3. Samtlige 1000 referanser gjenfinnes i AHAs uttrykksregister ved kontroll av main 19f4295927ac166a5b59e676c936a08827eea981.
- Klisjébibliotekets kanoniske register: knowledge/klisjebibliotek/nb.json. Språkbibliotekets kanoniske register: knowledge/sprakbibliotek/intake.nb.json. De endres ikke her.
- Akademiets undervisningssnapshot er fortsatt commit 2e3e7d7a6206a0bb3a803ab947df9101579dd5e1. Den originale kilde-PR-en er uendret.

## Overgangsport
1. Bestått CI og publisering av V4. Kontroller siste kildehead på nytt.
2. Dokumenter AHA som eneste redigerbare hovedkilde i History Go, Paradisavisa og akademiets gamle repo; behold stedbundne språkdata og redaksjonelle målinger i respektive prosjekter.
3. Oppdater eventuelle aktive utviklingsoppgaver til AHA; avklar nye commits i kilderepoene før de blir arkivert. Ingen sletting, automatisk sync eller lukking av opprinnelige PR-er i denne pakken.

Innholdet er fortsatt faglig forhåndsvisning. Dette er ikke fullført eierskapsoverføring før overgangsporten er bestått.
