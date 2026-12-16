# V41 – lokal oversettelseskø

Avgrenset utkastkø for norsk bokmål, basert på gjenåpnet kildearkiv. Godkjenningsdigest binder utvalgte avsnitt, originalhash, oversetterreferanse og plan. SQLite-reservasjon hindrer dobbel kjøring; feil eller avbrudd holdes for kontroll. Maks åtte avsnitt per runde. Utkast eksporteres med egen digest, separat språkkontroll kreves før eksisterende norsk visningsmodul benyttes. Originalen forblir eneste sitatgrunnlag.

Ingen innebygd oversettelsesmodell, nettverksklient, faktagodkjenning eller produksjonsaktivering. En betrodd operatør må koble til en lokal oversetter; adapterens fravær av nettverk kan ikke håndheves av denne modulen alene. Regresjoner bruker syntetiske data, ikke reell oversettelse. Permanent privat originalarkiv er separat V40.
