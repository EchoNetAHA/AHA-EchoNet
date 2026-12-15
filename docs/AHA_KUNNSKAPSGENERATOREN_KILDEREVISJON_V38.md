# V38 – reparert kildeversjonsbinding og utvidet faglig vurdering

V37 diagnostisk kjøring 49379005733 bekreftet 6/6 unike ankere, 5/6 hasher. RFC 8493 observerte SHA-256 samsvarer nøyaktig med arkivkvitteringen fra V16 (49258075753). Manifestet hadde én feilskrevet bokstav. Rettet manifest, bevart gammel og observert hash i reconciliation. Ingen byteversjon ble godkjent på grunnlag av et avvik.

Tre nye målrettede redaksjonelle forslag fra RFC 8785 §3.1 (Unicode-bevaring, tallområde) og RFC 5280 §6 (valg av tillitsanker). Originaltekster kontrollert i RFC Editors offentlige tekstvisning: https://www.rfc-editor.org/rfc/rfc8785.txt og https://www.rfc-editor.org/rfc/rfc5280.txt. Anker og byteversjon skal bekreftes på nytt av live CI. Ni forslag totalt. V36-metadata beholdes; V38 dokumenteres i denne filen og reconciliation. Tekstanker suppleres med faktisk kildekontekst fire linjer før og syv etter, separat digest. Dette er ikke automatisk faglig verifisering.

Samme PR #1556 beholdes, uten ny parallell integreringsgren. Streng CI forventer ni entydige funn fra fire dokumenter. Ingen nye aktive premisser, ingen uavhengig godkjenning, ingen modellkall eller publisering. 121 grafutdrag er ikke blanket-godkjent.
