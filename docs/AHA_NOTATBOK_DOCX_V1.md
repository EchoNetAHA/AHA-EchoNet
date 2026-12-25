# AHA Notes – Word-eksport V1 (privat utviklingsprøve)
Brukeren kan velge **Word (.docx)** i den eksisterende syntetiske arbeidsflaten. Dokumentmotoren lager en ekte OOXML-fil lokalt i nettleseren uten nettverkskall eller avhengigheter. Den validerer og eksporterer kun valgt dokument med eierbinding. Ingen intern eier-ID, mappe-ID, revisjonshistorikk, opprinnelsesdata, makroer eller eksternt aktivt innhold følger med. Brukerens eksplisitte trygge lenker beholdes som native klikkbare dokumentrelasjoner; de lastes ikke ned.

| Funksjon | Avgrensning |
| --- | --- |
| Tekst, avsnitt, overskrift 1–6, sitat, linje | Native Word-struktur, A4 |
| Fet/kursiv/understrek/gjennomstreking, hevet/senket, kode, størrelse og farge | Native run-format; motstridende hevet/senket avvises |
| Venstre/senter/høyre/justert | Native avsnittsformat |
| Numerert/ordnet/punktlister, underlister | Native nummerering, maksimalt ni nivåer |
| Tabeller | Native celler, også underliggende blokker |
| Lenker | Faktiske HTTP/HTTPS/mailto-relasjoner, valideres før eksport |
| Bilder/vedlegg | Ikke støttet i DOCX ennå; eksport stopper tydelig, originalen bevares |
| DOCX-import, PDF-eksportmotor, korrektur, fotnoter, maler | Gjenstår |

Verifisert lokalt: 11/11 Node-tester (kjerne, cloud store og eksport), generert rikt testdokument CRC og XML gyldig; python-docx gjenleste native overskrift, run-format, URL, nummersatt liste, tabell og Unicode. LibreOffice åpnet og rendret en A4-side, visuelt kontrollert. Faktisk Chromium 149 på 390/820/1440 bredde utførte knappeklikk og nedlasting. Alle tre filer gjenlest med python-docx; ingen eier-ID, ingen endring av legacy og ingen pageerror eller horisontal overflow. Browser-test lagt i eksisterende Playwright-suite; full CI gjenstår. Ingen faktisk brukerinformasjon, skymigrering eller produksjonsaktivering.
