# Bildefabrikken V6 — felles originalarkiv

OpenAI og Runway bruker samme private arkivkontrakt. Hver oppgave får egen mappe med original.png og metadata.json (motiv-ID, oppgave-ID, leverandør, modell, leverandør-ID, SHA-256, størrelse, tidspunkt og pending review). Ingen eksisterende mappe eller fil overskrives. Separate oppgaver for samme motiv kan bevares; ordinær kø reserverer fortsatt motiv-ID mot duplikatbestilling. Dette er ikke en funksjon for automatisk ny versjon.

Runway-worker følger den opprinnelige oppgaven med statuslesing, minst fem sekunder mellom lesinger, og et tidsvindu for polling. Én bestilling, ingen automatisk fallback eller retry. Status kan hentes på nytt med recover uten ny bestilling; operatøren må fortsatt avstemme køen. Tidsvinduet begrenser polling, ikke hele nettverkskallet eller leverandørens kjøretid. Et in-flight kall kan fullføres etter stopp.

Nedlasting tillates bare fra eksplisitte serverkonfigurerte HTTPS-vertsnavn, uten redirect, brukernavn/passord, særskilt port eller API-nøkkel. PNG MIME-type, maks 32 MiB, signatur, dimensjoner og sluttmarkør kontrolleres. Dette er ikke full bildevalidering. Ingen signerte URL-er lagres i arkivet. Før live-aktivering må operatøren verifisere leverandørens faktiske output-verter og serverens egress/DNS-kontroll. Listen skal aldri komme fra klienten. Privat vedvarende lagring kreves.

Begge adapterne har samme worker-kontrakt, men serveren må fortsatt binde valgt leverandør/modell til det eksakte godkjente manifestet og prisgrunnlaget. Felles leverandørvelger, konto-/brukerbudsjett, autentisert API, faktisk inventar, visuell kontroll, publisering og UI gjenstår. Ingen betalte kall, deploy eller produksjonsendring.

Test: node --test tests/bildefabrikken-archive.test.mjs
