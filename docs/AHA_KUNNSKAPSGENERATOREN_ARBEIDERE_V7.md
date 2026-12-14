# V7 – isolert arbeidsfordeling

V2–V6 er integrert i main via #1488. V7 simulerer fordeling av ti eksisterende kontrolloppgaver på syv roller: research, fagverk, akademi, atlas, sted, leksikon og quality. Alle opprinnelige produksjonssperrer beholdes. Ingen eksisterende oppgave er faglig ferdigstilt; simulated betyr kun gjennomført syntetisk reservasjon/kvittering.

Ren deterministisk tilstandsmaskin med maksimalt tre samtidige leases, én aktiv lease per arbeider og ressurs, avhengighetskontroll, forventet revisjon, tidsfrist, fornyelse, frigivelse og monotont forsøkstoken. Utløpte tokens og gamle revisjoner avvises. Ressursnøkkel er repo+filsti; dette dekker ikke alle semantiske eller kryssfilkonflikter. Ingen nettverk, private data, faktiske parallelle prosesser, modellkall eller publisering. Optimistisk revisjon er ikke atomisk på tvers av prosesser uten transaksjonell lagring. Klokken leveres av simuleringsdriver, ikke betrodd serverklokke. V7 er ikke en driftsklar kø.

Simulert 10/10 oppgaver, topp 3 samtidige reservasjoner, 0 produksjonsjobber. 23 direkte JS-kontroller bestått. Kjør node scripts/knowledge-generator-workers.cjs. Neste V8: vedvarende transaksjonell kø med autentiserte arbeidere, atomisk compare-and-swap, serverklokke, idempotente kvitteringer, retry, driftskontroll og fortsatt sperret publisering.
