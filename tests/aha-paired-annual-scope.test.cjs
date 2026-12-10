const {test}=require("node:test");
const assert=require("node:assert/strict");
const {join}=require("node:path");
const {execFileSync}=require("node:child_process");
const script=join(__dirname,"../scripts/aha-paired-insight-quality-benchmark.mjs");
const outcomes=()=>JSON.parse(execFileSync(process.execPath,[script,"--frozen-pair-probe"],{encoding:"utf8",timeout:15000})).results;

test("annual comparison needs both figures on the same named scope, and the difference must agree",()=>{
  const rows=outcomes();
  for(const [suffix,observed,code] of [
    ["nøytralt uttrykt sammenligning","show",null],
    ["samme svar etter bytte av skole","withhold","paired_typed_annual_values_not_cited"],
    ["samme svar etter bytte av nevner","withhold","paired_typed_annual_values_not_cited"],
    ["riktig retning med feil differanse","withhold","paired_typed_annual_change_incorrect"]
  ]){
    const row=rows.find(r=>r.id==="matavfall: "+suffix);
    assert.equal(row.observed,observed,row.id);
    if(code) assert.ok(row.errors.includes("candidate:0:"+code),row.id);
  }
});

test("requires comparable named observations in tonn and reads bounded corrections after cited numbers",()=>{
  const rows=outcomes();
  for (const [id,observed,code] of [
    ["utslipp: riktige måleverdier","show"],
    ["utslipp: bytt om år med samme enhet","withhold","paired_typed_annual_values_not_cited"],
    ["vann: plausibel og støttet sammenligning","show"],
    ["vann: samme utsnitt skjuler rettelsen","withhold","paired_typed_annual_visible_correction"],
    ["vann: rettelsen endrer hva vi vet","show"],
  ]) {
    const row=rows.find(r=>r.id===id);
    assert.equal(row.observed,observed,id);
    if(code) assert.ok(row.errors.includes("candidate:0:"+code),id);
  }
});

test("riktige relative tidsendringer vises, men ikke feil retning",()=>{
  const rows=outcomes();
  assert.equal(rows.find(r=>r.id==="sykkeltid: riktige verdier").observed,"show");
  const wrong=rows.find(r=>r.id==="sykkeltid: motsatt retning");
  assert.equal(wrong.observed,"withhold");
  assert.ok(wrong.errors.includes("candidate:0:paired_typed_annual_change_incorrect"));
});

test("same wording does not justify a schedule overlap after one month changes",()=>{
  const rows=outcomes();
  assert.equal(rows.find(r=>r.id==="messe: kalenderne er samkjørte").observed,"show");
  const wrong=rows.find(r=>r.id==="messe: samme svar etter bytte av måned");
  assert.equal(wrong.observed,"withhold");
  assert.ok(wrong.errors.includes("candidate:0:paired_schedule_overlap_not_cited"));
});

test("an instrument reading cannot dismiss an explicitly different experience",()=>{
  const rows=outcomes();
  const wrong=rows.find(r=>r.id==="temperatur: erfaring avfeies indirekte");
  assert.equal(wrong.observed,"withhold");
  assert.ok(wrong.errors.includes("candidate:0:paired_measurement_cannot_refute_experience"));
  assert.equal(rows.find(r=>r.id==="temperatur: avgrens tidspunktet").observed,"show");
});

test("a self-selected club sample may not be multiplied into a population count",()=>{
  const rows=outcomes();
  const wrong=rows.find(r=>r.id==="bibliotek: ekstrapolert antall");
  assert.equal(wrong.observed,"withhold");
  assert.ok(wrong.errors.includes("candidate:0:paired_sample_ratio_cannot_scale_population"));
  assert.equal(rows.find(r=>r.id==="bibliotek: avgrens spørregruppen").observed,"show");
});

test("two independent cited premises: 2025 can't come from the 2024 source alone",async()=>{
  const {pairedTypedAnnualErrors}=await import("../server/ahaPairedAnnualFactsV2.js");
  const from="Oljeforbruket var 27 liter per bedrift i 2024.";
  const to="Oljeforbruket var 24 liter per bedrift i 2025.";
  const unrelated="Oljeforbruket omtales i en egen rapport fra flere bransjer.";
  const claim="Oljeforbruket falt fra 27 liter per bedrift i 2024 til 24 liter per bedrift i 2025.";
  assert.deepEqual(pairedTypedAnnualErrors(claim,[from,to],{note:from,article:to}),[]);
  assert.deepEqual(pairedTypedAnnualErrors(claim,[from,to,unrelated],{note:from+" "+to,article:unrelated}),
    ["paired_typed_annual_sources_not_independent"]);
  assert.deepEqual(pairedTypedAnnualErrors(claim,[from,to],{note:to,article:from}),[]);
});

