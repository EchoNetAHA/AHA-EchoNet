# AHA – todelt innsiktsmotor / Tankekraft

## Beslutning

Bevar eksisterende kode, kunnskap, lister, stier og produktflater. Skill
assosiativ organisering fra faglig resonnement. Ingen automatisk sletting,
overskriving, migrering eller aktivering i produksjon.

| Eksisterende modul | Ansvar videre | Integrasjonsstatus |
|---|---|---|
| ahaSemanticRetrieval | Lokale nærhets- og begrepssignaler | Koblet til forskningsbro |
| ahaInsightRelationClassifierV2 | Resonans/ekvivalenskandidater | Gjenbrukt via projeksjonsmotor |
| ahaInsightSaturationV2 | Kvalitetsberedskap; senere metningssignaler | Gjenbrukt via projeksjonsmotor |
| ahaSemanticProjectionsV2 | Liste-, sti-, begreps- og tankekartforhåndsvisning | Koblet til forskningsbro |
| ahaKnowledgeGraphIntelligence | Kunnskapshull, lenkeforslag og grafanalyse | Planlagt, ikke koblet |
| metaInsightsEngine | Mønstre, spenninger og tematisk analyse | Planlagt, ikke koblet |
| ahaLists / ahaPaths / ahaMindmap | Brukerens eksisterende organisering | Bevares uendret |
| Tidligere synteseregler | Eventuelle undersøkelseskandidater, ikke sannhetsautoritet | Ikke koblet |
| Ny reasoning-contract og catalog-proposal | Kildebundet resonnement og modellforslag | Eksisterende forskningslag |

## En lokal arbeidsrunde

association-bridge.mjs bruker de faktiske, eksisterende API-ene på en eksplisitt
godkjent snapshot. Maks 64 dokumenter og 64 innsikter per runde; maks 24
undersøkelsesforslag. Kandidater er rangert ved den gamle motorens heuristiske
nærhetsscore, ikke sannsynlighet for sannhet. Kildepar får revisjonsbundne
identiteter. Oppdatert, slettet eller ikke lenger godkjent kilde avbryter
handoff. Ulike URL-er er ikke uavhengighetsbevis.

Eksisterende projeksjonsmotor beholder egen readiness-port. Forslag til nye
lister, stier og tankekart forblir forhåndsvisninger. Ny KI-innsikt kan ikke
markeres som review-ready bare fordi den har en teknisk gyldig resonnementskjede.
Ingen produktwrites eller modellkall er tillatt gjennom denne broen.

Handoff gir eksakte lokale kildeutdrag og spørsmålsforslag. Det er ikke en
modellforespørsel og ikke en ferdig premissmapping. Redaksjonell eller annen
kontrollert premissforberedelse må komme før catalog-proposal.

## Kjøremodell videre

1. Lokal hendelsesutløst arbeidsrunde etter ny/godkjent kunnskap; begrenset
   kø og idempotent behandling av revisjoner.
2. Kandidater for lister/stier i eksisterende forhåndsvisningsflater, senere
   eksplisitt godkjente endringer gjennom eksisterende skriveporter.
3. Kunnskapshull og interessante motsetninger som egne Tankekraft-oppgaver.
4. Selektiv modellbruk etter kilde-, personvern- og kostnadskontroll.
5. Faglig vurderte resultater tilbake til kunnskapsgrunnlaget via bevarte porter.

Denne runden implementerer en enkelt lokal pass og handoff, ikke en
kontinuerlig tjeneste, aktiv bakgrunnsarbeider, synkronisering, automatisk
oppdatering av lister/stier eller automatisk innsiktsgodkjenning. Nettleseren
kan ikke garanteres å kjøre når appen er lukket. En vedvarende kø og eventuell
serverarbeider krever en separat personvern- og ressursbeslutning; privat
materiale må ikke sendes til serveren som følge av denne omorganiseringen.
