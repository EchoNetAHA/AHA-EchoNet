/* Local-only editorial planning; no persistence or network. */
(function () {
  "use strict";
  const catalog = {"genres":{"nyhetsartikkel":"Nyhetsartikkelen","reportasje":"Reportasjen","essay":"Essayet","petit":"Petitartikkelen","feuilleton":"Feuilletonen","causerie":"Causeriet","portrett":"Portrettet","samtale":"Samtalen","filosofisk-betraktning":"Den filosofiske betraktningen","samtidsdiagnose":"Samtidsdiagnosen","kulturkritikk":"Kulturkritikken","satire":"Satiren","historisk-parallell":"Den historiske parallellen","vitenskapelig-forklaring":"Den vitenskapelige forklaringen","undersokende-artikkel":"Den undersøkende artikkelen","kommentar":"Kommentaren","polemikk":"Polemikken","kunstessay":"Kunstessayet","ideartikkel":"Idéartikkelen","naturfortelling":"Naturfortellingen","systemkritikk":"Systemkritikken","forklarende-nyhetsartikkel":"Den forklarende nyhetsartikkelen","historisk-guide":"Den historiske guiden"},"models":{"modell-nyhet":"Nyhetspyramiden","modell-forklaring":"Fra spørsmål til mekanisme","modell-reportasje":"Scene – forklaring – tilbakekomst","modell-portrett":"Personens valg og handlingsrom","modell-essay":"Den essayistiske tankebevegelsen","modell-kunst":"Fra verk til kritisk vurdering","modell-kort":"Kortformens vending","modell-foljetong":"Føljetongens avgrensede etappe","modell-kommentar":"Påstand – motstand – prøvd vurdering","modell-system":"Mønster – mekanisme – motprøve","modell-historie":"To tider – felles spørsmål – forskjell","modell-undersokelse":"Spor – dokumentasjon – svar","modell-historisk-guide":"Sted – spor – tid – adgang"}};
  const fields = ["tema","sporsmal","kilder","motprove","behovA","behovB"];
  const labels = {A:"Alternativ A",B:"Alternativ B",ny:"Ny form – begge alternativer forkastet",stopp:"Stans – utilstrekkelig belegg"};
  const clean = value => typeof value === "string" ? value.trim() : "";
  const lookup = (table,key) => Object.prototype.hasOwnProperty.call(table,key) ? table[key] : "";
  function build(raw) {
    const f = Object.fromEntries(fields.map(key=>[key,clean(raw[key])]));
    for (const key of fields) if (!f[key] || f[key].length > 1600) return {error:"Fyll ut alle planfeltene (maks 1600 tegn per felt)."};
    const ga=clean(raw.sjangerA),gb=clean(raw.sjangerB),ma=clean(raw.modellA),mb=clean(raw.modellB);
    if (!lookup(catalog.genres,ga)||!lookup(catalog.genres,gb)||!lookup(catalog.models,ma)||!lookup(catalog.models,mb)) return {error:"Velg to sjangre og komposisjoner fra bibliotekene."};
    if (ga===gb) return {error:"Velg to forskjellige sjangre."};
    const valg=clean(raw.valg),grunn=clean(raw.grunn);
    if (valg&&!lookup(labels,valg)) return {error:"Ugyldig formvalg."};
    if ((valg&&!grunn)||grunn.length>3200) return {error:"Begrunn formvalget og registrer kildehull (maks 3200 tegn)."};
    return {text:[
      "PARADISAVISA – REDAKSJONELT ARBEIDSKORT",
      "Arbeidsplan, ikke faktagodkjenning eller publiseringsvedtak.",
      "Saksfelt: "+f.tema,"Åpent spørsmål: "+f.sporsmal,"Primærkilder / innsamling: "+f.kilder,"Motprøve: "+f.motprove,
      "Alternativ A: "+catalog.genres[ga]+" ("+ga+") / "+catalog.models[ma]+" ("+ma+")","Særskilt stoffbehov A: "+f.behovA,
      "Alternativ B: "+catalog.genres[gb]+" ("+gb+") / "+catalog.models[mb]+" ("+mb+")","Særskilt stoffbehov B: "+f.behovB,
      "Formvalg: "+(lookup(labels,valg)||"Ikke valgt – research gjenstår"),
      "Begrunnelse og kildehull: "+(grunn||"Gjenstår"),
      "Neste kontroll: kildebelegg, leseravtale, virkemidler, oppdatering av saksplan."
    ].join("\n")};
  }
  if (typeof module !== "undefined" && module.exports) module.exports={build,catalog};
  if (typeof document === "undefined") return;
  const form=document.getElementById("sjanger-arbeidskort");
  if (!form) return;
  const result=document.getElementById("kort-resultat"), status=document.getElementById("kort-status"), marker=document.getElementById("kort-marker");
  form.hidden=false;document.getElementById("kort-nojs").hidden=true;
  function invalidate(){result.value="";marker.disabled=true;status.textContent="Endring registrert. Lag et nytt arbeidskort.";}
  form.addEventListener("input",invalidate);
  form.addEventListener("change",invalidate);
  form.addEventListener("submit",event=>{
    event.preventDefault();
    const built=build(Object.fromEntries(new FormData(form)));
    result.value=built.text||"";marker.disabled=!built.text;
    status.textContent=built.error||"Arbeidskortet er klart. Marker og kopier teksten selv.";
  });
  marker.addEventListener("click",()=>{result.focus();result.select();status.textContent="Teksten er markert. Bruk enhetens kopieringsfunksjon.";});
})();
