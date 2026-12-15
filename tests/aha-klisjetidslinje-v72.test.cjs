const assert=require("node:assert/strict"),fs=require("node:fs");
const load=v=>JSON.parse(fs.readFileSync("knowledge/klisjebibliotek/timeline.paradisavisa.v"+v+".json","utf8"));
const a=load(71),b=load(72),expected={
  "time-848": {
    "type": "originalspråk i digital utgave",
    "location": "Stines notater, Nærmere høst av Marianne Kaurin, 12.11.2012, avsnitt før sitat fra s. 198",
    "url": "https://stinema.blogspot.com/2012/11/nrmere-hst-av-marianne-kaurin.html",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Den som intet vet, intet frykter? Ordrett spørsmålsform i anmelderens egen refleksjon, ikke sitat fra romanen. Ingen påstand om førstebruk."
  },
  "time-836": {
    "type": "originalspråk i digital utgave",
    "location": "Svein Inge Olsen, Den jævlige landsdelen, 25.05.2014, avsnitt Dette er selvfølgelig humor",
    "url": "https://svein-inge-olsen.com/2014/05/25/den-jaevlige-landsdelen/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Man skal ikke skille seg ut Variant med skille i stedet for stikke; personlig samfunnskritikk, ikke dokumentasjon av befolkningens holdninger. Ingen påstand om førstebruk."
  },
  "time-839": {
    "type": "originalspråk i digital utgave",
    "location": "Mama Afrika Travel, Møte med en leken gepard, 11.04.2014, første avsnitt",
    "url": "https://www.mamaafrikatravel.no/2014/04/mote-med-en-leken-gepard/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: instinktet tar over Ordrett gjengitt norsk uttalelse i reiseblogg; ikke kontroll av opptak eller biologisk mekanisme. Ingen påstand om førstebruk."
  },
  "time-947": {
    "type": "originalspråk i digital utgave",
    "location": "Lillasjel, Bli frisk prosjekt oppdatering, 21.08.2014, avsnitt etter Når kroppen er tom",
    "url": "https://lillasjel.blogg.no/1408613188_bli_frisk_prosjekt_op.html",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: kjøre på reservetanken Ordrett metafor for mangel på energi. Språkbelegg alene; ingen medisinske påstander verifisert. Ingen påstand om førstebruk."
  },
  "time-912": {
    "type": "originalspråk i digital utgave",
    "location": "Pål Steigan, Klimakur 2030 – et program for å rasere Norge, 01.02.2020, avsnitt Klimapanikk rydder vei for reaksjonær politikk",
    "url": "https://steigan.no/2020/02/klimakur-2030-et-program-for-a-rasere-norge/",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: piske alle norske ungdomsforbund inn i folden Objektvariant i polemisk kommentar. Ingen påstand om faktisk tvang eller riktigheten av politiske påstander. Ingen påstand om førstebruk."
  },
  "time-529": {
    "type": "originalspråk i digital utgave",
    "location": "Bytt.no, kundeomtale, 10.09.2023, overskrift",
    "url": "https://www.bytt.no/erfaringer/mobilabonnement/ice-net/egwlxx/man-far-det-man-betaler-for",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Man får det man betaler for Ordrett tittel på individuell kundeomtale; ikke verifikasjon av generell sammenheng mellom pris og kvalitet. Ingen påstand om førstebruk."
  },
  "time-825": {
    "type": "originalspråk i digital utgave",
    "location": "Bore-aktuelt, NLP gir meg et stort 2010, leserkommentar signert Marit Brænd, 01.08.2010",
    "url": "https://bore-aktuelt.blogspot.com/2009/12/nlp-gir-meg-et-stort-2010.html?m=0",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Det du sender ut kommer tilbake til deg Utvidet variant i separat datert kommentar. Ikke kontroll av D2-originalen eller kommentarens faktiske avsender. Ingen påstand om førstebruk."
  },
  "time-815": {
    "type": "originalspråk i digital utgave",
    "location": "NRK Lydverket, Haugenstua taper penger, første leserkommentar, 21.02.2010",
    "url": "https://arkiv.nrk.no/lydverket/haugenstua-taper-penger/index.html",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: du har åpenbart ikke forstått noe som helst Variant i leserkommentar med noe som helst i stedet for poenget, ikke NRKs redaksjonelle syn. Ingen påstand om førstebruk."
  },
  "time-813": {
    "type": "originalspråk i digital utgave",
    "location": "Tusentankeriord, Kjære meg, kjære kroppen min!, 17.09.2016, avsnitt om å forsvare og forklare",
    "url": "https://tusentankeriord.blogg.no/2016/09",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: det er rett og slett ikke verdt å bruke energi på Utvidet variant med rett og slett i personlig blogg. Ingen medisinske råd verifisert. Ingen påstand om førstebruk."
  },
  "time-876": {
    "type": "originalspråk i digital utgave",
    "location": "Sophie Elise, En kjønnskamp ingen av oss tjener på!, 31.08.2016, avslutningen",
    "url": "https://sophieelise.blogg.no/2016/08",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Gi alle en fair sjanse Imperativform i argumentasjon mot kjønnsbaserte generaliseringer. Ingen påstand om førstebruk."
  },
  "time-810": {
    "type": "originalspråk i digital utgave",
    "location": "Monicha Winther, Å vite alt om noe, 16.04.2021, innledende refleksjon",
    "url": "https://monichawinther.blogg.no/2021/04",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Ingen vet ALT om noe Utvidet variant med typografisk utheving. Ingen påstand om førstebruk."
  },
  "time-966": {
    "type": "originalspråk i digital utgave",
    "location": "Ung.no, helsesykepleiers svar, besvart 30.01.2026, avsnitt om sosialt press",
    "url": "https://www.ung.no/oss/IvEVi6EFJtm3YLQsv9do40",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: alle andre gjør det Ordrett kritisk omtale i fagpersonens svar. Ingen personopplysninger fra spørsmålet gjengitt. Ingen påstand om førstebruk."
  },
  "time-809": {
    "type": "originalspråk i digital utgave",
    "location": "Ung.no, helsesykepleiers svar, besvart 01.12.2026, avsnitt om å stå ved avtaler",
    "url": "https://www.ung.no/oss/WJYf3erpOyjB29EHCYfW10",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: det er bedre å angre på noe man har gjort enn noe man IKKE har gjort Ordrett i konkret rådgivningskontekst, ikke universell regel. Ingen påstand om førstebruk."
  },
  "time-811": {
    "type": "originalspråk i digital utgave",
    "location": "Ung.no, anonymt spørsmål med svar datert 19.03.2026, innledningen",
    "url": "https://www.ung.no/oss/ZeEsgjUA2M5R0FudEUraTw",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: jeg bare er for sensitiv Variant i indirekte tale; dato gjelder publisert svar, ikke verifisert hendelse. Ingen personopplysninger gjengitt. Ingen påstand om førstebruk."
  },
  "time-822": {
    "type": "originalspråk i digital utgave",
    "location": "Skrivekurs.no, Kursplan vinteren 2026, modul 4 (02.02.2026), leksjon 2",
    "url": "https://www.skrivekurs.no/page/682650",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Kunsten å begrense seg! Ordrett leksjonstittel. Dato gjelder kursplanens modul, ikke fastslått publiseringsdato. Ingen påstand om førstebruk."
  },
  "time-619": {
    "type": "originalspråk i digital utgave",
    "location": "Stortinget, Innst. 203 S (2013–2014), redigert bokmålsversjon av Grunnloven kapittel E, § 98 første ledd",
    "url": "https://www.stortinget.no/no/Saker-og-publikasjoner/Publikasjoner/Innstillinger/Stortinget/2013-2014/inns-201314-203/?lvl=0",
    "checked_at": "2026-12-13",
    "evidence": "Tekststed: Alle er like for loven. Ordrett i Stortingets eget innstillingsdokument fra grunnlovsreformen i 2014. Ikke første bruk eller selvstendig vurdering av nåværende rett. Ingen påstand om førstebruk."
  }
};
assert.equal(b.entries.length,1000);assert.equal(b.entries.filter(e=>e.text_review).length,486);assert.equal(b.entries.filter(e=>e.text_review?.type==="originalspråk i digital utgave").length,475);
for(const k of Object.keys(a).filter(k=>!["entries","method"].includes(k)))assert.deepEqual(b[k],a[k]);
let added=0;for(let i=0;i<a.entries.length;i++){const p=a.entries[i],q=b.entries[i];if(Object.hasOwn(expected,p.id)){const {text_review,...rest}=q;assert.deepEqual(p,rest);assert.ok(!p.text_review);assert.deepEqual(text_review,expected[p.id]);added++;}else assert.deepEqual(p,q);}assert.equal(added,16);
const active=fs.readFileSync("js/ahaKlisjeverkstedPage.js","utf8").match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];assert.ok(active);const m=new Map(JSON.parse(fs.readFileSync(active,"utf8")).entries.map(e=>[e.id,e]));assert.ok(b.entries.every(e=>m.has(e.id)&&(!e.text_review||m.get(e.id).text_review)));
