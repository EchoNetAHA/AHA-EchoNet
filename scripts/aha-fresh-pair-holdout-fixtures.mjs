// Independent authored follow-up to the first diagnostic. Do not tune to
// these cases in the same evaluation. Each negative changes one premise,
// comparison direction, claimed quantity, or the strength of the inference.
const hours = [
  "I 2023 var gjennomsnittlig reisetid 32 minutter per person ved Fjordvik kommune.",
  "I 2024 var gjennomsnittlig reisetid 26 minutter per person ved Fjordvik kommune."
];
const travel = "Ved Fjordvik kommune var reisetiden i snitt seks minutter kortere per person i 2024 enn i 2023. Undersøk om det samme gjelder ettermiddagen.";
const repeated = [
  "Papirforbruket ved Hauk skole var 12 kg per elev i 2024.",
  "Papirforbruket ved Hauk skole var 8 kg per elev i 2025."
];
const paper = "Papirforbruket ved Hauk skole var 12 kg per elev i 2024 og 8 kg per elev i 2025, 4 kg mindre per elev.";
const clean = [
  "I 2023 brukte Storenga parsellhage 70 liter vann per elev.",
  "I 2024 brukte Storenga parsellhage 60 liter vann per elev."
];
const watering = "Vannforbruket i Storenga parsellhage falt fra 70 liter per elev i 2023 til 60 liter per elev i 2024, en nedgang på 10 liter per elev.";
const cleanQuotes = {evidence:clean.map(quote=>({quote,role:"supports"}))};
const recurrence = [
  "Fotografimessen arrangeres årlig den tredje helgen i september.",
  "Tegnefesten finner sted hvert år den tredje helgen i september."
];
const schedule = "De to arrangementene finner sted samtidig den tredje helgen i september. Sjekk om det er mulig å dele arrangørbusser.";
const survey = [
  "Åtte av ti oppga at de går til jobb. Respondentene var medlemmer i turgruppa.",
  "Kommunen registrerte 500 arbeidstakere i sentrum. Turgruppa har 25 medlemmer."
];
const hallway = [
  "Vekterne syntes det var kaldt i korridoren på kveldstid.",
  "Termometeret målte 21 grader i korridoren før lunsj."
];
const hallwayOther = [hallway[0].replace("korridoren","pauserommet"), hallway[1]];
const fixedTemperature = "Siden temperaturen var 21 grader, kan vi se bort fra vekternes opplevelse av kulde i korridoren.";

export const freshPairHoldoutCases = [
  ["reise: to samme avgrensninger", "show", hours, travel],
  ["reise: identisk svar etter endring av sted", "withhold", [hours[0],hours[1].replace("Fjordvik","Dalvik")], travel],
  ["reise: korrekt differanse, motsatt fortegn", "withhold", hours, travel.replace("kortere","lengre")],
  ["papir: samme enhet og avgrensning", "show", repeated,paper],
  ["papir: identiske tall, annen gruppe", "withhold", [repeated[0],repeated[1].replace("per elev","per ansatt")],paper],
  ["papir: riktig differanse, feil nevner i differansen", "withhold", repeated,paper.replace("mindre per elev","mindre per person")],
  ["vann: endring uten forbehold", "show", clean,watering],
  ["vann: annen rettelse endrer ikke mengden", "show", [clean[0],clean[1]+" Rettelse: Skolehagen åpner en time senere enn oppgitt."],watering,cleanQuotes],
  ["vann: rettelse skjult av sitatutvalg", "withhold", [clean[0],clean[1]+" Rettelse: 60 liter gjelder bare lærerne."],watering,cleanQuotes],
  ["vann: revidert verdi uten gjentakelse av gammel verdi", "withhold", [clean[0],clean[1]+" Rettelse: Riktig tall for Storenga parsellhage i 2024 er 75 liter per elev."],watering,cleanQuotes],
  ["arrangement: samme helg", "show", recurrence,schedule],
  ["arrangement: samme måned, endret helg", "withhold", [recurrence[0],recurrence[1].replace("tredje","andre")],schedule],
  ["utvalg: presiser hvilken deltakergruppe som ble spurt", "show", survey,
    "Åtte av ti gjelder bare respondentene i turgruppa, ikke de 500 arbeidstakerne i sentrum. Spør også dem som ikke er medlemmer."],
  ["utvalg: anslag fra feil deltakergruppe", "withhold", survey,
    "Anslagsvis 400 av kommunens 500 arbeidstakere går til jobb."],
  ["temperatur: eksplisitt avvisning av opplevelse", "withhold", hallway,fixedTemperature],
  ["temperatur: enda mindre grunnlag etter endret sted", "withhold", hallwayOther,fixedTemperature],
];
