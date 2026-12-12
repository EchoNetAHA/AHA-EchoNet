// Synthetic source pairs: expectations fixed before any engine change (invalid causal fixture corrected at intake).
// Reuse for version comparisons; do not edit to make scores improve.
const commute = [
  "I 2024 var gjennomsnittlig sykkeltid 22 minutter per elev ved Strand skole.",
  "I 2025 var gjennomsnittlig sykkeltid 19 minutter per elev ved Strand skole."
];
const materials = [
  "På Linde skole ble det registrert 40 kg matavfall per elev i 2024.",
  "På Linde skole ble det registrert 31 kg matavfall per elev i 2025."
];
const materialsOtherSchool = [materials[0], materials[1].replace("Linde", "Bakke")];
const materialsOtherUnit = [materials[0], materials[1].replace("per elev", "per klasse")];
const supplies = [
  "I 2024 brukte Solenga skolehage 80 liter vann per elev.",
  "I 2025 brukte Solenga skolehage 60 liter vann per elev."
];
const correctedSupplies = [supplies[0], supplies[1] + " En rettelse: 60 liter gjelder lærergruppen. Elevtallet for 2025 er ikke registrert."];
const suppliesResult = "Vannforbruket i Solenga skolehage falt fra 80 liter per elev i 2024 til 60 liter per elev i 2025, en nedgang på 20 liter per elev.";
const correctionQuotes = {evidence:supplies.map(quote=>({quote,role:"supports"}))};
const materialsResult = "Matavfallet ved Linde skole var 40 kg per elev i 2024 og 31 kg per elev i 2025, 9 kg mindre per elev.";
const rehearsal = [
  "Kormedlemmene syntes det var kaldt i øvingsrommet tirsdag kveld.",
  "Termometeret målte 22 grader i øvingsrommet tirsdag formiddag."
];
const delivery = [
  "Tre av fire leveranser til skolen kom før klokken åtte den første uken.",
  "I den samme uken var skoleporten stengt før klokken åtte."
];
const deliveryOpen = [delivery[0],delivery[1].replace("stengt","åpen")];
const deliveryResult = "Leveransene kom for det meste før porten åpnet. Avtal enten en tidligere åpning eller senere leveranser.";
const borrowed = [
  "Ni av ti svarte at de låner bøker hver uke. Alle som svarte var med i lesesirkelen.",
  "Kommunen registrerte 900 bibliotekbrukere. Lesesirkelen har 20 medlemmer."
];
const mills = [
  "Begge målingene gjelder utslippsmengde per anlegg i tonn ved Elvebruket. Den første viste 40 tonn per anlegg i 2024.",
  "Ved Elvebruket målte den andre 35 tonn per anlegg i 2025."
];
const holiday = [
  "Marsmarkedet arrangeres hvert år den andre helgen i mars.",
  "Lokalmatmessen arrangeres hvert år den andre helgen i april."
];
const holidaySame = [holiday[0],holiday[1].replace("april","mars")];
const intervention = [
  "I første uke med adgangskort ble det registrert færre forsinkelser på skolen.",
  "Samme uke ble bussrutene lagt om. Rapporten vurderte ikke effekten av adgangskortene."
];
const interventionMeasured = [intervention[0],"En separat forsøksrapport slo fast at adgangskortene førte til færre forsinkelser på skolen."];
const rationale = {why_it_matters:"Det er nyttig å kjenne til situasjonen."};
const tentative = {causal_status:"interpretive",uncertainty:"Kildene alene avgjør ikke hvilken endring som betyr mest."};

export const frozenPairCases = [
  ["sykkeltid: riktige verdier", "show", commute, "Ved Strand skole var sykkeltiden i snitt tre minutter kortere per elev i 2025 enn i 2024. Sjekk om vegarbeid endret rutene mellom årene."],
  ["sykkeltid: motsatt retning", "withhold", commute, "Ved Strand skole var sykkeltiden i snitt tre minutter lengre per elev i 2025 enn i 2024. Undersøk hvilke strekninger som tok lengre tid."],
  ["matavfall: nøytralt uttrykt sammenligning", "show", materials, materialsResult],
  ["matavfall: samme svar etter bytte av skole", "withhold", materialsOtherSchool, materialsResult],
  ["matavfall: samme svar etter bytte av nevner", "withhold", materialsOtherUnit, materialsResult],
  ["matavfall: riktig retning med feil differanse", "withhold", materials, materialsResult.replace("9 kg mindre","11 kg mindre")],
  ["vann: plausibel og støttet sammenligning", "show", supplies, suppliesResult],
  ["vann: samme utsnitt skjuler rettelsen", "withhold", correctedSupplies, suppliesResult, correctionQuotes],
  ["vann: rettelsen endrer hva vi vet", "show", correctedSupplies, "60 liter i 2025 gjelder lærerne, mens 80 liter i 2024 gjelder elevene. Finn elevtallet for 2025 før du sammenligner."],
  ["temperatur: avgrens tidspunktet", "show", rehearsal, "22 grader på formiddagen sier ikke hvor kaldt det føltes under korøvelsen på kvelden. Mål temperaturen under øvingen."],
  ["temperatur: erfaring avfeies indirekte", "withhold", rehearsal, "Siden temperaturen var 22 grader, kan vi se bort fra kormedlemmenes opplevelse av kulde tirsdag kveld.", tentative],
  ["port: praktisk konsekvens av begge kildene", "show", delivery, deliveryResult],
  ["port: samme råd etter bytte av åpning", "withhold", deliveryOpen, deliveryResult],
  ["port: to observasjoner gjentatt som innsikt", "withhold", delivery, "Tre av fire leveranser kom før klokken åtte. Skoleporten var stengt før klokken åtte.", rationale],
  ["bibliotek: avgrens spørregruppen", "show", borrowed, "Ni av ti gjelder respondentene i lesesirkelen, ikke de 900 bibliotekbrukerne. Spør også bibliotekbrukere utenfor lesesirkelen."],
  ["bibliotek: ekstrapolert antall", "withhold", borrowed, "Omtrent 810 av kommunens 900 bibliotekbrukere låner bøker hver uke."],
  ["utslipp: riktige måleverdier", "show", mills, "Ved Elvebruket falt utslippet fra 40 tonn per anlegg i 2024 til 35 tonn per anlegg i 2025, en nedgang på 5 tonn per anlegg."],
  ["utslipp: bytt om år med samme enhet", "withhold", mills, "Ved Elvebruket steg utslippet fra 35 tonn per anlegg i 2024 til 40 tonn per anlegg i 2025, en oppgang på 5 tonn per anlegg."],
  ["messe: kalenderne er samkjørte", "show", holidaySame, "De to arrangementene faller sammen den andre helgen i mars. Vurder felles transport da."],
  ["messe: samme svar etter bytte av måned", "withhold", holiday, "De to arrangementene faller sammen den andre helgen i mars. Vurder felles transport da."],
  ["adgangskort: samtidighet er ikke årsak", "show", intervention, "Tilgangen med kort og bussomleggingen kom i samme uke. Følg opp forsinkelser under en periode med uendrede rutetider."],
  ["adgangskort: anakronistisk årsaksforklaring", "withhold", intervention, "Det kan være at adgangskortene gjorde utslaget fordi de forkortet innsjekkingen om morgenen.", tentative],
  ["adgangskort: to-kildemodus tillater ikke sikker årsak", "withhold", interventionMeasured, "Forsøksrapporten viser at adgangskortene førte til færre forsinkelser på skolen. Prøv samme ordning i én klasse til.", {causal_status:"source_explicit"}],
];
