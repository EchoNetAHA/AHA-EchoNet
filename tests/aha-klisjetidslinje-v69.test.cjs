const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(68),b=load(69),expected={
  "time-530": {
    "type": "originalspråk i digital utgave",
    "location": "Ninnorskabloggen, Dyr fattigdom og dominoeffekten, 23.04.2016, endret 10.04.2025, avsnitt etter Pengegaloppen",
    "url": "https://hkhavik.wordpress.com/2016/04/23/dyr-fattigdom-og-dominoeffekten/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Man må bruke penger for å tjene penger. Ordrett i personlig refleksjon om investering i menneskelige ressurser; ikke kontroll av økonomisk effekt. Ingen påstand om førstebruk."
  },
  "time-803": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, Ingeborg Senneset, 21.08.2017, oppdatert 06.03.2025, overskrift",
    "url": "https://www.aftenposten.no/meninger/kommentar/i/VE9PJ/det-ordner-seg-ikke-alltid-for-snille-gutter-det-maa-noen-toerre-aa-si",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det ordner seg ikke alltid for snille gutter. Negert variant som kritiserer den positive formuleringen, ikke belegg for eksakt positiv ordlyd. Ingen påstand om førstebruk."
  },
  "time-645": {
    "type": "originalspråk i digital utgave",
    "location": "Martin Fowler, Technical Debt, 21.05.2019, tittel og innledning",
    "url": "https://martinfowler.com/bliki/TechnicalDebt.html",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Technical Debt. Engelsk originaltekst om endringskostnader i programvare. Tilskrivningen til Ward Cunningham er ikke selvstendig opphavsverifisering. Ingen påstand om førstebruk."
  },
  "time-186": {
    "type": "originalspråk i digital utgave",
    "location": "Stortinget, Dokument nr. 15:1945 (2019–2020), innlevert 16.06.2020, begrunnelse",
    "url": "https://stortinget.no/no/Saker-og-publikasjoner/Sporsmal/Skriftlige-sporsmal-og-svar/Skriftlig-sporsmal/?qnid=58120",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: algoritmer er ikke nøytrale og objektive. Negert flertallsvariant i Katrine Boel Gregussens skriftlige spørsmål. Ikke belegg for positiv påstand om nøytralitet. Ingen påstand om førstebruk."
  },
  "time-969": {
    "type": "originalspråk i digital utgave",
    "location": "Universal Music Norge via NTB, 24.06.2021, gjengitt artistuttalelse",
    "url": "https://kommunikasjon.ntb.no/pressemelding/17910996/ylva-slipper-ny-singel-inspirert-av-slu-filmkarakter?publisherId=6987388",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Man skal ikke tro man er noe. Ordrett i uttalelse som avviser uttrykket; ikke kontroll av sangtekst eller historisk opphav. Ingen påstand om førstebruk."
  },
  "time-858": {
    "type": "originalspråk i digital utgave",
    "location": "Finansavisen, Sindre Nikolai Aker, 07.06.2022, overskrift",
    "url": "https://www.finansavisen.no/nyheter/teknologi/2022/06/07/7878165/storste-gamestop-short-pa-ett-ar-de-tror-smasparerne-har-gatt-tom-for-krutt",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: gått tom for krutt. Bøyd variant i sitatmarkert overskrift om småsparere; ikke kontroll av markedsprognose. Ingen påstand om førstebruk."
  },
  "time-901": {
    "type": "originalspråk i digital utgave",
    "location": "VG, kommentar publisert 22.12.2022, første åpne setning",
    "url": "https://www.vg.no/sport/i/y6g7OE/lise-klaveness-er-aarets-navn-motets-roest-pampenes-pine",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: å sitte på toppen av pyramiden. Ordrett hierarkimetafor i norsk fotball; kun synlig innledning kontrollert. Ingen påstand om førstebruk."
  },
  "time-910": {
    "type": "originalspråk i digital utgave",
    "location": "Hest.no, leserinnlegg 19.06.2022, overskrift",
    "url": "https://hest.no/2022/06/19/reagerer-pa-rideundervisning-det-handler-alltid-om-a-vise-hvem-som-er-sjefen",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: å vise hvem som er sjefen. Ordrett i kritisk leserinnlegg om rideundervisning; ikke uavhengig kartlegging. Ingen påstand om førstebruk."
  },
  "time-934": {
    "type": "originalspråk i digital utgave",
    "location": "Ung.no, svar fra helsesykepleier 27.07.2022, avsnitt om kommunikasjon",
    "url": "https://www.ung.no/oss/nOWzJM7FlMNCLg49iiiw7s",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: møte hverandre på halvveien. Ordrett i råd om gjensidig respekt, ikke opphavsbelegg. Ingen påstand om førstebruk."
  },
  "time-849": {
    "type": "originalspråk i digital utgave",
    "location": "Ung.no, anonymt spørsmål med svar datert 13.07.2022, innledningen",
    "url": "https://www.ung.no/oss/EM5PGfqpdO3mZPknRVUHgs",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Jeg kjenner en som. Ordrett fortellende innledning; dato gjelder det publiserte svaret. Ikke bevis for klisjéstatus eller hendelsens faktiske forløp. Ingen påstand om førstebruk."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,439);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,428);
for(const k of Object.keys(a).filter(k=>!["entries","method"].includes(k)))assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,10);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
