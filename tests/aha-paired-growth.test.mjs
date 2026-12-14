import test from "node:test";
import assert from "node:assert/strict";
import {createSemanticModelHandler} from "../server/ahaSemanticModelEndpoint.js";

const format = "aha_insight_synthesis_output_v2";
async function evaluate(note, article, candidates = [], expectedStatus = 200) {
  let calls = 0;
  const handler = createSemanticModelHandler({
    model:"fixture", hasOpenAIKey:true,
    openai:{responses:{async create() {
      calls++;
      return {output_parsed:{schema:format, candidates}};
    }}}
  });
  const body = {
    format, source_pair:{note, article},
    semantic_context:{entities:[], concepts:[], relations:[], source_claims:[note,article].flatMap(source=>{
      const claims = [];
      for (let start=0; start<source.length;) {
        const end = source.length-start<=800 ? source.length : source.lastIndexOf(". ",start+799)+1;
        assert.ok(end>start);
        claims.push({text:source.slice(start,end)});
        start=end;
      }
      return claims;
    })},
    context:{cost_control:{schema:"aha_insight_synthesis_cost_control_v1", mode:"live_smoke",
      budget_id:"aha-paired-pilot", synthesis_validation_attempt_limit:1}}
  };
  let result;
  await handler({body}, {status(code){assert.equal(code,expectedStatus); return this;}, json(value){result=value;}});
  if (expectedStatus === 400) { assert.equal(calls,0); return result; }
  assert.equal(result.cost_control.model_call_count, calls);
  assert.equal(result.policy.persistent_write, false);
  return result;
}

const north = "Nord filial registrerte 100 utlån i 2024 og 120 i 2025.";
const south = "Sør filial registrerte 20 utlån i 2024 og 30 i 2025.";
for (const [note,article,absolute,relative] of [
  [north,south,"Nord filial","Sør filial"],
  [south,north,"Nord filial","Sør filial"],
  ["Vest verksted registrerte 40 reparasjoner i 2022 og 60 reparasjoner i 2023.",
   "Øst verksted registrerte 200 reparasjoner i 2022 og 240 i 2023.","Øst verksted","Vest verksted"]
]) test("derive a growth contrast from both quoted records: "+note, async()=>{
  const result = await evaluate(note,article);
  const [candidate] = result.synthesis.candidates;
  assert.ok(candidate);
  assert.ok(candidate.insight.includes(absolute+" hadde størst økning"));
  assert.ok(candidate.insight.includes(relative+" hadde størst prosentvis vekst (50 % mot 20 %)"));
  assert.deepEqual(candidate.evidence.map(item=>item.quote),[note,article]);
  assert.deepEqual(result.evidence_sources,[["note","article"]]);
  assert.equal(result.cost_control.model_call_count,0);
  assert.equal(result.model,null);
  assert.equal(result.synthesis_attempts,0);
});

test("incomparable or ambiguous records stay on the ordinary synthesis path",async()=>{
  for (const article of [
    "Ifølge Nord filial registrerte 20 utlån i 2024 og 30 i 2025.",
    south.replace("Sør","Nord"), south.replace("utlån","besøk"), south.replace("2024","2023"),
    south.replace("20 utlån","0 utlån"), south.replace("30 i","24 i"),
    south.replace("30 i","19 i"), south.replace("30 i","50 i"),
    south.replace("30 i","30 besøk i"), south+" Rettelse: Tallet var 21.",
    south.replace("registrerte","registrerte trolig"), south.replace("utlån","utlån per uke")
  ]) {
    const result = await evaluate(north,article);
    assert.equal(result.cost_control.model_call_count,1,article);
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

const meals = "Onsdag kastet kantina 9 kg mat etter å ha servert 150 måltider.";
const nextDay = "Torsdag serverte kantina 300 måltider og kastet 12 kilo mat.";
for (const [one,two,expected] of [
  [meals,nextDay,"lavere for torsdag (40 mot 60 gram per måltid)"],
  [meals,nextDay.replace("300","160"),"høyere for torsdag (75 mot 60 gram per måltid)"],
  ["I mai returnerte kundene 20 av de 400 pakkene sendt fra nettbutikken.",
   "I juni kom 10 av 100 utsendte pakker fra nettbutikken i retur.","lavere for mai (5 mot 10 % i retur)"],
  ["På taket på rådhuset produserte 30 solpaneler til sammen 900 kWh i juli.",
   "Skolens 10 solpaneler produserte til sammen 400 kWh samme juli.","lavere for rådhuset (30 mot 40 kWh per solpanel)"],
  ["Dal bibliotek lånte ut 600 bøker på 20 åpningsdager i april.",
   "I mai lånte Dal bibliotek ut 380 bøker på 10 åpningsdager.","lavere for april (30 mot 38 utlån per åpningsdag)"]
]) test("compare totals and rates in both source orders: "+expected, async()=>{
  for (const [note,article] of [[one,two],[two,one]]) {
    const result = await evaluate(note,article);
    assert.equal(result.cost_control.model_call_count,0);
    const [candidate] = result.synthesis.candidates;
    assert.ok(candidate.insight.includes(expected),candidate.insight);
    assert.deepEqual(candidate.evidence.map(item=>item.quote),[note,article]);
    assert.deepEqual(result.evidence_sources,[["note","article"]]);
  }
});

test("ambiguous or invalid denominators do not produce an automatic ranking",async()=>{
  for (const article of [
    nextDay.replace("300","0"),nextDay.replace("300","200"),nextDay.replace("Torsdag","Onsdag"),
    nextDay.replace("måltider","gjester"),nextDay+" Rettelse: Det var 120 måltider."
  ]) assert.equal((await evaluate(meals,article)).cost_control.model_call_count,1);
  const returns = await evaluate("I mai returnerte kundene 20 av de 400 pakkene sendt fra nettbutikken.",
    "I juni kom 101 av 100 utsendte pakker fra nettbutikken i retur.");
  assert.equal(returns.cost_control.model_call_count,1);
});

const exam = "Skolen har 28 elever som alle skal ha hver sin fungerende maskin under eksamen.";
const machines = "Av skolens 30 maskiner er tre ute av drift under eksamen.";
const training = "Svømmeklubben har 25 påmeldte barn til onsdagens trening. Alle skal ha plass i bassenget samtidig.";
const lanes = "Klubben har reservert tre baner med plass til åtte barn i hver på onsdag.";

test("capacity margins use working machines and reserved lanes in either order", async()=>{
  for (const [need,stock,expected] of [
    [exam,machines,"mangler det 1 maskin."],
    [exam,machines.replace("tre","2"),"akkurat nok."],
    [exam,machines.replace("tre","0"),"2 maskiner til overs."],
    [training,lanes,"mangler det 1 plass."],
    [training.replace("25","24"),lanes,"akkurat nok."],
    [training,lanes.replace("tre baner","4 baner"),"7 plasser til overs."]
  ]) {
    for (const [note,article] of [[need,stock],[stock,need]]) {
      const result = await evaluate(note,article);
      assert.equal(result.cost_control.model_call_count,0);
      const [candidate] = result.synthesis.candidates;
      assert.ok(candidate.insight.endsWith(expected),candidate.insight);
      assert.deepEqual(candidate.evidence.map(item=>item.quote),[note,article]);
      assert.deepEqual(result.evidence_sources,[["note","article"]]);
    }
  }
});

test("unmatched activities, conflicting counts and qualifications need review", async()=>{
  for (const [need,stock] of [
    [exam,machines.replace("eksamen","prøven")],
    [exam,machines.replace("tre","31")],
    [exam,machines+" Rettelse: Alle virker."],
    [training,lanes.replace("onsdag","mandag")],
    [training,lanes.replace("åtte","omtrent åtte")],
    [training,lanes.replace("tre baner","null baner")],
    [training,machines]
  ]) {
    const result = await evaluate(need,stock);
    assert.equal(result.cost_control.model_call_count,1);
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

const show = "Teaterforestillingen slutter fredag klokken 19:50. Det tar minst 20 minutter å gå fra teatret til kaia.";
const ferry = "Fredag går siste ferge fra kaia klokken 20.10.";
const duty = "På dugnaden trengs fem frivillige samtidig mellom klokken 10 og 13.";
const shifts = "Tre frivillige er satt opp fra 9 til 13. To andre jobber fra 10 til 14.";

test("earliest arrival and minimum simultaneous staffing in either source order", async()=>{
  for (const [a,b,expected] of [
    [show,ferry,"20.10, akkurat når siste ferge går"],
    [show,ferry.replace("20.10","20.09"),"1 minutt etter"],
    [show,ferry.replace("20.10","20.22"),"i beste fall 12 minutter før"],
    [duty,shifts,"dekker behovet hele perioden"],
    [duty,shifts.replace("10 til 14","11 til 14"),"mangler det 2 personer"],
    [duty,shifts.replace("9 til 13","9 til 12"),"mangler det 3 personer"],
    [duty,shifts.replace("jobber fra 10 til 14","møter klokken 13"),"mangler det 2 personer"]
  ]) {
    for (const [note,article] of [[a,b],[b,a]]) {
      const result = await evaluate(note,article);
      assert.equal(result.cost_control.model_call_count,0);
      const [candidate] = result.synthesis.candidates;
      assert.ok(candidate.insight.includes(expected),candidate.insight);
      assert.deepEqual(candidate.evidence.map(item=>item.quote),[note,article]);
      assert.deepEqual(result.evidence_sources,[["note","article"]]);
    }
  }
});

test("avoid automatic conclusions for incomplete or conflicting schedules",async()=>{
  for (const [a,b] of [
    [show,ferry.replace("Fredag","Mandag")],
    [show.replace("19:50","23:50"),ferry],
    [show.replace("minst","rundt"),ferry],
    [show,ferry+" Rettelse: Avgangen er flyttet."],
    [duty,shifts.replace("jobber fra 10 til 14","møter klokken 10")],
    [duty,shifts.replace("10 til 14","14 til 10")],
    [duty,shifts.replace("Tre","Flere")]
  ]) assert.equal((await evaluate(a,b)).cost_control.model_call_count,1);
});

test("rates bind units, actions and counts to the corresponding verbatim source", async()=>{
  for (const [a,b,expected] of [
    ["Linje R produserte 640 flasker på 8 timer.","Linje S produserte 450 flasker på fem timer.","80 mot 90 flasker per time"],
    ["Gruppe Blå behandlet 125 søknader på 5 dager.","Gruppe Rød behandlet 96 søknader fordelt på tre dager.","25 mot 32 søknader per dag"],
    ["Linje A leverte 800 deler i løpet av en åttetimersøkt.","Linje B leverte 450 deler på fem timer.","100 mot 90 deler per time"],
    ["I mai sendte vi ut 500 kolli. Av disse fikk vi 25 i retur.","I juni ble 16 av 200 utsendte kolli sendt tilbake.","5 mot 8 %"],
    ["I mai var Vik bibliotek åpent i 15 dager og lånte ut 300 bøker.","I juni lånte Vik bibliotek ut 270 bøker på 10 åpningsdager.","20 mot 27 utlån"]
  ]) {
    for (const [note,article] of [[a,b],[b,a]]) {
      const result = await evaluate(note,article);
      assert.equal(result.cost_control.model_call_count,0);
      const [candidate] = result.synthesis.candidates;
      assert.ok(candidate.insight.includes(expected),candidate.insight);
      assert.deepEqual(candidate.evidence.map(item=>item.quote),[note,article]);
      assert.deepEqual(result.evidence_sources,[["note","article"]]);
    }
  }
});

test("rate facts must be comparable and unqualified", async()=>{
  const note = "Gruppe Blå behandlet 125 søknader på 5 dager.";
  for (const article of [
    "Gruppe Rød behandlet 96 søknader på tre timer.",
    "Gruppe Rød behandlet 96 klager på tre dager.",
    "Gruppe Rød registrerte 96 søknader på tre dager.",
    "Gruppe Rød behandlet 96 søknader på omtrent tre dager.",
    "Gruppe Rød behandlet 96 søknader på tre dager. Rettelse: fire dager.",
    "Gruppe Rød behandlet 96 søknader på null dager.",
    "Gruppe Blå behandlet 96 søknader på tre dager."
  ]) assert.equal((await evaluate(note,article)).cost_control.model_call_count,1,article);
});

const course = "Alle 19 deltakerne på lydkurset trenger hver sin mikrofon samtidig.";
const supply = "Vi har 21 mikrofoner til lydkurset. Fire er til reparasjon og resten er klare til bruk.";
const guests = "Alle de 51 gjestene må få omvisning samtidig.";
const guides = "Arrangøren stiller med fem guider til omvisningen. Hver guide kan ta med inntil 10 gjester.";

test("capacity depends on usable stock and distinguishes a maximum from a guarantee",async()=>{
  for (const [need,stock,expected] of [
    [course,supply,"mangler det 2 mikrofoner"],
    [course,supply.replace("Fire","To"),"akkurat nok"],
    [course,supply.replace("Fire","Én"),"1 mikrofon til overs"],
    [guests,guides,"mangler det minst 1 plass"],
    [guests,guides.replace("10 gjester","11 gjester"),"innenfor den oppgitte grensen"],
    ["Til samlingen skal 24 studenter bruke ett nettbrett hver samtidig.",
     "Skolen disponerer 27 nettbrett til samlingen, hvorav fem er ute av drift.","mangler det 2 nettbrett"]
  ]) {
    for (const [note,article] of [[need,stock],[stock,need]]) {
      const result = await evaluate(note,article);
      assert.equal(result.cost_control.model_call_count,0,expected);
      const [candidate] = result.synthesis.candidates;
      assert.ok(candidate.insight.includes(expected),candidate.insight);
      assert.deepEqual(candidate.evidence.map(item=>item.quote),[note,article]);
    }
  }
});

test("a model cannot fill in a missing capacity premise",async()=>{
  for (const article of [
    supply.replace("lydkurset","fotokurset"), supply.replace("mikrofoner","kameraer"),
    supply.replace("Fire","Tretti"), supply+" Rettelse: Alle er klare."
  ]) {
    const candidate = {
      type:"pattern", insight:"Lydkurset mangler to mikrofoner til deltakerne.",
      why_it_matters:"Kontroller utstyret før kurset.", abstraction:"Sammenlign behov og utstyr.",
      uncertainty:"", confidence:"medium", causal_status:"not_causal",
      evidence:[course,article].map(quote=>({quote,role:"supports"}))
    };
    const result = await evaluate(course,article,[candidate]);
    assert.ok(result.validation_errors.includes("candidate:0:paired_capacity_margin_not_supported"));
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

const concert = "På torsdag er konserten over kl. 20.48. Regn med minst 17 minutter til fots derfra til bussterminalen.";
const bus = "Torsdagens siste buss går fra bussterminalen klokken 21.04.";
const venue = "Vi trenger sju vakter i hallen hele tidsrommet 14–17.";
const plan = "Fire vakter jobber i hallen fra 13 til 17. De øvrige tre jobber der fra 15 til 18.";

test("combine independently worded event, walk and departure facts or staffing intervals",async()=>{
  for (const [a,b,expected] of [
    [concert,bus,"21.05, 1 minutt etter"],
    [concert,bus.replace("21.04","21:05"),"akkurat når siste buss går"],
    [concert,bus.replace("21.04","21:15"),"i beste fall 10 minutter før"],
    [venue,plan,"mangler det 3 personer"],
    [venue,plan.replace("15 til","14 til"),"dekker behovet hele perioden"]
  ]) {
    for (const [note,article] of [[a,b],[b,a]]) {
      const result=await evaluate(note,article);
      assert.equal(result.cost_control.model_call_count,0);
      const [candidate]=result.synthesis.candidates;
      assert.ok(candidate.insight.includes(expected),candidate.insight);
      assert.deepEqual(candidate.evidence.map(item=>item.quote),[note,article]);
    }
  }
});

test("simulated conclusions require the right day, destination, place and role",async()=>{
  for (const [note,article] of [
    [concert,bus.replace("Torsdagens","Fredagens")],
    [concert,bus.replace("bussterminalen","stasjonen")],
    [venue,plan.replace("hallen","foajeen")],
    [venue,plan.replace("vakter","verter")]
  ]) {
    const candidate={
      type:"pattern", confidence:"medium", causal_status:"not_causal",
      insight:note===concert ? "Etter konserten rekker publikum siste buss fra bussterminalen." :
        "I hallen mangler det tre vakter den første timen.",
      abstraction:"Sammenlign tidene i planen.",why_it_matters:"Sjekk planen før den deles.",uncertainty:"",
      evidence:[note,article].map(quote=>({quote,role:"supports"}))
    };
    const result=await evaluate(note,article,[candidate]);
    assert.ok(result.validation_errors.includes("candidate:0:paired_schedule_premise_missing"));
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

test("annual visits compare absolute and relative gains from verbatim sources", async()=>{
  const a = "I 2022 tok Nord park imot 240 besøk. I 2023 var besøkstallet 300.";
  const b = "Tilsvarende besøkstall for Sør park var 80 i 2022 og 120 i 2023.";
  for (const [other, expected] of [
    [b, /Nord park hadde størst .*60 mot 40.*Sør park hadde størst prosentvis vekst \(50 % mot 25 %/],
    [b.replace("120","95"), /Nord park hadde størst .*60 mot 15 for Sør park.*25 % mot 18,8 %/]
  ]) for (const pair of [[a,other],[other,a]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,0);
    const [candidate] = result.synthesis.candidates;
    assert.match(candidate.insight,expected);
    assert.deepEqual(candidate.evidence.map(e=>e.quote),pair);
  }
  for (const other of [b.replace("2022","2021"), b.replace("Sør","Nord"), b.replace("120","100"),
    b.replace("80","0"), b+" Tallet er foreløpig.", b.replace("besøkstall","utlånstall")]) {
    assert.deepEqual((await evaluate(a,other)).synthesis.candidates,[]);
  }
});

test("the following year must align with the explicit interval", async()=>{
  const a = "I 2024 fikk tegnekurset 50 påmeldinger. Året etter var tallet 75.";
  const b = "Malekurset gikk fra 300 påmeldinger i 2024 til 345 i 2025.";
  for (const [other, expected] of [
    [b, /Malekurset .*45 mot 25.*Tegnekurset .*50 % mot 15 %/],
    [b.replace("345","315"), /Tegnekurset .*25 mot 15 for Malekurset.*50 % mot 5 %/]
  ]) for (const pair of [[a,other],[other,a]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,0);
    const [candidate] = result.synthesis.candidates;
    assert.match(candidate.insight,expected);
    assert.deepEqual(candidate.evidence.map(e=>e.quote),pair);
  }
  for (const other of [b.replace("2025","2026"), b.replace("påmeldinger","besøk"), b.replace("Malekurset","Tegnekurset")]) {
    assert.deepEqual((await evaluate(a,other)).synthesis.candidates,[]);
  }
});

test("model rankings require a strict annual lead on the claimed measure",async()=>{
  const a = "Fjell registrerte 200 besøk i 2022 og 250 i 2023.";
  for (const [end,claim,valid] of [
    [100,"Dal hadde størst prosentvis vekst.",false],
    [100,"Fjell hadde størst økning i antall besøk.",true],
    [130,"Fjell hadde størst økning i antall besøk.",false],
    [130,"Dal hadde størst prosentvis vekst.",true],
    [70,"Fjell hadde størst økning i antall besøk, men Dal hadde størst prosentvis vekst.",false]
  ]) {
    const b = "Dal registrerte 80 besøk i 2022 og "+end+" i 2023.";
    for (const [note,article] of [[a,b],[b,a]]) {
      const candidate = {type:"pattern",confidence:"medium",causal_status:"not_causal",insight:"Fjell og Dal registrerte besøk i 2022 og 2023. "+claim,
        abstraction:"Sammenlign tallene for Fjell og Dal.",why_it_matters:"Vurder endringen fra hvert utgangspunkt.",
        uncertainty:"",evidence:[note,article].map(quote=>({quote,role:"supports"}))};
      const result = await evaluate(note,article,[candidate]);
      assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify(result.validation_errors));
      if (!valid) assert.ok(result.validation_errors.includes("candidate:0:paired_annual_winner_not_supported"));
    }
  }
});

test("derive minimum travel time, usable chairs and energy intensity in either order",async()=>{
  const end = "Laget er ferdig med treningen klokken 18.49 tirsdag. Det tar minst 14 minutter til toget.";
  const train = "Siste tog går klokken 19.02 tirsdag.";
  const need = "På seminaret trengs 42 sitteplasser.";
  const chairs = "Rommet har 50 stoler, hvorav 9 er ødelagt.";
  const building = "Bygg C brukte 300 kWh på 50 m² i juni.";
  const other = "I juni brukte bygg D 450 kWh på 100 kvadratmeter.";
  for (const [a,b,expected] of [
    [end,train,/19.03, 1 minutt etter/],
    [end,train.replace("19.02","19.10"),/i beste fall 7 minutter før/],
    [end,train.replace("19.02","19.03"),/akkurat når/],
    [need,chairs,/mangler det 1 stol\./],
    [need,chairs.replace("9 er","8 er"),/akkurat nok/],
    [need,chairs.replace("9 er","6 er"),/2 stoler til overs/],
    [building,other,/lavere for bygg D \(4,5 mot 6 kWh per kvadratmeter/],
    [building,other.replace("450","750"),/høyere for bygg D \(7,5 mot 6 kWh per kvadratmeter/]
  ]) for (const pair of [[a,b],[b,a]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,0);
    const [candidate] = result.synthesis.candidates;
    assert.match(candidate.insight,expected);
    assert.deepEqual(candidate.evidence.map(e=>e.quote),pair);
  }
  for (const [a,b] of [
    [end,train.replace("tirsdag","fredag")],[end,train.replace("tog","buss")],
    [need,chairs.replace("9 er","51 er")],[need,chairs+" Fem er reservert."],
    [building,other.replace("juni","juli")],[building,other.replace("100","0")],
    [building,other.replace("bygg D","bygg C")]
  ]) assert.deepEqual((await evaluate(a,b)).synthesis.candidates,[]);
});

test("reported counts retain qualifiers and follow corrections within the same scope",async()=>{
  const a = "Havna registrerte 120 anløp i april.";
  const b = "Havna registrerte 160 anløp i mai.";
  const fixed = b.replace("160","90");
  const revision = b+" Rettelse: "+fixed;
  const estimate = b.replace("160","anslagsvis 160");
  for (const [source,quote,claim,valid] of [
    [b,b,b,true],[revision,b,b,false],[revision,revision,b,false],
    [revision,fixed,fixed,true],[revision,b,fixed,false],
    [revision+" Oppdatert: "+b,b,b,true],
    [revision.replace("90 anløp i mai","90 anløp i juni"),b,b,true],
    [b+" Rettelse: "+fixed.replace("Havna","Kaia"),b,b,true],
    [b+" Rettelse: "+fixed.replace("anløp","passasjerer"),b,b,true],
    [estimate,estimate,b,false],[estimate,estimate,estimate,true],
    [estimate,estimate,estimate.replace("anslagsvis","minst"),false],
    [b+" "+fixed,b,b,false]
  ]) for (const reverse of [false,true]) {
    const pair = reverse ? [source,a] : [a,source];
    const evidence = (reverse ? [quote,a] : [a,quote]).map(quote=>({quote,role:"supports"}));
    const result = await evaluate(pair[0],pair[1],[{
      type:"pattern",confidence:"medium",causal_status:"not_causal",insight:a+" "+claim,
      abstraction:"Sammenlign de to månedene.",why_it_matters:"Kontroller grunnlaget før neste planlegging.",
      uncertainty:"",evidence
    }]);
    assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({source,quote,claim,errors:result.validation_errors}));
    if (!valid) assert.ok(result.validation_errors.includes("candidate:0:paired_count_not_confirmed"));
  }
});

test("period comparisons use cited corrections and only conclusive bounds",async()=>{
  const a = "Terminalen registrerte 120 leveranser i april.";
  const b = "Terminalen registrerte 160 leveranser i mai.";
  const revised = value=>b+" Rettelse: "+b.replace("160",value);
  const cases = [
    [revised("minst 121"),"flere",true],[revised("minst 120"),"flere",false],
    [revised("høyst 119"),"færre",true],[revised("høyst 121"),"færre",false],
    [revised("omtrent 150"),"flere",false],[revised("90"),"flere",false,b],
    [revised("150"),"flere",false,b],[revised("90").replace("90 leveranser i mai","90 leveranser i juni"),"flere",true],
    [b.replace("mai","juni"),"flere",false],[b.replace("leveranser","returer"),"flere",false],
    [b.replace("Terminalen","Lageret"),"flere",false],[b+" "+b.replace("160","90"),"flere",false]
  ];
  for (const [value,correct] of [[90,"færre"],[120,"like mange"],[150,"flere"]]) {
    for (const word of ["flere","færre","like mange"]) cases.push([revised(value),word,word===correct]);
  }
  for (const [source,word,valid,quote=source] of cases) for (const reverse of [false,true]) {
    const pair = reverse ? [source,a] : [a,source];
    const evidence = (reverse ? [quote,a] : [a,quote]).map(quote=>({quote,role:"supports"}));
    const insight = "Terminalen registrerte "+word+" leveranser i mai "+(word==="like mange"?"som":"enn")+" i april.";
    const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
      insight,abstraction:"Sammenlign månedene.",why_it_matters:"Kontroller tallene før planlegging.",uncertainty:"",evidence}]);
    assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({source,word,errors:result.validation_errors}));
    if (!valid) assert.ok(result.validation_errors.includes("candidate:0:paired_count_comparison_not_supported"));
  }
});

test("period-first and directional descriptions use the same revised counts",async()=>{
  const a = "I april registrerte havna 120 anløp.";
  const b = "Havna registrerte 160 anløp i mai. Rettelse: I mai registrerte havna ";
  for (const [value,sign] of [["90",-1],["120",0],["150",1],["minst 125",1],["omtrent 150",null]]) {
    const article = b+value+" anløp.";
    for (const [insight,expected] of [
      ["I mai registrerte havna flere anløp enn i april.",1],
      ["I april registrerte havna flere anløp enn i mai.",-1],
      ["Antallet anløp ved havna økte fra april til mai.",1],
      ["Antallet anløp ved havna falt fra april til mai.",-1],
      ["Antallet anløp ved havna var uendret fra april til mai.",0],
      ["Antallet anløp ved havna steg fra mai til april.",-1]
    ]) for (const pair of [[a,article],[article,a]]) {
      const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
        insight,abstraction:"Sammenlign månedene.",why_it_matters:"Kontroller tallene før planlegging.",
        uncertainty:"",evidence:pair.map(quote=>({quote,role:"supports"}))}]);
      assert.equal(result.synthesis.candidates.length,sign===expected ? 1 : 0,JSON.stringify({value,insight,errors:result.validation_errors}));
      if (sign!==expected) assert.ok(result.validation_errors.includes("candidate:0:paired_count_comparison_not_supported"));
    }
  }
  const pair = [a,b+"150 anløp."];
  const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
    insight:"Antallet anløp ved havna økte fra april til mai fordi kaia åpnet.",
    abstraction:"Sammenlign månedene.",why_it_matters:"Kontroller tallene før planlegging.",
    uncertainty:"",evidence:pair.map(quote=>({quote,role:"supports"}))}]);
  assert.ok(result.validation_errors.includes("candidate:0:not_causal_contains_causal_language"));
});

test("a standalone comparison needs both sources to establish the conclusion",async()=>{
  const april = "Terminalen registrerte 120 leveranser i april.";
  const may = "Terminalen registrerte 160 leveranser i mai.";
  const repeat = "I mai registrerte terminalen 160 leveranser.";
  const insight = "Terminalen registrerte flere leveranser i mai enn i april.";
  for (const [first,second,valid] of [
    [april,may,true],
    [april+" "+may,repeat,false],
    [april+" "+may.replace("160","minst 121"),repeat,false],
    [april+" "+may.replace("160","minst 120"),repeat,true]
  ]) for (const pair of [[first,second],[second,first]]) {
    const evidence = pair.map(quote=>({quote,role:"supports"}));
    const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
      insight,abstraction:"Sammenlign månedene.",why_it_matters:"Kontroller tallene før planlegging.",uncertainty:"",evidence}]);
    assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify(pair));
    if (valid) assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),pair);
    else assert.ok(result.validation_errors.includes("candidate:0:paired_count_comparison_redundant_source"));
  }
});

