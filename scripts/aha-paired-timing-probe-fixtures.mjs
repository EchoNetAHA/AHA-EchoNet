// New topics and wording, frozen before the first measurement.
const wire = [
  "Leveringen til Årnes kulturhus er satt til kl. 06.45 den 2027-02-19.",
  "Porten til Årnes kulturhus åpner kl. 07.10 den 2027-02-19."
];
const early = "Leveringen til Årnes kulturhus er 25 minutter før porten åpner den 2027-02-19. Avtal når mottakeren kan stille.";
const swap = (pair,index,replacement) => pair.map((v,i)=>i===index?replacement:v);
const sourceQuotes = {evidence:wire.map(quote=>({quote,role:"supports"}))};
const second = [
  "Leveringen til Moen verksted er planlagt klokken 13:12 den 2027-04-02.",
  "Porten til Moen verksted åpner klokken 13:12 den 2027-04-02."
];
const equal = "Leveringen til Moen verksted er samtidig som porten åpner den 2027-04-02. Avklar hvem som tar imot sendingen.";
export const timingProbeCases = [
  ["kulturhus: 25 minutters tidsavvik", "show",wire,early],
  ["kulturhus: utdatert svar etter justert åpning", "withhold",swap(wire,1,wire[1].replace("07.10","06.20")),early],
  ["kulturhus: ny konklusjon med samme endrede kilde", "show",swap(wire,1,wire[1].replace("07.10","06.20")),early.replace("25 minutter før","25 minutter etter at")],
  ["kulturhus: utdatert svar etter justert levering", "withhold",swap(wire,0,wire[0].replace("06.45","06.55")),early],
  ["kulturhus: korrigering utenfor sitatet", "withhold",swap(wire,1,wire[1]+" Rettelse: "+wire[1].replace("07.10","08.10")),early,sourceQuotes],
  ["kulturhus: et annet bygg har en annen tid", "show",swap(wire,1,wire[1]+" Porten til Gamle kulturhus åpner kl. 09.00 den 2027-02-19."),early,sourceQuotes],
  ["verksted: levering ved åpning", "show",second,equal],
  ["verksted: åpner dagen etter", "withhold",swap(second,1,second[1].replace("04-02","04-03")),equal],
  ["verksted: hypotetisk åpning er ikke åpningstid", "withhold",swap(second,1,"Det er mulig at "+second[1].replace(/^P/u,"p")),equal],
  ["kulturhus: feil tidsavvik formulert på en annen måte", "withhold",wire,
    "Porten til Årnes kulturhus åpner en halvtime etter leveringen den 2027-02-19. Avtal med mottakeren."],
];
