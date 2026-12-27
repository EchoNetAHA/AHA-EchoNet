# AHA Notes – lokal Word-import V1
26.12.2026. Utviklingskandidat, ikke produksjonsaktivering. Eierøkten/staging er fortsatt uavklart; tidligere notater endres aldri. Samme editor, nytt dokument-ID i valgt notatbok/mappe.

Brukeren velger Importer Word (.docx), får en eksplisitt forhåndsvisning av tittel, valgt målmappe og eventuelle formatvarsler, og trykker Importer som nytt notat. Avbryt eller bytte mappe/eier forkaster forhåndsvisningen. Ingenting skrives før dette eksplisitte valget. Originalfilen endres ikke, sendes ikke til server, og importen åpnes/redigeres/eksporteres gjennom egen dokumentmotor.

| Støttet | Avgrensning |
| --- | --- |
| OOXML ZIP store og vanlig deflate | Nettleserens DecompressionStream, max 16 MiB fil / 32 MiB utpakket / 8 MiB per del / 256 deler, CRC og lokal/sentral header validert |
| Tittel, avsnitt, overskrift 1–6 og sitat | Tittel fra første native Title; ellers filnavn. Egendefinerte stiler og sideoppsett kan avvike og varsles. |
| Fet/kursiv/understrek/gjennomstreking, hevet/senket, direkte farge, størrelse, kodefont | Begrenset til kjernens marks; avansert formatering varsles |
| Hyperlenker | Trygge HTTP/HTTPS/mailto eller tekst ved internt bokmerke; ingen URI lastes ved import |
| Native punkt-/desimallister, underlister | Andre nummereringsformater/foreldreløse listenivåer avvises; startverdi kan nullstilles med varsel |
| Rektangulære tabeller | Sammenslåtte celler avvises eksplisitt. |
| Bilder, media, makroer, innebygde objekter, overskrifter/bunntekster, kommentarer, fotnoter, felt, sporede endringer, side-/seksjonsskift | Ikke støttet ennå. Dokumentet avvises, ingen skjult tap av innhold. |
| Stort arkiv / annen ZIP / aktive eksterne koblinger / DTD/ENTITY / path traversal / CRC-feil | Avvises før dokumentet opprettes. |

Kontroll: RED manglende ZIP-leser og importknapp; GREEN 26/26 Node-tester. Faktisk lokal native OOXML eksport→import rik struktur eksakt (heading, marks, links, nested list, table, quote, rule), komprimert syntetisk Python-docx standard Word-fil med Unicode, formatering, liste, tabell og eksplisitt sideoppsettvarsel. Avvisning av ekstern template-relasjon, makro, DTD og sporet endring; ZIP sentralsti, falsk CRC, kryptering og falsk utpakket størrelse. Faktisk Chromium 149 på 390/820/1440: eksplisitt forhåndsvisning uten skriving, avbryt, bytte mappe ugyldiggjør preview, import til eksplisitt valgt mappe, gamle notater bevart, ny Word-eksport, aktiv ekstern kobling avvist med 0 eksterne forespørsler, ugyldig ZIP avvist. Også eier-testforløp på tre størrelser: konto bytte fjerner Word-preview, tittel og file input; ingen gammel eierdata i ny DOM. Ingen faktiske brukerkontoer eller notater brukt. Nye browser-regresjoner på eksisterende Chromium/WebKit-suite; WebKit/hele CI og virkelig staging/History Go ingress gjenstår.

Prøvefilene i tests/browser/fixtures er syntetiske generert med python-docx, ikke private eller eksternt nedlastede dokumenter; unsafe fixture er samme prøve med en inert syntetisk ekstern template-relasjon som aldri lastes.