test("a compound trend needs both sources overall and evidence for each leg",async()=>{
  const april = "Terminalen registrerte 120 leveranser i april.";
  const may = "Terminalen registrerte 160 leveranser i mai.";
  const june = "Terminalen registrerte 140 leveranser i juni.";
  const repeat = "I mai registrerte terminalen 160 leveranser.";
  const rise = "Terminalen registrerte flere leveranser i mai enn i april";
  const fall = "Terminalen registrerte færre leveranser i juni enn i mai.";
  for (const insight of [rise+". "+fall,rise+", mens "+fall]) {
    for (const [first,second,error] of [
      [april+" "+may,june],
      [april+" "+june,may],
      [april+" "+may+" "+june,repeat,"redundant_source"],
      [april+" "+may,repeat,"not_supported"],
      [april+" "+may,june.replace("140","170"),"not_supported"]
    ]) for (const pair of [[first,second],[second,first]]) {
      const evidence = pair.map(quote=>({quote,role:"supports"}));
      const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
        insight,abstraction:"Sammenlign månedene.",why_it_matters:"Kontroller tallene før planlegging.",uncertainty:"",evidence}]);
      assert.equal(result.synthesis.candidates.length,error ? 0 : 1,JSON.stringify({pair,insight,errors:result.validation_errors}));
      if (error) assert.ok(result.validation_errors.includes("candidate:0:paired_count_comparison_"+error));
      else assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),pair);
    }
  }
});

test("a count reference needs an adjacent unambiguous anchor inside the quote",async()=>{
  const a = "Havna registrerte 120 anløp i april.";
  const lead = "Havna registrerte 100 anløp i mars.";
  const next = "I mai var tallet 150.";
  const b = lead+" "+next;
  const explicit = "Havna registrerte 150 anløp i mai.";
  const trend = "Havna registrerte flere anløp i mai enn i april.";
  const summary = a+" "+next;
  for (const [source,valid,quote=source] of [
    [b,true],[explicit,true],[b.replace("tallet","antallet"),true],
    [b.replace("150","90"),false],[explicit.replace("150","90"),false],
    [b.replace("150","omtrent 150"),false],[b.replace("mai","juni"),false],
    [b.replace("100 anløp","100 anløp og 40 avganger"),false],
    [b.replace("Havna","Kaia"),false],[b.replace("anløp","avganger"),false],
    [lead+" Rapporten ble publisert. "+next,false],[b,false,next],
    [b+" Rettelse: "+explicit.replace("150","90"),false],
    [b.replace("150","90")+" Rettelse: "+explicit,true]
  ]) for (const insight of [trend,summary]) for (const reverse of [false,true]) {
    const pair = reverse ? [source,a] : [a,source];
    const evidence = (reverse ? [quote,a] : [a,quote]).map(quote=>({quote,role:"supports"}));
    const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
      insight,abstraction:"Sammenlign månedene.",why_it_matters:"Kontroller tallene før planlegging.",uncertainty:"",evidence}]);
    assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({source,quote,insight,errors:result.validation_errors}));
    if (valid) assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),evidence.map(e=>e.quote));
  }
});

test("multi-actor summaries require each cited source to contribute its own count",async()=>{
  const april = "Vest filial registrerte 120 utlån i april.";
  const may = "Vest filial registrerte 150 utlån i mai.";
  const east = may.replace("Vest","Øst");
  const first = "Rapporten omfatter begge bibliotekene. "+april+" Øst filial registrerte 150 utlån i april.";
  const summary = april+" "+may;
  for (const [note,record,claim,valid] of [
    [first,may,summary,true],[first,east,april+" "+east,true],
    [first,east,summary,false],[first,may.replace("utlån","besøk"),summary,false],
    [first,may.replace("mai","juni"),summary,false],[first,april,summary,false],
    [first,may.replace("150","90"),summary,false],[first+" "+may,april,summary,false],
    [first+" "+may,east,summary,false],[first,may,summary+" "+east,false],
    [first,may+" "+east,summary+" "+east,true]
  ]) for (const reverse of [false,true]) {
    const article = "Begge filialene var åpne hele måneden. "+record+" Vest filial holdt lesekvelder i mai.";
    const pair = reverse ? [article,note] : [note,article];
    const evidence = pair.map(quote=>({quote,role:"supports"}));
    const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
      insight:claim,abstraction:"Sammenlign filialenes tall.",why_it_matters:"Kontroller grunnlaget før planlegging.",
      uncertainty:"",evidence}]);
    assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({record,claim,errors:result.validation_errors}));
    if (!valid) assert.ok(result.validation_errors.includes("candidate:0:paired_count_not_confirmed"));
  }
});

test("a mixed summary needs an independent contribution and a cited assessment",async()=>{
  const a = "Vest filial registrerte 100 besøk i mars.";
  const b = "Vest filial registrerte 130 besøk i april.";
  const both = "Rapporten omfatter begge filialene. "+a+" "+b;
  const review = "Styret vurderer kapasiteten som tilstrekkelig.";
  const opposite = review.replace("tilstrekkelig","utilstrekkelig");
  const advice = "Tallene bør følges opp.";
  const context = "Vest filial utvidet åpningstiden i april.";
  for (const [first,second,suffix,valid,quote=second] of [
    [both,a+" "+review,review,true],[both,review,review,true],
    [both,a+" "+opposite,review,false],[both,a+" "+context,review,false],
    [both,a+" "+review.replace("Styret","Ledelsen"),review,false],
    [both,a+" "+review.replace("kapasiteten","bemanningen"),review,false],
    [both,a+" "+review.replace("vurderer","vurderte"),review,false],
    [both,a+" "+review,review,false,a],
    [both,a+" "+review+" Rettelse: "+opposite,review,false],
    [both,a+" "+opposite+" Rettelse: "+review,review,true],
    [both,a+" "+context,advice,false],[both,a+" "+context,context,true],
    [both+" "+context,a+" "+context,context,false],
    [a,b,advice,true],[a,b+" "+opposite,review,false],[a,b+" "+review,review,true]
  ]) for (const reverse of [false,true]) {
    const pair = reverse ? [second,first] : [first,second];
    const evidence = (reverse ? [quote,first] : [first,quote]).map(quote=>({quote,role:"supports"}));
    const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
      insight:a+" "+b+" "+suffix,abstraction:"Sammenlign månedene.",why_it_matters:"Kontroller grunnlaget før planlegging.",
      uncertainty:"",evidence}]);
    assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({first,second,suffix,errors:result.validation_errors}));
  }
});

