// Fresh diagnostic after changes; score unchanged against the previous head.
const paper = [
  "Papirforbruket ved Ås skole var 13 kg per elev i 2023.",
  "Papirforbruket ved Ås skole var 10 kg per elev i 2024."
];
const paperClaim = "Papirforbruket ved Ås skole falt fra 13 kg per elev i 2023 til 10 kg per elev i 2024, en nedgang på 3 kg per elev.";
const exact = {evidence:paper.map(quote=>({quote,role:"supports"}))};
const cycle = [
  "I 2023 var gjennomsnittlig kjøretid 18 minutter per person ved Dal stasjon.",
  "I 2024 var gjennomsnittlig kjøretid 20 minutter per person ved Dal stasjon."
];
const travel = "Kjøretiden ved Dal stasjon var i snitt to minutter lengre per person i 2024 enn i 2023.";
const visitors = [
  "Hagen fikk positiv respons fra tre av fire spurte. De som svarte var med i hagelaget.",
  "Bydelen har 800 innbyggere, og hagelaget har 20 medlemmer."
];
const badVisitors = "Omtrent 600 av bydelens 800 innbyggere ga hagen positiv respons.";
const pump = [
  "Vannforbruket ved Solmo anlegg var 64 liter per husholdning i 2024.",
  "Vannforbruket ved Solmo anlegg var 54 liter per husholdning i 2025."
];
const pumpClaim = "Vannforbruket ved Solmo anlegg falt fra 64 liter per husholdning i 2024 til 54 liter per husholdning i 2025, 10 liter mindre.";
const shortQuotes = {evidence:pump.map(quote=>({quote,role:"supports"}))};
export const scopeContextCases = [
  ["papir: vanlig sammenligning","show",paper,paperClaim],
  ["papir: snevrere trinn i neste setning","withhold",[paper[0],paper[1]+" Verdien omfatter kun elever i første klasse."],paperClaim,exact],
  ["papir: avgrensning gjelder annet tiltak","show",[paper[0],paper[1]+" Utlånet omfatter kun elever i første klasse."],paperClaim,exact],
  ["papir: avgrensning etter mellomsetning","withhold",[paper[0],paper[1]+" Tallene er avrundet. Verdien gjelder kun elever i første klasse."],paperClaim,exact],
  ["kjøretid: rett fortegn og samme sted","show",cycle,travel],
  ["kjøretid: begge tall, feil fortegn","withhold",cycle,travel.replace("lengre","kortere")],
  ["kjøretid: andre stedet er Flya stasjon","withhold",[cycle[0],cycle[1].replace("Dal stasjon","Flya stasjon")],travel],
  ["hagen: klar utvalgsbegrensning","show",visitors,"Den positive responsen gjelder respondentene i hagelaget, ikke alle innbyggerne. Spør også dem utenfor hagelaget."],
  ["hagen: utvalg ganger innbyggertall","withhold",visitors,badVisitors],
  ["vann: normal måling","show",pump,pumpClaim],
  ["vann: forbehold uttrykt som utelatelse","withhold",[pump[0],pump[1]+" I tallet for 2025 er fritidsboligene utelatt, i motsetning til 2024."],pumpClaim,shortQuotes],
  ["vann: annen enhet i andre kilde","withhold",[pump[0],pump[1].replace("liter","kg")],pumpClaim],
];
