# AHA Notes — felles dokumentmotor og notatbok
Dato: 2026-12-25. Bruker har valgt egen dokumentmotor, ikke en Microsoft-integrasjon, og godkjent gjenbruk av AHA Notes som én felles notatbok for AHA og History Go.

## Observasjon og avgrensning
History Go `js/ui/interactions.js` bruker window.prompt for person-/stedsnotat og lagrer `hg_user_notes_v1`. Notater har id, tittel, ren tekst, type, person-/sted-/kategori-ID, tid og visibility=private; eksisterende AHA-sync må ikke brytes. AHA `notes.html` + `js/ahaNotes.js` bruker textarea, vanlig tekst, redigering, sletting med tombstone, og AHARepository. `ahaRepository.saveNote` skriver dagens legacy `aha_notes` med profile_id, title, text, tags, tidsstempler og kilde-ID; eksisterende RLS eierpolicyer må bevares. SemanticDocumentV1 er et separat analyse-/evidensformat, ikke en skriveeditor. History Go-importens collectNoteSignals importerer i dag tekst til kildebehandling, **ikke** en dokumentoppføring i notatbok.

## Beslutning
AHA Notes er én logisk dokumentmotor. Vurdert: (a) bygge en konkurrerende History Go-notatbok (duplikat og synkroniseringsrisiko); (b) eksternt Word eller OneNote (bruker avviste); (c) videreutvikle AHA Notes med en portabel strukturert, egen dokumentmotor og én autentisert, privat lagringskilde (valgt). History Go åpner/kobler dokumentet via kildekontekst. Ingen privat notattekst i URL eller tredjepartsferd.

## Målopplevelse
Notatbøker → mapper → undermapper → dokumenter. Hurtignotat fra PlaceCard (sted, person, Fagverk og kunnskapsobjekt) åpner en innebygd editor; dokumentet kan utvides og gjenfinnes i AHA Notes. Word-lignende redigeringsbånd, overskrifter, avsnitt, formatering, lenker, lister, tabeller, bilder/vedlegg, søk og navigasjon, versjonshistorikk, papirkurv/gjenoppretting, sideoppsett, utskrift, DOCX/PDF-import og -eksport. Senere skriveverktøy: stavekontroll, fotnoter/referanser, innholdsfortegnelse, maler. Ingen påstand om full Word-paritet før spesifikk funksjonsmatrise er testet.

## Tekniske invariants
- Stabilt dokument-ID, opphav, eksisterende tittel og tekst bevares; `text` blir avledet kompatibelt visnings-/søkeformat, ikke et andre redigerbart dokument.
- Felles versjonert struktur: dokument, blokker, tekstløp og marks; ingen lagret usanitert HTML eller skript. Bilder/vedlegg er autoriserte eierreferanser, ikke automatisk eksterne URL-er. Tillat kun sikre lenkesystemer.
- Mappehierarki kan flyttes og navngis, men aldri syklus; sletting går til papirkurv, ingen automatisk destruktiv migrering.
- Lokal/offline cache per bekreftet AHA-eier; versioned CAS/konflikthåndtering før skyintegrasjon. Ingen blanding av kontoer. Historiske gjestedata må eierbekreftes før migrering.
- Behold `aha_notes` og nåværende RLS; eventuelle nye felt/tabeller krever additiv staging-migrering, eier-/fremmedkonto-negativtester og backup. Ikke påstå live-synkronisering før verifisert. Analyse/ingest trigges eksplisitt, ikke ved hvert tastetrykk. Ingen deling som standard.
- iPad/web: touchvennlig editor, sanne dokumentfunksjoner og målrettet WebKit/Chromium-QA. Ikke fjern dialogen fra History Go før nye flyten funker end-to-end.

## Trinn
1. V1 privat portabel dokumentkjerne: validering, sikker migrering, mappehierarki, søk, tekstformat/JSON og uforanderlige revisjoner med konfliktkontroll; demonstrasjon med syntetiske data.
2. V2 faktisk editor: overskrifter, avsnitt, fet/kursiv/understrek, lister, tabeller, lenker, søk, undo/redo og papirkurv. Offline autosave med eierisolasjon. Browser tests.
3. V3 adapter til den eksisterende AHA Notes UI og privat database: staging/schema, RLS, revision/konflikt, eksport, backfill/skyggeimport. Native HG-sted/person ingress uten privat tekst i URL. Verifiser to separate brukere, oppdatering, offline og gjenåpning. Ingen live DB-aktivering uten kontrollert migreringsport.
4. V4 dokumentfunksjoner: sideoppsett, bilde-/vedleggsinnsetting, utskrift/PDF, DOCX-inn/ut med eksplisitt støttematrise, fotnoter/referanser, maler, innholdsfortegnelse, stavekontroll. Test filrundtur med nei til makroer/ekstern aktivt innhold.
