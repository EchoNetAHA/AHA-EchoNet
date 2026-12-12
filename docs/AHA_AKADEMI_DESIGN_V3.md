# Akademi design V3
Felles mørke AHA-tokens og avgrenset CSS på seks akademiflater. Undervisningsplattformens originale dokumenter, JS, CSS og importmanifest beholdes. Den tilpassede AHA-inngangen beholder relative filstier og eksisterende lokal progresjon. Atlasets kildestil beholdes, med mørke token-overstyringer. Analyseverkstedet får egen seksjon på akademiforsiden; direkte lenke til Klisjéfangeriet åpner riktig fane. Ingen nye backend-, synkroniserings- eller lagringsfunksjoner. Kontroll på Chromium og iPad WebKit samt 390/834 px er lagt til; fysisk iPad og produksjon må fortsatt verifiseres.

V3.1: Første fullkjøring ga 527 beståtte, 1 WebKit-feil og 8 hoppet over. Avgrenset breddekontroll, tekstbryting og intrinsiske grid-/kontrollbredder på akademisidene; ingen global overflow-skjuling. Testen beholder samme breddekrav og skriver nå ut side, viewport og elementer som stikker ut. Ny CI kreves.

## V3.2 – WebKit 390 px

V3.1 CI rapporterte atlasbredde 421 px ved 390 px viewport. V3.2 begrenser resultatgrid, quizens fieldset/legend, svaralternativenes grid, paginering og lange tekster. Ingen global overflow-skjuling. Testen avventer lastede data og kontrollerer fem atlasvisninger samt svarvalg. V4s nyere atlasdata beholdes via integrering med main. Full CI gjenstår.

## V3.3 – native WebKit-kontroller og diagnostikk

V3.2 ga fremdeles 421 px dokumentbredde ved 390 px, mens quizens scrollWidth og clientWidth begge var 356 px. V3.3 avgrenser native select/search-kontroller, forkorter to visningsetiketter med full forklaring utenfor kontrollen, og forbedrer headerens fleksgeometri. Hypotesen om native kontrolltekst er ikke bekreftet. Ved eventuelt nytt avvik logger testen tekstområder, indre overflow og midlertidige isolasjonsmålinger per atlasdel; ingen reduksjon av testkrav eller global overflow-skjuling. V5 er inkludert via main.
