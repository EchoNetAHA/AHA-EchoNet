# AHA Notes V925 – Finn og erstatt i et dokument
Privat utviklingskandidat på V923, ingen live- eller databaseaktivering.

## Bruk
Åpne et notat, velg **Finn / erstatt**, skriv tekst og ønsket erstatning, og trykk **Finn treff**. Treffer vises som bokstavelig tekst med valgt forekomst markert med «…» og kontekst. Velg ett treff eller **Erstatt alle**. Erstatning kan være tom (sletter treff). Avkryssing skiller store og små bokstaver. Endring kan angres og gjøres om som én operasjon.

## Kontrakt
- Ren motor søker Unicode-bokstavelig og ikke-overlappende, også over inline-runs i samme tekstblokk og i lister/tabellceller. Aldri på tvers av avsnitt/celler, tittel, vedleggsmetadata, mapper, kilder eller andre dokumenter. Ingen regulære uttrykk fra bruker.
- Omkringliggende run-formatering, tekst og lenker beholdes; erstatningen får første truffede tegns formatering. En lenke arves bare når hele treffet har samme lenke; tom blokk får en tom, uformatert run.
- Maks 256 søketegn, 1000 erstatningstegn, 1000 treff; over grense avvises hele resultatet. Projisert størrelse maksimalt 2 000 000 tegn. Ingen delvis erstatning. Null reelle endringer skaper ingen revisjon.
- Visning med textContent og ingen nettverks-/lagringsarbeid ved forhåndsvisning. Eventuell eldre, allerede skitten redigering ferdigstilles gjennom eksisterende autosave før søk. Erstatning krever eksakt dokument-ID/revisjon, uendrede søkeinnstillinger og eierbundet eksisterende save/CAS. Søk, preview, valg og tekst slettes ved bytte av notat, mappe eller konto, eierens reload og disposisjon. Endret tekst/innstillinger ugyldiggjør treff.
- Ingen ny persistens, schema, auth, grant eller History Go-integrasjon; kommentarer, spor endringer og vedlegg er egne funksjoner som ikke påstås ferdige.

## Kontroller
RED: manglende ren motor og faktisk Chromium 390 manglende Finn-knapp. GREEN: 32/32 fokuserte notebook Node-tester, seks nye søketester inkl 200 deterministiske blandede run-tilfeller. Ekte Chromium149 390/820/1440: tre syntetiske søk/enkelt/alle, case, bokstavelig HTML-tekst, formatering, undo/redo, stale preview, annen note urørt; tre eierøkter med faktisk syntetisk CAS-søk/replace/undo, konflikt og kontoby (pending search+Word preview tømt); tre native DOCX-import/eksport regresjoner. Mobil og desktop forhåndsvisning visuelt kontrollert. Ikke fysisk iPad eller full GitHub CI før kandidatens egen gate; ikke faktisk staging-/produksjonsdata.
