const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(67),b=load(68),expected={
  "time-223": {
    "type": "originalspråk i digital utgave",
    "location": "Harry S. Truman Presidential Library, fotografi av forsiden av skrivebordsskilt, sendt 02.10.1945",
    "url": "https://www.trumanlibrary.gov/education/trivia/buck-stops-here-sign",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: The BUCK STOPS here!. Ordlyden lest på fotografiet av selve gjenstanden: https://www.trumanlibrary.gov/sites/default/files/buckstopsherefrontsmall.jpg. Institusjonen daterer oversendelsen, ikke første bruk. Engelsk parallell, ikke norsk attestasjon. Ingen påstand om førstebruk."
  },
  "time-785": {
    "type": "originalspråk i digital utgave",
    "location": "Norsk etnologisk gransking, NEG S29 Spøkeri (1994), innledningen, transkripsjon på Lokalhistoriewiki",
    "url": "https://dev.lokalhistoriewiki.no/wiki/NEG_S29",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: tiden står ikke stille. Ordrett i den daterte spørrelistens innledning, om endringer siden forrige undersøkelse. Digital transkripsjon kontrollert, arkivoriginalen ikke kollasjonert. Ingen påstand om førstebruk."
  },
  "time-817": {
    "type": "originalspråk i digital utgave",
    "location": "Doktoronline, tråd venninne som klenger seg på, svar 14.08.2002",
    "url": "https://forum.doktoronline.no/topic/67674-venninne-som-klenger-seg-p%C3%A5/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: det passer seg ikke. Ordrett i anonymt svar som foreslår indirekte avvisning; første innlegg har varianten med liksom. Ikke normativt belegg. Ingen påstand om førstebruk."
  },
  "time-883": {
    "type": "originalspråk i digital utgave",
    "location": "Diskusjon.no, tråd om dataminne, innlegg 31.10.2002",
    "url": "https://www.diskusjon.no/topic/63654-pcmaxnos-ram-ddr-256mb-266mhz-elixir/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Learning the hard way. Ordrett engelsk uttrykk i norsk forumtekst om en dårlig erfaring. Ikke engelsk førsteforekomst. Ingen påstand om førstebruk."
  },
  "time-918": {
    "type": "originalspråk i digital utgave",
    "location": "Bergens Tidende, Sønnen: Rett og slett hjerteløst, 14.05.2005, avsnitt Misbruker sin posisjon",
    "url": "https://www.bt.no/nyheter/lokalt/i/w3mqM/soennen-rett-og-slett-hjerteloest",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: misbruke sin posisjon. Ordrett verbfrase i gjengitt partsuttalelse; påstanden om misbruk er ikke verifisert her. Ingen påstand om førstebruk."
  },
  "time-823": {
    "type": "originalspråk i digital utgave",
    "location": "Diskusjon.no, pala vs shaman film, innlegg 20.03.2006",
    "url": "https://www.diskusjon.no/topic/553347-pala-vs-shaman-film/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: det måtte bare skje. Ordrett i kommentar om avslutningen på en spillvideo, ikke generell nødvendighet. Ingen påstand om førstebruk."
  },
  "time-801": {
    "type": "originalspråk i digital utgave",
    "location": "VG, Rima Iraki, oppdatert 16.04.2007, overskrift",
    "url": "https://www.vg.no/nyheter/i/W9JkQ/en-hel-nasjon-i-sorg",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: En hel nasjon i sorg. Ordrett i norsk redaksjonell overskrift. Underliggende engelskspråklig uttalelse ikke kontrollert; ikke tillagt taleren som ordrett norsk sitat. Ingen påstand om førstebruk."
  },
  "time-875": {
    "type": "originalspråk i digital utgave",
    "location": "Kaffelatter, 13.02.2009, overskrift",
    "url": "https://kaffelatter.blogspot.com/2009/02/gi-alle-en-fair-sjanse.html",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Gi alle en fair sjanse. Imperativform i personlig bloggtekst om å unngå fordommer; ikke kontroll av fortellingens faktiske hendelser. Ingen påstand om førstebruk."
  },
  "time-843": {
    "type": "originalspråk i digital utgave",
    "location": "Shazia Sarwar, Vår Pakistanske tragedie, blogg 24.01.2010, avsnitt om to hjemland",
    "url": "https://shaziasarwar.wordpress.com/2010/01/24/var-pakistanske-tragedie/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Med alderen kommer visdommen. Ordrett i forfatterens egen gjengivelse. Oppgitt tidligere Ny Tid-kronikk 26.05.2009 er ikke separat kontrollert; dato gjelder nettutgaven. Ingen påstand om førstebruk."
  },
  "time-846": {
    "type": "originalspråk i digital utgave",
    "location": "Kilden, Heidi Elisabeth Sandnes, 26.05.2010, avsnitt Oss og dem",
    "url": "https://kjonnsforskning.no/nb/2010/05/gode-nordmenn-og-de-andre",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: alle «gode nordmenn». Ordrett i gjengitt historikeruttalelse om nasjonalt vi i okkupasjonshistorien. Eldre historiebøker ikke kontrollert. Ingen påstand om førstebruk."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,429);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,418);
for(const k of Object.keys(a).filter(k=>!["entries","method"].includes(k)))assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,10);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
