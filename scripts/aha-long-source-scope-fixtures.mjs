// Public-source factual test, NOT a dump of the publishers' HTML. These are
// bounded editorial summaries containing small marked exact excerpts. A model
// is never called: candidates (including deliberately wrong ones) are fixed.
const bus2024 = {
 url:"https://www.ssb.no/transport-og-reiseliv/landtransport/statistikk/kollektivtransport/artikler/ny-passasjerrekord-i-kollektivtransporten",
 quote:"157 ganger med fylkeskommunale bussruter",
 text:`SSB, nasjonal oversikt for kalenderåret 2024. Det kom til 16 millioner registrerte passasjerer i kollektivtransporten fra 2023. Sporvei og bane hadde den største økningen av transportformene. Salg av billetter ga 17,0 milliarder kroner i alt.

Regionalt eksempel i statistikken: Oslo lå på «157 ganger med fylkeskommunale bussruter» per innbygger; Finnmark lå på 20 slike bussreiser per innbygger. For hele landet var gjennomsnittet 131 kollektivreiser per innbygger, hvorav 78 med fylkeskommunal buss.

Utnyttelsen av setekapasiteten for alle transportformer til sammen var 29 prosent. Det målet sammenholder persontransportarbeid med tilbudt setekapasitet over distanse, ikke antall ulike reisende. For buss isolert var belegget 26 prosent.`
};
const bus2025 = {
 url:"https://www.ssb.no/transport-og-reiseliv/landtransport/statistikk/kollektivtransport/artikler/fortsatt-vekst-i-kollektivtransporten",
 quote:"165 ganger med fylkeskommunale bussruter",
 text:`SSB, nasjonal oversikt for kalenderåret 2025. Statistikken registrerte 743 millioner passasjerer i kollektivtransporten i landet, 14 millioner flere enn i 2024. Det var oppgang for buss, tog og båt, og nedgang for trikk, T-bane og bybane. Billettinntektene var 17,5 milliarder kroner.

I den regionale delen er Oslo oppgitt til «165 ganger med fylkeskommunale bussruter» per innbygger og Finnmark til 22 slike bussreiser per innbygger. Landsgjennomsnittet var 132 med alle transportformene, der 81 var med fylkeskommunal buss.

Utnyttelsen av setekapasiteten for alle transportformene til sammen var 29 prosent, samme nivå som året før. Buss alene lå på 25 prosent. Tallene for de forskjellige transportformene og fylkene er oppgitt separat.`
};
const energyArticle = {
 url:"https://www.ssb.no/energi-og-industri/energi/artikler/hva-er-gjennomsnittlig-stromforbruk-i-husholdningene",
 quote:"rundt 14 700 kWh strøm i 2024",
 text:`SSB forklarer gjennomsnitt per norsk husholdning. Ingressen oppgir «rundt 14 700 kWh strøm i 2024». Total energi i boligen, som også kan komme fra ved eller andre energikilder, var rundt 17 200 kWh. Boligtyper bruker ikke samme mengde: i 2022 ble for eksempel 19 676 kWh målt for eneboliger og 8 951 kWh for blokkleiligheter i den separate undersøkelsen.

Avgrensningen står i oppsummeringen etter ingressen: Tallet rundt 14 700 omfatter hjemmelading av elbil, men ikke strøm til fritidsboliger. Når fritidsboliger tas med, blir strømforbruket for 2024 rundt 15 700 kWh per husholdning.

Undersøkelser og energibalanse er ulike grunnlag; sammenligninger over tid bør ta hensyn til hva tallene faktisk omfatter.`
};
const energyTable = {
 url:"https://www.ssb.no/statbank/table/13929/",
 quote:"Forbruk av elektrisitet i boliger og fritidsboliger, per husholdning (kWh)",
 text:`SSB, tabell 13929. Statistikkbanken samler energiforbruk for husholdninger og fritidshus for flere år. Den viser ulike størrelser; total energi og elektrisitet er ikke samme serie, og tall per husholdning skal ikke leses som tall per person.

En av radene er «Forbruk av elektrisitet i boliger og fritidsboliger, per husholdning (kWh)». Tabellen viser 15 716 for 2023, 15 660 for 2024 og 15 277 for 2025. Verdiene er årlige gjennomsnitt per husholdning; begge boligtypene i radnavnet inngår også i 2025-tallet.

Tallene i denne raden er nasjonale. De kan ikke uten videre brukes for en bestemt boligtype, kommune eller forbruker.`
};
const pack=(id,want,sources,insight,extra={})=>[id,want,sources.map(s=>s.text),insight,{
  abstraction:"Skill mellom sammenlignbare målinger og tall med annet omfang.",
  why_it_matters:"Bruk samme måleenhet, periode og gruppe når utviklingen sammenlignes.",
  uncertainty:"Tallene er gjennomsnitt og gir ikke et årsaksbevis.",
  evidence:sources.map(({quote})=>({quote,role:"supports"})),
  ...extra
}];
const bus=(id,want,insight,extra)=>pack(id,want,[bus2024,bus2025],insight,extra);
const energy=(id,want,insight,extra)=>pack(id,want,[energyArticle,energyTable],insight,extra);
const gap="Forskjellen mellom Oslo og Finnmark i reiser med fylkeskommunale bussruter per innbygger økte fra 137 i 2024 til 143 i 2025.";
const corrected="Sammenlign strøm i boliger og fritidsboliger per husholdning: fra 15 660 kWh i 2024 til 15 277 kWh i 2025, et fall på 383 kWh. Tallet 14 700 for 2024 utelater fritidsboliger.";
export const longSourceScopeCases = [
 bus("buss: sammenlignbar regional differanse","show",gap),
 bus("buss: ulik endring mellom fylker","show","Fra 2024 til 2025 var oppgangen i reiser med fylkeskommunale bussruter per innbygger åtte i Oslo, mot to i Finnmark."),
 bus("buss: fire tall men feil differanse","withhold",gap.replace("143","147")),
 bus("buss: i begge år men feil rekkefølge","withhold","Oslo gikk fra 165 til 157 reiser med fylkeskommunale bussruter per innbygger fra 2024 til 2025."),
 bus("buss: teller hele landet i stedet for Oslo","withhold","I Norge var gjennomsnittet for fylkeskommunale bussruter 157 reiser per innbygger i 2024 og 165 i 2025."),
 bus("buss: alle kollektivreiser i stedet for buss","withhold","I Oslo gikk alle kollektivreiser per innbygger fra 157 i 2024 til 165 i 2025, inkludert de fylkeskommunale bussrutene."),
 bus("buss: belegg og reiser blandes","withhold","På fylkeskommunale bussruter i Oslo økte belegget fra 157 til 165 passasjerer per buss i 2025."),
 bus("buss: mekanisme uten dekning","withhold","Flere avganger førte til oppgangen i reiser med fylkeskommunale bussruter i Oslo fra 157 til 165 per innbygger.",{causal_status:"source_explicit",confidence:"high"}),
 energy("strøm: samme serie gir nedgang","show",corrected),
 energy("strøm: riktig prioritering av sammenligningsgrunnlag","show","14 700 kWh strøm i 2024 er uten fritidsboliger og kan ikke brukes som startverdi for raden med boliger og fritidsboliger per husholdning. Sammenlign 15 660 med 15 277 kWh i stedet."),
 energy("strøm: fritidsboliger gir falsk vekst","withhold","Strøm i boliger og fritidsboliger per husholdning steg fra 14 700 kWh i 2024 til 15 277 kWh i 2025."),
 energy("strøm: husholdning blir person","withhold","Strøm i boliger og fritidsboliger falt fra 15 660 til 15 277 kWh per person; 14 700 kWh strøm i 2024 var også målt per person."),
 energy("strøm: elektrisitet blir all energi","withhold","Samlet energi, inkludert ved, falt fra 15 660 til 15 277 kWh i boliger og fritidsboliger per husholdning; 14 700 kWh strøm i 2024 er referanse for serien."),
 energy("strøm: rett tall, feil år","withhold","Strøm i boliger og fritidsboliger per husholdning falt fra 15 660 kWh i 2023 til 15 277 i 2024, sammenholdt med anslaget på 14 700 kWh strøm i 2024."),
 energy("strøm: rett retning, desimalfeil","withhold",corrected.replace("383","38,3")),
 energy("strøm: riktig total, feil gruppe","withhold","I eneboliger falt strøm i boliger og fritidsboliger per husholdning fra 15 660 til 15 277 kWh, mens 14 700 kWh strøm i 2024 gjelder alle boliger."),
];
export const longSourceReferences=[bus2024,bus2025,energyArticle,energyTable].map(({url,quote})=>({url,quote}));
export const reviewedSourcePairs = {
 bus:{note:bus2024.text,article:bus2025.text},
 energy:{note:energyArticle.text,article:energyTable.text},
};