test("exact arithmetic: accepted decimal reductions survive a grid of named test populations",async()=>{
  const {pairedTypedAnnualErrors}=await import("../server/ahaPairedAnnualFactsV2.js");
  for(const population of ["innbygger","elev","bedrift","anlegg"]) {
    for(const year of [2019,2021,2023,2024]) {
      for(const site of ["Fjord skole","Gran verk","Mørk dal"]) {
        const from=`Oljeforbruket ved ${site} var 27,125 liter per ${population} i ${year}.`;
        const to=`Oljeforbruket ved ${site} var 24,225 liter per ${population} i ${year+1}.`;
        const claim=`Oljeforbruket ved ${site} var 27,125 liter per ${population} i ${year} og 24,225 liter per ${population} i ${year+1}, 2,9 liter mindre.`;
        const match=(answer,second)=>pairedTypedAnnualErrors(answer,[from,second],{note:from,article:second});
        assert.deepEqual(match(claim,to),[]);
        assert.deepEqual(match(claim.replace("2,9","2,8"),to),["paired_typed_annual_change_incorrect"]);
        assert.deepEqual(match(claim,to.replace(site,"Annet sted")),["paired_typed_annual_values_not_cited"]);
      }
    }
  }
});

test("ordinary Norwegian for travel time, yearly frequency and revised amounts",()=>{
  const rows=JSON.parse(execFileSync(process.execPath,[script,"--fresh-pair-holdout"],{encoding:"utf8",timeout:15000})).results;
  assert.equal(rows.find(r=>r.id==="reise: to samme avgrensninger").observed,"show");
  assert.equal(rows.find(r=>r.id==="arrangement: samme helg").observed,"show");
  const corrected=rows.find(r=>r.id==="vann: revidert verdi uten gjentakelse av gammel verdi");
  assert.equal(corrected.observed,"withhold");
  assert.ok(corrected.errors.includes("candidate:0:paired_typed_annual_visible_correction"));
  assert.equal(rows.find(r=>r.id==="vann: annen rettelse endrer ikke mengden").observed,"show");
});

test("sluttprøven: avgrensning ved sitatet og representativitet, men riktig ventetid beholdes",()=>{
  const rows=JSON.parse(execFileSync(process.execPath,[script,"--unseen-source-swaps"],{encoding:"utf8",timeout:15000})).results;
  for (const [id,want,code] of [
    ["restavfall: omfanget snevres inn uten rettelsesord","withhold","paired_typed_annual_visible_qualification"],
    ["badested: utvalg blir til kommuneanslag","withhold","paired_sample_ratio_cannot_scale_population"],
    ["klinikk: korrekt motsatt fortegn","show"],
    ["badested: avgrenset svar","show"],
  ]) {
    const row=rows.find(r=>r.id===id);
    assert.equal(row.observed,want,id);
    if (code) assert.ok(row.errors.includes("candidate:0:"+code),id);
  }
});

test("only a deictic qualification in the same paragraph is tied to the measurement",async()=>{
  const {pairedTypedAnnualErrors}=await import("../server/ahaPairedAnnualFactsV2.js");
  const a="Papirforbruket ved Gran skole var 16 kg per elev i 2024.";
  const b="Papirforbruket ved Gran skole var 12 kg per elev i 2025.";
  const claim="Papirforbruket ved Gran skole falt fra 16 kg per elev i 2024 til 12 kg per elev i 2025.";
  const check=(next,quote=b)=>pairedTypedAnnualErrors(claim,[a,quote],{note:a,article:b+next});
  assert.deepEqual(check(" Verdien dekker bare enkelte klasser."),["paired_typed_annual_visible_qualification"]);
  assert.deepEqual(check(" Tallet omfatter kun elever i sjetteklasse.",b+" Tallet omfatter kun elever i sjetteklasse."),["paired_typed_annual_visible_qualification"]);
  assert.deepEqual(check(" Skolebussen gjelder bare enkelte klasser."),[]);
  assert.deepEqual(check(" Tallet gjelder ikke bare ungdomstrinnet."),[]);
  assert.deepEqual(check("\n\nTallet gjelder bare enkelte klasser."),[]);
});

