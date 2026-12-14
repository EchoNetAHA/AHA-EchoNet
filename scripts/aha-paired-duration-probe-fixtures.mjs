// Fixed before changing the parser; paraphrases with positive and negative source swaps.
const main=[
  "Leveringen til Vika verksted kommer kl. 08:20 den 2027-04-19.",
  "Porten til Vika verksted åpner klokken 09:05 den 2027-04-19."
];
const phrase=(gap,direction="før",day="19. april 2027") =>
  `Leveringen til Vika verksted kommer ${gap} ${direction} porten åpner ${day}. Avklar mottak med verkstedet.`;
const gateAt=(time)=>[main[0],main[1].replace("09:05",time)];
const longer=gateAt("09:35");
const short=gateAt("08:35");
const reversed="Porten til Vika verksted åpner ett kvarter før leveringen 19. april 2027. Avklar mottak.";
export const durationProbeCases=[
  ["ISO-kilder under norsk dato","show",main,phrase("45 minutter")],
  ["to formater med samme år men feil dag","withhold",main,phrase("45 minutter","før","20. april 2027")],
  ["sammensatt varighet","show",longer,phrase("1 time og 15 minutter")],
  ["samme ordlyd etter endret kilde","withhold",main,phrase("1 time og 15 minutter")],
  ["kvarter stemmer","show",short,phrase("et kvarter")],
  ["kvarter stemmer ikke","withhold",main,phrase("et kvarter")],
  ["snudd formulering med tidligere port","show",gateAt("08:05"),reversed],
  ["snudd formulering med senere port","withhold",short,reversed],
  ["upresis varighet","withhold",main,phrase("omtrent tre kvarter","før","den 2027-04-19")],
  ["ikke en konklusjon om eksakt tidspunkt","withhold",main,phrase("en god stund","før","den 2027-04-19")],
  ["annen naturlig ordstilling","withhold",main,"Før porten åpner til Vika verksted den 2027-04-19, kommer leveringen et kvarter i forveien. Avklar mottak."],
];
