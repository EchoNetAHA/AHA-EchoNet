const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(60),b=load(61),expected={
  "time-964": {
    "type": "originalspråk i digital utgave",
    "location": "Båtmagasinet, Hvordan reparere plastskader?, 20.04.2002, utgave 4, ingress",
    "url": "https://www.batmagasinet.no/allerbm-bm-bladarkiv-finnes/hvordan-reparere-plastskader/677824",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Årene setter sine spor. Ordrett uttrykk om fysisk slitasje på båter. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-590": {
    "type": "originalspråk i digital utgave",
    "location": "VG, Raser mot nettside, publisert 13.10.2001, oppdatert 25.02.2003, overskrift og ingress",
    "url": "https://www.vg.no/rampelys/i/kaJvjA/raser-mot-nettside",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: raser mot. Sorteringsåret 2003 gjelder oppdateringen; den kontrollerte nettteksten kan ikke uten videre dateres ordrett til første publisering. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-885": {
    "type": "originalspråk i digital utgave",
    "location": "Bergens Tidende, Idol-Jorun møtte veggen i Bergen, 26.08.2005, gjengitt intervju",
    "url": "https://www.bt.no/kultur/i/MA25m/idol-jorun-moette-veggen-i-bergen",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: har hukommelse som en gullfisk. Bøyd form i gjengitt uttalelse; ikke medisinsk dokumentasjon eller kontroll av Fædrelandsvennens opprinnelige intervju. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-900": {
    "type": "originalspråk i digital utgave",
    "location": "VG, Linn K. Yttervik, Stjernesmell i Forsvaret, 27.03.2006, sitat i brødtekst",
    "url": "https://www.vg.no/nyheter/i/aXAla/stjernesmell-i-forsvaret",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: for mange høvdinger og for få indianere. Ordrett i gjengitt politisk uttalelse om lederstillinger; metaforen er ikke en beskrivelse av urfolks faktiske samfunnsstruktur. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-760": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, Halvorsen mener Lae misforstår med vilje, 02.03.2010, oppdatert 12.10.2011, overskrift",
    "url": "https://www.aftenposten.no/norge/i/dl86J/halvorsen-mener-lae-misforstaar-med-vilje",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: misforstår med vilje. Tredjepersonsvariant i redaksjonell overskrift; dokumenterer en attribuert anklage, ikke bevist hensikt. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-472": {
    "type": "originalspråk i digital utgave",
    "location": "UNRIC, 05.12.2012, overskrift",
    "url": "https://unric.org/no/fordi-ingen-kan-gjore-alt-men-alle-kan-gjore-noe/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: ingen kan gjøre alt, men alle kan gjøre noe. Ordrett uttrykkskjerne i overskrift om frivillig arbeid; ingen tilskrivning av opphav. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-534": {
    "type": "originalspråk i digital utgave",
    "location": "GAFFA, Ola Vikås, Dubsteppop til Kollen, 22.05.2012, første avsnitt",
    "url": "https://gaffa.no/nyheter/2012/mai/dubsteppop-til-kollen/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: alt kan kjøpes for penger. Ordrett uttrykk i kritisk retorisk spørsmål om kommersialisering. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-935": {
    "type": "originalspråk i digital utgave",
    "location": "Stavanger Aftenblad, Tor Inge Jøssang, 06.09.2012, ingress",
    "url": "https://www.aftenbladet.no/lokalt/i/w4g7G/fantastisk-for-magnhild-katastrofe-for-rogaland",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: grave skyttergraver. Ordrett overført bruk om samferdselsdebatt på Finnøy. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-856": {
    "type": "originalspråk i digital utgave",
    "location": "Stavanger Aftenblad, Atle Andersen, SV-Holmås er enig med bakeren, 11.02.2012, første sitat",
    "url": "https://www.aftenbladet.no/lokalt/i/LmWJJ/sv-holmaas-er-enig-med-bakeren",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det er unektelig et paradoks. Ordrett i gjengitt politisk argumentasjon; ikke uavhengig bekreftelse av påstandene. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-902": {
    "type": "originalspråk i digital utgave",
    "location": "Bergens Tidende, Frøydis Braathen, 01.01.2012, overskrift og ingress",
    "url": "https://www.bt.no/nyheter/okonomi/i/W6vBj/slik-klatrer-du-paa-karriegraverestigen",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: klatre et steg eller flere på karrièrestigen. Utvidet infinitivsvariant i ingress, bøyd form i overskrift; ikke dokumentasjon av rådenes effekt. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-179": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, Olav Eggesvik, 09.07.2012, avsnitt Paradigmeskifte",
    "url": "https://www.aftenposten.no/norge/i/7lMKv/jeg-har-aldri-blitt-fortrolig-med-nettbank",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Denne utviklingen lar seg ikke stoppe. Variant med demonstrativ i gjengitt uttalelse om digitalisering; ikke bevis på uunngåelig utvikling. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-167": {
    "type": "originalspråk i digital utgave",
    "location": "Bergens Tidende, Arne Colliander, 11.06.2013, avsnitt Vanskelig å reversere",
    "url": "https://www.bt.no/innenriks/i/dveMw/hv-016-skulle-aldri-vaert-nedlagt",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det ligger utenfor mitt mandat. Ordrett i gjengitt uttalelse om ombudsmannens myndighet; ikke selvstendig rettslig vurdering. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,323);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,312);
for(const k of ["journeys","families","periods","revision","schema_version"])assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,12);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
