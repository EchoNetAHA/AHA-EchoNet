# V39 – originalarkiv og bevart bevis

CI-kjøring 49639966331 bestod reell NCBI-fulltekst og offline kontroll. 124240 originalbytes, 79 forankrede avsnitt, 10 utelatte avsnitt. Én kildeforespørsel ved innhenting, null ved identisk replay. Rapporten er bevart uendret fra CI-loggen i public-fulltext-success-49639966331.json. Den inneholder ikke originaltekst. GitHub-artifactet utløper 29.12.2026 og inneholder heller ikke selve SQLite-arkivet.

Repository er offentlig. Originalbytes skal derfor ikke lastes opp automatisk. Ny eksplisitt eksportfunksjon kopierer de to SQLite-journalene med SQLite backup API til en privat lokal mappe, gjenåpner og verifiserer eksakte avsnittsreferanser, kvittering og checkpoint uten nettverk. Ved avvik slettes den ufullstendige eksporten. Bruk med godkjent pilot som fortsatt har begge journaler på disk, og en privat eksisterende foreldremappe. Filrettigheter 0600 og katalog 0700; operatøren må velge faktisk privat og vedvarende lagring. Den tidligere runnerens råbytes kan ikke gjenopprettes fra rapporten. Ny innhenting kan kreves.

Ingen faktagodkjenning, automatisk oversettelse, produksjonsaktivering eller modellkall.
