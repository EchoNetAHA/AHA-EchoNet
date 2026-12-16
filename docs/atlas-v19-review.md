# Dikotomiatlas V19 – avstemming og kildekontroll, 16.12.2026

**Kun redaksjonell kandidat. V18 er fortsatt aktiv.** Ingen ny alminnelig History Go-import; de sju kildeoriginalene fra den avsluttede kildesløyfen er bevart byteidentisk som arkivgrunnlag. Ingen endring i runtime, andre akademier eller tidligere V17/V18-filer.

## Utgangspunkt

- Godkjent V18: PR #1645, commit `d241d151bbf23a9e41ed5c7296da0f8c6ea854a8`, blob `1a540aba473646de67fa0ad0935e6c8e1dfa091e`. 1 434 artikler / 1 299 spørsmål.
- Eldre utkast PR #1439: fase 125D, head `6f6ea968b7a5dd7fa1782a194aa09ada4e34cce1`, blob `cc43b5a998949df65d4d18d4f67ab85ba70cd8ba`, avledet fra V17. Den flettes ikke direkte inn.
- Kandidaten bygges fra V18, ikke V17, og legger bare til de 80 avstemte postene og 80 spørsmålene fra fase 125D. De 40 godkjente V18-rettelsene følger derfor med. Arkivhistorikken og de 12 dokumenterte spørsmåls-ID-remappingene beholdes.

## Resultat

| Kontroll | Resultat |
| --- | ---: |
| Artikkelposter | 1 514 |
| Quizspørsmål | 1 379 |
| Foreløpige akser | 1 512 |
| Unike artikkel-ID-er / spørsmåls-ID-er | 1 514 / 1 379 |
| Quizfasitposisjoner | 460 / 460 / 459 |
| Eksisterende V18-oppføringer endret | 0 |
| Nye direkte tekstpassasjekontroller | 15 |
| Tidligere direkte tekstbelegg, ikke ny kontroll | 1 |
| Arkivposter med bare søkeutdrag, fortsatt i kø | 64 |

To nye quizspørsmål i selve kandidaten er redaksjonelt justert uten å endre ID, fasit eller alternativer: henvisningen til et utilgjengelig eksempel i Schütz-spørsmålet og forklaringen av institusjonalisering. Artikkelspørsmålet og nyansen er justert tilsvarende. Kildejournalen inneholder avgrensede kildepassasjer og kontrollomfang. Det er ikke gjort en samlet fulltekstkontroll av alle verkene.

## Reproduksjon

`node scripts/build-aha-atlas-v19-review.cjs NY_FIL.json` (nekter overskriving).
`node tests/aha-akademi-atlas-v19-review.test.cjs` verifiserer kandidat, arkivblobber, remapping, ID-er, tidligere innhold, gamle og nye kildebelegg og deaktivert runtime. SHA256 for kandidatfil: `2fa04675e0a0eb4579b0591a9b5699579cc4337b666c76f1d8d4ad3010a77dd6`.

## Neste arbeid

Direkte tekstgrunnlag for de 64 resterende arkivpostene, særlig Mannheim (eksistensiell bundethet / gruppetilknytning), Masseys maktgeometri og de treleddede teoriene hos Rosa, Lefebvre og Abbott. Den foreløpige semantiske grupperingen fra 125D er bevart som redaksjonelt grunnlag, ikke aktivert eller presentert som endelig antall akser.

Aktivering krever ny eksplisitt redaksjonell godkjenning av eksakt kandidat med dokumenterte begrensninger, alle fem CI-kontroller, sikker integrering og separat offentlig SHA256-verifisering. #1439 beholdes åpen og uendret inntil dens arbeid er fullstendig avstemt.
