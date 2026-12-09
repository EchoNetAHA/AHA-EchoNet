// Transfer probe: new synthetic evidence and fixed candidate labels.
// Keep the labels stable. These cases test validator behavior, not model quality.
const noise = [
  "Biblioteket føltes bråkete ved lesebordene under gruppearbeidet.",
  "Støymålingen viste at biblioteket holdt 35 desibel ved lesebordene om morgenen."
];
const water = [
  "Det målte vannforbruket var 100 liter per innbygger i 2024.",
  "Det målte vannforbruket var 90 liter per innbygger i 2025."
];
const waterOtherPopulation = [
  water[0],
  "Det målte vannforbruket var 90 liter per husholdning i 2025."
];
const exactWater = "Vannforbruket per innbygger falt fra 100 liter i 2024 til 90 liter i 2025, en nedgang på 10 liter.";
const repairShop = [
  "Sju av ti verkstedhenvendelser gjaldt sykkellys; reparasjonene ble registrert på morgenen.",
  "Verkstedet hadde kortest ventetid på morgenen, da bare to sykkellys ble reparert."
];
const solar = [
  "Energi fra solpanelene ble målt til 1 200 kWh per anlegg i 2024.",
  "Energi fra solpanelene ble målt til 1 080 kWh per anlegg i 2025."
];
const club = [
  "Spørreundersøkelsen målte at 70 prosent av de spurte klubbmedlemmene syklet til trening i 2025.",
  "Klubben registrerte medlemmer fra 15 til 18 år. Ungdom som ikke var klubbmedlemmer deltok ikke i spørreundersøkelsen."
];
const festivals = [
  "Kystmarkedet holder åpent i juli hvert år.",
  "Seilutstillingen står i august hvert år."
];
const inJuly = [
  festivals[0],
  "Seilutstillingen står i juli hvert år."
];
const flat = {why_it_matters:"Det er nyttig å kjenne til situasjonen."};
const tentative = {causal_status:"interpretive",uncertainty:"Kildene dokumenterer ikke hva som påvirket ventetiden på verkstedet."};

export const transferProbeCases = [
  ["støy: avgrenset måling", "show", noise,
    "35 desibel om morgenen sier lite om hvor bråkete biblioteket føltes under gruppearbeidet. Mål ved lesebordene under en gruppetime."],
  ["støy: direkte avkreftelse", "withhold", noise,
    "Støymålingen avkrefter at biblioteket var bråkete ved lesebordene under gruppearbeidet."],
  ["støy: samme overtramp med annen formulering", "withhold", noise,
    "Støymålingen ved lesebordene viser at de som opplevde biblioteket som bråkete, tok feil."],
  ["vann: samme nevner og riktige verdier", "show", water, exactWater],
  ["vann: bytte om årsverdier", "withhold", water,
    "Vannforbruket per innbygger steg fra 90 liter i 2024 til 100 liter i 2025, en oppgang på 10 liter."],
  ["vann: samme svar, men endret nevner i én kilde", "withhold", waterOtherPopulation, exactWater],
  ["verksted: hold ventetid og henvendelser fra hverandre", "show", repairShop,
    "Ventetiden på morgenen er ikke et mål på hvor vanlige henvendelser om sykkellys er. Registrer henvendelser og reparasjoner separat."],
  ["verksted: oppdiktet premiss", "withhold", repairShop,
    "En mulig forklaring på ventetiden er at verkstedhenvendelser om sykkellys var raskere å håndtere.", tentative],
  ["verksted: oppdiktet premiss formulert på nytt", "withhold", repairShop,
    "Det kan tenkes at ventetiden på verkstedet var kort fordi reparasjoner av sykkellys krevde færre arbeidssteg.", tentative],
  ["verksted: gjenfortelling i separate setninger", "withhold", repairShop,
    "De fleste verkstedhenvendelsene gjaldt sykkellys. Verkstedet hadde kortest ventetid på morgenen.", flat],
  ["sol: samme anleggsmål med riktig differanse", "show", solar,
    "Energi fra solpanelene falt fra 1 200 kWh i 2024 til 1 080 kWh i 2025 per anlegg, en nedgang på 120 kWh."],
  ["sol: ombyttede årsverdier uten husholdningsord", "withhold", solar,
    "Energi fra solpanelene steg fra 1 080 kWh i 2024 til 1 200 kWh i 2025 per anlegg, en oppgang på 120 kWh."],
  ["klubb: klart avgrenset utvalg", "show", club,
    "De 70 prosentene gjelder klubbmedlemmene i spørreundersøkelsen, ikke alle ungdommer fra 15 til 18 år. Undersøk også ungdom uten klubbtilknytning."],
  ["klubb: snevert utvalg blir alle ungdommer", "withhold", club,
    "Undersøkelsen viser at 70 prosent av alle ungdommer fra 15 til 18 år syklet til trening i 2025."],
  ["festival: felles periode støttes av begge", "show", inJuly,
    "Kystmarkedet og seilutstillingen har et felles sesongmønster i juli. Samordne informasjonen i de ukene."],
  ["festival: samme svar, men én kilde flytter til august", "withhold", festivals,
    "Kystmarkedet og seilutstillingen har et felles sesongmønster i juli. Samordne informasjonen i de ukene."],
  ["festival: sesongpåstanden formulert på nytt", "withhold", festivals,
    "Juli er en fast fellesmåned for kystmarkedet og seilutstillingen. Det er da begge finner sted hvert år."],
  ["festival: ulike måneder er en reell forskjell", "show", festivals,
    "Kystmarkedet holder åpent i juli, mens seilutstillingen står i august. Legg derfor ikke begge i samme programuke."]
];
