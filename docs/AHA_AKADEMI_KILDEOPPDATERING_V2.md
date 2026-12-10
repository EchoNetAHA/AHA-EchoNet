# Akademi – kildeoppdatering V2
Bygger videre på PR #1346 uten å endre dens testede kildepakke. Originalfilene og manifestene fra første import beholdes.
- History Go, commit 443585596ff7e5b6286a5c351e632cf8b7095e07: oppdatert atlas med 702 redaksjonelle artikler, 567 øvingsspørsmål, 3302 kandidatpar, 4 flerleddede kandidater og 14330 forekomster. 18 nye fagregistre og nytt preview-register er kopiert med identiske Git-blobhasher. Alle gamle artikkel-ID-er og ordlyder for artiklene er bevart.
- Paradisavisa, commit 98db06db0cec44cfe8e8c67e70fe644fc785668d: 1000 punkter, 187 vandringer, 20 temafamilier. Alle 800 gamle punkter er identiske. Tidligere tidslinje beholdes som originalkilde.
- Ny lokal visning bruker oppdatert atlas og tidslinje. Ingen endring i akademiets kurs eller i Klisjébibliotekets uttrykksregister. Ingen endring av faglig godkjenningsstatus. Ingen automatisk synkronisering.
- Kjør full Node og nettleser-CI etter integrasjon. Når #1346 er merget, retarget oppdaterings-PR til main og kontroller siste kildeendringer før endelig publisering.
