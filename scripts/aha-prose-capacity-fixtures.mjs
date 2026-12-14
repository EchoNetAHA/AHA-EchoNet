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

// A frozen follow-up set: harmless rewrites versus altered meaning.
const demand = "Behovet på Tegneverkstedet 8. desember 2026 er atten sitteplasser i sal A.";
const capacity = "Sitteplasskapasiteten i sal A til Tegneverkstedet 2026-12-08 er tjue.";
export const proseParaphraseCases = [
  ["behovet på, skrevet som ord",demand,article,"fits",18,20],
  ["navngitt kapasitet, skrevet som ord",note,capacity,"fits",18,20],
  ["begge kilder omformulert",demand,capacity,"fits",18,20],
  ["behovet er med to ulike datoformer","Til Tegneverkstedet 2026-12-08 er det behov for atten sitteplasser i sal A.",article,"fits",18,20],
  ["kapasitet uttrykt som det er",demand,"Det er nitten sitteplasser i sal A til Tegneverkstedet 8. desember 2026.","fits",18,19],
  ["trengs med omvendt ordstilling","Det trengs tjueåtte sitteplasser i sal A til Tegneverkstedet 8. desember 2026.",capacity,"too_small",28,20],
  ["plasser under grensen",demand,capacity.replace("tjue","femten"),"too_small",18,15],
  ["entall","Til Tegneverkstedet 8. desember 2026 trengs én sitteplass i sal A.","Det er én sitteplass i sal A til Tegneverkstedet 2026-12-08.","fits",1,1],
  ["omformulert med annen sal",demand,capacity.replace("sal A","sal B"),"review"],
  ["omformulert med annen dato",demand,capacity.replace("12-08","12-09"),"review"],
  ["øvre grense, ikke fast kapasitet",demand,capacity.replace("tjue","opptil tjue"),"review"],
  ["tallet gjelder ledsagere",demand,capacity+"\n\nTallene gjelder bare ledsagerne.","review"],
  ["rettet etter publisering",demand,capacity+" Tallet ble senere rettet til femten.","review"],
  ["det trengs flere enn oppgitt",demand.replace("atten","mer enn atten"),capacity,"review"],
  ["antall ståplasser",demand,capacity.replace("Sitteplasskapasiteten","Ståplasskapasiteten"),"review"],
  ["tidsbegrenset",demand,capacity.replace("tjue.","tjue før klokken sytten."),"review"],
  ["negert kapasitet",demand,capacity.replace("er tjue","er ikke tjue"),"review"],
  ["tentativt behov",demand.replace("er atten","er kanskje atten"),capacity,"review"],
  ["nøytral nabosetning tolkes ikke",demand,capacity+" Møtelederen hilser velkommen.","review"],
  ["omtrent og ikke eksakt",demand,capacity.replace("tjue","cirka tjue"),"review"],
];
