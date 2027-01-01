# Underfelt i journalistlinjen

Registerversjon 2 deler de 36 saksfeltene i 72 underfelt med stabile ID-er. Dette er første brede inndeling, ikke en uttømmende taksonomi. Hvert underfelt har undersøkelsesspørsmål, eksplisitt anbefalt sakstype og felles kilde-/oppfølgingsgrunnlag fra overfeltet. Videre fagproduksjon skal konkretisere kilder og oppfølging per underfelt; ingen originale kilder eller faktiske hendelser hevdes her.

Underfeltene vises under hvert felt, inngår i søket og kan velges med «Planlegg sak». Valget fyller hovedfelt, første anbefalte sakstype og arbeidstittel. Studenten velger deretter sjanger og forløp før et nytt tre opprettes. Et manuelt bytte av felt eller sakstype fjerner det aktive underfeltvalget, slik at en gammel kobling ikke følger med utilsiktet.

Planens valgfrie `subfieldIds` bevares i eksport/import og kontrolleres mot både valgte felt og sakstype. Eldre planer uten feltet er fortsatt gyldige. Dette endrer ikke eksisterende studieprogresjon eller bevis. Automatisk overføring til nyhetsbyråenes register er fortsatt ikke aktivert; de stabile ID-ene er forberedt for senere eksplisitt integrering.

Kontroll: `node --test tests/aha-journalistlinje.test.mjs tests/aha-journalistlinje-underfelt.test.mjs`. Kontroller også i nettleser at søk etter leiemarked finner Bolig, at knappen fyller planen, og at opprettet/eksportert plan beholder underfeltet.
