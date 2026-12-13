const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(66),b=load(67),expected={
  "time-679": {
    "type": "originalspråk i digital utgave",
    "location": "Sainte-Beuve, Pensées d’août, À M. Villemain, dikt fra 1837, Poésies 1863, Michel Lévy Frères, digital side 553",
    "url": "https://fr.wikisource.org/wiki/Page:Sainte-Beuve_-_Po%C3%A9sies_1863.djvu/553",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Comme en sa tour d’ivoire, avant midi, rentrait. Diktet kontrasterer Vignys tilbaketrukne posisjon med Hugo. Korrekturlest transkripsjon av 1863-utgaven; 1837-utgaven og sidebildet ikke kollasjonert. Dateringen av diktet støttes av den samtidige anmeldelsen https://fr.wikisource.org/wiki/Pens%C3%A9es_d%27Ao%C3%BBt%2C_de_M._Sainte-Beuve. Ingen påstand om førstebruk eller fysisk kollasjon."
  },
  "time-475": {
    "type": "originalspråk i digital utgave",
    "location": "Utrop, Eva Alnes Holte, 05.11.2019, overskrift og avsluttende sitat",
    "url": "https://www.utrop.no/nyheter/nytt/194883/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det var bare en spøk. Ordrett i overskrift og gjengitt uttalelse; ikke fastslått intensjon. Ingen påstand om førstebruk eller fysisk kollasjon."
  },
  "time-975": {
    "type": "originalspråk i digital utgave",
    "location": "Fagforbundet Voss, Helsing frå leiar, publisert og oppdatert 23.03.2020, første avsnitt etter dato",
    "url": "https://www.fagforbundet.no/a/345152/helsing-fra-leiar/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: eit tannhjul i det store maskineriet. Nynorsk variant, positiv anerkjennelse av yrkesgruppers samfunnsfunksjoner under pandemien. Ingen påstand om førstebruk eller fysisk kollasjon."
  },
  "time-388": {
    "type": "originalspråk i digital utgave",
    "location": "Magma, utgave 3 2021, John-Arne Ø. Gundersen, Kunsten å fly, avsnitt 130 TIMERS UKER",
    "url": "https://www.econa.no/faglig-oppdatering/medlemsbladet-magma/nr.-3-2021/kunsten-a-fly/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Penger gjør deg ikke lykkelig alene. Variant med alene i intervju om økonomisk trygghet og frihet. Ingen påstand om førstebruk eller fysisk kollasjon."
  },
  "time-867": {
    "type": "originalspråk i digital utgave",
    "location": "Utrop, Ali Mohammed, 14.03.2021, overskrift",
    "url": "https://www.utrop.no/plenum/ytringer/250156/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: En fremmed er en venn du ikke kjenner. Variant i meningsinnleggets overskrift om språk og tilhørighet; dokumenterer ikke uttrykkets opphav. Ingen påstand om førstebruk eller fysisk kollasjon."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,419);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,408);
for(const k of ["journeys","families","periods","revision","schema_version"])assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,5);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
