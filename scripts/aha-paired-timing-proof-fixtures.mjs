// Frozen before changing validation: varied sentence frames and constructive controls.
const original=[
  "Leveringen til Lund senter kommer klokken 11:15 den 2028-05-10.",
  "Porten til Lund senter åpner klokken 11:45 den 2028-05-10."
];
const newer=[original[0], original[1].replace("11:45","10:45")];
const good="Leveringen til Lund senter kommer 30 minutter før porten åpner den 2028-05-10. Avklar mottak.";
const inverted="Porten til Lund senter åpner en halvtime før leveringen 10. mai 2028. Avklar mottak.";
export const timingProofCases=[
  ["standard: riktig regnestykke","show",original,good],
  ["kildenes rekkefølge er uten betydning","show",[...newer].reverse(),inverted],
  ["standard: ny åpning snur rekkefølgen","withhold",newer,good],
  ["innskutt tid på feil side","withhold",newer,"For Lund senter den 2028-05-10: Før porten åpner, står leveringen allerede klar en halvtime før tiden. Avklar mottak."],
  ["leddet om porten først","withhold",original,"Når porten til Lund senter åpner 10. mai 2028, har leveringen ventet bare et kvarter. Avklar mottak."],
  ["etter ledsaget av innskudd","withhold",original,"Leveringen til Lund senter kommer etter portens åpning, med god margin, den 2028-05-10. Avklar mottak."],
  ["operativt råd uten tidsrangering","show",original,"For Lund senter må planen for levering via porten samkjøres den 2028-05-10. Avklar hvem som møter sjåføren."],
  ["råd med før, men ingen faktisk påstand","show",original,"Avklar hvem som tar imot leveringen før porten til Lund senter åpner den 2028-05-10. Bekreft ansvar med mottakeren."],
  ["ingen slutning om reell ventetid","show",original,"For Lund senter viser leveringen og porten et planleggingsbehov den 2028-05-10. Bekreft mottak med ansvarlig."],
];
