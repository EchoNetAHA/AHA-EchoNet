# Bildefabrikken V3 — budsjett og worker

Arbeidsmotoren kan kjøre hele den lokale køen via en injisert adapter. Testadapteren lager kun simulerte referanser; ingen ekte bilder eller leverandørkall.

Budsjettfelt er USD i heltalls milliondeler av dollar. En betalt claim krever en eksplisitt, ikke utløpt autorisasjon med øvre kostnad per bilde, totalramme, valuta, tilbuds-ID og godkjenners identitet. Full kostnadsramme for bestillingen reserveres i samme vedvarende transaksjon som oppgaven markeres running, før worker får den. Reservasjon tilbakeføres ikke automatisk ved uklar status. Nye bestillinger stoppes ved tidsgrense, manuell stopp, utløpt tilbud eller utilstrekkelig budsjett. Worker stopper ved uklar leverandør- eller lagringsstatus, uten ny bestilling.

Viktig: Dette er en intern prototype. Autorisasjonsfeltene er ikke verifisert mot ekte brukeridentitet eller en prisleverandør. De må aldri aksepteres direkte fra en nettleser. Per-bilde-grensen er bare pålitelig dersom et servergenerert, bindende eller konservativt prisgrunnlag omfatter alle kostnadskomponenter og den nøyaktige modellen, kvaliteten, størrelsen og input. Per-jobb-reservasjoner beskytter ikke en samlet leverandørkonto på tvers av jobber. Ingen automatisk refusjon eller avregning. Ingen live-adapter er inkludert.

Før produksjonsaktivering: autentisert server-API; serverbundet autorisasjon/tilbud til eksakt manifest; samlet kontobudsjett; sikker nøkkel- og filhåndtering; kontrollert leverandøradapter med bekreftede priser og tidsfrister; avstemming av faktiske kostnader; test i staging. Et in-flight kall kan fortsatt fullføres etter stopp. Ingen garantert sluttid.

Test: `node --test tests/bildefabrikken-budget.test.mjs`. Alle testpriser er fiktive.