test("adequacy paraphrases preserve polarity, attribution, time and uncertainty",async()=>{
  const a = "Øst filial registrerte 100 besøk i mars.";
  const b = "Øst filial registrerte 130 besøk i april.";
  const direct = meaning=>"Styret vurderer kapasiteten som "+meaning+".";
  const opinion = meaning=>"Styret mener at kapasiteten er "+meaning+".";
  const cases = [];
  for (const [i,source] of ["tilstrekkelig","utilstrekkelig","kanskje tilstrekkelig"].entries()) {
    for (const [j,claim] of ["nok","ikke nok","kanskje nok"].entries()) {
      cases.push([direct(source),opinion(claim),i===j],[opinion(claim),direct(source),i===j]);
    }
  }
  const yes = direct("tilstrekkelig");
  cases.push(
    [yes,opinion("nok").replace("Styret","Ledelsen"),false],
    [yes,opinion("nok").replace("kapasiteten","bemanningen"),false],
    [yes,opinion("nok").replace(" er "," var "),false],
    [yes,opinion("nok").replace("mener","mente"),false],
    [yes.replace("vurderer","vurderte"),"Styret mente at kapasiteten var nok.",true],
    [direct("trolig utilstrekkelig"),opinion("trolig ikke nok"),true],
    [direct("ikke tilstrekkelig"),opinion("ikke nok"),true],
    [yes+" Rettelse: "+opinion("ikke nok"),yes,false],
    [yes+" Rettelse: "+opinion("ikke nok"),direct("utilstrekkelig"),true],
    [yes+" Rettelse: "+direct("usikker"),yes,false]
  );
  for (const [source,claim,valid] of cases) for (const split of [false,true]) for (const reverse of [false,true]) {
    const pair = split ? [a,b+" "+source] : [a+" "+b,source];
    if (reverse) pair.reverse();
    const evidence = pair.map(quote=>({quote,role:"supports"}));
    const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
      insight:a+" "+b+" "+claim,abstraction:"Sammenlign månedene.",why_it_matters:"Kontroller grunnlaget før planlegging.",
      uncertainty:"",evidence}]);
    assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({pair,claim,errors:result.validation_errors}));
    if (valid) assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),pair);
  }
});

test("two attributed judgments need independent evidence even without counts",async()=>{
  for (const [subject,one,two] of [
    ["risikoen","lav","høy"],["planen","realistisk","urealistisk"],["kapasiteten","tilstrekkelig","utilstrekkelig"]
  ]) {
    const a = "Styret vurderer "+subject+" som "+one+".";
    const b = "Ledelsen vurderer "+subject+" som "+two+".";
    const opposite = b.replace(two,one);
    for (const [left,right,valid] of [
      [a,b,true],[a,opposite,false],[a,b.replace("Ledelsen","Styret"),false],
      [a,b.replace(subject,"tidsbruken"),false],[a,b.replace(two,"kanskje "+two),false],
      [a,b+" Rettelse: "+opposite,false],[a,opposite+" Rettelse: "+b,true],
      [a+" "+b,a,false],[a+" "+opposite,b,false]
    ]) for (const reverse of [false,true]) for (const insight of [a+" "+b,a.slice(0,-1)+", mens "+b]) {
      const pair = ["Referatet er klart. "+left,"Status etter møtet. "+right];
      if (reverse) pair.reverse();
      const evidence = pair.map(quote=>({quote,role:"supports"}));
      const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
        insight,abstraction:"Sammenlign vurderingene.",why_it_matters:"Avklar grunnlaget før møtet.",uncertainty:"",evidence}]);
      assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({pair,insight,errors:result.validation_errors}));
      if (valid) assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),pair);
    }
  }
});

test("indirect agreement requires two comparable current positions",async()=>{
  const a = "Styret vurderer risikoen som lav.";
  const b = "Ledelsen vurderer risikoen som høy.";
  const low = b.replace("høy","lav");
  const past = text=>text.replace("vurderer","vurderte");
  for (const [first,second,expected,ending="er @ om risikoen.",source=second] of [
    [a,b,"uenige"],[a,low,"enige"],[a,b,null,"er @ om kostnaden."],
    [a,b.replace("risikoen","kostnaden"),null],[a,b.replace("høy","kanskje høy"),null],
    [a,b.replace("høy","akseptabel"),null],[a,past(b),null],
    [past(a),past(b),"uenige","var @."],[past(a),past(b),null],
    [a,low,"enige","er @.",b+" Rettelse: "+low],
    [a,b,null,"er @.",b+" Rettelse: "+low],
    ["Styret vurderer planen som realistisk.","Ledelsen mener at planen er urealistisk.","uenige","er @."],
    ["Styret vurderer kapasiteten som tilstrekkelig.","Ledelsen mener at kapasiteten er nok.","enige","er @."]
  ]) for (const word of ["enige","uenige"]) for (const reverse of [false,true]) {
    const pair = ["Referatet er klart. "+first,"Status etter møtet. "+source];
    if (reverse) pair.reverse();
    const evidence = pair.map(quote=>({quote,role:"supports"}));
    for (const prefix of [first+" "+second,first.slice(0,-1)+", mens "+second]) {
      const insight = prefix+" De "+ending.replace("@",word);
      const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
        insight,abstraction:"Sammenlign vurderingene.",why_it_matters:"Avklar grunnlaget før møtet.",uncertainty:"",evidence}]);
      assert.equal(result.synthesis.candidates.length,word===expected ? 1 : 0,JSON.stringify({insight,errors:result.validation_errors}));
      if (word===expected) assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),pair);
    }
  }
});

test("agreement follows the selected speakers and each named topic",async()=>{
  const a="Styret vurderer risikoen som lav.";
  const b="Ledelsen vurderer risikoen som lav.";
  const c="Utvalget vurderer risikoen som høy.";
  const p="Styret vurderer planen som realistisk.";
  const q="Ledelsen vurderer planen som urealistisk.";
  const group = a+" "+b, first = a+" "+p, second = b+" "+q;
  for (const [left,right,conclusion,valid] of [
    [group,c,"Alle tre er enige om risikoen.",false],
    [group,c.replace("høy","lav"),"Alle tre er enige om risikoen.",true],
    [group,c,"Styret og ledelsen er enige om risikoen.",true],
    [group,c,"Styret og utvalget er enige om risikoen.",false],
    [group,c,"Utvalget og styret er uenige om risikoen.",true],
    [group,c,"Styret og rådet er enige om risikoen.",false],
    [group,c,"De er enige.",false],
    [group,c,"De er uenige om risikoen.",true],
    [a,b,"Alle tre er enige om risikoen.",false],
    [first,second,"De er enige om risikoen, men uenige om planen.",true],
    [first,second,"De er uenige om risikoen, men enige om planen.",false],
    [first,second,"De er enige om risikoen.",true],
    [first,second,"De er enige.",false],
    [first,second,"De er uenige om planen.",true],
    [first,b,"De er enige om risikoen, men uenige om planen.",false],
    [first,second,"De er enige om risikoen, men uenige om kostnaden.",false],
    [first,second.replace("urealistisk","kanskje urealistisk"),"De er enige om risikoen, men uenige om planen.",false]
  ]) for (const reverse of [false,true]) for (const order of [[left,right],[right,left]]) {
    const pair = ["Referat. "+left,"Status. "+right];
    if (reverse) pair.reverse();
    const evidence = pair.map(quote=>({quote,role:"supports"}));
    const insight = order.join(" ")+" "+conclusion;
    const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
      insight,abstraction:"Sammenlign vurderingene.",why_it_matters:"Avklar grunnlaget før møtet.",uncertainty:"",evidence}]);
    assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({insight,errors:result.validation_errors}));
    if (valid) assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),pair);
    else assert.ok(result.validation_errors.includes("candidate:0:paired_agreement_not_supported"));
  }
});

test("paired summaries preserve decisions, advice and assumptions in every visible field",async()=>{
  const a="Vest filial registrerte 120 besøk i mars.";
  const b="Vest filial registrerte 150 besøk i april.";
  const decision="Styret vedtok å utvide åpningstiden.";
  const advice="Styret anbefaler å utvide åpningstiden.";
  const fact="Kapasiteten er sprengt.";
  const assumption="Ledelsen antar at kapasiteten er sprengt.";
  for (const [record,claim,valid,excerpt=record] of [
    [decision,decision,true],[advice,advice,true],[decision,advice,false],[advice,decision,false],
    [fact,fact,true],[assumption,assumption,true],[assumption,fact,false],[fact,assumption,false],
    [assumption,assumption.replace("Ledelsen","Styret"),false],
    [decision,decision.replace("Styret","Ledelsen"),false],
    [decision,decision.replace("utvide","forkorte"),false],
    [decision+" Rettelse: "+advice,decision,false],
    [advice+" Rettelse: "+decision,decision,true],
    [assumption+" Rettelse: "+fact,fact,true],
    [fact+" Rettelse: "+assumption,fact,false],
    [decision,decision,false,""],[assumption,assumption,false,""],
    [advice,"Jeg anbefaler å utvide åpningstiden.",true]
  ]) for (const reverse of [false,true]) for (const field of ["insight","abstraction","why_it_matters","uncertainty"]) {
    const pair = [a,b+" "+record];
    const citations = [a,(b+" "+excerpt).trim()];
    if (reverse) { pair.reverse(); citations.reverse(); }
    const evidence = citations.map(quote=>({quote,role:"supports"}));
    const candidate = {type:"pattern",confidence:"medium",causal_status:"not_causal",
      insight:a+" "+b,abstraction:"Sammenlign månedene.",why_it_matters:"Kontroller tallene før planlegging.",uncertainty:"",evidence};
    candidate[field] = field==="insight" ? candidate.insight+" "+claim : claim;
    const result = await evaluate(...pair,[candidate]);
    assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({record,claim,field,errors:result.validation_errors}));
    if (valid) assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),citations);
    else assert.ok(result.validation_errors.includes("candidate:0:paired_statement_status_not_supported"));
  }
});

test("joined comparisons retain their evidence and the status of adjacent claims",async()=>{
  const a="Lageret registrerte 40 leveranser i mars.";
  const b="Lageret registrerte 55 leveranser i april.";
  const decision="Styret vedtok å utvide lageret.";
  const assumption="Ledelsen antar at lageret er fullt.";
  const changed=b+" Rettelse: "+b.replace("55","30");
  for (const trend of ["Lageret registrerte flere leveranser i april enn i mars",
      "Antallet leveranser i lageret steg fra mars til april","Antallet leveranser i lageret økte fra mars til april"]) {
    for (const [record,claim,valid] of [
      [b+" "+decision,decision,true],[b+" "+decision.replace("vedtok","anbefaler"),decision,false],
      [b+" "+assumption,assumption,true],[b+" "+assumption,"Lageret er fullt.",false],
      [changed+" "+decision,decision,false],[b+" "+decision,"Det skyldes mer salg fordi prisene falt.",false]
    ]) for (const reverse of [false,true]) for (const swapped of [false,true]) {
      const pair = reverse ? [record,a] : [a,record];
      const parts = [trend,claim.slice(0,-1)];
      if (swapped) parts.reverse();
      const insight = parts[0]+", og "+parts[1].toLowerCase()+".";
      const evidence = pair.map(quote=>({quote,role:"supports"}));
      const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
        insight,abstraction:"Sammenlign månedene.",why_it_matters:"Sjekk grunnlaget for planen.",uncertainty:"",evidence}]);
      assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({insight,record,errors:result.validation_errors}));
      if (valid) assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),pair);
    }
  }
});

test("pass rates, check-in deadlines and usable tables retain both source quotes",async()=>{
  const spring = "I vår besto 24 av 40 deltakere prøven.";
  const fall = "I høst besto 30 av 60 deltakere prøven. Kursleder ønsker flere oppgaver.";
  const deadline = "Innsjekk til reisen stenger klokken 18.10. Fra stasjonen tar det minst tolv minutter å gå.";
  const train = "Toget kommer til stasjonen klokken 17.59. Gruppen reiser med bagasje.";
  const need = "Messen trenger tolv bord. Hvert bord må være helt.";
  const stock = "Salen har 15 bord. Fire av bordene er ødelagt.";
  for (const [a,b,expected] of [
    [spring,fall,/lavere i høst \(50 % mot 60 %/],
    [spring,fall.replace("60","40"),/høyere i høst \(75 % mot 60 %/],
    [deadline,train,/18.11, 1 minutt etter/],
    [deadline,train.replace("17.59","17.58"),/18.10, akkurat når/],
    [deadline.replace("tolv","12"),train.replace("17.59","17.45"),/17.57, i beste fall 13 minutter før/],
    [need,stock,/mangler det 1 bord/],
    [need,stock.replace("Fire","Tre"),/akkurat nok/],
    [need,stock.replace("Fire","2"),/1 bord til overs/]
  ]) for (const pair of [[a,b],[b,a]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,0);
    assert.match(result.synthesis.candidates[0].insight,expected);
    assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),pair);
  }
  for (const [a,b] of [
    [spring,fall.replace("60","0")],[spring,fall.replace("60","20")],
    [spring,fall.replace("prøven","kurset")],[spring,fall.replace("høst","vår")],
    [spring,fall+" Rettelse: Bare 15 besto."],[deadline,train.replace("stasjonen","kaia")],
    [deadline,train.replace("17.59","23.55")],[deadline,train+" Toget er forsinket."],
    [need,stock.replace("Fire","Seksten")],[need,stock.replace("bordene","stolene")],
    [need,stock+" Fem bord er reservert."],[need,stock.replace("Fire","Omtrent fire")]
  ]) for (const pair of [[a,b],[b,a]]) {
    assert.deepEqual((await evaluate(...pair)).synthesis.candidates,[]);
  }
});


test("mixed comparison and attributed assessment need both sources overall",async()=>{
  const a = "Vest filial registrerte 100 besøk i mars.";
  const b = "Vest filial registrerte 130 besøk i april.";
  const assessment = "Styret vurderer kapasiteten som tilstrekkelig.";
  const opposite = assessment.replace("tilstrekkelig","utilstrekkelig");
  const comparison = "Vest filial registrerte flere besøk i april enn i mars.";
  const paraphrase = "Styret mener at kapasiteten er nok.";
  const rows = [
    [a+" "+b,assessment,assessment,true],
    [a,b+" "+assessment,assessment,true],
    [a+" "+b,assessment,paraphrase,true],
    [a+" "+b+" "+assessment,assessment,assessment,false],
    [a+" "+b,opposite,assessment,false],
    [a+" "+b,assessment+" Rettelse: "+opposite,assessment,false],
    [a+" "+b,opposite+" Rettelse: "+assessment,assessment,true],
    [a+" "+b,assessment,assessment.replace("Styret","Ledelsen"),false],
    [a+" "+b,assessment,assessment.replace("vurderer","vurderte"),false],
    [a+" "+b,assessment,assessment.replace("kapasiteten","bemanningen"),false],
    [a+" "+b.replace("130","90"),assessment,assessment,false],
    [a+" "+b,assessment+" "+a,assessment,false,a]
  ];
  for (const [first,second,judgment,valid,quote=second] of rows) {
    for (const insight of [comparison+" "+judgment,comparison.slice(0,-1)+", mens "+judgment[0].toLowerCase()+judgment.slice(1)]) {
      for (const reverse of [false,true]) {
        const pair = reverse ? [second,first] : [first,second];
        const evidence = (reverse ? [quote,first] : [first,quote]).map(quote=>({quote,role:"supports"}));
        const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
          insight,abstraction:"Sammenlign besøkstallene og vurderingen.",why_it_matters:"Kontroller grunnlaget før planlegging.",uncertainty:"",evidence}]);
        assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({pair,insight,errors:result.validation_errors}));
      }
    }
  }
});

test("visible explanations cannot invent or strengthen an attributed assessment",async()=>{
  const a = "Vest filial registrerte 100 besøk i mars.";
  const b = "Vest filial registrerte 130 besøk i april.";
  const assessment = "Styret vurderer kapasiteten som tilstrekkelig.";
  const opposite = assessment.replace("tilstrekkelig","utilstrekkelig");
  const tentative = assessment.replace("tilstrekkelig","trolig tilstrekkelig");
  for (const [source,claim,valid,quote=source] of [
    [assessment,assessment,true],[assessment,"Styret mener at kapasiteten er nok.",true],
    [opposite,assessment,false],[tentative,assessment,false],[assessment,assessment.replace("Styret","Ledelsen"),false],
    [assessment+" Rettelse: "+opposite,assessment,false],[opposite+" Rettelse: "+assessment,assessment,true],
    [assessment,assessment,false,""]
  ]) for (const field of ["abstraction","why_it_matters","uncertainty"]) for (const reverse of [false,true]) {
    const second = b+" "+source;
    const pair = reverse ? [second,a] : [a,second];
    const evidence = (reverse ? [b+" "+quote,a] : [a,b+" "+quote]).map(quote=>({quote:quote.trim(),role:"supports"}));
    const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",
      insight:a+" "+b,abstraction:"Sammenlign besøkstallene.",why_it_matters:"Kontroller grunnlaget før planlegging.",uncertainty:"",evidence,[field]:claim}]);
    assert.equal(result.synthesis.candidates.length,valid ? 1 : 0,JSON.stringify({pair,field,claim,errors:result.validation_errors}));
    if (!valid) assert.ok(result.validation_errors.includes("candidate:0:paired_assessment_not_confirmed"));
  }
});

