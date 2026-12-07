# AHA Dark Contrast V6 — samlet designkandidat

Status: utviklingskandidat, ikke produksjonsgodkjent.

## Fast visuell standard

- Sort (#080808) på leseflater; lys tekst. Ingen hvite artikkel-, innleggs- eller dokumentflater.
- Større fargede symbolfelt og grafiske seksjonsmarkører; ingen fargekrav til brukerens bilder.
- Varm hvit (#f2f0ec) på utvalgte hovedhandlinger, mørk knappetekst (#151515).
- Gjenbruk eksisterende navigasjon, SVG-system, funksjoner, data og fokusrekkefølge.
- Reduser gjentatte rammer, bruk tydelig typografi og naturlige seksjonsskiller.
- Minst 44 px på de berørte primærhandlingene og arbeidsflatefanene.
- Fysen og authorize-fysen er unntatt; ingen Fysen-repositorieendringer.

## Samlet omfang

V1–V3: Feed, Insta og Samlinger. V4: eksisterende Utforsk AHA-meny. V5: tre eksisterende Home-seksjoner. Dette er samordning av de fem pilotene, ikke en ferdig redesign av alle moduler. Senere: Chat, innsiktsmotor, bibliotek og kreative rom, med egne kontroller.

## Integrasjon og godkjenning

Opprinnelige PR-er #1215, #1218, #1221 og #1223 beholdes til samlet kandidat er verifisert. V4-testens dialoglokator er rettet: dialogen er selv panelet, ikke en forelder til panelet. Testene skal kjøres samlet på Chromium og WebKit, 360/834/1194 px. Kontroller sort bakgrunn, kontraster, synlige lenker, fokusretur, overflow og eksisterende funksjoner. Fysisk iPad/Safari og visuell vurdering gjenstår. Ikke publiser før påkrevde kontroller er grønne.