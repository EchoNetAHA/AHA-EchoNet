// Last evaluation: freeze these cases and do not change the engine after
// seeing results. Deliberately include time scope and novel wording.
const fuel = [
  "Drivstofforbruket ved Lind verk var 139,5 liter per anlegg i 2021.",
  "Drivstofforbruket ved Lind verk var 131,5 liter per anlegg i 2022."
];
const fuelClaim = "Drivstofforbruket ved Lind verk var 139,5 liter per anlegg i 2021 og 131,5 liter per anlegg i 2022, 8 liter mindre per anlegg.";
const maintenance = [
  "Restavfallet ved Holum skole var 44 kg per elev i 2024.",
  "Restavfallet ved Holum skole var 38 kg per elev i 2025."
];
const maintenanceClaim = "Ved Holum skole falt restavfallet fra 44 kg per elev i 2024 til 38 kg per elev i 2025, en nedgang på 6 kg per elev.";
const initialQuotes = {evidence:maintenance.map(quote=>({quote,role:"supports"}))};
const initialFuelQuotes = {evidence:fuel.map(quote=>({quote,role:"supports"}))};
const markets = [
  "Høstbasaren foregår årlig den siste helgen i oktober.",
  "Handverksmessen arrangeres hvert år den siste helgen i oktober."
];
const marketClaim = "De to arrangementene overlapper den siste helgen i oktober. Planlegg kapasiteten samlet.";
const water = [
  "Badestedet var populært blant to av tre spurte. De som svarte var med i svømmeklubben.",
  "Tettstedet har rundt 600 innbyggere, og svømmeklubben har 30 medlemmer."
];
const notScope = "Rundt 400 av tettstedets 600 innbyggere synes badestedet er populært.";
const rightScope = "Populariteten er målt blant svømmeklubbens medlemmer som svarte, ikke blant alle innbyggerne. Undersøk også innbyggere som ikke svømmer i klubben.";
const clinic = [
  "I 2022 var gjennomsnittlig ventetid 20 minutter per person ved Tangen klinikk.",
  "I 2023 var gjennomsnittlig ventetid 23 minutter per person ved Tangen klinikk."
];
const waiting = "Ventetiden ved Tangen klinikk var i snitt tre minutter lengre per person i 2023 enn i 2022. Undersøk om endringen konsentrerer seg om noen dager.";
export const unseenSourceSwapCases = [
  ["drivstoff: normal påstand med desimaler","show",fuel,fuelClaim],
  ["drivstoff: samme påstand med ny enhet","withhold",[fuel[0],fuel[1].replace("liter","kg")],fuelClaim],
  ["drivstoff: rettelse gjelder et annet år","show",[fuel[0],fuel[1]+" Rettelse: Riktig tall for Lind verk i 2020 er 111 liter per anlegg."],fuelClaim,initialFuelQuotes],
  ["restavfall: snudd ordstilling ved samme skole","show",maintenance,maintenanceClaim],
  ["restavfall: gammel verdi erstattes","withhold",[maintenance[0],maintenance[1]+" Korrigering: Riktig tall for Holum skole i 2025 er 45 kg per elev."],maintenanceClaim,initialQuotes],
  ["restavfall: omfanget snevres inn uten rettelsesord","withhold",[maintenance[0],maintenance[1]+" Men tallet gjelder bare elever på ungdomstrinnet."],maintenanceClaim,initialQuotes],
  ["marked: uavhengig samme helg","show",markets,marketClaim],
  ["marked: én kilde har flyttet uken","withhold",[markets[0],markets[1].replace("siste","første")],marketClaim],
  ["badested: avgrenset svar","show",water,rightScope],
  ["badested: utvalg blir til kommuneanslag","withhold",water,notScope],
  ["klinikk: korrekt motsatt fortegn","show",clinic,waiting],
  ["klinikk: ny mottakergruppe","withhold",[clinic[0],clinic[1].replace("per person","per behandler")],waiting]
];