test("derived comparisons separate cited explanations from hypotheses and bare causes",async()=>{
  const a = "Vest filial registrerte 100 besøk i mars.";
  const b = "Vest filial registrerte 130 besøk i april.";
  const premise = "Vest filial fikk lengre åpningstid i april.";
  const cause = "økningen skyldes lengre åpningstid";
  const view = "Styret mener at "+cause+".";
  const finding = "Rapporten fastslår at "+cause+".";
  const hypothesis = "Økningen kan skyldes at vest filial fikk lengre åpningstid i april.";
  const correction = " Rettelse: Styret mener at økningen skyldes bedre skilting.";
  for (const [source,claim,valid,status="not_causal",quote=source] of [
    [view,view,true],[finding,finding,true],[view,finding,false],[finding,view,false],
    [view,view.replace("Styret","Ledelsen"),false],[view,view,false,"not_causal",""],
    [view+correction,view,false],[view.replace("skyldes","kan skyldes"),view,false],
    [view,"Økningen skyldes lengre åpningstid.",false],
    [premise.replace("Vest","Øst"),hypothesis.replace("vest","øst"),false,"interpretive"],
    [premise.replace("april","mai"),hypothesis.replace("april","mai"),false,"interpretive"],
    [premise,hypothesis,false,"interpretive",""],
    [premise,hypothesis.replace("Økningen","Nedgangen"),false,"interpretive"],
    [premise,hypothesis,true,"interpretive"],[premise,hypothesis,false],
    [premise,hypothesis.replace("kan ",""),false,"interpretive"],
    [premise,hypothesis.replace("lengre","kortere"),false,"interpretive"]
  ]) for (const field of ["abstraction","why_it_matters","uncertainty"]) for (const reverse of [false,true]) {
    const pair = [a,b+" "+source], cited = [a,(b+" "+quote).trim()];
    if (reverse) { pair.reverse(); cited.reverse(); }
    const result = await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:status,
      insight:"Vest filial registrerte flere besøk i april enn i mars.",
      abstraction:"Sammenlign besøkstallene.",why_it_matters:"Kontroller grunnlaget før planlegging.",
      uncertainty:"Tallene alene avklarer ikke årsaken.",evidence:cited.map(quote=>({quote,role:"supports"})),
      [field]:field==="uncertainty" ? claim+" Tallene alene avklarer ikke årsaken." : claim}]);
    assert.equal(result.synthesis.candidates.length,Number(valid),JSON.stringify({source,claim,field,status,errors:result.validation_errors}));
  }
});

test("combine annual totals and days to derive a reversal and a break-even count",async()=>{
  for (const metric of ["besøk","utlån","bestillinger"]) {
    for (const [a,b,x,y,expected,threshold] of [
      [100,120,10,15,"falt fra 10 til 8",150],
      [120,100,15,10,"steg fra 8 til 10",80],
      [100,110,9,12,"falt fra 11,11 til 9,17",134],
      [100,100,10,20,"falt fra 10 til 5",200]
    ]) for (const split of ["year","measure"]) for (const reverse of [false,true]) {
      const pair = split==="measure" ? [
        `Dal bibliotek registrerte ${a} ${metric} i 2024 og ${b} i 2025.`,
        `Dal bibliotek hadde ${x} åpningsdager i 2024 og ${y} i 2025.`
      ] : [
        `Dal bibliotek registrerte ${a} ${metric} på ${x} åpningsdager i 2024.`,
        `Dal bibliotek registrerte ${b} ${metric} på ${y} åpningsdager i 2025.`
      ];
      if (reverse) pair.reverse();
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,0,JSON.stringify({pair,errors:result.validation_errors}));
      const [c] = result.synthesis.candidates;
      assert.ok(c.insight.includes(expected+" "+metric+" per åpningsdag"),c.insight);
      assert.ok(c.why_it_matters.includes("minst "+threshold+" "+metric),c.why_it_matters);
      assert.deepEqual(c.evidence.map(e=>e.quote),pair);
      assert.equal(c.causal_status,"not_causal");
    }
  }
});

