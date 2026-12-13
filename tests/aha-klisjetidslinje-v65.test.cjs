const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(64),b=load(65),expected={
  "time-630": {
    "type": "originalspråk i digital utgave",
    "location": "NIM, Koranbrenning: Hva sier menneskerettighetene?, 03.02.2023, brødtekst",
    "url": "https://www.nhri.no/2023/koranbrenning-hva-sier-menneskerettighetene/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: ytringsfrihet under ansvar. Ordrett juridisk formidlingsuttrykk; ikke ny vurdering av gjeldende rett. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-774": {
    "type": "originalspråk i digital utgave",
    "location": "Kristiania, Carina Johansson Nyvoll, sist oppdatert 23.01.2023, avsnitt Kunder i fokus er gode ambassadører",
    "url": "https://www.kristiania.no/kunnskap-kristiania/2023/01/7-steg-mot-kundedrevne-prosesser/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: ha kunden i fokus. Ordrett faglig råd; tidligere foredrag ikke kontrollert. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-633": {
    "type": "originalspråk i digital utgave",
    "location": "Dagsavisen, Trygve Svensson, 11.09.2023, avslutningen",
    "url": "https://www.dagsavisen.no/kommentar/politikk-er-a-ville/7619148",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: politikk handler alltid om å ville noe. Utvidet norsk variant i forfatterens egen kommentar, ikke kontroll av Palmes tale. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-779": {
    "type": "originalspråk i digital utgave",
    "location": "Morgenbladet, Aksel Braanen Sterri mfl., 16.05.2023, oppdatert 07.02.2024, Sterris avsnitt",
    "url": "https://www.morgenbladet.no/aktuelt/er-norge-verdens-beste-land-a-bo-i/9042281",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Norge er verdens beste land å bo i. Ordrett i kritisk drøfting, ikke en rangering. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-790": {
    "type": "originalspråk i digital utgave",
    "location": "Liverpool.no, Mari Lunde, 04.09.2023, overskrift",
    "url": "https://www.liverpool.no/podcast/2023/9/det-er-ingen-tilfeldighet-at-liverpools-daarligste-periode-i-historien-kom-akkurat-da/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det er ingen tilfeldighet at. Ordrett publisert norsk overskrift; ikke kontroll av engelsk uttalelse eller lydopptak. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-826": {
    "type": "originalspråk i digital utgave",
    "location": "Kari Engesvik, blogg, 14.02.2023, overskrift",
    "url": "https://kariengesvik.blogg.no/det-er-karma.html",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det er karma. Ordrett tittel; opphavet til diktet i brødteksten er ikke fastslått. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-173": {
    "type": "originalspråk i digital utgave",
    "location": "Utdanningsforskning, Steinarr Sommerset, 04.03.2024, gjengitt Høydalsvik-uttalelse",
    "url": "https://utdanningsforskning.no/artikler/2024/-berekraft-i-barnehagen-ma-vere-meir-enn-soppelsortering/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Vi må løfte i flokk. Ordrett i nynorsk artikkel, gjengitt fra Høgskulen i Volda (oppgitt kildedato 19.02.2024); den tidligere utgaven ikke kontrollert. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-398": {
    "type": "originalspråk i digital utgave",
    "location": "NHH Bulletin, Ole-Andreas Elvik Næss, 10.06.2024, ingress",
    "url": "https://www.nhh.no/nhh-bulletin/artikkelarkiv/2024/juni/lytt-til-markedet--selg-aksjene-sindre-finnes/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Markedet vet best. Ordrett i avgrenset finansielt meningsinnlegg. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-445": {
    "type": "originalspråk i digital utgave",
    "location": "BT, John Glenn Robertsen, 31.12.2024, første avsnitt",
    "url": "https://www.bt.no/btmeninger/debatt/i/vgzrKp/vi-maa-slutte-aa-late-som-om-alder-bare-er-et-tall",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Alder er bare et tall. Ordrett uttrykk som forfatteren kritiserer. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-648": {
    "type": "originalspråk i digital utgave",
    "location": "Michael, Kristian Tonby, 2024;21:161–164, lederens tittel, DOI 10.56175/michael.11440",
    "url": "https://www.michaeljournal.no/article/2024/06/%C3%85%20takle%20naturens%20hevn%20%E2%80%93%20antibiotika%20og%20resistens",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: naturens hevn. Ordrett metafor i fagartikkeltittel om antibiotikaresistens. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-763": {
    "type": "originalspråk i digital utgave",
    "location": "Sykepleien, 12.11.2024, avsnitt Ekstra provoserende",
    "url": "https://sykepleien.no/2024/11/disse-ordene-bor-du-aldri-si-til-en-sykepleier",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: sånn gjør vi det her. Ordrett omtalt kritisk i artikkelen; ikke representativ frekvensmåling. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-950": {
    "type": "originalspråk i digital utgave",
    "location": "Digi, André Brodtkorb, 11.08.2024, overskrift",
    "url": "https://www.digi.no/debatt/far-jeg-gronn-samvittighet-av-a-slette-bilder-etter-ferien/3528329",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: grønn samvittighet. Variant uten artikkel i spørsmålsform om sletting av digitale bilder. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-123": {
    "type": "originalspråk i digital utgave",
    "location": "Meld. St. 4 (2024–2025), vedtak nr. 459 av 16.01.2024",
    "url": "https://www.regjeringen.no/no/dokumenter/meld.-st.-4-20242025/id3056808/?ch=10",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: høste erfaringer. Ordrett gjengivelse av stortingsvedtak i regjeringens melding; ikke kontroll av separat referat. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-541": {
    "type": "originalspråk i digital utgave",
    "location": "Elektro24-7, Tom Helgesen, 27.08.2024, avsluttende sitat",
    "url": "https://www.elektro247.no/forside/bransjen-ma-slutte-a-selge-seg-for-billig/401682",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: selge seg billig. Ordrett om prising av fagarbeid. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-606": {
    "type": "originalspråk i digital utgave",
    "location": "Tenk, undervisningsopplegg, sist oppdatert 01.01.2024, overskrift",
    "url": "https://tenk.faktisk.no/undervisningsopplegg/bevis-det",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Bevis det!. Ordrett tittel på faktasjekkøvelse; ikke nødvendigvis klisjé. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-948": {
    "type": "originalspråk i digital utgave",
    "location": "Sony Music Norway via NTB, 25.01.2024, gjengitt artistuttalelse",
    "url": "https://kommunikasjon.ntb.no/pressemelding/18156158/oliver-mathisen-slipper-for-seint-a-snu?lang=no&publisherId=8931514",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: det er for sent å snu. Ordrett publisert forklaring av låttema; ikke kontroll av sangtekst. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-591": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, Jostein Overvik/VG, 03.02.2024, oppdatert 08.02.2024, overskrift",
    "url": "https://www.aftenposten.no/sport/fotball/i/l369xL/martin-andresen-snakker-ut-i-sjeldent-intervju-er-klar-for-ol-i-bridge",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: snakker ut. Ordrett redaksjonell overskrift; abonnementsbeskyttet brødtekst ikke kontrollert. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-478": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, Hanad Ali, 07.06.2024, oppdatert 08.09.2025, overskrift",
    "url": "https://www.aftenposten.no/norge/i/Vz1Gp3/han-ble-utsatt-for-et-vipps-ran-i-bergen-sentrum-de-sa-ikke-lag-en-sak-ut-av-dette",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: ikke lag en sak ut av dette. Variant med dette i rapportert tale; kontroll av overskrift, ikke uavhengig bekreftelse av hendelsen. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-435": {
    "type": "originalspråk i digital utgave",
    "location": "Utdanningsnytt, Kari Oliv Vedvik, 25.03.2025, overskrift og brødtekst",
    "url": "https://www.utdanningsnytt.no/hjemmeundervisning-laerer-tilsyn/geir-folger-opp-familier-som-har-hjemmeskole-min-oppgave-er-ikke-a-lete-etter-feil/436153",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: å lete etter feil. Ordrett infinitiv i negert kontekst om tilsyn. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-443": {
    "type": "originalspråk i digital utgave",
    "location": "Anlegg & Transport, Klaus Eriksen, 12.06.2025, avsnitt Stor betydning framover",
    "url": "https://www.at.no/anlegg/ny-sement-kan-halvere-klimautslipp/1090361",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: kan bli en gamechanger. Ordrett journalistisk gjengivelse av forventning om sementteknologi, ikke påvist effekt. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-845": {
    "type": "originalspråk i digital utgave",
    "location": "Arkitektur, Torgeir Holljen Thon, 05.11.2025, overskrift",
    "url": "https://www.arkitektur.no/aktuelt/arkitektur/fra-fattig-til-rik-norsk-arkitekturhistorie-endelig-paa-vei/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Fra fattig til rik. Ordrett tittel om norsk arkitekturhistorie. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-920": {
    "type": "originalspråk i digital utgave",
    "location": "Parat24, Andreas Lapinskas Gevelt, 08.05.2025, oppdatert 09.05.2025, overskrift",
    "url": "https://www.parat24.com/nyheter/80-ar-i-frihet-frihet-er-ikke-gratis/293793",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Frihet er ikke gratis. Ordrett ved frigjøringsmarkering; ikke historisk opphav. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-921": {
    "type": "originalspråk i digital utgave",
    "location": "Unge Høyre, sist oppdatert 28.01.2025, mellomtittel",
    "url": "https://ungehoyre.no/2025/01/28/dette-ble-vedtatt-pa-landsstyremotet-i-januar-2/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Ingen frihet uten trygghet. Ordrett mellomtittel i partiets egen omtale av vedtak; ikke effektvurdering. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-980": {
    "type": "originalspråk i digital utgave",
    "location": "Norges Skogeierforbund, Marius Lippestad, 19.02.2025, ingress",
    "url": "https://www.skog.no/nyheter/forst-ut-med-tommerfrakt-pa-nullutslippsskip",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: det grønne gullet. Ordrett metafor om tømmer; planlagt transport, ikke realiserte utslippskutt. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-989": {
    "type": "originalspråk i digital utgave",
    "location": "NFF, Thomas Brekke Sæteren, 03.12.2025, gjengitt Foyston-uttalelse",
    "url": "https://www.fotball.no/turneringer/nm-menn/2025/foyston---vi-skal-gripe-muligheten/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: å skrive historie. Ordrett i publisert uttalelse om ambisjon før cupfinale. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-124": {
    "type": "originalspråk i digital utgave",
    "location": "Deloitte via NTB, 10.11.2025, gjengitt Flatum-uttalelse",
    "url": "https://kommunikasjon.ntb.no/pressemelding/18713062/organisasjonsendringer-i-deloitte?lang=no&publisherId=89288",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: rigge oss for fremtiden. Ordrett om omorganisering i pressemelding. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-196": {
    "type": "originalspråk i digital utgave",
    "location": "Spekter, 18.03.2025, oppdatert 19.03.2025, første sitat",
    "url": "https://www.spekter.no/nyhetsarkiv/spekter-ny-medeier-i-digital-norway",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: alt som kan digitaliseres og automatiseres, må digitaliseres og automatiseres. Utvidet normativ variant med må, ikke vil. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-500": {
    "type": "originalspråk i digital utgave",
    "location": "Stiftelsen Akershus festning for Kunst og Kultur via NTB, 15.09.2025, gjengitt Haaland-uttalelse",
    "url": "https://kommunikasjon.ntb.no/pressemelding/18654414/dronning-margrete-gjenoppstar-pa-akershus-festning?lang=no&publisherId=17848722",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: små land må stå sammen. Ordrett i skuespillerens samtidige refleksjon, ikke historisk dronningsitat. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-791": {
    "type": "originalspråk i digital utgave",
    "location": "Civita, Bård Larsen, 22.01.2025, overskrift",
    "url": "https://civita.no/menneskerettigheter-og-demokrati/demokrati/populisme/det-er-ingen-tilfeldighet-at-mediene-og-akademia-er-blitt-favoritt-skyteskiver-for-demagogene/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det er ingen tilfeldighet at. Ordrett innledning til politisk kommentar; tidligere avisutgave ikke kontrollert. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-828": {
    "type": "originalspråk i digital utgave",
    "location": "Gyldendal via NTB, 04.04.2025, overskrift",
    "url": "https://kommunikasjon.ntb.no/pressemelding/18484768/finn-din-indre-ro-med-effektiv-meditasjon?lang=no&publisherId=17848648",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Finn din indre ro. Ordrett markedsføringstittel, ikke behandlingsdokumentasjon. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-983": {
    "type": "originalspråk i digital utgave",
    "location": "Universitetet i Innlandet, Windy Kester Moe, 20.08.2025, endret 21.08.2025, mellomtittel",
    "url": "https://www.inn.no/om-universitetet/handelshogskolen-innlandet-fakultet-for-okonomi-samfunnsfag/aktuelt-fra-hhs/test-spill-forskningsprosjekt-incredilab/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Klimaet kjenner ingen grenser. Ordrett redaksjonell mellomtittel om beredskapssamarbeid. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-531": {
    "type": "originalspråk i digital utgave",
    "location": "E24, Mari Malm, 10.12.2025, overskrift og avsnitt Ikke noe problem",
    "url": "https://e24.no/norsk-oekonomi/i/gkPp5L/sissener-om-ulikheten-i-norge-har-ikke-noe-problem-med-at-de-rike-blir-rikere",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: de rike blir rikere. Ordrett i både journalistens brødtekst og gjengitt uttalelse; ikke egen statistikkontroll. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-988": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, 03.12.2025, overskrift",
    "url": "https://www.aftenposten.no/norge/politikk/i/7pn95V/svs-nestleder-soerger-over-budsjettenigheten-historien-vil-doemme-oss",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Historien vil dømme oss. Ordrett sitatmarkert overskrift om budsjettavtalen; brødtekst bak betalingsmur. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-495": {
    "type": "originalspråk i digital utgave",
    "location": "VG, 14.08.2025, oppdatert 16.08.2025, overskrift",
    "url": "https://www.vg.no/rampelys/i/qPqy1L/henrik-og-lisa-borg-har-blitt-foreldre",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: dramatiske timer. Ordrett i synlig sitatmarkert overskrift. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-594": {
    "type": "originalspråk i digital utgave",
    "location": "Aftenposten, Anki Gerhardsen, 19.02.2025, oppdatert 20.02.2025, avsnitt Skaper rom for nye mistanker",
    "url": "https://www.aftenposten.no/meninger/debatt/i/0VzqRM/kritikken-mot-nrk-etter-mikkel-eskil-mikkelsens-selvmord-boer-diskuteres-i-alle-medier",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: nye opplysninger i saken. Ordrett i journalistisk metakritikk, ikke kontroll av omtalte tidligere opplysninger. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-939": {
    "type": "originalspråk i digital utgave",
    "location": "Fellesforbundet avd. 002, 23.01.2025, mellomtittel",
    "url": "https://fellesforbundetavd2.no/vi-stotter-jorn-eggum-fellesforbundets-klare-stemme/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Grasrotas stemme. Beslektet nominalform i støtteinnlegg; ikke verifikasjon av representativitet. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-125": {
    "type": "originalspråk i digital utgave",
    "location": "Digdir, opprettet 28.01.2026, endret 19.02.2026, gjengitt Zachariassen-uttalelse",
    "url": "https://www.digdir.no/stimulab/fra-sprakbarriere-til-trygg-dialog-slik-utforsker-politiet-ki-forsta-alle/7862",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: raske gevinster. Ordrett i prosjektomtale, ikke målt effekt. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  },
  "time-397": {
    "type": "originalspråk i digital utgave",
    "location": "Høyre, Markus Akselbo, sist oppdatert 22.09.2026, overskrift",
    "url": "https://hoyre.no/2026/09/22/tromso-kan-ikke-leve-over-evne-inn-i-evigheten/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Tromsø kan ikke leve over evne. Subjektvariant i politisk kommentar; tidligere avisutgave og økonomiske påstander ikke kontrollert. Kontrollert publisert netttekst, ikke fysisk førstetrykk eller opphavsbelegg."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,411);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,400);
for(const k of ["journeys","families","periods","revision","schema_version"])assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,38);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
