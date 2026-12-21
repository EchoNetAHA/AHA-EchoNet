# AHA Skrivemotor 2.0 – operatorpilot

Første serverintegrasjon. Av som standard. Ingen leverandørnøkler i klienten. Eksisterende OpenAI-klient og AHA-operatørverifisering gjenbrukes. Ingen Claude-adapter ennå.

## Konfigurasjon (servermiljø)

- AHA_WRITING_ENABLED=true (ikke sett før utrulling og kostnadskontroll).
- AHA_WRITING_AUTH_PUBLIC_KEY: eksisterende AHA Auth publishable/anon key, ikke service role.
- AHA_WRITING_OPERATOR_ID: autorisert operatørs UUID.
- OPENAI_API_KEY og OPENAI_MODEL: eksisterende serverinnstillinger.

POST /api/aha-agent/writing med Authorization: Bearer <AHA access token> og JSON {"schema":"aha.skrivemotor.execute.v1","consent":true,"phase":"draft","prompt":"<gjennomgått skrivebestilling>"}. Faser: plan, draft, revise, review. 32 000 tegn maks, 3500 utdata-tokens maks, 45 sekunders SDK-timeout, ingen SDK-retry, 10 forsøk per UTC-døgn og én samtidig forespørsel per serverprosess. Grensen er ikke global ved flere instanser eller omstart; leverandørbudsjett må konfigureres separat. Leverandørlagring deaktiveres med store:false; det er ikke et løfte om null databevaring hos leverandøren. Kun eksplisitt valgt oppgave, ingen automatisk innsending av læringsbibliotek. Ingen automatisk publisering eller trening.

Versjon 2.1 kobler nettleseren til eksisterende AHAAuth.getSession() og den eksakte godkjente modellserveren fra AHAConfig. Manuell overføring beholdes. Aktiver og test eksisterende pålogging og faktisk modellkall før produksjon. ALLOWED_ORIGINS på serveren må inneholde de nøyaktige godkjente AHA-nettstedene; ikke bruk wildcard. Ingen nye database- eller Auth-innstillinger er endret. Ingen API-nøkkel eller tilgangstoken skal limes inn i skrivebriefen. Testene bruker syntetiske mock-svar og oppretter ingen fakturerbare kall.
