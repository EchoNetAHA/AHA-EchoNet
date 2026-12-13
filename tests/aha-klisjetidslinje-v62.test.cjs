const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(61),b=load(62),expected={
  "time-488": {
    "type": "originalspråk i digital utgave",
    "location": "Dagsavisen, Sigurd Røed Kihl, 17.01.2014, oppdatert 23.02.2021, overskrift",
    "url": "https://www.dagsavisen.no/kultur/alt-henger-sammen-med-alt-sa-gro-men-ma-vi-gjore-alt-overalt-for-det/7538140",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Alt henger sammen med alt. Norsk overskriftsbruk med tilskrivning til Gro; ikke originalkontroll av hennes uttalelse. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-602": {
    "type": "originalspråk i digital utgave",
    "location": "Blå Kors Kristiansand, Ivar Eidsaa, 03.11.2014 (URL-datering og tekstens mandag 3. november), bildetekst og brødtekst",
    "url": "https://www.blakors.no/kristiansand/2014/11/03/bla-kors-har-et-stort-potensial/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: man må passe inn. Ordrett kjerne i utsagn som avviser krav om konformitet. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-767": {
    "type": "originalspråk i digital utgave",
    "location": "NAPHA, 12.06.2014, endret 19.10.2016, overskrift og filmomtale",
    "url": "https://napha.no/kunnskapsbasen/14942/tankens-kraft",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Tankens kraft. Tittelbelegg for opplysningsfilm; ikke kontroll av filmens lydspor eller en generell påstand om tankers effekt. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-015": {
    "type": "originalspråk i digital utgave",
    "location": "VG, Eivind Lindkvist Johansen, 05.10.2015, overskrift",
    "url": "https://www.vg.no/nyheter/i/GklMV/roerende-etterlysning-tar-nettet-med-storm-42-aar-senere-leter-krigsveteranen-fortsatt-etter-kvinnen-som-reddet-livet-hans",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: tar nettet med storm. Ordrett journalistisk nettmetafor i overskrift. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-549": {
    "type": "originalspråk i digital utgave",
    "location": "Klikk, Kjersti Westeng, 25.03.2016, oppdatert 09.07.2020, ingress",
    "url": "https://www.klikk.no/sexogsamliv/personlighet-utro-4585576",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: en gang utro, alltid utro. Ordrett uttrykk omtalt kritisk i ingress; ikke støtte til den absolutte påstanden. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-782": {
    "type": "originalspråk i digital utgave",
    "location": "Dagsavisen, Helge Marcels skråblikk, 16.09.2016, oppdatert 24.02.2021, første setning",
    "url": "https://www.dagsavisen.no/nyheter/helge-marcels-skrablikk-fedrenes-svik/4538358",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Alt var enklere før. Ordrett innledning i humoristisk tilbakeblikk. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-447": {
    "type": "originalspråk i digital utgave",
    "location": "Saltenposten, Eva S. Winther, 01.06.2017, første og siste avsnitt",
    "url": "https://www.saltenposten.no/nyheter/ingen-kjenner-dagen/251886",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Ingen kjenner dagen før solen går ned. Ordrett gjenbruk av kjent uttrykk i norsk synspunkt; ikke kontroll av eldre salmeutgave. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-628": {
    "type": "originalspråk i digital utgave",
    "location": "Dagens Næringsliv, Jacob Trumpy, 16.03.2017, overskrift",
    "url": "https://www.dn.no/marked/swedbank/birgitte-bonnesen/elisabeth-beskow/-systemet-er-sterkere-enn-individet/2-1-55132",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Systemet er sterkere enn individet. Sitatmarkert overskrift, åpen ingress og dato; brødtekst utilgjengelig. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-784": {
    "type": "originalspråk i digital utgave",
    "location": "iLaks, Stian Olsen, 25.07.2017, overskrift",
    "url": "https://ilaks.no/det-var-andre-tider-pa-70-tallet-og-det-ble-gjort-forsok-som-ikke-ville-sluppet-igjennom-med-dagens-kunnskap/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det var andre tider. Ordrett i overskrift om eldre forsøkspraksis; ikke faktakontroll av forskningspåstand. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-806": {
    "type": "originalspråk i digital utgave",
    "location": "Sofie Caroline Nilsen, 15.06.2017, avsnitt om ansvar for egen lykke",
    "url": "https://sofienils1.blogg.no/1497529881_dette_har_jeg_lrt_om_livet.html",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Du må elske deg selv før du kan elske andre. Ordrett personlig bloggtekst; dokumenterer språkbruk, ikke nødvendige vilkår for kjærlighet. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-841": {
    "type": "originalspråk i digital utgave",
    "location": "Bergens Tidende, Roar Lyngøy, 03.08.2017, ingress og brødtekst",
    "url": "https://www.bt.no/btmeninger/ps/i/jqEmw/vipps-saa-hadde-jeg-solgt-handlevognen",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Verden går fremover. Ordrett i kommentar om digitale betalinger, med nyansering. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-872": {
    "type": "originalspråk i digital utgave",
    "location": "Porsgrunn Voksenopplæringssenter, Jeg mener, 07.09.2017, deltakerinnlegg",
    "url": "https://porsgrunnvo.wordpress.com/2017/09/07/jeg-mener/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: ingen er bedre enn andre. Ordrett i publisert, lærer-korrekturlest elevtekst om likeverd. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-909": {
    "type": "originalspråk i digital utgave",
    "location": "Bergens Tidende, Herman Folvik, 13.03.2017, overskrift",
    "url": "https://www.bt.no/sport/i/zGroav/ekspert-om-northug-vrakingen-en-markering-for-aa-vise-hvem-som-er-sjefen",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: å vise hvem som er sjefen. Ordrett i overskrift med ekspertens fortolkning av maktmarkering; ikke bekreftet motiv. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-407": {
    "type": "originalspråk i digital utgave",
    "location": "NHH Bulletin, Katrine Vellesen Løken, 07.12.2018, overskrift",
    "url": "https://nhh.no/nhh-bulletin/artikkelarkiv/2018/desember/lykke-kan-ikke-kjopes-for-penger.-eller",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Lykke kan ikke kjøpes for penger. Variant uten bestemt form; spørsmålsform som utfordrer ordtaket. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-484": {
    "type": "originalspråk i digital utgave",
    "location": "Norges Bondelag, Wenche Henriksen Redzepi, 15.03.2018, overskrift og referat",
    "url": "https://www.bondelaget.no/fylkeslag/buskerud/nyheter/det-er-i-motbakke-det-gar-oppover",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det er i motbakke det går oppover. Ordrett tittel og gjengitt tale om organisasjonsutvikling. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,338);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,327);
for(const k of ["journeys","families","periods","revision","schema_version"])assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,15);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
