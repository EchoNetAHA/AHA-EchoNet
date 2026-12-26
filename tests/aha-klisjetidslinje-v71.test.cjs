const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(70),b=load(71),expected={
  "time-476": {
    "type": "originalspråk i digital utgave",
    "location": "Ung.no, helsesykepleiers svar, besvart 10.03.2026, avsnitt om sammenligning",
    "url": "https://www.ung.no/oss/Jyif3jG1v3H5hvJxu8Vfxq",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: andre har det verre. Ordrett omtale i fagpersonens svar; ikke opphav. Ingen personopplysninger fra spørsmålet gjengitt. Ingen påstand om førstebruk."
  },
  "time-519": {
    "type": "originalspråk i digital utgave",
    "location": "KRUS, 11.08.2026, avsnitt Måtte bevise seg",
    "url": "https://www.krus.no/nyheter/2026-08-11-fra-lopeinstruktor-til-tv-debut---anine-24-fant-drommejobben-i-oslo-fengsel",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: se mennesket bak handlingen. Infinitivvariant uten å i gjengitt uttalelse om møte med innsatte. Ingen påstand om førstebruk."
  },
  "time-538": {
    "type": "originalspråk i digital utgave",
    "location": "Netthandel.no, redaksjonen, 30.09.2026, overskrift",
    "url": "https://netthandel.no/wallpoet-bommer-pa-vekstmalet-2025-fra-vekst-for-enhver-pris-til-lonnsom-vekst/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: vekst for enhver pris. Ordrett i sitatmarkert overskrift; norsk publisert ordlyd, ikke kontroll av eventuell svensk original. Ingen påstand om førstebruk."
  },
  "time-598": {
    "type": "originalspråk i digital utgave",
    "location": "Tungt, Øyvind Jakobsen, 09.04.2026, ingress",
    "url": "https://www.tungt.no/article/view/1221345/ny_dieselaksjon_fredag_vegvesenet_ber_trafikantene_beregne_ekstra_tid",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: varsler kaos. Ordrett journalistisk gjengivelse av aksjonsledernes varsel, ikke fastslått utfall. Ingen påstand om førstebruk."
  },
  "time-644": {
    "type": "originalspråk i digital utgave",
    "location": "Computerworld, annonsebilag fra Devspace, Pavel Kurnosov, 24.03.2026, overskrift",
    "url": "https://cm.cw.no/devspace/move-fast-and-break-things-har-vi-egentlig-rad-til-det-na/2440451",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Move fast and break things. Engelsk uttrykk i norsk kommersiell tekst; ikke opphavsbelegg eller kontroll av statistikken. Ingen påstand om førstebruk."
  },
  "time-911": {
    "type": "originalspråk i digital utgave",
    "location": "Hedalen.no, Arne Heimestøl, 12.04.2026, quizspørsmål om skapet (vist som nr. 10 ved kontroll)",
    "url": "https://hedalen.no/2026/04/12/faste-norske-uttrykk-2/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: å sette skapet på plass. Ordrett metalingvistisk omtale. Tidligere oppgitt spørsmålsnummer 5 er ikke stabilt; siden viser nå 10. Ingen påstand om førstebruk."
  },
  "time-985": {
    "type": "originalspråk i digital utgave",
    "location": "Topp Norsk, 22.04.2026, endret 14.11.2026, overskrift",
    "url": "https://toppnorsk.com/2026/04/22/tiden-vil-vise-krevende-oppgave-med-tidsuttrykk-og-preposisjoner/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Tiden vil vise. Ordrett tittel i grammatikkoppgave. Ingen påstand om førstebruk."
  },
  "time-967": {
    "type": "originalspråk i digital utgave",
    "location": "KS Konsulent, 20.10.2026, overskrift",
    "url": "https://www.kskonsulent.no/artikler/barnevernet-ma-slutte-a-lope-fortere-i-samme-retning",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: løpe fortere i samme retning. Utvidet variant i kritikk av videreføring av praksis, ikke belegg for uendret hovedform. Ingen påstand om førstebruk."
  },
  "time-990": {
    "type": "originalspråk i digital utgave",
    "location": "Kongelig Norsk Seilforening, Christian Ruscetta, 04.12.2026, innledning",
    "url": "https://www.kns.no/jan-jakter-en-sterk-junioravslutning-foler-jeg-har-mer-a-gi/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: setter punktum for én epoke. Bøyd variant med én i redaksjonell omtale av overgang fra junior- til seniorklasse. Ingen påstand om førstebruk."
  },
  "time-864": {
    "type": "originalspråk i digital utgave",
    "location": "NRK via NTB, 23.03.2026, gjengitt artistuttalelse",
    "url": "https://kommunikasjon.ntb.no/pressemelding/18841895/dette-er-arets-blime-artister?lang=no&publisherId=89389",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: det sa bare «klikk». Ordrett i pressemelding om samarbeid i studio; ikke uavhengig vurdering av relasjonen. Ingen påstand om førstebruk."
  },
  "time-820": {
    "type": "originalspråk i digital utgave",
    "location": "Transformasjonskolen, Wazee Walks, 25.05.2026, mellomtittel",
    "url": "https://transformasjonskolen.substack.com/p/historiene-du-forteller-deg-selv",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Du er ikke dine tanker. Ordrett i publisert podkasttranskripsjon; lydopptak og behandlingspåstander ikke kontrollert. Ingen påstand om førstebruk."
  },
  "time-852": {
    "type": "originalspråk i digital utgave",
    "location": "iTro, Nils Kåre Bøe, 26.09.2026, spørsmål 4",
    "url": "https://www.itro.no/kultur/quiz/ordtak-fra-bibelen/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Den som er uten synd, kan kaste den første steinen. Ordrett moderne kortform omtalt i quiz, ikke kontroll av bibelens originalspråk. Ingen påstand om førstebruk."
  },
  "time-599": {
    "type": "originalspråk i digital utgave",
    "location": "Journalisten, Roger Aarli-Grøndalen, 14.10.2026, brødtekst",
    "url": "https://www.journalisten.no/notice/686023",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Ifølge kilder. Ordrett attribusjonsformel med henvisning til Aftonbladet; TV4 bekrefter ikke KI-forklaringen. Ingen påstand om førstebruk."
  },
  "time-600": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, Sindre Øgar/VG, 26.09.2026, oppdatert 27.09.2026, overskrift",
    "url": "https://www.aftenposten.no/sport/fotball/i/XMyEEE/presset-oeker-paa-ronaldo-41-tar-kofferten-og-drar",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Presset øker. Ordrett redaksjonell overskriftskjerne om fotballspillers rolle. Ingen påstand om førstebruk."
  },
  "time-773": {
    "type": "originalspråk i digital utgave",
    "location": "Klikk, Julie Svarrer, 23.09.2026, mellomtittel",
    "url": "https://www.klikk.no/foreldre/lykke-har-reist-i-33-land-med-sine-tre-barn-7656763",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Ingenting er tilfeldig. Ordrett redaksjonell mellomtittel i norsk publisert tekst om budsjettplanlegging; eventuell tidligere originalutgave ikke kontrollert. Ingen påstand om førstebruk."
  },
  "time-615": {
    "type": "originalspråk i digital utgave",
    "location": "Anette Marie Antonsen, 09.08.2026 (URL-dato), punkt 7",
    "url": "https://anettemarie.no/2026/08/09/10-tips-for-a-komme-over-eksen/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Få det ut av systemet. Imperativvariant i personlig tekst om å skrive ned tanker; ikke dokumentasjon av rådets effekt. Ingen påstand om førstebruk."
  },
  "time-857": {
    "type": "originalspråk i digital utgave",
    "location": "EY Norge, styretreff 24.06.2026, arrangementsbeskrivelse",
    "url": "https://www.ey.com/no_no/events/2026/06/eys-styretreff-2026",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: den eneste konstanten er forandring. Ordrett i markedsføringstekst. Dato gjelder arrangementet, ikke fastslått publiseringsdato. Ingen påstand om førstebruk."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,470);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,459);
for(const k of Object.keys(a).filter(k=>!["entries","method"].includes(k)))assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,17);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
