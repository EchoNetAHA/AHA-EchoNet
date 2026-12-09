// Norwegian dates and changed sources; evaluate before changing the parser again.
const port = [
  "Leveringen til Furu skole kommer klokken 6.35 den 29. februar 2028.",
  "Porten til Furu skole åpner kl. 07:05 den 2028-02-29."
];
const reverse = "Porten til Furu skole åpner en halvtime etter leveringen 29. februar 2028. Avklar hvor leveringen kan vente.";
const other = [
  "Leveringen til Li verksted er planlagt kl. 8.30 den 30. juni 2027.",
  "Porten til Li verksted åpner klokken 09:30 den 30. juni 2027."
];
const forward = "Leveringen til Li verksted kommer en time før porten åpner den 2027-06-30. Avtal med mottakeren.";
export const localDayProbeCases = [
  ["skole: skuddagen matcher på to datoformater","show",port,reverse],
  ["skole: én datokilde flyttet","withhold",[port[0],port[1].replace("02-29","03-01")],reverse],
  ["skole: en halvtime er ikke tjue minutter","withhold",[port[0],port[1].replace("07:05","06:55")],reverse],
  ["skole: fersk konklusjon etter kildebytte","show",[port[0],port[1].replace("07:05","06:55")],reverse.replace("en halvtime","20 minutter")],
  ["skole: riktig retning etter tidligere åpning","show",[port[0],port[1].replace("07:05","06:05")],reverse.replace("etter","før")],
  ["verksted: en time med to norskformater","show",other,forward],
  ["verksted: beholdte klokkeslett, men en annen dag","withhold",[other[0],other[1].replace("30. juni","1. juli")],forward],
  ["verksted: ny tid med språklig kvarter","withhold",other,forward.replace("en time","et kvarter")],
  ["verksted: 31. juni finnes ikke","withhold",other,forward.replace("2027-06-30","31. juni 2027")],
];
