# Paradisavisa – isolert redaksjonell AHA-kontekst V1

Åpne versjonert Nyhetsstats-eksport i redaksjonell-analyse.html. Referanser og fagkandidater er ikke primærkildebelegg; velg inntil åtte referanser. Primærkildetekst må være rettighetsavklart, offentlig og maks 8000 tegn. Bruk eksisterende /api/aha-agent/semantic-document og den kanoniske servervalideringen. Ingen parallell motor. Ingen personlig kildehistorikk, localStorage, Chamber eller Meta-skriving. Ingen kall ved import; et eksplisitt analysekall med godkjent adresse og kostnadssamtykke er nødvendig. Resultatformat aha.paradisavisa.editorial-result.v1 inneholder semantisk respons, kildeidentitet/hash og referanse-ID-er; det er et internt arbeidsdokument, ikke publisert kunnskap. Neste steg: verifisert mottak i Paradisavisas reviewPacket, kontrollert publiseringsbeslutning og live transporttest mot godkjent motor. Ingen live test eller produksjonspublisering er utført i denne pakken.

## Håndtering på nettbrett

Motorens standardadresse hentes fra eksisterende ahaConfig.js. Ingen analysekall skjer ved innlasting. Etter vellykket analyse kan redaksjonen eksportere resultatet og den eksakte originalkildefilen separat. Originalen holdes i arbeidsrommets minne, hashkontrolleres mot resultatet og lastes bare ned ved eksplisitt klikk. Ingen automatisk lagring. Filimport har sekvensvern slik at en treg gammel import ikke overskriver en nyere. Live helse og betalt analyse er ikke verifisert.

Samordnet med analysefokus for ideologiske premisser i main; ingen av de to arbeidsflytene fjernes.

## Tidsoppløsning

Importen godtar eksisterende årspunkter `{year,value}` uendret, og eksplisitte `frequency: monthly` / `quarterly` med `{period,value}` i format YYYY-MM / YYYY-Qn. Streng kronologisk rekkefølge og unike perioder; negative verdier krever `value_domain: signed`. Ingen konvertering til årsgjennomsnitt. Referansestatus og krav om primærkilde, eksplisitt analysekall og redaksjonell godkjenning er uendret.