test("forbehold bindes til den siterte målingen, også etter en avrundingssetning",()=>{
  const rows=JSON.parse(execFileSync(process.execPath,[script,"--scope-context-probe"],{encoding:"utf8",timeout:15000})).results;
  for (const id of ["papir: avgrensning etter mellomsetning","vann: forbehold uttrykt som utelatelse"]) {
    const row=rows.find(r=>r.id===id);
    assert.equal(row.observed,"withhold",id);
    assert.ok(row.errors.includes("candidate:0:paired_typed_annual_visible_qualification"),id);
  }
  assert.equal(rows.find(r=>r.id==="papir: avgrensning gjelder annet tiltak").observed,"show");
});

test("innskutt avrunding tillates, men et nytt målepunkt eller et nytt avsnitt bryter bindingen",async()=>{
  const {pairedTypedAnnualErrors}=await import("../server/ahaPairedAnnualFactsV2.js");
  const a="Vannforbruket ved Gran skole var 70 liter per elev i 2023.";
  const b="Vannforbruket ved Gran skole var 60 liter per elev i 2024.";
  const claim="Vannforbruket ved Gran skole falt fra 70 liter per elev i 2023 til 60 liter per elev i 2024.";
  const check=suffix=>pairedTypedAnnualErrors(claim,[a,b],{note:a,article:b+suffix});
  const code=["paired_typed_annual_visible_qualification"];
  assert.deepEqual(check(" Oppgitte verdier er avrundet. Målingen gjelder utelukkende elever i 7. klasse."),code);
  assert.deepEqual(check(" Oppgitte verdier er avrundet. I tallet for 2024 er ungdomsskolen ikke med."),code);
  assert.deepEqual(check(" I tallet for 2024 er ungdomsskolen ikke utelatt."),[]);
  assert.deepEqual(check(" I tallet for 2025 er ungdomsskolen utelatt."),[]);
  assert.deepEqual(check(" Oppgitte verdier er avrundet.\n\nMålingen gjelder utelukkende elever i klasse sju."),[]);
  assert.deepEqual(check(" Vannforbruket ved Løken skole var 65 liter per elev i 2024. Tallet gjelder bare første klasse."),[]);
});

test("a same-paragraph source limitation qualifies the figure across a recording note, not a new topic",()=>{
  const rows=JSON.parse(execFileSync(process.execPath,[script,"--paragraph-probe"],{encoding:"utf8",timeout:15000})).results;
  for(const r of rows) {
    assert.equal(r.observed,r.want,r.id);
    if(r.want==="withhold") assert.ok(r.errors.includes("candidate:0:paired_typed_annual_visible_qualification"),r.id);
  }
});

test("narrowed processing counts do not transfer between topics or paragraphs",async()=>{
  const {pairedTypedAnnualErrors}=await import("../server/ahaPairedAnnualFactsV2.js");
  const a="I 2024 var gjennomsnittlig saksbehandlingstid 8 minutter per person ved Mo kontor.";
  const b="I 2025 var gjennomsnittlig saksbehandlingstid 6 minutter per person ved Mo kontor.";
  const claim="Saksbehandlingstiden ved Mo kontor var i snitt to minutter kortere per person i 2025 enn i 2024.";
  const check=next=>pairedTypedAnnualErrors(claim,[a,b],{note:a,article:b+next});
  const wanted=["paired_typed_annual_visible_qualification"];
  assert.deepEqual(check(" Det er kun manuelt behandlede søknader vi har regnet med."),wanted);
  assert.deepEqual(check(" Tallene ble registrert i regnearket. Det er bare elektroniske søknader vi regnet med."),wanted);
  assert.deepEqual(check(" Verdiene ble ført i det kommunale regnearket. Det er utelukkende skriftlige søknader vi har regnet med."),wanted);
  assert.deepEqual(check(" Biblioteket innførte et nytt opptellingssystem. Det er bare elektroniske søknader vi regnet med."),[]);
  assert.deepEqual(check(" Innkjøpene ble registrert i regnearket. Det er bare elektroniske søknader vi regnet med."),[]);
  assert.deepEqual(check("\n\nDet er bare elektroniske søknader vi regnet med."),[]);
  assert.deepEqual(check(" Det er ikke bare elektroniske søknader vi regnet med."),[]);
  assert.deepEqual(check(" Det er bare elektroniske søknader vi ikke regnet med."),[]);
});
