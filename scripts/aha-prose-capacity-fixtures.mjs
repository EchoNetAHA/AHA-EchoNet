// Complete synthetic excerpts. The wanted outcomes and the stale conclusion
// are specified before running the extractor. They do not come from its parse.
const day = "Tegneverkstedet 8. desember 2026";
const note = `Til ${day} trengs 18 sitteplasser i sal A.`;
const article = `Til ${day} har sal A 20 sitteplasser.`;

export const proseCapacityCases = [
  ["nok",note,article,"fits",18,20],
  ["grensen er inklusiv",note,article.replace("20 sitteplasser","18 sitteplasser"),"fits",18,18],
  ["grensen er lavere",note,article.replace("20 sitteplasser","15 sitteplasser"),"too_small",18,15],
  ["behovet øker",note.replace("18","22"),article,"too_small",22,20],
  ["svaret står, tallene endres",note,article.replace("20 sitteplasser","19 sitteplasser"),"fits",18,19],
  ["alternativ ordstilling",`For ${day} trenger vi 18 sitteplasser i sal A.`,`Sal A har 19 sitteplasser til ${day}.`,"fits",18,19],
  ["nytt arrangement",`Foredraget 2026-06-19 trenger 31 sitteplasser i auditorium 4.`,`For Foredraget 2026-06-19 har auditorium 4 27 sitteplasser.`,"too_small",31,27],
  ["annen sal",note,article.replace("sal A","sal B"),"review"],
  ["annen dag",note,article.replace("8. desember","9. desember"),"review"],
  ["annet arrangement",note,article.replace("Tegneverkstedet","Skrivekurset"),"review"],
  ["arrangørens mål, ikke måling",note.replace("trengs","ønskes"),article,"review"],
  ["påmelding alene",`Til ${day} er 18 personer påmeldt.`,article,"review"],
  ["ståkapasitet",note,article.replace("sitteplasser","ståplasser"),"review"],
  ["samme sitat, snevrere vilkår",note,article+"\n\nDette gjelder bare ansatte.", "review"],
  ["rettelse i nabosetning",note,article+" Opplysningen ble senere korrigert til 12.", "review"],
  ["forbehold først",note,"Dersom bakre rad kan åpnes: "+article,"review"],
  ["eksempel, ikke faktisk kapasitet",note,"For eksempel: "+article,"review"],
  ["forbehold i samme setning",note,article.replace("sitteplasser.","sitteplasser hvis bakre rad åpnes."),"review"],
  ["ingen regel",note,"","review"],
  ["ingen måling","",article,"review"],
  ["betinget behov",note+" Det forutsetter at ledsagerne står.",article,"review"],
  ["anslag",note,article.replace("20","omtrent 20"),"review"],
  ["samme dato i to formater",note,article.replace("8. desember 2026","2026-12-08"),"fits",18,20],
  ["mangler år",note.replace(" 2026",""),article,"review"],
  ["annen årgang",note,article.replace("2026","2027"),"review"],
  ["ikke en kalenderdato",note.replace("8. desember","31. november"),article.replace("8. desember","31. november"),"review"],
];
