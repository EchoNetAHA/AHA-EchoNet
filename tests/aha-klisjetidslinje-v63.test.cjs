const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(62),b=load(63),expected={
  "time-517": {
    "type": "originalspråk i digital utgave",
    "location": "Medier24, Åslaug Sem-Jacobsen, 04.04.2019, overskrift og ingress",
    "url": "https://www.m24.no/mediemeldingen-mediepolitikk-mediestottemeldingen/regjeringen-gir-med-den-ene-handen-og-tar-med-den-andre/215199",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: gi med den ene hånden og ta med den andre. Ordrett infinitivsform i ingress om mediestøtte og postomdeling; ikke kontroll av konsekvenspåstandene. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-518": {
    "type": "originalspråk i digital utgave",
    "location": "Studvest, Kristine Tjøtta, 11.04.2019, oppdatert 21.05.2019, brødtekst",
    "url": "https://www.studvest.no/nyhet/produserer-radio-bak-murene/118290",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: å se mennesket bak handlingen. Ordrett i gjengitt uttalelse om erfaring med fengselsradio. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-609": {
    "type": "originalspråk i digital utgave",
    "location": "Fafo, Inger Marie Hagen, Fafo-notat 2019:19, publikasjonsside",
    "url": "https://www.fafo.no/en/publications/fafo-notes/kompetanse-og-omstilling-to-sider-av-samme-sak-eller-en-umulig-kombinasjon",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: to sider av samme sak. Ordrett tittelbelegg i spørsmål om kompetanse og omstilling; selve PDF-en ikke kontrollert. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-802": {
    "type": "originalspråk i digital utgave",
    "location": "Norsk bilsport, 10.04.2019, brødtekst",
    "url": "https://bilsport.no/petter-solberg-avslutter-vm-karrieren/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Når én dør lukkes, åpnes en annen. Ordrett gjengitt uttalelse om avslutning av VM-karrieren; ikke opphav. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-122": {
    "type": "originalspråk i digital utgave",
    "location": "LO Innlandet, Iver Erling Støen, 14.10.2020, oppdatert 12.12.2022, overskrift",
    "url": "https://www.lo.no/hvem-vi-er/regioner/innlandet/uttalelser2/uttalelser-fra-lo-innlandets-regonkontor/handling-sier-mer-enn-ord/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Handling sier mer enn ord. Ordrett tittel på leserinnlegg om budsjettprioriteringer; publiseringssiden oppgir at innlegget ble sendt i september. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-468": {
    "type": "originalspråk i digital utgave",
    "location": "Team Colibri, Erik Grimsøen, november 2020, innledning",
    "url": "https://www.teamcolibri.no/2020/11/foresprsel-om-havabbor.html",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: den som ikke spør får ikke svar. Ordrett variant uten komma i innlegg om forespørsel til Fiskeridirektoratet; datoformat på siden er tvetydig, URL angir november. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-593": {
    "type": "originalspråk i digital utgave",
    "location": "VG, Henrik Myhrvold Simensen, 10.05.2020, overskrift",
    "url": "https://www.vg.no/rampelys/i/g7lxB1/tv-profil-hevder-hun-kommer-med-avsloeringer-i-bok-om-meghan-og-harry",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: kommer med avsløringer. Ordrett overskriftskjerne med forbehold om at forfatteren hevder dette. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-636": {
    "type": "originalspråk i digital utgave",
    "location": "FriFagbevegelse, Nina Hanssen, 14.09.2020, oppdatert 15.09.2020, overskrift",
    "url": "https://www.frifagbevegelse.no/ntl-magasinet/hilde-nagell-vil-ta-makta-fra-amazon-og-facebook-og-gi-den-tilbake-til-folket/551367",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: gi den tilbake til folket. Variant med pronomen som viser til makta i første del av overskriften; om teknologisk og demokratisk kontroll. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-650": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, Kjersti Nipen, 28.02.2020, oppdatert 07.03.2020, ingress",
    "url": "https://www.aftenposten.no/amagasinet/i/AdgeKE/dag-olav-hessen-klimaet-vil-ikke-ordne-seg-det-er-for-sent-for-det",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: å være prisgitt naturkreftene. Ordrett journalistisk formulering om en fjelltur; abonnementsbeskyttet fortsettelse ikke kontrollert. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-772": {
    "type": "originalspråk i digital utgave",
    "location": "Stortinget, pressemelding via NTB, 13.05.2020, bildetekst",
    "url": "https://kommunikasjon.ntb.no/pressemelding/17885354/stortinget-tar-i-ar-frem-grunnloven-pa-17-mai?publisherId=16587288",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Ingenting er tilfeldig. Ordrett innledning til bildetekst om planlegging av grunnlovsmarkering. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-787": {
    "type": "originalspråk i digital utgave",
    "location": "Skolelederforbundet, Hilde Pettersen, 30.06.2020, innledning",
    "url": "https://www.skolelederforbundet.no/skolelederen/barns-rett-til-a-bli-hort/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: barn skal sees, men ikke høres. Ordrett i kritisk omtale av tidligere holdninger; ikke kontroll av gjeldende lov. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-832": {
    "type": "originalspråk i digital utgave",
    "location": "Handikapnytt, Ivar Kvistum, 05.07.2020, overskrift",
    "url": "https://www.handikapnytt.no/sander-17-er-klar-for-a-ta-det-til-neste-niva-skal-sykle-usa-pa-tvers/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: ta det til neste nivå. Ordrett tittelbelegg om planlagt sykkelprosjekt, ikke bekreftet gjennomføring. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-882": {
    "type": "originalspråk i digital utgave",
    "location": "Læring om læring, Jostein Vik, 23.11.2020, artikkeltittel",
    "url": "https://www.ntnu.no/ojs/index.php/lol/article/view/3813",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Learning the hard way. Ordrett engelsk originaltittel; publikasjonsside og sammendrag, ikke full artikkel. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-188": {
    "type": "originalspråk i digital utgave",
    "location": "NHH Bulletin, 26.08.2021, mellomtittel",
    "url": "https://www.nhh.no/nhh-bulletin/artikkelarkiv/2021/august/startups-trenger-rutiner-for-a-lykkes/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: løpe i samme retning. Ordrett uttrykkskjerne om koordinering i oppstartsbedrifter. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-405": {
    "type": "originalspråk i digital utgave",
    "location": "Bergens Tidende, 10.04.2021, tittel og brødtekst",
    "url": "https://www.bt.no/btmeninger/debatt/i/dl14EO/gutter-er-gutter",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Gutter er gutter. Ordrett i debattinnlegg som kritiserer uttrykket som unnskyldning for dårlig oppførsel. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-770": {
    "type": "originalspråk i digital utgave",
    "location": "Legeforeningen, Tor Martin Nilsen, 16.11.2021, overskrift og ingress",
    "url": "https://www.legeforeningen.no/nyheter/2021/mer-er-ikke-alltid-bedre/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Mer er ikke alltid bedre. Ordrett kampanjetittel om medisinsk overaktivitet; kampanjens effekt ikke målt. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,354);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,343);
for(const k of ["journeys","families","periods","revision","schema_version"])assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,16);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
