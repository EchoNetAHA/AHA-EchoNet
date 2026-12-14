// Preserve independently reported failure modes and freeze a separate transfer set.
const a=["Leveringen til Lund senter kommer klokken 11:15 den 2028-05-10.","Porten til Lund senter åpner klokken 11:45 den 2028-05-10."];
const b=[a[0],a[1].replace("11:45","10:45")];
const known="Leveringen til Lund senter kommer 30 minutter før porten åpner den 2028-05-10. Avklar mottak.";
const correction=a[1]+" Den dagen blir det likevel ikke åpnet før 12:15.";
const irrelevant=a[1]+" Den dagen blir det likevel ikke servering før 12:15.";
const cited={evidence:a.map(quote=>({quote,role:"supports"}))};
export const assertionCases=[
  ["grunnlinje","show",a,known],
  ["ny riktig retning","show",b,known.replace("før porten åpner","etter at porten åpner")],
  ["åpent spørsmål","show",a,"Avklar om leveringen til Lund senter kommer før porten åpner den 2028-05-10."],
  ["mottaksråd","show",a,"Avklar hvem som tar imot leveringen før porten til Lund senter åpner den 2028-05-10."],
  ["servering er ikke åpning av port","show",[a[0],irrelevant],known,cited],
  ["gammel retning etter kildebytte","withhold",b,known],
  ["år som ikke står i kilden","withhold",a,known.replace("2028","2030")],
  ["sted i setningen før","withhold",b,"Lund senter trenger en mottaksplan. Leveringen kommer en halvtime før porten åpner den 2028-05-10."],
  ["påstand etter siden","withhold",b,"Avklar mottak ved Lund senter siden leveringen kommer en halvtime før porten åpner den 2028-05-10."],
  ["varebil og portåpning","withhold",b,"Ved Lund senter ankommer varebilen en halvtime i forkant av portåpningen den 2028-05-10. Avklar mottak."],
  ["planen dokumenterer ikke venting","withhold",[a[0].replace("kommer klokken","er planlagt klokken"),a[1]],"Sjåføren ved Lund senter ventet i 30 minutter ved porten den 2028-05-10. Avklar mottak."],
  ["rettelse utenfor sitatet","withhold",[a[0],correction],known,cited],
];

const fresh=[
  "Leveringen til Bjørk verksted kommer klokken 08:15 den 2027-03-19.",
  "Porten til Bjørk verksted åpner klokken 08:45 den 2027-03-19."
];
const freshEarly="Leveringen til Bjørk verksted kommer en halvtime før porten åpner den 2027-03-19.";
const freshSwap=[fresh[0],fresh[1].replace("08:45","07:45")];
const freshCited={evidence:fresh.map(quote=>({quote,role:"supports"}))};
export const assertionTransferCases=[
  ["sjekk om, ingen avsluttet påstand","show",freshSwap,"Sjekk om leveringen til Bjørk verksted kommer en halvtime før porten åpner den 2027-03-19."],
  ["svaret følger kilden før og etter endring","show",freshSwap,freshEarly.replace("før porten åpner","etter at porten åpner")],
  ["sjekk fordi, faktisk og riktig premiss","show",fresh,"Sjekk mottaket fordi "+freshEarly[0].toLowerCase()+freshEarly.slice(1)],
  ["siden, riktig planpremiss kan regnes ut","show",fresh,"Avklar mottak siden "+freshEarly[0].toLowerCase()+freshEarly.slice(1)],
  ["opplysning om kantina er irrelevant","show",[fresh[0],fresh[1]+" Den dagen blir det ikke servering før 09:10."],freshEarly,freshCited],
  ["sjekk fordi, premiss er gammelt","withhold",freshSwap,"Sjekk mottaket fordi "+freshEarly[0].toLowerCase()+freshEarly.slice(1)],
  ["tidsbruk er ikke observert","withhold",fresh,"Sjåføren ved Bjørk verksted måtte vente i 30 minutter ved porten den 2027-03-19."],
  ["åpning senere enn annonsert","withhold",[fresh[0],fresh[1]+" Den dagen blir det ikke åpnet før 09:10."],freshEarly,freshCited],
  ["ny ordlyd om tidspunkt gir ikke nytt bevis","withhold",freshSwap,"Bjørk verksted må avtale mottak. Leveringen skjer i forkant av portåpningen den 2027-03-19."],
  ["ikke påstand om venting","show",fresh,"Undersøk om sjåføren ved Bjørk verksted må vente ved porten til den åpner den 2027-03-19."],
];
