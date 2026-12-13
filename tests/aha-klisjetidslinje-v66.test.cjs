const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(65),b=load(66),expected={
  "time-226": {
    "type": "originalspråk i digital utgave",
    "location": "Alanus ab Insulis (Alain de Lille), Liber Parabolarum, bok V, vers 483–484 i Wikisource-nummereringen",
    "url": "https://la.wikisource.org/wiki/Parabolae",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Mille viae ducunt homines per saecula Romam. Latinsk formulering om dem som søker Gud av hele sitt hjerte, ikke identisk med moderne norsk ordtak. Digital transkripsjon, ikke håndskriftkollasjon. 1175 er omtrentlig sorteringsår. Ingen påstand om førstebruk."
  },
  "time-043": {
    "type": "originalspråk i digital utgave",
    "location": "P. Chr. Asbjørnsen, Norske Folke-Eventyr, Ny Samling (Christiania 1871), nr. 61, trykt s. 4",
    "url": "https://deriv.nls.uk/dcn23/8083/80831271.23.pdf",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det er godt baade i Øst og i Vest, men endda er hjemme bedst. Øst–vest-variant i eventyret om dyrene som bygger hus. Tittelbladets år 1871 og tekststed kontrollert i PDF-tekstuttrekk; sidebildet lot seg ikke hente. Ingen påstand om førstebruk."
  },
  "time-364": {
    "type": "originalspråk i digital utgave",
    "location": "P. Chr. Asbjørnsen, Norske Folke-Eventyr, Ny Samling (Christiania 1871), nr. 95, trykt s. 171",
    "url": "https://deriv.nls.uk/dcn23/8083/80831271.23.pdf",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Alle gode Ting er tre. Mannen bruker ordtaket for å be om en tredje dommer. Tittelblad og tekstuttrekk kontrollert; forsøk på visuell sidekontroll mislyktes. Ingen påstand om førstebruk."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,414);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,403);
for(const k of ["journeys","families","periods","revision","schema_version"])assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,3);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
