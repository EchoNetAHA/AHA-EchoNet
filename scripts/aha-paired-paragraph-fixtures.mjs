// Freeze before measuring. Include scope moves and comparable exclusions.
const paper = [
  "Papirinnkjøpet ved Hjort skole var 32 kg per elev i 2023.",
  "Papirinnkjøpet ved Hjort skole var 28 kg per elev i 2024."
];
const paperClaim = "Papirinnkjøpet ved Hjort skole falt fra 32 kg per elev i 2023 til 28 kg per elev i 2024, 4 kg mindre per elev.";
const paperQuotes = {evidence:paper.map(quote=>({role:"supports",quote}))};
const time = [
  "I 2024 var gjennomsnittlig saksbehandlingstid 8 minutter per person ved Mo kontor.",
  "I 2025 var gjennomsnittlig saksbehandlingstid 6 minutter per person ved Mo kontor."
];
const timeClaim = "Saksbehandlingstiden ved Mo kontor var i snitt to minutter kortere per person i 2025 enn i 2024.";
const timeQuotes = {evidence:time.map(quote=>({role:"supports",quote}))};
const changed = (pair,suffix) => [pair[0],pair[1]+suffix];
export const paragraphCases = [
  ["papir: identisk grunnlag","show",paper,paperClaim],
  ["papir: målegrunnlag eksplisitt utelatt etter avrunding","withhold",changed(paper," Verdiene ble avrundet til nærmeste heltall. I verdien for 2024 er småskoletrinnet holdt utenfor."),paperClaim,paperQuotes],
  ["papir: forbehold etter del av avsnittet med et annet tiltak","show",changed(paper," Biblioteket innførte nye utlånsregler. Reglene gjelder bare småskoletrinnet."),paperClaim,paperQuotes],
  ["papir: forrige år i artikkelen er ikke den siterte målingen","show",changed(paper," I verdien for 2022 er småskoletrinnet utelatt."),paperClaim,paperQuotes],
  ["papir: avgrensning etter én kort metodesetning","withhold",changed(paper," Innkjøpene ble registrert i et kommunalt regneark. Tallet gjelder bare småskoletrinnet."),paperClaim,paperQuotes],
  ["tid: korrekt sammenligning","show",time,timeClaim],
  ["tid: spørsmål kan ikke oppheve omfang","withhold",changed(time," I målingen for 2025 er personer som fikk manuell behandling ikke inkludert."),timeClaim,timeQuotes],
  ["tid: oppgitt tall tydelig ikke avgrenset","show",changed(time," I målingen for 2025 er personer som fikk manuell behandling ikke utelatt."),timeClaim,timeQuotes],
  ["tid: muntlig uttrykt avgrensning","withhold",changed(time," Men det er bare automatisk behandlede søknader vi har regnet med."),timeClaim,timeQuotes],
];
