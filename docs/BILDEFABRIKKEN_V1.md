# Bildefabrikken V1 — produksjonsplanlegger

Første trinn er en lokal, skrivebegrenset planlegger. Den kontakter ingen bildeleverandør og starter ingen fakturerbar produksjon.

## Bruk

`node scripts/bildefabrikken-plan.mjs manifest.json batch.jsonl`

Eksempel på manifest (eksempel-ID-er, ikke bekreftet kataloginventar):

```json
{
  "model": "gpt-image-2.5-flare",
  "background": "transparent",
  "quality": "medium",
  "maxImages": 3,
  "existing": [{"project":"fysen","id":"example-existing"}],
  "candidates": [{"project":"fysen","id":"example-missing","prompt":"Full dish on a dark plate, isolated subject."}]
}
```

Planleggeren krever eksplisitt inventar. Den utelater eksisterende ID-er og duplikater innen samme prosjekt, og stopper ved antallsgrensen. Den overskriver ikke utdatafilen. Antallsgrensen er ikke en pengegrense. Inventaret må hentes fra de faktiske prosjektregistrene før planen kan anses komplett. Stilreglene er foreløpige og en jobb har felles bakgrunn og kvalitet; motivets historiske fakta må kontrolleres før bestilling.

## Neste aktiveringsporter

1. Koble verifiserte, lesebaserte inventaradaptere til prosjektene. Reserver stabile ID-er også på tvers av aktive jobber.
2. Opprett vedvarende serverkø med eierkontroll, tilgangsstyring, jobbstatus, avbrudd og revisjonslogg. API-nøkler skal bare ligge på serveren.
3. Koble til OpenAI Batch eller en løpende worker. Batch API har opptil 24 timers behandlingsvindu; to timer kan ikke garanteres. Ingen betalt jobb uten eksplisitt godkjenning og en kontrollert kostnadsramme. Ingen automatisk ny bestilling ved uklar leverandørstatus.
4. Kontroller og lagre genererte bilder privat, koble dem til riktig asset-ID, konverter til prosjektets format og send godkjente bilder til en separat PR. Ingen overskriving eller direkte publisering.
5. Integrer køpanelet i Kunstrommet, med Start, Stopp, fremdrift og gjennomgang. Produksjonen skal ikke være avhengig av en åpen iPad-fane.

Test: `node --test tests/bildefabrikken-plan.test.mjs`.
Leverandørdokumentasjon: https://developers.openai.com/api/docs/guides/batch
