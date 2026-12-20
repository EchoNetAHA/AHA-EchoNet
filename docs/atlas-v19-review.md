# Dikotomiatlas V19 – avstemming og kildekontroll, 17.12.2026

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
| Avgrensede artikkel- og fasitkontroller mot direkte passasjer | 80 (15 + 65) |
| Direkte publisert abstract inngår / bare abstract | 8 / 7 |
| Tidligere direkte tekstbelegg, ikke ny kontroll | 0 |
| Arkivposter med bare søkeutdrag, fortsatt i kø | 0 |

Fire quizspørsmål er redaksjonelt justert uten å endre ID, fasit eller alternativer: de to tidligere Schütz/Berger–Luckmann-presiseringene er bevart, Masseys flytteeksempel er gjort selvstendig forståelig, og Mannheims eksistensielle bundethet er presisert som en begrensning av gyldighetskrav i den dokumenterte faglige fortolkningen. Tilhørende artikkelfelt er justert med eksakt før/etter-journal.

De 65 nye etterkontrollene dekker alle 64 tidligere søkeutdragsposter og den tidligere direkte etterkontrollerte indikatorposten. Kontrollerte momenter og fasiter støttes av avgrensede passasjer; åtte oppføringer bruker publiserte sammendrag (syv bare sammendrag, én også sekundær fagtekst). Andre bruker direkte primærtekst, tilgjengelige kapittelutdrag eller sekundær faglig fremstilling. Både eldre søkeutdrag og datoer fra første gjennomgang er bevart. Det er ikke gjort fulltekstkontroll av alle verk eller alle enkeltpåstander.

## Reproduksjon

`node scripts/build-aha-atlas-v19-review.cjs NY_FIL.json` (nekter overskriving).
`node tests/aha-akademi-atlas-v19-review.test.cjs` verifiserer kandidat, arkivblobber, remapping, ID-er, tidligere innhold, gamle og nye kildebelegg og deaktivert runtime. Kandidatblob: `68cdbfa8520d2c1d5b0ac945b77a35bce80b5c2d`. SHA256 for kandidatfil: `a323c1af4a885b68f4267cbed9aa3d0985c550dd77788952acaed4fe57fd0299`.

## Neste arbeid

Den avgrensede tekst- og fasitkontrollen av alle 80 tillegg er registrert. Neste steg er samlet redaksjonell vurdering av den eksakte nye kandidatblobben, inkludert de åtte sammendragskontrollene og de øvrige kildebegrensningene; ingen blanket godkjenning av fullverk eller fullstendig faglig dekning. Den foreløpige semantiske grupperingen fra 125D er bevart som redaksjonelt grunnlag, ikke aktivert eller presentert som endelig antall akser.

Aktivering krever ny eksplisitt redaksjonell godkjenning av eksakt kandidat med dokumenterte begrensninger, alle fem CI-kontroller, sikker integrering og separat offentlig SHA256-verifisering. #1439 beholdes åpen og uendret inntil dens arbeid er fullstendig avstemt.

## Aktiveringsbeslutning 20.12.2026

Ovenstående er den historiske gjennomgangen av den inaktive kandidaten. Brukeren svarte «Fortsett» direkte på spørsmålet om aktivering og publisering av den eksakte V19-kandidaten med dokumenterte kildebegrensninger. Beslutningen og eksakte låser er registrert i `knowledge/dikotomiatlas/updates/2026-12-20-v19/UPDATE_MANIFEST.json`.

Den testede kandidatens bytes er uendret og gjenbrukes i den versjonerte aktive filen. [Supplerende kilde- og CI-kontroll](https://github.com/EchoNetAHA/AHA-EchoNet/pull/1655#issuecomment-7893698467) er bevart separat. Ingen ny faglig endring, semantisk overlay-aktivering eller sletting. Full ny CI, sikker integrering og produksjonsverifisering kreves før publisering er bekreftet.
