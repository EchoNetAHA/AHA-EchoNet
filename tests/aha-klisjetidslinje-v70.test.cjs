const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(69),b=load(70),expected={
  "time-945": {
    "type": "originalspråk i digital utgave",
    "location": "Hans-Petter Nygard-Hansen, 25.04.2023, femte punkt i innledende liste",
    "url": "https://hanspetter.info/norges-satsing-pa-kunstig-intelligens-vil-avgjore-fremtiden-var/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Kunstig intelligens vil ikke erstatte mennesket. Negert variant, videre avgrenset med med det første; ikke en bekreftet prognose. Ingen påstand om førstebruk."
  },
  "time-868": {
    "type": "originalspråk i digital utgave",
    "location": "Hans Josef Tandsether, Vladimir & Estragon, 12.07.2024, avsnitt om ølbrikker",
    "url": "https://www.vladimirogestragon.com/366-dager-366-sanger-1/13-juli-194366-dag-13",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: bedre å be om tilgivelse enn om tillatelse. Ordrett personlig refleksjon; ikke normativ anbefaling. Sidens tittel og publiseringsdato sier 12. juli, selv om URL inneholder 13. Ingen påstand om førstebruk."
  },
  "time-899": {
    "type": "originalspråk i digital utgave",
    "location": "Ung.no, helsesykepleiers svar, besvart 10.10.2025, avsnitt om støtte",
    "url": "https://www.ung.no/oss/GyrPkc4C22phunj836hYQO",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: å få perspektiv på ting. Ordrett i rådgiverens svar; ingen personopplysninger fra spørsmålet gjengitt. Ingen påstand om førstebruk."
  },
  "time-827": {
    "type": "originalspråk i digital utgave",
    "location": "Ung.no, psykiatrisk sykepleiers svar, besvart 06.05.2025, avsnitt om tolkning",
    "url": "https://www.ung.no/oss/w3fRomO1H5OoM6pH9LcLGS",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: det er et tegn. Ordrett i betinget formulering; ikke påstand om at drømmer forutsier hendelser. Ingen påstand om førstebruk."
  },
  "time-805": {
    "type": "originalspråk i digital utgave",
    "location": "Kevin Frøystad, Når vi opplever en livskrise, 01.04.2025, avsnitt om fokus",
    "url": "https://kevinfroystad.no/blogs/news/nar-vi-opplever-en-livskrise",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: se det positive i alt. Ordrett personlig refleksjon i kommersiell selvutviklingstekst, ikke dokumentert behandlingsvirkning. Ingen påstand om førstebruk."
  },
  "time-402": {
    "type": "originalspråk i digital utgave",
    "location": "Utdanningsnytt, Jonas Bucher, publisert og oppdatert 13.03.2026, avsnitt Absurd",
    "url": "https://www.utdanningsnytt.no/geir-rosvoll-laererrekruttering/reagerer-pa-laerer-annonse-kjenner-meg-ikke-igjen/474214",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: du er enten med oss eller mot oss. Ordrett gjengitt uttalelse fra Christine Barland som kritiserer todelt merkelapp i skoledebatten. Ingen påstand om førstebruk."
  },
  "time-481": {
    "type": "originalspråk i digital utgave",
    "location": "Digi, Marius B. Jørgenrud, 30.01.2026, overskrift",
    "url": "https://www.digi.no/sikkerhet/ekspert-ut-mot-datatilsynet-det-blir-for-dumt/2834341",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det blir for dumt. Ordrett overskrift om kritikk av e-postløsning; brødtekst bak betalingsmur. Ingen påstand om førstebruk."
  },
  "time-489": {
    "type": "originalspråk i digital utgave",
    "location": "Jakt & Fiske, Leif Ø. Haug, publisert og oppdatert 22.01.2026, overskrift",
    "url": "https://jaktogfiske.njff.no/nyheter-rype/ma-se-det-store-bildet/274477",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: se det store bildet. Ordrett overskriftskjerne om reingjerder og press på utmark; ikke verifisering av intervjuobjektets vurdering. Ingen påstand om førstebruk."
  },
  "time-804": {
    "type": "originalspråk i digital utgave",
    "location": "NLA, Lunsjprat, publisert i 2026, episodetittel",
    "url": "https://www.nla.no/forskning-og-utvikling/publikasjoner/nla-lunsjprat-ungdommen-na-til-dags",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Ungdommen nå til dags. Ordrett tittel på institusjonens presentasjonsside; lydopptak ikke kontrollert. Ingen påstand om førstebruk."
  },
  "time-639": {
    "type": "originalspråk i digital utgave",
    "location": "Bypatrioten, Trine Klemetsen, 09.05.2026, overskrift",
    "url": "https://bypatrioten.com/byblogg/er-digital-teknologi-det-neste-store-fra-sunnmore/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: det neste store. Ordrett i spørsmålsform om digital teknologi fra Sunnmøre; ikke realisert fremtidspåstand. Ingen påstand om førstebruk."
  },
  "time-624": {
    "type": "originalspråk i digital utgave",
    "location": "Norges idrettsforbund, kalender for Idrettsgallaseminar 10.01.2026, tittel og programtekst",
    "url": "https://www.idrettsforbundet.no/Kalender/idrettsgallaseminar---lare-av-de-beste/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Lære av de beste. Ordrett tittel og infinitivvariant i program. Dato gjelder arrangementet, ikke fastslått publiseringsdato. Ingen påstand om førstebruk."
  },
  "time-642": {
    "type": "originalspråk i digital utgave",
    "location": "Digi, Yngvar Ugland, 14.01.2026, mellomtittel og brødtekst",
    "url": "https://www.digi.no/debatt/nar-ki-gir-helserad-flyttes-ansvaret/3384441",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Mennesket i loopen. Ordrett i spørsmål og kritisk drøfting av menneskelig tilsyn med KI. Ingen påstand om førstebruk."
  },
  "time-643": {
    "type": "originalspråk i digital utgave",
    "location": "Spekter, Anne-Kari Bratten, Håkon Haugli og Camilla Tepfers, 16.10.2026, avsnitt Norske virksomheter skaper verdier med KI",
    "url": "https://www.spekter.no/nyhetsarkiv/tro-pa-dommedag-er-ingen-god-strategi",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: frigjøre tid. Ordrett i omtale av formål med KI, ikke bevis for realisert tidsgevinst. Tidligere publisering i Dagsavisen samme dag oppgitt, ikke separat kontrollert. Ingen påstand om førstebruk."
  },
  "time-200": {
    "type": "originalspråk i digital utgave",
    "location": "Spekter, Anne-Kari Bratten, Håkon Haugli og Camilla Tepfers, 16.10.2026, første avsnitt",
    "url": "https://www.spekter.no/nyhetsarkiv/tro-pa-dommedag-er-ingen-god-strategi",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: KI kommer til å ta jobbene. Variant uten våre, gjengitt som eksempel på overskrifter i kritisk kronikk; ikke bekreftet prognose. Ingen påstand om førstebruk."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,453);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,442);
for(const k of Object.keys(a).filter(k=>!["entries","method"].includes(k)))assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,14);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
