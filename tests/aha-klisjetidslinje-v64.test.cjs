const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(63),b=load(64),expected={
  "time-438": {
    "type": "originalspråk i digital utgave",
    "location": "VG, Knut Espen Svegaarden, 15.08.2021, overskrift",
    "url": "https://www.vg.no/sport/i/KyE6Le/premier-league-historien-manchester-city-2011-21-dagen-som-endret-alt",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Dagen som endret alt. Tittelbelegg; brødtekst ikke kontrollert. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-442": {
    "type": "originalspråk i digital utgave",
    "location": "Finansavisen, Steinar Grini, 22.03.2021, oppdatert 25.03.2021, overskrift",
    "url": "https://www.finansavisen.no/nyheter/sjomat/2021/03/22/7645889/sig.-hansen-dette-kan-bli-en-gamechanger",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: kan bli en gamechanger. Ordrett overskriftskjerne om forventet teknologisk endring. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-494": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, Asbjørn Slettemark, 18.06.2021, oppdatert 18.10.2021, bildetekst",
    "url": "https://www.aftenposten.no/kultur/i/kR2BKj/tv-anmeldelse-av-katla-vill-og-vakker-vulkankrim",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Ingenting blir som før. Ordrett om fiktiv fortelling; ikke resten av abonnementsartikkelen. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-496": {
    "type": "originalspråk i digital utgave",
    "location": "VG, Jostein Overvik, 04.02.2021, overskrift og første sitat",
    "url": "https://www.vg.no/sport/i/dlLXPw/silje-waade-skadet-igjen-frykter-det-verste",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: frykter det verste. Ordrett uttrykt bekymring, ikke bekreftet skadeutfall. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-545": {
    "type": "originalspråk i digital utgave",
    "location": "Kongsvinger IL, Jonas Krabseth, 17.06.2021, sitat under bilde",
    "url": "https://www.kil.no/nyheter/det-er-for-evig",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: hjertet utenpå skjorta. Variant uten verbet bære, i publisert hyllest til fotballklubben. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-592": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, Kjartan Brügger Bjånesøy, 19.03.2021, overskrift",
    "url": "https://www.aftenposten.no/amagasinet/i/R9Kxkd/eva-sannum-jeg-vil-ikke-at-noen-skal-tro-at-jeg-snakker-ut-om-min-fortid-med-pressen-og-prinsen",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: snakker ut. Sitatmarkert formulering i overskrift som tar avstand fra merkelappen. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-906": {
    "type": "originalspråk i digital utgave",
    "location": "FriFagbevegelse, Laila Borge, 09.09.2021, overskrift",
    "url": "https://www.frifagbevegelse.no/i-skolen/fagforeninger-samler-troppene-mot-kutt-i-yrkesfag/942579",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: samler troppene. Presensvariant om fagforeningers koordinering. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-514": {
    "type": "originalspråk i digital utgave",
    "location": "NHH Bulletin, Victor D. Norman, 09.08.2022, brødtekst",
    "url": "https://www.nhh.no/nhh-bulletin/artikkelarkiv/2022/august/det-sosialdemokratiske-klassesamfunnet/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: en større kake å dele. Ordrett metafor om arbeidsdeltakelse og verdiskaping. NHH oppgir tidligere DN-publisering 22.07.2022, ikke kontrollert separat. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-622": {
    "type": "originalspråk i digital utgave",
    "location": "Språkskolen Topp Norsk, 15.04.2022, endret 19.08.2025, punkt 5",
    "url": "https://toppnorsk.com/2022/04/15/hvordan-laere-norsk-effektivt/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: repetisjon er kunnskapens mor. Ordrett omtalt som ordtak i råd om språklæring. Ikke verifikasjon av pedagogisk effekt. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-641": {
    "type": "originalspråk i digital utgave",
    "location": "IBM Research, Automatic Assessment of Quality of your Data for AI, 07.01.2022, sammendrag",
    "url": "https://research.ibm.com/publications/automatic-assessment-of-quality-of-your-data-for-ai",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Garbage In, Garbage Out. Engelsk originalspråklig sammendrag av konferansebidrag, ikke full artikkel. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-752": {
    "type": "originalspråk i digital utgave",
    "location": "Fagbladet, Oscar Aaslund Hovin, 15.01.2022, overskrift",
    "url": "https://www.fagbladet.no/meninger/helsefagarbeider-oscar-vi-ma-spille-hverandre-gode/156962",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Vi må spille hverandre gode. Ordrett tittelbelegg i meningsinnlegg om samarbeid. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-977": {
    "type": "originalspråk i digital utgave",
    "location": "Det Norske Videnskaps-Akademi, Hans Petter Graver, 08.03.2022, publisert tale",
    "url": "https://www.dnva.no/detskjer/2022/03/hans-petter-gravers-tale-til-det-kongelige-norske-videnskabers-selskab",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Tenk globalt, handle lokalt. Ordrett omtalt som kjent slagord; ingen påstand om historisk opphav eller kontroll av opptak. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-444": {
    "type": "originalspråk i digital utgave",
    "location": "Abelia, Øystein E. Søreide, 06.11.2023, innledning",
    "url": "https://www.abelia.no/nyheter/2023/november/eldre-jeg/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Alder er bare et tall. Ordrett innledning om alderskategorier i arbeidslivet. Første Altinget-utgave ikke kontrollert. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-192": {
    "type": "originalspråk i digital utgave",
    "location": "Tunstall, 04.05.2023, overskrift og brødtekst",
    "url": "https://www.tunstall.no/news-events/nyheter/20232/05/fremtidssikker-teknologi-nar-2g--og-3g-nettverket-slas-av/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Fremtidssikker. Ordrett i leverandørens markedsføring; ikke kontroll av faktisk fremtidig kompatibilitet. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-391": {
    "type": "originalspråk i digital utgave",
    "location": "Godalen videregående skole, 06.01.2023, sist endret 15.04.2024, overskrift",
    "url": "https://www.godalen.vgs.no/fokusnyhet/du-kan-bli-hva-du-vil.106157.aspx",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Du kan bli hva du vil. Ordrett tittel på veiledning om utdanningsvalg. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-439": {
    "type": "originalspråk i digital utgave",
    "location": "Forsvaret, 10.05.2023, overskrift",
    "url": "https://www.forsvaret.no/aktuelt-og-presse/aktuelt/24.februar--dagen-som-endret-alt",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: dagen som endret alt. Ordrett tittel; omtalt hendelse 24.02.2022 er ikke tekstens publiseringsdato. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-492": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, Torstein Hvattum, 17.10.2023, oppdatert 01.03.2024, overskrift",
    "url": "https://www.aftenposten.no/historie/i/69QARQ/sodd-er-en-kraftfull-norsk-matrett-som-skaper-sterke-foelelser",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: skaper sterke følelser. Ordrett overskriftskjerne om tradisjonsmat, ikke kontroll av abonnementsbeskyttet fortsettelse. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-190": {
    "type": "originalspråk i digital utgave",
    "location": "Digi, Morten Goodwin, 01.01.2023, mellomtittel",
    "url": "https://www.digi.no/debatt/2022-aret-teknologirevolusjonen-var-i-gang/3408770",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Teknologien er kommet for å bli. Ordrett mellomtittel i kronikk om KI; ikke en verifisert fremtidspåstand. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-943": {
    "type": "originalspråk i digital utgave",
    "location": "Innovasjon Norge via NTB, 10.06.2022, avsnitt Innovasjonstalen",
    "url": "https://kommunikasjon.ntb.no/pressemelding/17935371/innovasjonstalen-2022-verdensledende-pa-teknologi-men-sliter-med-a-oppskalere?publisherId=89989",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: verdensledende teknologi. Ordrett gjengitt uttalelse i pressemelding om Il Tempo Gigante som illustrasjon på innovasjon; ikke uavhengig rangering. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,373);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,362);
for(const k of ["journeys","families","periods","revision","schema_version"])assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,19);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