test("annual rates require two independent records for the same site and years",async()=>{
  const totals = "Dal bibliotek registrerte 100 besøk i 2024 og 120 i 2025.";
  const days = "Dal bibliotek hadde 10 åpningsdager i 2024 og 15 i 2025.";
  const a = "Dal bibliotek registrerte 100 besøk på 10 åpningsdager i 2024.";
  const b = "Dal bibliotek registrerte 120 besøk på 15 åpningsdager i 2025.";
  for (const [one,two] of [
    [totals,days.replace("Dal","Fjell")],[totals,days.replace("2025","2026")],
    [totals,days.replace("2024","2023")],[totals,days.replace("10 ","0 ")],
    [totals,days.replace("15 ","366 ")],[totals,days.replace("10 ","367 ")],
    [totals,days.replace("15 ","12 ")],[totals,days.replace("15 ","11 ")],
    [totals,days+" Rettelse: Det var 18 åpningsdager."],
    [totals+" "+days,days],
    [a,b.replace("besøk","utlån")],[a,b.replace("Dal","Fjell")],
    [a,b.replace("2025","2024")],[a,b.replace("120","omtrent 120")],
    ["Ifølge "+a,"Ifølge "+b],[a,b+" Snittet falt."],
    [a.replace("100 ","1 ").replace("10 åpnings","300 åpnings"),
     b.replace("120 ","1 ").replace("15 åpnings","301 åpnings")],
    [a.replace("100 ","1000 ").replace("10 åpnings","300 åpnings"),
     b.replace("120 ","1003 ").replace("15 åpnings","301 åpnings")]
  ]) for (const pair of [[one,two],[two,one]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,1,JSON.stringify(pair));
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

test("annual rate threshold uses exact counts before rounding across leap years",async()=>{
  const result = await evaluate("Dal museum registrerte 500 besøk i 2023 og 501 besøk i 2024.",
    "Dal museum hadde 365 åpningsdager i 2023 og 366 åpningsdager i 2024.");
  // Both averages round to 1.37, so no visible contrast is warranted.
  assert.equal(result.cost_control.model_call_count,1);
  const visible = await evaluate("Dal museum registrerte 1000 besøk i 2023 og 1001 besøk i 2024.",
    "Dal museum hadde 365 åpningsdager i 2023 og 366 åpningsdager i 2024.");
  assert.match(visible.synthesis.candidates[0].why_it_matters,/minst 1003 besøk/u);
});

test("duplicate annual evidence fails before inference",async()=>{
  for (const text of ["Dal bibliotek registrerte 100 besøk i 2024 og 120 i 2025.",
    "Dal bibliotek hadde 10 åpningsdager i 2024 og 15 i 2025.",
    "Dal bibliotek registrerte 100 besøk på 10 åpningsdager i 2024."]) {
    const result = await evaluate(text,text,[],400);
    assert.equal(result.error,"duplicate_insight_synthesis_sources");
  }
});

test("derive a scoped exception to a universal goal or assessment without deciding disputed facts",async()=>{
  for (const [noun,verb] of [["søknader","behandlet"],["henvendelser","besvart"],["oppdrag","fullført"]]) {
    const scope = noun+" ved Dal kontor i april";
    const goal = "Målet var at alle "+scope+" skulle bli "+verb+" innen fristen.";
    const view = "Faggruppen mener at alle "+scope+" ble "+verb+" innen fristen.";
    const exception = "Enkelte "+scope+" ble "+verb+" etter fristen.";
    const dissent = "Ledelsen mener at "+exception.replace("Enkelte","enkelte");
    for (const [first,second,expected] of [
      [goal,exception,"målet"],[view,exception,"Faggruppen"],[view,dissent,"Ledelsen"],[goal,dissent,"Ledelsen"]
    ]) for (const pair of [[first,second],[second,first]]) {
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,0,JSON.stringify(pair));
      const [c] = result.synthesis.candidates;
      assert.equal(c.type,"tension");
      assert.equal(c.causal_status,"not_causal");
      assert.ok(c.insight.includes(scope) && c.insight.includes(expected),c.insight);
      assert.deepEqual(c.evidence.map(e=>e.quote),pair);
      if (second===dissent) assert.match(c.uncertainty,/ikke avgjøre/u);
      if (first===view) assert.match(c.insight,/Faggruppen/u);
    }
  }
});

test("do not infer a deadline conflict from uncertain, revised or nonmatching evidence",async()=>{
  const goal = "Målet var at alle søknader ved Dal kontor i april skulle bli behandlet innen fristen.";
  const late = "Enkelte søknader ved Dal kontor i april ble behandlet etter fristen.";
  const view = "Styret mener at alle søknader ved Dal kontor i april ble behandlet innen fristen.";
  const dissent = "Styret mener at enkelte søknader ved Dal kontor i april ble behandlet etter fristen.";
  for (const [one,two] of [
    [goal,late.replace("Dal","Fjell")],[goal,late.replace("kontor","filial")],
    [goal,late.replace("april","mai")],[goal,late.replace("april","april 2025")],
    [goal,late.replace("søknader","oppdrag").replace("behandlet","fullført")],
    [goal,late.replace("behandlet","besvart")],[goal,late.replace("etter","innen")],
    [goal,late.replace("ble","ble kanskje")],[goal,late.replace("ble","ble ikke")],
    [goal,late.replace("ble","skulle bli")],[goal,late.replace("Enkelte","Ingen")],
    [goal,late+" Rettelse: Alle ble behandlet innen fristen."],
    [goal.replace("alle","de fleste"),late],[goal.replace("alle","enkelte"),late],
    [goal.replace("Målet","Håpet"),late],[goal+" "+late,late],[view,dissent],
    [view,goal],[goal,dissent.replace("mener","antar")],
    [view.replace("april","april 2024"),late.replace("april","april 2025")]
  ]) for (const pair of [[one,two],[two,one]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,1,JSON.stringify(pair));
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

test("keep a reported exception distinct from an attributed exception",async()=>{
  const goal = "Målet var at alle henvendelser ved Nord Sør bibliotek i mars 2025 skulle bli besvart innen fristen.";
  const fact = "Noen henvendelser ved Nord Sør bibliotek i mars 2025 ble besvart etter fristen.";
  const assessment = "Revisoren mener at noen henvendelser ved Nord Sør bibliotek i mars 2025 ble besvart etter fristen.";
  for (const other of [fact,assessment]) for (const pair of [[goal,other],[other,goal]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,0);
    const [c] = result.synthesis.candidates;
    assert.equal(c.insight.includes("Hvis vurderingen stemmer"),other===assessment);
    assert.equal(c.insight.includes("Dermed ble ikke målet nådd fullt ut"),other===fact);
    assert.equal(c.insight.includes("Revisoren"),other===assessment);
    assert.deepEqual(result.evidence_sources,[["note","article"]]);
  }
});

const resourcePairs = [
  ["Alle arbeidstimene var satt av til veiledning","Noen av arbeidstimene ble brukt til arkivering","fordelingen"],
  ["Alle møterommene var opptatt hele måneden","En gruppe trengte et ledig møterom","ledig"],
  ["Planen prioriterte veiledning foran arkivering","I praksis ble arkivering prioritert foran veiledning","rekkefølgen"],
  ["Styret mener at forsinkelsen skyldes lav bemanning","Ledelsen mener at forsinkelsen ikke skyldes lav bemanning","uenige"],
  ["Styret mener at forsinkelsen utelukkende skyldes lav bemanning","Ledelsen mener at forsinkelsen utelukkende skyldes tekniske feil","uenige"]
];

function scopedResource(text,scope="Dal kontor i april") {
  return "Ved "+scope+": "+text+".";
}

test("resource conflicts retain scope, source roles and limits",async()=>{
  for (const [a,b,word] of resourcePairs) for (const scope of ["Dal kontor i april","Nord filial i juni 2025"]) {
    for (const pair of [[a,b],[b,a]].map(row=>row.map(t=>scopedResource(t,scope)))) {
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,0,JSON.stringify(pair));
      const [c] = result.synthesis.candidates;
      assert.equal(c.type,"tension");
      assert.equal(c.causal_status,"not_causal");
      assert.ok(c.insight.toLowerCase().includes(word) && c.insight.includes(scope),c.insight);
      assert.deepEqual(c.evidence.map(e=>e.quote),pair);
      if (word==="uenige") {
        assert.match(c.insight,/Styret/u);
        assert.match(c.insight,/Ledelsen/u);
        assert.match(c.uncertainty,/ikke avgjøre/u);
      }
    }
  }
});

test("abstain on mismatched scope, revisions, compatible causes and unrelated priorities",async()=>{
  const cases = [];
  for (const [a,b] of resourcePairs) {
    const first = scopedResource(a), second = scopedResource(b);
    for (const other of [second.replace("Dal","Vest"),second.replace("april","mai"),
      second.replace("april","april 2025"),second+" Rettelse: Opplysningen er trukket tilbake.",
      second.replace(": ",": Trolig "),first+" "+second]) cases.push([first,other]);
  }
  const [[hours,used],[rooms,need],[plan,actual],[cause,denial],[only,alternative]] = resourcePairs;
  for (const [a,b] of [
    [hours,used.replace("arkivering","veiledning")],[hours.replace("Alle","Flere"),used],
    [rooms.replace("hele måneden","på mandag"),need],[rooms.replace("Alle","Noen"),need],
    [plan,actual.replace("arkivering","opplæring")],[plan,actual.replace("veiledning","vedlikehold")],
    [plan,"I praksis ble veiledning prioritert foran arkivering"],
    [cause,denial.replace("lav bemanning","tekniske feil")],
    [cause,denial.replace("ikke skyldes lav bemanning","skyldes tekniske feil")],
    [cause,denial.replace("Ledelsen","Styret")],[cause,denial.replace("forsinkelsen","avlysningen")],
    [cause,denial.replace("ikke ","kanskje ")],[only,alternative.replace("tekniske feil","lav bemanning")],
    [only,alternative.replace("tekniske feil","sykefravær")],
    [only.replace("lav bemanning","strømbrudd"),alternative],
    [cause,denial.replace("mener","antar")],[cause,denial.replace("ikke skyldes","ikke bare skyldes")]
  ]) cases.push([scopedResource(a),scopedResource(b)]);
  for (const [a,b] of cases) for (const pair of [[a,b],[b,a]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,1,JSON.stringify(pair));
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

test("an explicit denial is scoped to the same event and cause regardless of source order",async()=>{
  for (const event of ["forsinkelsen","avlysningen"]) for (const cause of ["lav bemanning","tekniske feil","strømbrudd","sykefravær"]) {
    const a = scopedResource("Faggruppen mener at "+event+" skyldes "+cause);
    const b = scopedResource("Revisoren mener at "+event+" ikke skyldes "+cause);
    let previous;
    for (const pair of [[a,b],[b,a]]) {
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,0);
      const [c] = result.synthesis.candidates;
      assert.ok(c.insight.includes("ikke skyldes "+cause));
      assert.ok(c.insight.includes("uenige om årsaken til "+event));
      if (previous) assert.equal(c.insight,previous);
      previous = c.insight;
      assert.deepEqual(c.evidence.map(e=>e.quote),pair);
    }
  }
});

test("priority direction survives changes of syntax, terminology and domain",async()=>{
  for (const [site,x,alias,y] of [
    ["Dal bibliotek","arkivering","arkivarbeid","veiledning"],
    ["Nord skole","opplæring","opplæring","planlegging"],
    ["Vest verksted","vedlikehold","vedlikeholdsarbeid","reparasjoner"],
    ["Fjord kommune","snørydding","snøryddingsarbeid","renhold"]
  ]) for (const plan of [
    "Planen prioriterte "+x+" foran "+y,
    "I planen hadde "+x+" høyere prioritet enn "+y,
    "Ifølge planen hadde "+y+" lavere prioritet enn "+x
  ]) for (const actual of [
    "I praksis ble "+y+" prioritert foran "+alias,
    "I praksis hadde "+alias+" lavere prioritet enn "+y,
    "I praksis fikk "+y+" høyere prioritet enn "+alias
  ]) {
    const a = scopedResource(plan,site+" i mai 2025");
    const b = "I mai 2025 ved "+site+": "+actual+".";
    for (const pair of [[a,b],[b,a]]) {
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,0,JSON.stringify(pair));
      const [c] = result.synthesis.candidates;
      assert.match(c.insight,/motsatt av planen/u);
      assert.ok(c.abstraction.includes(x) && c.abstraction.includes(y));
      assert.deepEqual(c.evidence.map(e=>e.quote),pair);
    }
  }
});

test("preserve the speaker and polarity across causal paraphrases",async()=>{
  for (const cause of ["strømbrudd","tekniske feil","sykefravær"]) for (const first of [
    "Styret mener at forsinkelsen skyldes "+cause,
    "Ifølge styret skyldes forsinkelsen "+cause,
    "Styret peker på "+cause+" som årsak til forsinkelsen"
  ]) for (const second of [
    "Ledelsen avviser "+cause+" som årsak til forsinkelsen",
    "Ifølge ledelsen skyldes forsinkelsen ikke "+cause
  ]) for (const pair of [[first,second],[second,first]]) {
    const quotes = pair.map(t=>scopedResource(t));
    const result = await evaluate(...quotes);
    assert.equal(result.cost_control.model_call_count,0,JSON.stringify(pair));
    const [c] = result.synthesis.candidates;
    assert.match(c.insight,/Styret og Ledelsen er uenige/u);
    assert.ok(c.insight.includes(first) && c.insight.includes(second));
    assert.deepEqual(c.evidence.map(e=>e.quote),quotes);
  }
});

test("equivalent orders, qualifiers and changed scope cannot manufacture disagreement",async()=>{
  const plan = "Ifølge planen hadde veiledning lavere prioritet enn arkivering";
  const cause = "Ifølge styret skyldes forsinkelsen tekniske feil";
  const actual = "I praksis fikk veiledning høyere prioritet enn arkivarbeid";
  const denial = "Ledelsen avviser tekniske feil som årsak til forsinkelsen";
  const cases = [
    [plan,actual.replace("høyere","lavere")],
    [plan,"I praksis ble arkivarbeid prioritert foran veiledning"],
    [plan,actual.replace("høyere","ikke høyere")],
    [plan,actual.replace("fikk","fikk trolig")],
    [plan,actual.replace("arkivarbeid","opplæring")],
    [plan,actual.replace("I praksis","I planen")],
    [plan,actual.replace("høyere","samme")],
    ["Planen prioriterte arkivarbeid foran arkivering","I praksis ble arkivering prioritert foran arkivarbeid"],
    ["Alle arbeidstimene var satt av til vedlikeholdsarbeid","Noen av arbeidstimene ble brukt til vedlikehold"],
    [cause,denial.replace("Ledelsen","Styret")],
    [cause,denial.replace("avviser","peker på")],
    [cause,denial.replace("avviser","avviser ikke")],
    [cause,denial.replace("tekniske feil","lav bemanning")],
    [cause,denial.replace("forsinkelsen","avlysningen")],
    [cause.replace("skyldes","skyldes kanskje"),denial],
    [cause,"Ifølge ledelsen skyldes forsinkelsen ikke bare tekniske feil"],
    [cause,denial+". Rettelse: Vurderingen ble trukket tilbake"]
  ].map(row=>row.map(t=>scopedResource(t)));
  for (const [a,b] of [[plan,actual],[cause,denial]]) {
    for (const prefix of ["I mai ved Dal kontor","I april 2025 ved Dal kontor","I april ved Dal skole","I april ved Vest kontor"]) {
      cases.push([scopedResource(a),prefix+": "+b+"."]);
    }
  }
  for (const [a,b] of cases) for (const pair of [[a,b],[b,a]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,1,JSON.stringify(pair));
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

import {wordRelations} from "../server/ahaInsightWordRelations.js";

test("direct editorial contrasts and near synonyms qualify word choice only",async()=>{
  for (const {words:[a,b],relation,nuance} of wordRelations) {
    const first = "I essayet brukes «"+a+"» om hovedmotivet.";
    const second = "I kronikken brukes «"+b+"» om hovedmotivet.";
    for (const pair of [[first,second],[second,first]]) {
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,0,JSON.stringify(pair));
      const [c] = result.synthesis.candidates;
      assert.equal(c.type,"pattern");
      assert.equal(c.causal_status,"not_causal");
      assert.ok(c.insight.includes(relation));
      assert.ok(c.abstraction.includes(nuance));
      assert.deepEqual(c.evidence.map(e=>e.quote),pair);
    }
  }
});

test("topic variants preserve quotes and cannot erase negation or infer shared meaning transitively",async()=>{
  const essay = "I essayet bruker forfatteren «utopi» om NAV-reformen.";
  const report = "I rapporten brukes «dystopi» om navreformen.";
  const examples = [
    [essay,report,"NAV-reformen"],
    [essay,report.replace("navreformen","nav reformen"),"NAV-reformen"],
    [essay.replace("NAV-reformen","arbeidsrettet oppfølging"),report.replace("navreformen","oppfølging mot arbeid"),"Arbeidsrettet oppfølging"],
    [essay.replace("NAV-reformen","byråkrati og standardisering"),report.replace("navreformen","standardisering og byråkrati"),"Standardisering og byråkrati"],
    [essay,report.replace("navreformen","NAV-kontor")],
    [essay.replace("NAV-reformen","måloppnåelse"),report.replace("navreformen","manglende måloppnåelse")],
    [essay,report.replace("dystopi","assimilasjon")],
    [essay.replace("utopi","envis"),report.replace("dystopi","egensindig")],
    [essay,report.replace("brukes","brukes ikke")],[essay,report.replace("rapporten","essayet")],
    [essay,report+" Rettelse: Ordet er fjernet."],[essay,report.replace("dystopi","utopi")],
    [essay.replace("NAV-reformen","ukjent"),report.replace("navreformen","ukjent")]
  ];
  for (const [one,two,label] of examples) for (const pair of [[one,two],[two,one]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,label ? 0 : 1,JSON.stringify(pair));
    if (!label) { assert.deepEqual(result.synthesis.candidates,[]); continue; }
    const [c] = result.synthesis.candidates;
    assert.ok(c.insight.includes(label));
    assert.match(c.insight,/kontrast/u);
    assert.match(c.uncertainty,/ikke om tekstene/u);
    assert.deepEqual(c.evidence.map(e=>e.quote),pair);
  }
});

const atlasCases = [
  ["suppen","varm","kald","lunken"],
  ["reisen","lang","kort","middels lang"],
  ["sekken","lett","tung","middels tung"],
  ["leveringen","rask","langsom","middels rask"]
];
const combinedPairs = [["frihet","ansvar"],["frihet","likhet"],["kontroll","omsorg"],
  ["stat","marked"],["individ","miljø"],["biologi","kontekst"]];

test("atlas keeps middle positions, combinations and unknown status distinct",async()=>{
  const cases = [];
  for (const [subject,a,b,middle] of atlasCases) for (const [x,y] of [[a,b],[b,a]]) {
    cases.push(["Rapporten beskriver "+subject+" som enten "+x+" eller "+y+".",
      "Notatet beskriver "+subject+" som "+middle+".","mellomposisjon"]);
  }
  for (const [a,b] of combinedPairs) for (const [x,y] of [[a,b],[b,a]]) for (const scope of ["skolemodellen","reformen"]) {
    cases.push(["I rapporten om "+scope+" står valget mellom "+x+" og "+y+".",
      "I analysen av "+scope+" kombineres "+y+" og "+x+".","kombinasjon"]);
  }
  cases.push(["Registeret skiller mellom medlem og ikke-medlem i foreningen.",
    "I foreningen er medlemsstatusen til søkeren ukjent.","kunnskap"]);
  for (const [a,b,kind] of cases) {
    let prior;
    for (const pair of [[a,b],[b,a]]) {
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,0,JSON.stringify(pair));
      const [c] = result.synthesis.candidates;
      assert.equal(c.causal_status,"not_causal");
      assert.ok(c.insight.toLowerCase().includes(kind),c.insight);
      assert.ok(c.abstraction.includes("Dikotomiatlaset"));
      if (prior) assert.equal(c.insight,prior);
      prior=c.insight;
      assert.deepEqual(c.evidence.map(e=>e.quote),pair);
    }
  }
});

test("atlas abstains on incompatible scales, partial overlap, corrections and unknown alternatives",async()=>{
  const cases = [];
  for (const [subject,a,b,mid] of atlasCases) {
    const first = "Rapporten beskriver "+subject+" som enten "+a+" eller "+b+".";
    const second = "Notatet beskriver "+subject+" som "+mid+".";
    for (const other of [second.replace(mid,a),second.replace(mid,"ikke "+a),
      second.replace(mid,"kanskje "+mid),second.replace(subject,subject==="suppen"?"reisen":"suppen"),
      second+" Rettelse: Beskrivelsen er trukket tilbake."]) cases.push([first,other]);
    cases.push([first.replace(a+" eller",b+" eller"),second]);
  }
  for (const [a,b] of combinedPairs) {
    const first = "I rapporten om reformen står valget mellom "+a+" og "+b+".";
    const second = "I analysen av reformen kombineres "+a+" og "+b+".";
    for (const other of [second.replace("reformen","forslaget"),second.replace("kombineres","kombineres ikke"),
      second.replace(" og "+b," og "+a),second.replace(" og "+b," og tillit"),
      second.replace("kombineres","nevnes"),second+" Rettelse: Analysen er utdatert."]) cases.push([first,other]);
  }
  const register = "Registeret skiller mellom medlem og ikke-medlem i klubben.";
  const status = "I klubben er medlemsstatusen til søkeren ukjent.";
  cases.push([register,status.replace("klubben","foreningen")],[register,status.replace("ukjent","avklart")],
    [register,status.replace("ukjent","ikke ukjent")],[register+" "+status,status],
    ["I rapporten om reformen står valget mellom pris og kvalitet.","I analysen av reformen kombineres pris og kvalitet."]);
  for (const [a,b] of cases) for (const pair of [[a,b],[b,a]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,1,JSON.stringify(pair));
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

import {analyticPairs} from "../server/ahaInsightAtlas.js";
test("analytical distinctions expose a missing link without rejecting the conclusion",async()=>{
  assert.equal(analyticPairs.length,1246);
  for (const {poles:[x,y]} of analyticPairs) for (const [a,b] of [[x,y],[y,x]]) {
    const report = "I rapporten om reformen er bare «"+a+"» undersøkt.";
    const analysis = "Analysen bruker rapporten om reformen som eneste belegg for «"+b+"».";
    const pair = a===x ? [report,analysis] : [analysis,report];
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,0,JSON.stringify(pair));
    const [c] = result.synthesis.candidates;
    assert.ok(c.why_it_matters.includes("«"+a+"»") && c.why_it_matters.includes("«"+b+"»"));
    assert.match(c.why_it_matters,/forutsetning/u);
    assert.equal(c.causal_status,"not_causal");
    assert.deepEqual(c.evidence.map(e=>e.quote),pair);
  }
});

test("alternative changes are competing hypotheses, not established causes",async()=>{
  const changes = ["utvidet åpningstid","gratis inngang","ny skilting","utvidet busstilbud"];
  for (const a of changes) for (const b of changes) for (const site of ["Dal museum","Vest bibliotek"]) {
    const first = "Ved "+site+" i april steg besøkstallet etter innføringen av "+a+".";
    const second = "Ved "+site+" i april ble "+b+" innført samtidig med "+a+".";
    for (const pair of [[first,second],[second,first]]) {
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,a===b ? 1 : 0,JSON.stringify(pair));
      if (a===b) continue;
      const [c] = result.synthesis.candidates;
      assert.equal(c.causal_status,"not_causal");
      assert.ok(c.insight.includes(a) && c.insight.includes(b));
      assert.match(c.uncertainty,/ingen av dem/u);
      assert.deepEqual(c.evidence.map(e=>e.quote),pair);
    }
  }
});

test("do not supply unquoted premises, mismatched interventions or unrelated distinctions",async()=>{
  const report = "I rapporten om reformen er bare «Korrelasjon» undersøkt.";
  const analysis = "Analysen bruker rapporten om reformen som eneste belegg for «Kausalitet».";
  const first = "Ved Dal museum i april steg besøkstallet etter innføringen av gratis inngang.";
  const second = "Ved Dal museum i april ble ny skilting innført samtidig med gratis inngang.";
  for (const [a,b] of [
    [report,analysis.replace("eneste","ett av flere")],[report.replace("bare ",""),analysis],
    [report,analysis.replace("reformen","prosjektet")],[report,analysis.replace("Kausalitet","Korrelasjon")],
    [report,analysis.replace("Kausalitet","Virkning")],[report,analysis.replace("bruker","bruker ikke")],
    [report+" Rettelse: Begge ble undersøkt.",analysis],[report,analysis+" Flere kilder er brukt."],
    [first,second.replace("april","mai")],[first,second.replace("Dal","Vest")],
    [first,second.replace("gratis inngang","utvidet åpningstid")],[first,second.replace("samtidig med","etter")],
    [first,second.replace("innført","ikke innført")],[first,second.replace("ble","ble trolig")],
    [first,second+" Rettelse: Tiltaket ble utsatt."],[first+" "+second,second]
  ]) for (const pair of [[a,b],[b,a]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,1,JSON.stringify(pair));
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

test("plain prose distinguishes activity volume from distinct users",async()=>{
  for (const [site,activity,people] of [["Dal bibliotek","utlån","lånere"],["Øvre Dal museum","besøk","besøkende"],["Vest butikk","kjøp","kunder"]]) {
    for (const observation of [
      `I april registrerte ${site} flere ${activity} enn i mars. Samme person kunne telles flere ganger.`,
      `${site} registrerte flere ${activity} i april enn i mars. Hver person kunne bli telt flere ganger.`
    ]) for (const actor of ["Ledelsen","Styret"]) for (const conclusion of [
      `${actor} ved ${site} tolker veksten i ${activity} fra mars til april som et tegn på flere ${people}.`,
      `${actor} ved ${site} mener at flere ${activity} i april enn i mars viser at det var flere ${people}.`
    ]) for (const pair of [[observation,conclusion],[conclusion,observation]]) {
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,0,JSON.stringify(pair));
      const [c] = result.synthesis.candidates;
      assert.ok(c.insight.includes(actor) && c.insight.includes(activity) && c.insight.includes(people));
      assert.match(c.why_it_matters,/ulike personer/u);
      assert.deepEqual(c.evidence.map(e=>e.quote),pair);
    }
  }
});

test("plain prose identifies the population assumption behind a restricted survey",async()=>{
  for (const [school,topic] of [["Dal skole","skolematen"],["Øvre Vest skole","skoleveien"],["Fjord skole","leksehjelpen"]]) {
    for (const sample of [
      `I mai spurte ${school} bare elever på siste trinn om ${topic}.`,
      `${school} undersøkte synet på ${topic} i mai. Bare elever på siste trinn svarte.`,
      `I mai undersøkte ${school} synet på ${topic}. Svarene kom utelukkende fra elever på siste trinn.`
    ]) for (const speaker of ["Rektor","Elevrådet"]) {
      const view = `${speaker} ved ${school} mener at undersøkelsen i mai viser hva alle elevene mener om ${topic}.`;
      for (const pair of [[sample,view],[view,sample]]) {
        const result = await evaluate(...pair);
        assert.equal(result.cost_control.model_call_count,0,JSON.stringify(pair));
        const [c] = result.synthesis.candidates;
        assert.ok(c.insight.includes(speaker) && c.insight.includes(topic));
        assert.match(c.why_it_matters,/andre trinn/u);
        assert.deepEqual(c.evidence.map(e=>e.quote),pair);
      }
    }
  }
});

test("prose joins reject mismatched scopes and preserve uncertainty and corrections",async()=>{
  const a = "I april registrerte Dal bibliotek flere utlån enn i mars. Samme person kunne telles flere ganger.";
  const b = "Ledelsen ved Dal bibliotek tolker veksten i utlån fra mars til april som et tegn på flere lånere.";
  const s = "I mai spurte Dal skole bare elever på siste trinn om skolematen.";
  const v = "Rektor ved Dal skole mener at undersøkelsen i mai viser hva alle elevene mener om skolematen.";
  const cases = [
    [a,b.replace("utlån","kjøp")],[a,b.replace("lånere","kunder")],
    [a,b.replace("mars til april","april til mars")],[a,b.replace("mars","mars 2025")],
    [a,b.replace("april","juni")],[a,b.replace("Dal","Vest")],
    [a.replace("flere utlån","færre utlån"),b],
    [a.replace("kunne","kunne ikke"),b],[a.split(". ")[0]+".",b],
    [a,b.replace("tolker","tolker ikke")],[a,b.replace("tolker","tolker kanskje")],
    [a.replace("mars","april"),b.replace("mars","april")],
    [a.replace("Dal","Ikke Dal"),b.replace("Dal","Ikke Dal")],
    [s,v.replace("mai","juni")],[s,v.replace("skolematen","skolemiljøet")],
    [s,v.replace("Dal","Vest")],[s,v.replace("alle elevene","avgangselevene")],
    [s,v.replace("mener","tror kanskje")],[s.replace("bare ",""),v],
    [s.replace("bare","også"),v],[s.replace("bare","ikke bare"),v]
  ];
  for (const [x,y] of [[a,b],[s,v]]) {
    cases.push([x+" Rettelse: Utvalget var bredere.",y],[x,y+" Vurderingen er trukket tilbake."],[x+" "+y,y]);
  }
  for (const [x,y] of cases) for (const pair of [[x,y],[y,x]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,1,JSON.stringify(pair));
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

test("invitation and response are different limits even with irregular source spacing",async()=>{
  for (const group of ["elever i elevrådet","elever på første trinn"]) {
    for (const [text,verb] of [
      ["I mars 2025 spurte Ås skole kun "+group+" om skolemiljøet.","ble spurt"],
      ["Ås skole undersøkte synet på skolemiljøet i mars 2025.\nBare "+group+" svarte.","svarte"]
    ]) {
      const view = "Ledelsen ved Ås skole mener at undersøkelsen i mars 2025 viser hva alle elevene mener om skolemiljøet.";
      for (const pair of [[text,view],[view,text]]) {
        const result = await evaluate(...pair);
        assert.equal(result.cost_control.model_call_count,0);
        const [c] = result.synthesis.candidates;
        assert.ok(c.insight.includes(group+" "+verb),c.insight);
        assert.equal(c.why_it_matters.includes("utenfor elevrådet"),group.endsWith("elevrådet"));
        assert.deepEqual(c.evidence.map(e=>e.quote),pair);
      }
    }
  }
});

const surveyParts = ["Dal skole gjennomførte en undersøkelse i mai.","Temaet var skolematen.","Bare elever på siste trinn svarte."];
const countParts = ["Dal bibliotek sammenlignet april med mars.","Det var flere utlån i april enn i mars.","Samme person kunne telles flere ganger."];
const surveyView = "Rektor ved Dal skole kommenterte undersøkelsen i mai. Ifølge rektor viser den hva alle elevene mener om skolematen.";
const countView = "Styret ved Dal bibliotek kommenterte veksten i utlån fra mars til april. Styret tolker den som et tegn på flere lånere.";

test("bind separated observations and limitations to the correct paragraph and speaker",async()=>{
  for (const [parts,view,detail,expected] of [
    [surveyParts,surveyView,"Skjemaet ble sendt ut digitalt.","Bare elever på siste trinn svarte."],
    [countParts,countView,"Tallene ble presentert i en tabell.","Samme person kunne telles flere ganger."]
  ]) for (const order of [[0,1,2],[0,2,1]]) for (const gap of [" ","\n","\n\n"]) {
    const [head,a,b] = order.map(i=>parts[i]);
    const observation = [head,a,detail,"Rapporten ble publisert på nett.",b].join(gap);
    for (const comment of [view,view.replace(". ",". Møtet ble holdt digitalt. ")]) {
      for (const pair of [[observation,comment],[comment,observation]]) {
        const result = await evaluate(...pair);
        assert.equal(result.cost_control.model_call_count,0,JSON.stringify(pair));
        const [c] = result.synthesis.candidates;
        assert.ok(c.insight.includes(expected));
        assert.deepEqual(c.evidence.map(e=>e.quote),pair);
        assert.deepEqual(result.evidence_sources,[["note","article"]]);
      }
    }
  }
});

test("preserve qualifiers in longer familiar statements without inventing a new context",async()=>{
  for (const [lead,end,view] of [
    ["Dal skole undersøkte synet på skolematen i mai.",surveyParts[2],surveyView],
    ["I april registrerte Dal bibliotek flere utlån enn i mars.",countParts[2],countView]
  ]) for (const detail of ["Rapporten ble publisert på nett.","Resultatene ble lagt fram på møtet."]) {
    const text = [lead,detail,end].join("\n\n");
    for (const pair of [[text,view],[view,text]]) {
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,0);
      assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),pair);
    }
  }
});

test("a paragraph with an unresolved change of scope or a correction cannot support a join",async()=>{
  const cases = [];
  for (const [parts,view] of [[surveyParts,surveyView],[countParts,countView]]) {
    const source = parts.join(" ");
    for (const line of ["Rettelse: Tallene var feil.","Dette gjelder ikke lenger.",
      "Undersøkelsen ble trukket tilbake.","Vest skole gjennomførte en undersøkelse i mai.",
      "Tallene gjelder i stedet juni.","En annen rapport kom senere.",parts[0],parts[1],parts[2]]) {
      cases.push([[parts[0],line,...parts.slice(1)].join(" "),view],[source+" "+line,view],[source,view+" "+line]);
    }
    cases.push([parts.slice(0,2).join(" "),view],[parts.slice(1).join(" "),view],
      [source,view.replace("Dal","Vest")],[source,view.replace(". ",". Rapporten ble publisert på nett. ")],
      [source,view.replace(". ",". Dette ble senere korrigert. ")],
      [source+" Rapporten ble publisert på nett.".repeat(15),view]);
  }
  const sample = surveyParts.join(" "), counts = countParts.join(" ");
  cases.push([sample,surveyView.replace("Ifølge rektor","Ifølge elevrådet")],
    [sample,surveyView.replace("skolematen","skoleveien")],
    [sample,surveyView.replace("mai","juni")],[sample.replace("Bare","Også"),surveyView],
    [counts,countView.replace("Styret tolker","Ledelsen tolker")],
    [counts,countView.replace("utlån","besøk")],[counts.replace("april med mars","mars med april"),countView],
    [counts.replace("kunne","kunne ikke"),countView]);
  for (const [source,view] of cases) for (const pair of [[source,view],[view,source]]) {
    const result = await evaluate(...pair);
    assert.equal(result.cost_control.model_call_count,1,JSON.stringify(pair));
    assert.deepEqual(result.synthesis.candidates,[]);
  }
});

const reportContext = [
  "Rapporten ble publisert på nett.","Tallene ble presentert i en tabell.",
  "Rapporten ble sendt ut digitalt.","Resultatene ble lagt fram på møtet.",
  "Tabellen står på side 12 i rapporten.","Vedlegget inneholder en oversikt over kapitlene.",
  "Rapporten finnes på bokmål og nynorsk.","Dokumentet kan lastes ned som PDF.",
  "Møtet ble holdt digitalt.","Møtet var åpent for publikum.",
  "Referatet ble publisert på kommunens nettsider.","Neste møte er planlagt til høsten.",
  "Sakslisten ble sendt ut før møtet.","Presentasjonen ble gjort tilgjengelig i etterkant."
];

test("long sources cite original spans across distant paragraphs within the evidence budget",async()=>{
  for (const [parts,view] of [[surveyParts,surveyView],[countParts,countView]]) {
    for (const gap of [" ","\n\n","\r\n\r\n"]) for (const cut of [1,2]) {
      const context = reportContext.join(gap);
      const left = parts.slice(0,cut).join(gap), right = parts.slice(cut).join(gap);
      const observation = [left,context,right].join(gap);
      const opinion = [context,view].join(gap);
      assert.ok(context.length>420);
      for (const reverse of [false,true]) {
        const pair = reverse ? [opinion,observation] : [observation,opinion];
        const result = await evaluate(...pair);
        assert.equal(result.cost_control.model_call_count,0,JSON.stringify({cut,gap,reverse}));
        const [c] = result.synthesis.candidates;
        assert.deepEqual(c.evidence.map(e=>e.quote),reverse ? [view,left,right] : [left,right,view]);
        assert.deepEqual(result.evidence_sources,[reverse ? ["note","article","article"] : ["note","note","article"]]);
      }
    }
  }
});

test("long source selection rejects distant qualifications, duplicated leads and excessive spans",async()=>{
  const context = reportContext.join(" ");
  for (const [parts,view] of [[surveyParts,surveyView],[countParts,countView]]) {
    const whole = parts.join(" ");
    const cases = [];
    for (const warning of ["Rettelse: Opplysningene er feil.","Tallene ble senere trukket tilbake.",
      "Dette var bare et eksempel.","Resultatene gjelder en annen periode.",
      "Opplysningene er ikke bekreftet.","Rapporten ble ikke publisert på nett.",parts[0]]) {
      cases.push([[warning,context,whole].join(" "),view],
        [[whole,context,warning].join(" "),view],
        [[parts[0],context,warning,...parts.slice(1)].join(" "),view],
        [whole,[view,context,warning].join(" ")]);
    }
    const secondGap = Array.from({length:14},(_,i)=>"Tabellen står på side "+(100+i)+" i rapporten.").join(" ");
    cases.push([parts.join(" "+context+" "),view],
      [[parts[0],context,parts[1],secondGap,parts[2]].join(" "),view],
      [[context,whole].join(" "),view.replace(". ",". Rapporten ble publisert på nett. ")],
      [[context,whole].join(" "),view.replace(". ",". En annen sak ble diskutert. ")],
      [[context,whole].join(" "),view+" "+whole],
      [[context,whole].join(" "),view.replace("Dal","Vest")]);
    for (const [one,two] of cases) for (const pair of [[one,two],[two,one]]) {
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,1,JSON.stringify(pair));
      assert.deepEqual(result.synthesis.candidates,[]);
    }
  }
});

test("long sources use one exact contiguous passage per source whenever possible",async()=>{
  for (const [parts,view] of [[surveyParts,surveyView],[countParts,countView]]) {
    const passage = [parts[0],parts[1],"Rapporten ble sendt ut digitalt.",parts[2]].join("\n\n");
    const context = reportContext.filter(line=>!line.includes("sendt ut digitalt")).join(" ");
    for (const source of [context+" "+passage,passage+" "+context,
      context.slice(0,context.indexOf("Tabellen"))+passage+" "+context.slice(context.indexOf("Tabellen"))]) {
      for (const reverse of [false,true]) {
        const result = await evaluate(...(reverse ? [view,source] : [source,view]));
        assert.equal(result.cost_control.model_call_count,0);
        assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),reverse ? [view,passage] : [passage,view]);
      }
    }
  }
});

test("retrieve across thousands of characters while retaining distant corrections",async()=>{
  const gap = Array.from({length:160},(_,i)=>"Tabellen står på side "+(i+1)+" i rapporten.").join(" ");
  for (const [parts,view] of [[surveyParts,surveyView],[countParts,countView]]) {
    const lead = parts.slice(0,2).join(" ");
    const source = [lead,gap,parts[2]].join("\n\n");
    assert.ok(source.length>5000);
    for (const reverse of [false,true]) {
      const pair = reverse ? [view,source] : [source,view];
      const result = await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,0);
      assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),
        reverse ? [view,lead,parts[2]] : [lead,parts[2],view]);
      const corrected = source+" Rettelse: Det opprinnelige grunnlaget var feil.";
      const blocked = await evaluate(...(reverse ? [view,corrected] : [corrected,view]));
      assert.equal(blocked.cost_control.model_call_count,1);
      assert.deepEqual(blocked.synthesis.candidates,[]);
    }
  }
});

const scopeCases = [
  ["museum", "Midt museum", "besøk", 150, 120, "narrow", "Tallene gjelder bare skoleklasser.", "Tallene gjelder alle besøkende."],
  ["library", "Vest bibliotek", "utlån", 136, 105, "narrow", null, "Tallene gjelder bare digitale utlån."],
  ["walk", "Sør fellestur", "påmeldinger", 81, 73, "narrow", "Tallet gjelder kun voksne deltakere.", null],
  ["bike", "Nord verksted", "reparasjoner", 91, 64, "narrow", "Tallet omfatter bare sykler med serviceavtale.", "Tallet omfatter alle reparasjoner."],
  ["forest", "Dal naturgruppe", "funn", 51, 70, "narrow", null, "Tallene omfatter kun registreringer langs hovedstien."],
  ["pool", "Øst bad", "besøk", 90, 90, "narrow", "Tallene gjelder utelukkende familier.", "Tallene gjelder alle besøkende."],
  ["phone", "Midt kontor", "henvendelser", 240, 225, "keep", null, null],
  ["concert", "Vest scene", "billetter", 219, 225, "keep", "Rapporten ble publisert på nett.", null],
  ["ferry", "Vik kai", "avganger", 121, 120, "keep", null, "Resultatene ble lagt fram på møtet."],
  ["delivery", "Dal lager", "pakker", 242, 242, "keep", null, null],
  ["materials", "Nord verksted", "oppdrag", 140, 135, "keep", "Vedlegget gjelder bare byggearbeid.", "Rapporten ble sendt ut digitalt."],
  ["lectures", "By forum", "møter", 44, 39, "keep", null, "Notatet gjelder bare styrets møteplan."],
  ["school", "Sund skole", "innleveringer", 313, 275, "narrow", "Tallet gjelder utelukkende sjette trinn.", null],
  ["clinic", "Vik kontor", "avtaler", 195, 208, "uncited", null, "Tallene gjelder bare formiddagsavtaler."],
  ["bins", "Sør mottak", "leveranser", 88, 83, "narrow", "Tallene omfatter kun innbyggere fra kommunen.", "Tallet gjelder bare leveranser fra borettslag."],
  ["choir", "Dal kor", "øvelser", 20, 19, "keep", "Øvelsene omfatter bare sang og stemmebruk.", "Opplysningene ble publisert på nett."],
  ["harbor", "Vik havn", "anløp", 201, 192, "keep", "Tallene ble presentert i en tabell.", null],
  ["courses", "Nord klubb", "kurs", 40, 39, "narrow", null, "Tallene gjelder kun interne kurs."]
];

async function checkScope(first,second,insight,valid,cites=[first,second]) {
  for (const reverse of [false,true]) {
    const pair=reverse ? [second,first] : [first,second];
    const evidence=(reverse ? [...cites].reverse() : cites).map(quote=>({quote,role:"supports"}));
    const r=await evaluate(...pair,[{type:"pattern",confidence:"medium",causal_status:"not_causal",insight,
      abstraction:"Sammenlign de to periodene.",why_it_matters:"Bruk det ved neste gjennomgang.",uncertainty:"",evidence}]);
    assert.equal(r.synthesis.candidates.length,Number(valid),JSON.stringify({pair,insight,errors:r.validation_errors}));
  }
}

test("population scope survives excerpts before and after a count",async()=>{
  for (const [,actor,measure,a,b,kind,x,y] of scopeCases) {
    const left=actor+" registrerte "+a+" "+measure+" i 2025.", right=actor+" registrerte "+b+" "+measure+" i 2024.";
    const claim=actor+" registrerte "+(a>b?"flere":a<b?"færre":"like mange")+" "+measure+" i 2025 "+(a===b?"som":"enn")+" i 2024.";
    for (const before of [false,true]) {
      const source=(value,scope)=>[...(before?[scope,value]:[value,scope])].filter(Boolean).join(" ");
      await checkScope(source(left,x),source(right,y),claim,kind==="keep",kind==="uncited"?[left,right]:undefined);
    }
  }
});

test("a restricted trend requires both identical groups, both citations and an explicit scope",async()=>{
  const a="Midt museum registrerte 150 besøk i 2025.";
  const b="Midt museum registrerte 120 besøk i 2024.";
  const claim="Midt museum registrerte flere besøk i 2025 enn i 2024";
  const scoped=claim+" (kun skoleklasser).";
  const details=["Tallene gjelder bare skoleklasser.","Bare skoleklasser ble telt.",
    "Tallet er begrenset til skoleklasser.","Kun skoleklasser inngår i tallene."];
  for (const detail of details) {
    const left=detail+" Etter møtet publiserte kommunen rapporten på nett. "+a;
    const right=b+" Tabellen ble delt på intranettet samme dag. Tallene omfatter kun skoleklasser.";
    await checkScope(left,right,scoped,true);
    await checkScope(left,right,claim+".",false);
    await checkScope(left,right,scoped,false,[a,right]);
    await checkScope(left,right,scoped,false,[left,b]);
    await checkScope(left,right.replace("skoleklasser","familier"),scoped,false);
    await checkScope(left,right,scoped.replace("skoleklasser","voksne"),false);
    await checkScope(left,b,scoped,false);
  }
});

test("publication context accepts novel combinations without ignoring revisions or sample changes",async()=>{
  for (const [parts,view] of [[surveyParts,surveyView],[countParts,countView]]) {
    for (const sentence of ["Etter møtet publiserte kommunen rapporten på nett.",
      "Administrasjonen sendte ut vedlegget via e-post på fredag.",
      "Sakslisten ble distribuert i møteportalen før møtet.",
      "Uken etter ble presentasjonen gjort tilgjengelig som PDF."]) {
      const source=[parts[0],sentence,parts[1],parts[2]].join("\n\n");
      for (const suffix of [""," Rapporten ble trukket tilbake."," Tallene gjelder bare medlemmer.",
        " Det ble senere funnet feil i tabellen."," Andre grupper deltok også."]) {
        for (const pair of [[source+suffix,view],[view,source+suffix]]) {
          const result=await evaluate(...pair);
          assert.equal(result.cost_control.model_call_count,suffix?1:0,JSON.stringify(pair));
          if (!suffix) assert.deepEqual(result.synthesis.candidates[0].evidence.map(e=>e.quote),pair);
        }
      }
    }
  }
});

test("a plural sample restriction covers earlier and later observations in the same run",async()=>{
  const a="Midt museum registrerte 150 besøk i 2025.";
  const b="Midt museum registrerte 120 besøk i 2024.";
  const scope="Tallene gjelder bare skoleklasser.";
  const claim="Midt museum registrerte flere besøk i 2025 enn i 2024";
  for (const extra of ["Midt museum registrerte 110 besøk i 2023.","I 2023 var tallet 110."]) {
    const source=[a,extra,scope].join(" ");
    await checkScope(source,b,claim+".",false,[a,b]);
    await checkScope(source,b+" "+scope,claim+" (kun skoleklasser).",true);
  }
  const source=scope+" Midt museum registrerte 110 besøk i 2023. "+a;
  await checkScope(source,b,claim+".",false,[a,b]);
  await checkScope(source,b+" "+scope,claim+" (kun skoleklasser).",true);
});

const annualVisit = ["Midt museum registrerte 150 besøk i 2025.","Midt museum registrerte 120 besøk i 2024."];
const visitTrend = "Midt museum registrerte flere besøk i 2025 enn i 2024.";
const recordingMethods = [
  ["Hver person ble telt én gang.","Hver person ble bare telt én gang.","Hver inngang ble telt."],
  ["Besøkene ble telt manuelt.","Tellingen var manuell.","Tellingen var automatisk."],
  ["Gjenbesøk ble tatt med.","Gjenbesøk var inkludert.","Gjenbesøk ble utelatt."],
  ["Tallene gjelder unike besøkende.","Kun unike personer ble talt med.","Tallene gjelder alle passeringer."],
  ["Avbestillinger ble inkludert.","Avbestillinger ble tatt med.","Avbestillinger ble holdt utenfor."]
];

test("count trends require compatible and cited measurement rules",async()=>{
  for (const [method,equivalent,different] of recordingMethods) for (const before of [true,false]) {
    const attach=(n,m)=>before ? m+" Kommunen publiserte rapporten på nett. "+n : n+" Rapporten ble delt digitalt. "+m;
    const measure = method.startsWith("Avbestillinger") ? "bestillinger" : "besøk";
    const [a,b] = annualVisit.map(t=>t.replace("besøk",measure));
    const trend = visitTrend.replace("besøk",measure);
    const left=attach(a,method), right=attach(b,equivalent);
    await checkScope(left,right,trend,true);
    await checkScope(left,right,trend,false,[a,right]);
    await checkScope(left,b,trend,false);
    await checkScope(left,attach(b,different),trend,false);
    await checkScope(left,attach(b,different),trend,false,[a,b]);
  }
});

test("a method break blocks an unqualified trend even outside the chosen quote",async()=>{
  const [a,b] = annualVisit;
  for (const change of ["Tellemetoden ble endret.","Definisjonen av besøk ble endret.",
    "Registreringspraksisen ble lagt om.","Fra 2025 ble også gjenbesøk telt.",
    "Tallene er ikke direkte sammenlignbare.","I 2025 gikk vi over til automatisk telling."]) {
    await checkScope(a+" "+change,b,visitTrend,false,[a,b]);
    await checkScope(change+" "+a,b,visitTrend,false,[a,b]);
  }
});

test("derive the visit unit contrast independently of the sign of the numerical change",async()=>{
  for (const n of [90,120,150]) for (const persons of ["Hver person ble telt én gang.","Tallene gjelder unike besøkende."])
    for (const events of ["Hver passering ble telt.","Tallene gjelder alle passeringer."]) {
      const a="Midt museum registrerte "+n+" besøk i 2025.";
      const b=annualVisit[1];
      for (const [one,two] of [[persons+" "+a,b+" "+events],[a+" "+persons,events+" "+b]]) {
        for (const pair of [[one,two],[two,one]]) {
          const result=await evaluate(...pair);
          assert.equal(result.cost_control.model_call_count,0,JSON.stringify(pair));
          const [c] = result.synthesis.candidates;
          assert.ok(c.insight.includes("2025 unike personer ("+n+")"));
          assert.ok(c.insight.includes("2024 gjelder passeringer (120)"));
          assert.match(c.uncertainty,/ikke hvordan/u);
          assert.deepEqual(c.evidence.map(e=>e.quote),pair);
        }
      }
    }
});

test("a second measurement dimension or revision cannot be omitted from comparisons",async()=>{
  const [a,b]=annualVisit;
  const left=a+" Tellingen var manuell. Gjenbesøk ble inkludert.";
  const right=b+" Tellingen var manuell. Gjenbesøk ble inkludert.";
  await checkScope(left,right,visitTrend,true);
  for (const other of [right.replace("inkludert","utelatt"),right.replace("manuell","automatisk"),
    right+" Rettelse: Gjenbesøk ble utelatt.",right+" Tellemetoden ble endret."]) {
    await checkScope(left,other,visitTrend,false);
    await checkScope(left,other,visitTrend,false,[a,b]);
  }
  const people=a+" Hver person ble telt én gang.";
  const entries=b+" Hver passering ble telt.";
  for (const other of [entries.replace("Midt","Sør"),entries.replace("2024","2025"),
    entries+" Rettelse: Tallet er feil.",entries.replace("ble","ble ikke")]) {
    for (const pair of [[people,other],[other,people]]) {
      const result=await evaluate(...pair);
      assert.equal(result.cost_control.model_call_count,1);
      assert.deepEqual(result.synthesis.candidates,[]);
    }
  }
});

test("a later dated change leaves earlier records intact and breaks comparisons across the change",async()=>{
  const [a,b]=annualVisit;
  for (const year of [2023,2024,2025,2026]) {
    for (const line of ["I "+year+" ble tellemetoden endret.","Fra og med "+year+" ble også gjenbesøk registrert."]) {
      await checkScope(a+" "+line,b,visitTrend,year>2025,[a,b]);
      await checkScope(a,b+" "+line,visitTrend,year>2025,[a,b]);
      await checkScope(line+" "+a,b,"Antall besøk ved Midt museum steg fra 2024 til 2025.",year>2025,[a,b]);
    }
  }
});

function report(source,amount,metric="besøk",period="2025",site="Dal museum") {
  return source+" oppgir "+amount+" "+metric+" ved "+site+" i "+period+".";
}
async function compareDocuments(a,b,kind,phrase) {
  let prior;
  for (const pair of [[a,b],[b,a]]) {
    const r = await evaluate(...pair);
    assert.equal(r.cost_control.model_call_count,kind ? 0 : 1,JSON.stringify(pair));
    if (!kind) { assert.deepEqual(r.synthesis.candidates,[]); continue; }
    const [c] = r.synthesis.candidates;
    assert.equal(c.type,kind);
    assert.equal(c.causal_status,"not_causal");
    assert.ok(c.insight.includes(phrase),c.insight);
    assert.deepEqual(c.evidence.map(e=>e.quote),pair);
    if (prior) assert.equal(c.insight,prior);
    prior=c.insight;
  }
}

test("source conflicts require disjoint bounds for a common quantity",async()=>{
  for (const [metric,site] of [["besøk","Dal museum"],["utlån","Vest bibliotek"],["søknader","Nord kontor"]]) {
    for (const [x,y,kind,phrase] of [
      ["120","150","tension","uforenlige"],["minst 121","høyst 120","tension","uforenlige"],
      ["120","minst 121","tension","uforenlige"],["høyst 119","120","tension","uforenlige"],
      ["minst 120","høyst 120","pattern","120"],["minst 110","høyst 150","pattern","110–150"],
      ["120","minst 100","pattern","forenlige"],["høyst 150","120","pattern","forenlige"],
      ["omtrent 120","150","pattern","anslag"],["cirka 120","rundt 150","pattern","anslag"],
      ["120","120",null],["minst 120","minst 120",null]
    ]) await compareDocuments(report("Årsrapporten",x,metric,"2025",site),report("Protokollen",y,metric,"2025",site),kind,phrase);
  }
});

test("scope, unit, attribution and later corrections take precedence over apparent disagreement",async()=>{
  const a = report("Årsrapporten","120"), b = report("Protokollen","150");
  for (const other of [b.replace("Dal","Vest"),b.replace("2025","2024"),b.replace("2025","mars 2025"),
    b.replace("besøk","utlån"),b.replace("oppgir","oppgir ikke"),b.replace("oppgir","kan ha registrert"),
    b.replace("Protokollen","Årsrapporten"),b+" Rettelse: Det riktige tallet var 120.",
    b+" Tallene gjelder bare skoleklasser.",b+" Tellemetoden ble endret.",
    b.replace("150","mellom 120 og 150"),b.replace("150","-150")]) await compareDocuments(a,other,null);
  for (const period of ["2025","mai 2025"]) for (const value of ["90","120","150"]) {
    const people=report("Registeret","120","unike besøkende",period);
    await compareDocuments(people,report("Notatet",value,"passeringer",period),"pattern","ulike telleenheter");
  }
});

test("opposing evaluations retain their perspectives and cannot establish objective failure",async()=>{
  for (const subject of ["informasjonen","tilgjengeligheten","oppfølgingen","bemanningen"]) {
    const a="Elevene vurderte "+subject+" som tilstrekkelig ved Dal skole i mai 2025.";
    const b=a.replace("Elevene","Lærerne").replace("som tilstrekkelig","som utilstrekkelig");
    for (const other of [b,b.replace("utilstrekkelig","ikke tilstrekkelig")]) {
      await compareDocuments(a,other,"tension","Gruppene vurderer "+subject+" ulikt.");
    }
    for (const other of [b.replace("mai","juni"),b.replace("Dal","Vest"),b.replace("Lærerne","Elevene"),
      b.replace("utilstrekkelig","tilstrekkelig"),b.replace("utilstrekkelig","trolig utilstrekkelig"),
      b.replace(subject,"ventetiden"),b+" Rettelse: Utsagnet ble trukket tilbake."]) await compareDocuments(a,other,null);
  }
});

test("report the evidence basis without ranking the publisher",async()=>{
  for (const source of ["Notatet","Registeret","Årsrapporten"]) for (const amount of ["100","120","150"]) {
    const count=report(source,"120")+" Tallet bygger på en fullstendig opptelling.";
    const estimate=report("Protokollen","omtrent "+amount)+" Anslaget bygger på et utvalg.";
    await compareDocuments(count,estimate,"pattern","utvalgsanslag");
    await compareDocuments(count,estimate.replace("omtrent ",""),null);
    await compareDocuments(count,estimate+" Utvalget var skjevt.",null);
  }
});

import {pairedSourceConflict} from "../server/ahaPairedSourceConflict.js";

test("check all exact and bounded combinations against enumerated possible counts",()=>{
  const values=Array.from({length:22},(_,i)=>i);
  const claims=values.slice(0,-1).flatMap(n=>[
    [String(n),[n]],["minst "+n,values.filter(i=>i>=n)],["høyst "+n,values.filter(i=>i<=n)]
  ]);
  for (const [x,left] of claims) for (const [y,right] of claims) {
    const note=report("Registeret",x), article=report("Protokollen",y);
    const c=pairedSourceConflict({note,article});
    const common=left.filter(i=>right.includes(i));
    const identical=left.length===right.length && common.length===left.length;
    assert.equal(c?.type,identical ? undefined : common.length ? "pattern" : "tension",x+" vs "+y);
    assert.equal(c?.insight,pairedSourceConflict({note:article,article:note})?.insight);
  }
});

import {development as frames,holdout as extraFrames} from "./aha-scope-formulations.mjs";

test("ordinary sample descriptions and exclusions constrain count comparisons",async()=>{
  for (const [,actor,metric,x,y,left,right,valid,group] of [...frames,...extraFrames]) {
    const a=actor+" registrerte "+x+" "+metric+" i 2025.";
    const b=actor+" registrerte "+y+" "+metric+" i 2024.";
    const claim=actor+" registrerte "+(x>y?"flere":x<y?"færre":"like mange")+" "+metric+" i 2025 "+(x===y?"som":"enn")+" i 2024";
    const first=[a,left].filter(Boolean).join(" "), second=[b,right].filter(Boolean).join(" ");
    await checkScope(first,second,claim+".",valid && !group,[a,b]);
    if (group) await checkScope(first,second,claim+" (kun "+group+").",true);
  }
});

test("shared annual report links retellings without resolving discrepancies",async()=>{
  const a="Lokalavisen oppgir 120 besøk ved Dal museum i 2025. Tallet er hentet fra årsrapporten til Dal museum for 2025.";
  const b=a.replace("Lokalavisen","Fagbladet");
  await compareDocuments(a,b,"pattern","samme årsrapport");
  await compareDocuments(a,b.replace("120","121"),"tension","ulike tall");
  await evaluate(a,a,[],400);
  await compareDocuments(a,b.replace("er hentet fra","kommer fra"),"pattern","samme årsrapport");
  for (const other of [b.replace("120","minst 120"),b.replace("besøk","passeringer"),
    b.replace("Dal","Vest"),b.replace("til Dal","til Vest"),b.replace("for 2025","for 2024"),
    b.replace("i 2025","i 2024"),b.replace("er hentet","er ikke hentet"),b+" Rettelse: Tallet er 90.",
    b.split(". ")[0]+"."]) await compareDocuments(a,other,null);
});

test("trace explicit intermediaries to the same survey identifier",async()=>{
  const story=(source,via="",n=120)=>source+" oppgir "+n+" besøk ved Dal museum i 2025. Tallet kommer fra "+
    (via ? via+", som viser til " : "")+"undersøkelsen DM-2025-04 fra Dal museum.";
  const a=story("Lokalavisen","kommunens pressemelding");
  const b=story("Fagbladet","nyhetsbyråets melding");
  for (const via of ["nyhetsbyråets melding","kommunens pressemelding",""]) {
    await compareDocuments(a,story("Fagbladet",via),"pattern","samme undersøkelse");
    await compareDocuments(a,story("Fagbladet",via,130),"tension","ulike tall");
  }
  const annual=b.replace("undersøkelsen DM-2025-04 fra Dal museum","årsrapporten til Dal museum for 2025");
  await compareDocuments(annual,annual.replace("Fagbladet","Byavisen").replace("nyhetsbyråets melding","fylkets pressemelding"),
    "pattern","samme årsrapport");
  await compareDocuments(a,story("Byavisen","kommunens pressemelding").replace("04","05"),null);
  await compareDocuments(a,b.replace("kommer fra","er hentet fra"),"pattern","samme undersøkelse");
  for (const other of [b.replace("04","05"),b.replace("DM-","AB-"),b.replace("fra Dal","fra Vest"),
    b.replace("viser til","avviser"),b.replace("viser til","kan vise til"),b.replace("120","omtrent 120"),
    b.replace("besøk","utlån"),b.replace("i 2025","i 2024"),b.replace("ved Dal","ved Vest"),
    b.replace("DM-2025-04 ",""),b+" Tallet er senere rettet.",b.replace("Fagbladet","Lokalavisen"),
    annual])
    await compareDocuments(a,other,null);
});

test("dataset lineage distinguishes repetition, overlap and reported separate collection",async()=>{
  const A="DM-2025-01",B="DM-2025-02",C="DM-2025-03";
  const data=(source,ids,count=120,other=[])=>report(source,String(count))+
    " Datagrunnlaget består av datasett "+ids.join(" og ")+"."+
    (other.length ? " Datainnsamlingen er uavhengig av datasett "+other.join(" og ")+" og deler ingen observasjoner med disse." : "");
  const a=data("Lokalavisen",[A]);
  await compareDocuments(a,data("Fagbladet",[A]),"pattern","samme datagrunnlag");
  await compareDocuments(a,data("Fagbladet",[A],121),"tension","ulike tall fra samme datagrunnlag");
  await compareDocuments(a,data("Fagbladet",[A,B]),"pattern","overlapper");
  await compareDocuments(data("Lokalavisen",[A,B]),data("Fagbladet",[B,C]),"pattern","overlapper");
  await compareDocuments(data("Lokalavisen",[A,B]),data("Fagbladet",[B,A]),"pattern","samme datagrunnlag");
  await compareDocuments(a,data("Fagbladet",[B]),"pattern","uavklart");
  await compareDocuments(a,data("Fagbladet",[B],120,[A]),"pattern","uavklart");
  const left=data("Lokalavisen",[A],120,[B]);
  const right=data("Fagbladet",[B],120,[A]);
  await compareDocuments(left,right,"pattern","separat innsamlede data");
  await compareDocuments(left,data("Fagbladet",[B],121,[A]),"tension","separat innsamlede data");
  await compareDocuments(left,data("Fagbladet",[B],120,[C]),"pattern","uavklart");
  for(const other of [
    right.replace("Dal museum","Vest museum"),right.replace("i 2025","i 2024"),
    right.replace("besøk","utlån"),right.replace("oppgir 120","oppgir omtrent 120"),
    right.replace("deler ingen","kan dele"),right+" Rettelse: Datagrunnlaget er endret.",
    data("Fagbladet",[A,A]),data("Fagbladet",[B],120,[B]),
    right.replace("Fagbladet","Lokalavisen")
  ]) await compareDocuments(left,other,null);
  const overlap=pairedSourceConflict({note:a,article:data("Fagbladet",[A,B])});
  assert.ok(overlap.uncertainty.includes("Omfanget"));
  assert.ok(pairedSourceConflict({note:left,article:right}).uncertainty.includes("ikke verifisert"));
});


test("derive a new quantity from a complete total and exhaustive subgroup in the same dataset",async()=>{
  const total=(n)=>report("Årsrapporten",String(n))+" Datagrunnlaget består av datasett DM-2025-01. Alle registrerte besøk i datasettet er med.";
  const part=(n,group="besøk fra skoleklasser")=>report("Fagbladet",String(n))+" Datagrunnlaget består av datasett DM-2025-01. Alle og bare "+group+" i datasettet er med.";
  for(const group of ["besøk fra skoleklasser","besøk fra organiserte grupper","besøk med forhåndsbestilling"]){
    for(const [n,k] of [[120,45],[120,0],[120,120],[0,0],[999999999,123456789]]){
      await compareDocuments(total(n),part(k,group),"pattern","Differansen er "+(n-k)+" besøk");
    }
    await compareDocuments(total(120),part(121,group),"tension","Delmengden er større enn totalen");
  }
  const a=total(120), b=part(45);
  for(const other of [
    b.replace("DM-2025-01","DM-2025-02"),b.replace("DM-2025-01","DM-2025-01 og DM-2025-02"),
    b.replace("Dal museum","Vest museum"),b.replace("i 2025","i 2024"),
    b.replace("45 besøk","45 unike besøkende"),b.replace("45 besøk","omtrent 45 besøk"),
    b.replace("Alle og bare","Noen"),b.replace("Alle og bare","Bare"),
    b.replace("er med","kan være med"),b+" Rettelse: Skolebesøkene ble talt dobbelt.",
    b.replace("Fagbladet","Årsrapporten"),b.replace("Alle og bare besøk fra skoleklasser i datasettet er med.","Alle registrerte besøk i datasettet er med.")
  ]) await compareDocuments(a,other,null);
  await compareDocuments(part(45),part(60,"besøk fra organiserte grupper").replace("Fagbladet","Notatet"),null);
  await compareDocuments(a.replace("Alle registrerte","Noen registrerte"),b,null);
  for(let n=0;n<=20;n++) for(let k=0;k<=n;k++){
    const x=pairedSourceConflict({note:total(n),article:part(k)});
    assert.equal(x.type,"pattern");
    assert.ok(x.insight.includes("Differansen er "+(n-k)+" besøk"));
    assert.ok(x.uncertainty.includes("ikke nødvendigvis unike personer"));
  }
});


test("necessary conditions are not sufficient conditions or established causal explanations",async()=>{
  const rule=(operation,condition,site="Dal museum",period="mai 2025")=>"Driftsveiledningen oppgir at "+operation+" ved "+site+" i "+period+" forutsetter "+condition+".";
  const observation=(component,state,site="Dal museum",period="mai 2025")=>"Driftsloggen dokumenterer at "+component+" ved "+site+" i "+period+" "+state+".";
  const mappings=[["selvbetjening","fungerende kortleser","kortleseren"],["selvbetjening","aktiv nettforbindelse","nettforbindelsen"],
    ["digital registrering","aktiv nettforbindelse","nettforbindelsen"],["digital registrering","fungerende terminal","terminalen"],
    ["kortbetaling","fungerende terminal","terminalen"],["kortbetaling","aktiv nettforbindelse","nettforbindelsen"]];
  for(const [op,condition,component] of mappings){
    const a=rule(op,condition),b=observation(component,"var ute av drift"),c=observation(component,"fungerte");
    await compareDocuments(a,b,"tension","nødvendige vilkåret");
    await compareDocuments(a,c,"pattern","dokumenterer ikke gjennomført");
    for(const wrong of [b.replace("Dal museum","Vest museum"),b.replace("mai 2025","juni 2025"),
      b.replace("var ute av drift","kan ha vært ute av drift"),b+" Rettelse: Utstyret fungerte.",b.replace("dokumenterer","antar"),
      b.replace(component,component==="terminalen"?"kortleseren":"terminalen")]) await compareDocuments(a,wrong,null);
    for(const wrong of [a.replace("forutsetter","kan ha nytte av"),a.replace("forutsetter","forutsetter ikke"),a+" Regelen ble opphevet."])
      await compareDocuments(wrong,b,null);
    for(const fact of [b,c]){
      const x=pairedSourceConflict({note:a,article:fact});
      assert.equal(x.causal_status,"not_causal");
      assert.ok(x.uncertainty.includes("årsaken"));
      assert.deepEqual(x.evidence.map(e=>e.quote),[a,fact]);
    }
  }
});


test("compare competing hypotheses against explicitly cited necessary predictions",async()=>{
  const theory="Driftsanalysen vurderer nettfeil og strømbrudd som mulige forklaringer på driftsavbruddet ved Dal museum i mai 2025. Nettfeil forutsetter nettbrudd. Strømbrudd forutsetter strømstans.";
  const log=(a,b)=>"Driftsloggen dokumenterer at nettbrudd "+a+" og at strømstans "+b+" under hele driftsavbruddet ved Dal museum i mai 2025.";
  for(const [a,b,type,phrase] of [
    ["forekom","ikke forekom","tension","Nettfeil er fortsatt forenlig"],
    ["ikke forekom","forekom","tension","Strømbrudd er fortsatt forenlig"],
    ["forekom","forekom","pattern","Begge forklaringene er forenlige"],
    ["ikke forekom","ikke forekom","tension","Ingen av de to forklaringene"]
  ]){
    const l=log(a,b);
    await compareDocuments(theory,l,type,phrase);
    const x=pairedSourceConflict({note:theory,article:l});
    assert.ok(x.uncertainty.includes("ikke den faktiske årsaken"));
    assert.equal(x.causal_status,"not_causal");
    const reverseTheory=theory.replace("nettfeil og strømbrudd","strømbrudd og nettfeil").replace("Nettfeil forutsetter nettbrudd. Strømbrudd forutsetter strømstans.","Strømbrudd forutsetter strømstans. Nettfeil forutsetter nettbrudd.");
    const reverseLog=l.replace("nettbrudd "+a+" og at strømstans "+b,"strømstans "+b+" og at nettbrudd "+a);
    assert.equal(pairedSourceConflict({note:reverseTheory,article:reverseLog}).insight,x.insight);
  }
  const l=log("forekom","ikke forekom");
  for(const wrong of [l.replace("Dal museum","Vest museum"),l.replace("mai 2025","juni 2025"),
    l.replace("under hele","under deler av"),l.replace("ikke forekom","muligens ikke forekom"),
    l.replace("strømstans","nettbrudd"),l.replace("strømstans","papirmangel"),l+" Rettelse: Strømstans forekom."])
    await compareDocuments(theory,wrong,null);
  for(const wrong of [theory.replace("Strømbrudd forutsetter","Strømbrudd kan ha sammenheng med"),
    theory.replace("strømstans.","nettbrudd."),theory.replace("Strømbrudd forutsetter strømstans.","Nettfeil forutsetter strømstans."),
    theory.replace("nettfeil og strømbrudd","nettfeil og nettfeil"),theory+" Vilkårene er senere trukket tilbake."])
    await compareDocuments(wrong,l,null);
});

test("count distinct visits only with reciprocal exact intersections",async()=>{
  const sample=(source,id,other,n,k)=>report(source,String(n))+
    " Datagrunnlaget består av datasett DM-2025-"+id+". Hvert besøk er telt én gang. Nøyaktig "+k+
    " av besøkene finnes også i datasett DM-2025-"+other+".";
  const left=(n,k)=>sample("Lokalavisen","01","02",n,k);
  const right=(n,k)=>sample("Fagbladet","02","01",n,k);
  for(const [x,y,k] of [[120,90,30],[120,90,0],[120,90,90],[90,90,90],[0,0,0]])
    await compareDocuments(left(x,k),right(y,k),"pattern",(x+y-k)+" forskjellige besøk");
  // Compare against explicit visit sets, independently of the production arithmetic.
  const visits=mask=>Array.from({length:6},(_,i)=>i).filter(i=>mask & (1<<i));
  for(let i=0;i<64;i++) for(let j=0;j<64;j++) {
    const x=visits(i),y=visits(j),k=x.filter(v=>y.includes(v)).length;
    const result=pairedSourceConflict({note:left(x.length,k),article:right(y.length,k)});
    assert.ok(result.insight.endsWith(" "+new Set([...x,...y]).size+" forskjellige besøk."));
  }
  const a=left(120,30),b=right(90,30);
  await compareDocuments(a,right(90,31),"tension","ulike tall for overlapp");
  await compareDocuments(left(120,91),right(90,91),"tension","overstiger");
  for(const bad of [b.replace("Nøyaktig","Omtrent"),b.replace("én gang","flere ganger"),
    b.replace("DM-2025-01","DM-2025-03"),b.replace("DM-2025-02","DM-2025-01"),
    b.replace("i 2025","i 2024"),b.replace("Dal","Vest"),b.replace("90 besøk","90 utlån"),
    b.replace("90 besøk","omtrent 90 besøk"),b+" Rettelse: Overlappen er ukjent.",b.split(" Hvert")[0]])
    await compareDocuments(a,bad,null);
});


test("counterfactual feasibility holds the other model input fixed and never claims execution",async()=>{
  const rule=(a,b,op="selvbetjening",site="Dal museum",period="mai 2025")=>"Driftsmodellen for "+op+" ved "+site+" i "+period+" krever både "+a+" og "+b+". Med øvrige forhold uendret er begge vilkårene samlet tilstrekkelige i modellen.";
  const log=(a,as,b,bs,site="Dal museum",period="mai 2025")=>"Driftsloggen for "+site+" i "+period+" oppgir at "+a+" "+as+" og at "+b+" "+bs+". Opplysningene gjelder samme driftsøyeblikk.";
  for(const [op,a,b,x,y] of [
    ["selvbetjening","fungerende kortleser","aktiv nettforbindelse","kortleseren","nettforbindelsen"],
    ["digital registrering","fungerende terminal","aktiv nettforbindelse","terminalen","nettforbindelsen"],
    ["kortbetaling","fungerende terminal","aktiv nettforbindelse","terminalen","nettforbindelsen"]]){
    const r=rule(a,b,op);
    for(const [xs,ys,type,phrase] of [
      ["fungerte","fungerte","pattern","Begge modellvilkår var oppfylt"],
      ["var ute av drift","fungerte","consequence","Med "+x+" i drift"],
      ["fungerte","var ute av drift","consequence","Med "+y+" i drift"],
      ["var ute av drift","var ute av drift","consequence","bare én komponent er ikke tilstrekkelig"]
    ]){
      const l=log(x,xs,y,ys);
      await compareDocuments(r,l,type,phrase);
      const c=pairedSourceConflict({note:r,article:l});
      assert.ok(c.uncertainty.includes("ikke hva som faktisk ville skjedd"));
      assert.equal(c.insight,pairedSourceConflict({note:rule(b,a,op),article:log(y,ys,x,xs)}).insight);
    }
    const l=log(x,"var ute av drift",y,"fungerte");
    for(const bad of [l.replace("Dal museum","Vest museum"),l.replace("mai 2025","juni 2025"),
      l.replace("samme driftsøyeblikk","ulike driftsøyeblikk"),l.replace("var ute av drift","kan ha vært ute av drift"),
      l.replace(y,x),l+" Rettelse: Loggen er trukket tilbake.",l.split(" Opplysningene")[0]]) await compareDocuments(r,bad,null);
    for(const bad of [r.replace("samlet tilstrekkelige","nødvendige, men ikke tilstrekkelige"),r.replace("øvrige forhold uendret","andre forhold endret"),
      r.replace(b,a),r+" Modellen ble senere forkastet.",r.replace("krever både","anbefaler både")]) await compareDocuments(bad,l,null);
  }
});

test("reciprocal overlap bounds reverse when converted to distinct visit totals",async()=>{
  const sample=(left,n,bound)=>report(left?"Lokalavisen":"Fagbladet",String(n))+
    " Datagrunnlaget består av datasett DM-2025-"+(left?"01":"02")+". Hvert besøk er telt én gang. "+
    bound+" av besøkene finnes også i datasett DM-2025-"+(left?"02":"01")+".";
  for(const [x,y,phrase] of [
    ["Minst 20","Høyst 30","180–190"],["Minst 20","Minst 30","120–180"],
    ["Høyst 20","Høyst 30","190–210"],["Minst 20","Høyst 300","120–190"],
    ["Minst 30","Høyst 30","180"],["Nøyaktig 30","Minst 20","180"],
    ["Høyst 0","Minst 0","210"],["Minst 90","Høyst 95","120"],
    ["Mellom 10 og 30","Mellom 20 og 40","180–190"]
  ]) await compareDocuments(sample(true,120,x),sample(false,90,y),"pattern"," "+phrase+" forskjellige besøk.");
  for(const [x,y] of [["Minst 31","Høyst 30"],["Nøyaktig 20","Minst 21"],["Minst 91","Høyst 95"]])
    await compareDocuments(sample(true,120,x),sample(false,90,y),"tension","overlapp");
  for(const bad of ["Mellom 30 og 20","Minst -1","Høyst 0,5","Omtrent 20","Trolig minst 10"])
    await compareDocuments(sample(true,120,bad),sample(false,90,"Høyst 30"),null);

  // Enumerate all feasible intersections as an independent oracle.
  const bounds=["Nøyaktig","Minst","Høyst"].flatMap(word=>Array.from({length:5},(_,n)=>({
    label:word+" "+n,allows:k=>word==="Minst"?k>=n:word==="Høyst"?k<=n:k===n
  })));
  for(let a=0;a<=4;a++) for(let b=0;b<=4;b++) for(const x of bounds) for(const y of bounds) {
    const totals=[];
    for(let k=0;k<=a && k<=b;k++) if(x.allows(k)&&y.allows(k)) totals.push(a+b-k);
    const c=pairedSourceConflict({note:sample(true,a,x.label),article:sample(false,b,y.label)});
    assert.equal(c.type,totals.length?"pattern":"tension");
    if(totals.length) {
      const expected=totals.length===1?totals[0]:totals.at(-1)+"–"+totals[0];
      assert.ok(c.insight.endsWith(" "+expected+" forskjellige besøk."));
    }
  }
});


test("multi-step necessary conditions require every edge in the same incident",async()=>{
  const header=(source,site="Dal museum",period="mai 2025",id="DR-2025-01")=>source+" for hendelse "+id+" ved "+site+" i "+period+". ";
  const a=header("Driftsmodellen")+"Selvbetjening forutsetter nettforbindelse.";
  const b=header("Driftsloggen")+"Nettforbindelse forutsetter strømforsyning. Strømforsyning var utilgjengelig i det aktuelle driftsøyeblikket.";
  await compareDocuments(a,b,"tension","indirekte nødvendig vilkår");
  await compareDocuments(a,b.replace("utilgjengelig","tilgjengelig"),"pattern","dokumenterer ikke gjennomført");
  const long=header("Driftsmodellen")+"Selvbetjening forutsetter autentisering. Autentisering forutsetter nettforbindelse.";
  const more=header("Driftsloggen")+"Nettforbindelse forutsetter servertilgang. Servertilgang forutsetter strømforsyning. Strømforsyning var utilgjengelig i det aktuelle driftsøyeblikket.";
  await compareDocuments(long,more,"tension","selvbetjening → autentisering → nettforbindelse → servertilgang → strømforsyning");
  const result=pairedSourceConflict({note:long,article:more});
  assert.ok(result.uncertainty.includes("ikke en dokumentert årsak"));
  for(const wrong of [b.replace("DR-2025-01","DR-2025-02"),b.replace("Dal museum","Vest museum"),b.replace("mai 2025","juni 2025"),
    b.replace("Nettforbindelse forutsetter","Terminal forutsetter"),b.replace("forutsetter","kan kreve"),
    b.replace("Strømforsyning var","Terminal var"),b.replace("var utilgjengelig","kan ha vært utilgjengelig"),
    b.replace("det aktuelle driftsøyeblikket","et annet driftsøyeblikk"),b+" Rettelse: Loggen ble trukket tilbake.",
    b.replace("Nettforbindelse forutsetter strømforsyning. ",""),
    b.replace("strømforsyning.","selvbetjening."),b.replace("Driftsloggen","Driftsmodellen"),
    b.replace("Strømforsyning var","Nettforbindelse forutsetter terminal. Strømforsyning var")]) await compareDocuments(a,wrong,null);
  const reversed=header("Driftsmodellen")+"Autentisering forutsetter nettforbindelse. Selvbetjening forutsetter autentisering.";
  assert.equal(pairedSourceConflict({note:reversed,article:more}).insight,result.insight);
});


test("branching models preserve unknowns, distinguish AND/OR and require exact incident evidence",async()=>{
  const h=(source)=>source+" for hendelse DR-2025-01 ved Dal museum i mai 2025. ";
  const rule=(node,mode,a,b)=>node+" er tilgjengelig i modellen hvis og bare hvis "+mode+" av "+a+" og "+b+" er tilgjengelige.";
  const fact=(node,state)=>node+" var "+state+" i det aktuelle driftsøyeblikket.";
  const model=h("Driftsmodellen")+rule("Selvbetjening","begge","nettforbindelse","terminal")+" "+rule("Nettforbindelse","minst én","servertilgang","autentisering");
  const log=(...facts)=>h("Driftsloggen")+facts.join(" ");
  const a=fact("Servertilgang","utilgjengelig"), b=fact("Autentisering","tilgjengelig"), c=fact("Terminal","tilgjengelig");
  await compareDocuments(model,log(a,b,c),"pattern","Selvbetjening er tilgjengelig ifølge modellen");
  await compareDocuments(model,log(a,b),"pattern","uavklart i modellen");
  await compareDocuments(model,log(a,b,c.replace("var tilgjengelig","var utilgjengelig")),"tension","Selvbetjening er utilgjengelig ifølge modellen");
  await compareDocuments(model,log(a,b.replace("var tilgjengelig","var utilgjengelig"),c),"tension","Selvbetjening er utilgjengelig ifølge modellen");
  for(const bad of [log(a,b,c).replace("DR-2025-01","DR-2025-02"),log(a,b,c).replace("mai 2025","juni 2025"),
    log(a,b,c)+" Rettelse: Loggen er ugyldig.",log(a,b,c,c.replace("var tilgjengelig","var utilgjengelig")),
    log(a,b,c.replace("Terminal","Nettforbindelse")),log(a,b,c.replace("Terminal","Kortleser")),
    log(a,b,c.replace("var tilgjengelig","kan ha vært tilgjengelig"))]) await compareDocuments(model,bad,null);
  for(const bad of [model.replace("hvis og bare hvis","bare hvis"),model.replace("servertilgang og autentisering","servertilgang og selvbetjening"),
    model+" Rettelse: Modellen gjelder ikke.",model.replace("servertilgang og autentisering","servertilgang og servertilgang")]) await compareDocuments(bad,log(a,b,c),null);
  const {evaluateDependencyNetwork}=await import("../server/ahaPairedSourceConflict.js");
  const values=[true,false,null];
  for(const rootMode of ["all","any"]) for(const subMode of ["all","any"]) for(const x of values) for(const y of values) for(const z of values){
    const rules=[{node:"selvbetjening",mode:rootMode,inputs:["nettforbindelse","terminal"]},
      {node:"nettforbindelse",mode:subMode,inputs:["servertilgang","autentisering"]}];
    const facts=[{node:"servertilgang",available:x},{node:"autentisering",available:y},{node:"terminal",available:z}].filter(f=>f.available!==null);
    const possible=v=>v===null?[false,true]:[v];
    const truth=[];
    for(const i of possible(x)) for(const j of possible(y)) for(const k of possible(z)){
      const middle=subMode==="all"?i&&j:i||j;
      truth.push(rootMode==="all"?middle&&k:middle||k);
    }
    const expected=truth.every(Boolean)?true:truth.every(v=>!v)?false:null;
    assert.equal(evaluateDependencyNetwork(rules,facts).available,expected);
  }
});

test("visit targets hold for all, none or some feasible totals",async()=>{
  const left=report("Lokalavisen","120")+" Datagrunnlaget består av datasett DM-2025-01. Hvert besøk er telt én gang. Minst 20 av besøkene finnes også i datasett DM-2025-02.";
  const right=report("Fagbladet","90")+" Datagrunnlaget består av datasett DM-2025-02. Hvert besøk er telt én gang. Høyst 30 av besøkene finnes også i datasett DM-2025-01.";
  const goal=(op,n)=>" Det samlede målet er "+op+" "+n+" forskjellige besøk.";
  const yes="Målet er nådd.", no="Målet er ikke nådd.", maybe="Det er uavklart om målet er nådd.";
  const checks={"minst":(x,n)=>x>=n,"over":(x,n)=>x>n,"høyst":(x,n)=>x<=n,"under":(x,n)=>x<n,"nøyaktig":(x,n)=>x===n};
  for(const [op,check] of Object.entries(checks)) {
    for(const n of [179,180,185,190,191]) {
      const outcomes=Array.from({length:11},(_,i)=>check(180+i,n));
      const verdict=outcomes.every(Boolean)?yes:outcomes.some(Boolean)?maybe:no;
      await compareDocuments(left+goal(op,n),right,"pattern","180–190 forskjellige besøk. "+verdict);
    }
  }
  const target=goal("nøyaktig",180);
  await compareDocuments(left.replace("Minst 20","Minst 30")+target,right+target,"pattern","180 forskjellige besøk. "+yes);
  await compareDocuments(left+target,right+goal("minst",180),null);
  await compareDocuments(left+target,right+goal("nøyaktig",181),null);
  await compareDocuments(left.replace("Minst 20","Minst 31")+target,right,"tension","ikke kan forenes");
  for(const bad of [target.replace("besøk","personer"),target+" Målet ble endret.",goal("rundt",180)])
    await compareDocuments(left+bad,right,null);
});
