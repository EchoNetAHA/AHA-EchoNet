const test = require("node:test");
const assert = require("node:assert/strict");
const note = "Den stengte porten førte til kø ved vestinngangen.";
const article = "Appen håndterte digitale billetter ved vestinngangen.";
const unsupported = { insight:"Appen forårsaket kø ved vestinngangen.", type:"pattern", abstraction:"Inngangskø", evidence:[note,article].map(quote=>({quote,role:"supports"})), why_it_matters:"Unngå kø ved arrangementer.", confidence:"high", uncertainty:"", causal_status:"source_explicit" };
const grounded = {...unsupported, insight:"Kø ved vestinngangen og billetter i appen er to ulike mål på adgang.", abstraction:"Fysisk adgang og gyldig billett er ikke det samme.", confidence:"medium", uncertainty:"Materialet sier ikke om appen påvirket køen.", causal_status:"not_causal"};
async function run(outputs, context, pair = {note,article}) {
  const {createSemanticModelHandler} = await import("../server/ahaSemanticModelEndpoint.js");
  const calls=[];
  const handler=createSemanticModelHandler({model:"fixture",hasOpenAIKey:true,openai:{responses:{async create(request){const candidates=outputs[Math.min(calls.length,outputs.length-1)];calls.push(request);return {output_parsed:{schema:"aha_insight_synthesis_output_v2",candidates}};}}}});
  const body={format:"aha_insight_synthesis_output_v2",source_pair:pair,semantic_context:{entities:[],concepts:[],source_claims:[pair.note,pair.article].map(text=>({text})),relations:[]},context};
  let response;
  await handler({body},{status(){},json(value){response=value;}});
  return {response,calls};
}
test("a real local cause cannot license a different combined cause",async()=>{
 const {response,calls}=await run([[unsupported],[grounded]]);
 assert.equal(calls.length,2);
 assert.match(calls[1].input[0].content,/paired_source_explicit_causality/);
 assert.deepEqual(response.synthesis.candidates,[grounded]);
});
test("repeated causal overstatement uses the existing ceiling and exposes no candidate",async()=>{
 const {response,calls}=await run([[unsupported]]);
 assert.equal(response.validation_status,"blocked");
 assert.deepEqual(response.synthesis.candidates,[]);
 assert.ok(response.validation_errors.includes("candidate:0:paired_source_explicit_causality"));
 assert.equal(calls.length,4);
});
test("paired synthesis prefers no result to forced filler, even with a legacy diversity hint",async()=>{
 const {response,calls}=await run([[]],{authoritative_quality_retry:{mode:"projection_diversity_expansion",required_new_candidate_count:2}});
 const schema=calls[0].text.format.schema.properties.candidates;
 assert.equal(schema.maxItems,1); assert.equal(schema.minItems ?? 0,0);
 assert.equal(response.validation_status,"passed"); assert.equal(calls.length,1);
});
test("paired response with multiple candidates is rejected and rewritten rather than sliced",async()=>{
 const {response,calls}=await run([[grounded,{...grounded,insight:"Billetter i appen forteller lite om kø ved vestinngangen."}],[grounded]]);
 assert.equal(calls.length,2); assert.deepEqual(response.synthesis.candidates,[grounded]);
});

const example = {
 note:"Tre av fem henvendelser gjaldt passord; alle kom før klokken åtte.",
 article:"Gjennomsnittlig svartid var lavest før klokken åtte, da få henvendelser kom inn."
};
const recap = {
 ...grounded,type:"pattern",
 insight:"Et morgenmønster: henvendelser om passord kom før klokken åtte, og svartid var lavest da.",
 abstraction:"To utsagn om morgenen.",
 why_it_matters:"Morgenmønsteret er relevant.",
 evidence:Object.values(example).map(quote=>({quote,role:"supports"}))
};
const meaningful = {...recap,
 insight:"Lav svartid før klokken åtte skjuler en konsentrasjon av henvendelser om passord: vurder innholdet separat fra responstiden.",
 why_it_matters:"Skill passordhenvendelsene fra andre saker når svartid brukes som kvalitetsmål."
};

test("joined recaps cannot pass by calling a juxtaposition a pattern",async()=>{
 const {response,calls}=await run([[recap]],undefined,example);
 assert.deepEqual(response.synthesis.candidates,[]);
 assert.ok(response.validation_errors.includes("candidate:0:paired_summary_only"));
 assert.match(calls[1].input[0].content,/paired_summary_only/);
});
test("a grounded consequence can recover on retry",async()=>{
 const {response,calls}=await run([[recap],[meaningful]],undefined,example);
 assert.equal(calls.length,2);
 assert.deepEqual(response.synthesis.candidates,[meaningful]);
});
test("a next step in the rationale is not a summary-only result",async()=>{
 const candidate={...recap,why_it_matters:"Mål svartid separat for passord og andre henvendelser."};
 const {response,calls}=await run([[candidate]],undefined,example);
 assert.equal(calls.length,1);
 assert.deepEqual(response.synthesis.candidates,[candidate]);
});
test("a second domain can reproduce the same failure without topic keywords",async()=>{
 const pair={note:"Bassenget stengte på tirsdag.",article:"Isbanen åpnet på fredag."};
 const candidate={...recap,
   insight:"Bassenget stengte på tirsdag, og isbanen åpnet på fredag.",
   abstraction:"To notater om åpningstider.",why_it_matters:"Dette gir nyttig bakgrunn.",
   evidence:Object.values(pair).map(quote=>({quote,role:"supports"}))
 };
 const {response}=await run([[candidate]],undefined,pair);
 assert.deepEqual(response.synthesis.candidates,[]);
 assert.ok(response.validation_errors.includes("candidate:0:paired_summary_only"));
});

test("a concrete rationale is not swallowed by a generic opening",async()=>{
 const candidate={...recap,why_it_matters:"Dette gir nyttig grunnlag for å måle svartid separat for passordhenvendelser."};
 const {response,calls}=await run([[candidate]],undefined,example);
 assert.equal(calls.length,1);
 assert.deepEqual(response.synthesis.candidates,[candidate]);
});

const observation = {
 note:"På kveldsvakten opplevde de ansatte at lageret var kaldt.",
 article:"Temperaturmålingen viste at lageret holdt 20 grader på dagtid og oppfylte kravene."
};
function observationCandidate(pair, insight) {
 return {...grounded,type:"tension",insight,
   abstraction:"Skill måling fra observasjon.",
   why_it_matters:"Undersøk om målingen ble tatt da de ansatte merket problemet.",
   uncertainty:"Tidspunktene kan være ulike.",
   evidence:[pair.note,pair.article].map(quote=>({quote,role:"supports"}))};
}
const misread = "Temperaturmålingen avkrefter at lageret var kaldt på kveldsvakten.";
const careful = "Temperaturmålingen avkrefter ikke at lageret opplevdes kaldt på kveldsvakten.";
for (const [label, insight, show] of [
 ["measured temperature does not disprove perceived cold",misread,false],
 ["reversed so that an explicit limitation remains valid",careful,true],
 ["a direct report of perception also cannot be refuted","Temperaturmålingen motbeviser at de ansatte opplevde lageret som kaldt.",false],
 ["refuting a specific measured reading is not the same thing","Temperaturmålingen avkrefter at lageret holdt 16 grader på dagtid.",true]
]) {
 test(label,async()=>{
   const {response}=await run([[observationCandidate(observation,insight)]],undefined,observation);
   assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
   if(!show) assert.ok(response.validation_errors.includes("candidate:0:paired_measurement_cannot_refute_experience"));
 });
}
test("retry can retain the experience and measurement as separate findings",async()=>{
 const {response,calls}=await run([[observationCandidate(observation,misread)],[observationCandidate(observation,careful)]],undefined,observation);
 assert.equal(calls.length,2);
 assert.match(calls[1].input[0].content,/paired_measurement_cannot_refute_experience/);
 assert.equal(response.synthesis.candidates[0].insight,careful);
});
test("source order is irrelevant for the measurement boundary",async()=>{
 const inverse={note:observation.article,article:observation.note};
 const {response}=await run([[observationCandidate(inverse,misread)]],undefined,inverse);
 assert.deepEqual(response.synthesis.candidates,[]);
});
test("a cited experience survey is not mistaken for a physical instrument",async()=>{
 const pair={...observation,article:"Opplevelsesmålingen viste at ingen av de ansatte beskrev lageret som kaldt på kveldsvakten."};
 const candidate=observationCandidate(pair,"Opplevelsesmålingen avkrefter at alle de ansatte opplevde lageret som kaldt på kveldsvakten.");
 const {response}=await run([[candidate]],undefined,pair);
 assert.ok(!response.validation_errors?.includes("candidate:0:paired_measurement_cannot_refute_experience"));
});

const helpdesk = {
 note:"Tre av fem henvendelser gjaldt passord; alle kom før klokken åtte.",
 article:"Gjennomsnittlig svartid var lavest før klokken åtte, da få henvendelser kom inn."
};
const hypothesis = "En mulig forklaring på lav svartid er at henvendelser om passord var enklere å besvare.";
for (const [label,extra,show] of [
 ["the hypothesis adds an unobserved premise","",false],
 ["the premise is observed in one of the two cited passages"," Intervjuene viste at henvendelser om passord var enklere å besvare.",true],
 ["mentioning the premise as a question is not observing it"," Intervjuene spurte om henvendelser om passord var enklere å besvare.",false],
 ["mentioning the premise only as a negation does not support it"," Vi fant ikke at henvendelser om passord var enklere å besvare.",false],
 ["the relevant premise cannot come from another group"," Selve fakturasakene var enklere å besvare.",false],
 ["unquoted support is not evidence for the displayed explanation"," Intervjuene viste at henvendelser om passord var enklere å besvare.",false]
]) {
 test("causal premise: "+label,async()=>{
  const pair={...helpdesk,note:helpdesk.note+extra};
  const candidate={...observationCandidate(pair,hypothesis),causal_status:"interpretive",
    uncertainty:"Dette fastslår ikke hva som forklarte forskjellen i svartid."};
  if(label.startsWith("unquoted")) candidate.evidence[0].quote=helpdesk.note;
  const {response,calls}=await run([[candidate]],undefined,pair);
  assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
  if(!show) {
   assert.ok(response.validation_errors.includes("candidate:0:paired_causal_premise_not_cited"));
   assert.match(calls[1].input[0].content,/paired_causal_premise_not_cited/);
  }
 });
}
for (const [label,note,article,insight,show] of [
 ["weekday is not season","Bokutlånet ble prøvd bare på lørdager.","Nettbanneret ble prøvd bare i august.",
   "Bokutlånet på lørdager og nettbanneret i august viser et felles sesongmønster.",false],
 ["two one-offs in the same month are not recurrence","Hagekafeen stengte i august.","Utebassenget stengte i august.",
   "Hagekafeen og utebassenget viser et felles sesongmønster i august.",false],
 ["both say that August recurs","Hagekafeen stenger i august hvert år.","Utebassenget stenger også i august hvert år.",
   "Hagekafeen og utebassenget viser et felles sesongmønster i august.",true],
 ["two recurring but different months are not the stated month","Hagekafeen stenger i august hvert år.","Utebassenget stenger i september hvert år.",
   "Hagekafeen og utebassenget viser et felles sesongmønster i august.",false],
 ["recurrence of a separate activity cannot support the conclusion",
   "Hagekafeen stengte i august. Nattbussen innstilles i august hvert år.",
   "Utebassenget stengte i august. Ferja stanses i august hvert år.",
   "Hagekafeen og utebassenget viser et felles sesongmønster i august.",false],
 ["a question does not assert a seasonal pattern","Bokutlånet ble prøvd bare på lørdager.","Nettbanneret ble prøvd bare i august.",
   "Undersøk om bokutlånet og nettbanneret har et felles sesongmønster.",true],
 ["the quoted observation negates recurrence","Hagekafeen stenger i august hvert år.","Utebassenget stenger ikke i august hvert år.",
   "Hagekafeen og utebassenget viser et felles sesongmønster i august.",false]
]) {
 test("seasonal comparison: "+label,async()=>{
  const pair={note,article};
  const {response}=await run([[observationCandidate(pair,insight)]],undefined,pair);
  assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
  if(!show) assert.ok(response.validation_errors.includes("candidate:0:paired_seasonal_scope_not_cited"));
 });
}

const eventPair = {
 note:"Markedsdagene i havna arrangeres i juni.",
 article:"Utstillingen i fabrikkhallen åpner i september."
};
const eventContrast = "Markedsdagene går i juni, mens utstillingen åpner i september.";
for (const [label, tail, show] of [
  ["ordinary planning suggestion", "Legg derfor ikke begge i samme programuke.",true],
  ["ordinary measurement suggestion", "Registrer derfor datoene hver for seg.",true],
  ["still reject cause asserted as a fact", "Derfor ble utstillingen flyttet.",false],
  ["still reject cause embedded in a planning suggestion", "Legg derfor utstillingen til september fordi markedsdagene reduserte interessen.",false],
  ["still reject a cause before the planning suggestion", "Markedsdagene førte til at utstillingen ble flyttet. Legg derfor ikke begge i samme programuke.",false],
  ["raising a causal proposition as an embedded assertion stays guarded", "Legg derfor merke til at markedsdagene alene endret hele besøkstallet.",false]
]) {
 test("paired planning recommendation: "+label,async()=>{
  const candidate=observationCandidate(eventPair,eventContrast+" "+tail);
  const {response,calls}=await run([[candidate]],undefined,eventPair);
  assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
  if(show) {
   assert.equal(calls.length,1);
   assert.equal(response.synthesis.candidates[0].insight,candidate.insight);
  } else assert.ok(response.validation_errors.includes("candidate:0:not_causal_contains_causal_language"));
 });
}
test("allowing an imperative does not replace the two relevant source quotes",async()=>{
 const pair={...eventPair,article:"Kalenderen nevner bare kaféens åpningstid."};
 const candidate=observationCandidate(pair,eventContrast+" Legg derfor ikke begge i samme programuke.");
 const {response}=await run([[candidate]],undefined,pair);
 assert.deepEqual(response.synthesis.candidates,[]);
 assert.ok(response.validation_errors.includes("candidate:0:paired_support_missing:article"));
});

for (const [text,show] of [
 ["Temperaturmålingen viser at de ansatte som opplevde lageret som kaldt, tok feil.",false],
 ["Temperaturmålingen viser ikke at de ansatte som opplevde lageret som kaldt, tok feil.",true]
]) {
 test("measurement wording: "+text,async()=>{
  const {response}=await run([[observationCandidate(observation,text)]],undefined,observation);
  assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
  if(!show) assert.ok(response.validation_errors.includes("candidate:0:paired_measurement_cannot_refute_experience"));
 });
}
for (const [other,show] of [
 [helpdesk.note,false],
 [helpdesk.note+" Undersøkelsen viste at henvendelser om passord krevde færre ekstra steg.",true]
]) {
 test("explicit fordi in a hypothesis requires its own premise: "+show,async()=>{
  const pair={...helpdesk,note:other};
  const text="Det kan tenkes at svartiden var lav fordi henvendelser om passord krevde færre ekstra steg.";
  const candidate={...observationCandidate(pair,text),causal_status:"interpretive",uncertainty:"Ingen årsakseffekt er dokumentert."};
  const {response}=await run([[candidate]],undefined,pair);
  assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
  if(!show) assert.ok(response.validation_errors.includes("candidate:0:paired_causal_premise_not_cited"));
 });
}
for (const [tail,show] of [
 ["Det er nyttig å kjenne til situasjonen.",false],
 ["Skill mellom henvendelser om passord og andre saker når svartid sammenlignes.",true]
]) {
 test("two-sentence morphology-aware recap: "+show,async()=>{
  const candidate={...recap,
   insight:"De fleste henvendelsene gjaldt passord. Svartid var lavest før klokken åtte.",
   why_it_matters:tail};
  const {response}=await run([[candidate]],undefined,example);
  assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
  if(!show) assert.ok(response.validation_errors.includes("candidate:0:paired_summary_only"));
 });
}
for (const [month,show] of [["oktober",false],["september",true]]) {
 test("shared month formulation: "+month,async()=>{
  const pair={note:"Plantebyttet arrangeres i september hvert år.",article:`Byttedagen holdes i ${month} hvert år.`};
  const {response}=await run([[observationCandidate(pair,"September er en fast fellesmåned for plantebyttet og byttedagen. Begge arrangementene kan settes i samme månedskalender.")]],undefined,pair);
  assert.equal(Boolean(response.synthesis.candidates.length),show,JSON.stringify(response.validation_errors));
  if(!show) assert.ok(response.validation_errors.includes("candidate:0:paired_seasonal_scope_not_cited"));
 });
}

test("an unmeasured explanation is not licensed by a grounded headline",async()=>{
 const pair={
   note:"Det kom flere låneforespørsler om lydbøker etter skolestart.",
   article:"Ventetiden for lydbøker ble kortere etter skolestart."
 };
 const headline="Flere låneforespørsler om lydbøker og kortere ventetid etter skolestart er ulike mål.";
 const inferred="En mulig forklaring på kortere ventetid er at biblioteket fikk flere lydboklisenser.";
 for(const [field,causal_status] of [["abstraction","interpretive"],["why_it_matters","interpretive"],["uncertainty","interpretive"],["why_it_matters","not_causal"]]){
   const candidate={...observationCandidate(pair,headline),causal_status,
     uncertainty:"Materialet fastslår ikke hva som endret ventetiden.",[field]:inferred};
   const {response}=await run([[candidate]],undefined,pair);
   assert.equal(response.synthesis.candidates.length,0,field);
   assert.ok(response.validation_errors.includes("candidate:0:paired_causal_premise_not_cited"));
 }
});

test("a measured premise can support an interpretation but still not a causal finding",async()=>{
 const pair={
  note:"Det kom flere låneforespørsler om lydbøker etter skolestart. Biblioteket fikk flere lydboklisenser.",
  article:"Ventetiden for lydbøker ble kortere etter skolestart."
 };
 const candidate={...observationCandidate(pair,"Flere låneforespørsler om lydbøker og kortere ventetid etter skolestart er ulike mål."),causal_status:"interpretive",
   why_it_matters:"En mulig forklaring på kortere ventetid er at biblioteket fikk flere lydboklisenser.",
   uncertainty:"Materialet fastslår ikke hva som endret ventetiden."};
 const {response}=await run([[candidate]],undefined,pair);
 assert.equal(response.synthesis.candidates.length,1,JSON.stringify(response.validation_errors));
});

test("an explicit correction later in the same source can withdraw a cited explanatory premise",async()=>{
 const cited="Billettkontoret fikk flere skranker.";
 const note="Antallet billettkjøp ved billettkontoret økte i november. "+cited;
 const article="Ventetiden for billettkjøp ved billettkontoret ble kortere i november.";
 const headline="Flere billettkjøp og kortere ventetid er to ulike mål på driften av billettkontoret.";
 const hypothesis="En mulig forklaring på kortere ventetid er at billettkontoret fikk flere skranker.";
 const question="Avklar om flere skranker kan forklare kortere ventetid.";
 for(const [n,a,rationale,expected] of [
   [note+"\n\nRettelse: Billettkontoret fikk ikke flere skranker.",article,hypothesis,0],
   [note+"\n\nRettelse: Nabokontoret fikk ikke flere skranker.",article,hypothesis,1],
   ["Rettelse: Billettkontoret fikk ikke flere skranker.\n\n"+note,article,hypothesis,1],
   [note,article,hypothesis,1],
   [note+"\n\nRettelse: Billettkontoret fikk ikke flere skranker.",article,question,1]
 ]){
   const pair={note:n,article:a};
   const candidate={...observationCandidate({note,article},headline),causal_status:"interpretive",
     why_it_matters:rationale,uncertainty:"Ingen årsakssammenheng er dokumentert."};
   const {response}=await run([[candidate]],undefined,pair);
   assert.equal(response.synthesis.candidates.length,expected,JSON.stringify(response.validation_errors));
   if(!expected) assert.ok(response.validation_errors.includes("candidate:0:paired_causal_premise_corrected"));
 }
});

test("a corrected article premise is scoped to its own time period and cannot sneak into uncertainty",async()=>{
 const note="Flere leveranser kom inn til lageret i juni.";
 const quoted="Lageret hadde større bemanning i juni. Ventetiden på leveranser ble kortere i juni.";
 const headline="Flere leveranser og kortere ventetid på lageret må måles hver for seg.";
 const premise="Kortere ventetid kan skyldes at lageret hadde større bemanning i juni.";
 for(const [revision,expected] of [
   ["Korrigering: Lageret hadde ikke større bemanning i juni.",0],
   ["Korrigering: Lageret hadde ikke større bemanning i juli.",1],
   ["Oppdatert: Lageret hadde ikke større bemanning i juni.",0],
   ["Oppdatert: Lageret hadde større bemanning i juni.",1]
 ]){
   const pair={note,article:quoted+"\n\n"+revision};
   const candidate={...observationCandidate({note,article:quoted},headline),causal_status:"interpretive",uncertainty:premise};
   const {response,calls}=await run([[candidate]],undefined,pair);
   assert.equal(response.synthesis.candidates.length,expected,JSON.stringify(response.validation_errors));
   if(!expected) assert.match(calls[1].input[0].content,/paret|trekker tilbake premisset/u);
 }
});

test("a scoped seat recommendation must change when either source flips the decision",async()=>{
 const day="Familiekvelden 14. mars 2027";
 const makeNote=(n)=>`Til ${day} trengs ${n} sitteplasser i sal D.`;
 const makeArticle=(n,room="sal D")=>`Til ${day} har ${room} ${n} sitteplasser.`;
 const say=(fits,room="Sal D")=>`${room} har ${fits ? "" : "ikke "}nok sitteplasser til ${day}.`;
 for (const [note,quote,context,answer,wanted] of [
  [makeNote(24),makeArticle(28),"",say(true),1],
  [makeNote(24),makeArticle(24),"",say(true),1],
  [makeNote(24),makeArticle(21),"",say(true),0],
  [makeNote(30),makeArticle(28),"",say(true),0],
  [makeNote(30),makeArticle(28),"",say(false),1],
  [makeNote(24),makeArticle(28),"\n\nMen fire plasser er avsatt; avklar hvem som omfattes.",say(true),0],
  [makeNote(24),makeArticle(28,"sal E"),"",say(true),0],
  [makeNote(24),makeArticle(28),"",say(true,"Sal E"),0],
  [makeNote(24),makeArticle(22),"","Avklar om sal D har nok sitteplasser til "+day+".",1]
 ]) {
  const pair={note,article:quote+context};
  const candidate={...observationCandidate({note,article:quote},answer),
   abstraction:"Sitteplassbehovet bør vurderes mot den tilgjengelige kapasiteten.",
   why_it_matters:"Bekreft egnet rom før planen deles."};
  const {response,calls}=await run([[candidate]],undefined,pair);
  assert.equal(response.synthesis.candidates.length,wanted,JSON.stringify({answer,note,quote,context,errors:response.validation_errors}));
  if(!wanted) assert.match(calls[1].input[0].content,/paired_seat_decision/);
 }
});

test("a wrong seat decision can recover to a supported answer instead of only being blocked",async()=>{
 const pair={
   note:"For Leseferien 2027-08-01 trenger vi 16 sitteplasser i sal C.",
   article:"Det er 14 sitteplasser i sal C til Leseferien 1. august 2027."
 };
 const positive=observationCandidate(pair,"Sal C har nok sitteplasser til Leseferien 1. august 2027.");
 const negative={...positive,insight:"Sal C har ikke nok sitteplasser til Leseferien 1. august 2027."};
 const {response,calls}=await run([[positive],[negative]],undefined,pair);
 assert.equal(calls.length,2);
 assert.match(calls[1].input[0].content,/paired_seat_decision_wrong/);
 assert.deepEqual(response.synthesis.candidates,[negative]);
 assert.deepEqual(response.evidence_sources,[["note","article"]]);
});

test("the right seat decision does not license an old or swapped number in its explanation",async()=>{
 const pair={
   note:"Til Fortellerkvelden 17. april 2027 trengs 18 sitteplasser i sal B.",
   article:"Til Fortellerkvelden 17. april 2027 har sal B 19 sitteplasser."
 };
 const base=observationCandidate(pair,"Sal B har nok sitteplasser til Fortellerkvelden 17. april 2027.");
 for (const [words,expected] of [
   ["Sal B trenger 18 sitteplasser og har 19 sitteplasser.",1],
   ["Sal B trenger 18 sitteplasser og har 28 sitteplasser.",0],
   ["Sal B trenger 19 sitteplasser og har 18 sitteplasser.",0],
   ["Undersøk om kapasiteten kan økes til 28 sitteplasser.",1]
 ]) {
   const {response}=await run([[{...base,why_it_matters:words}]],undefined,pair);
   assert.equal(response.synthesis.candidates.length,expected,words);
   if(!expected) assert.ok(response.validation_errors.includes("candidate:0:paired_seat_decision_counts"));
 }
});

test("a transport recommendation follows the cited object width and doorway limit",async()=>{
 const buildNote=(width,event="Høstutstillingen")=>`Radioskapet til ${event} er ${width} cm bredt.`;
 const buildArticle=(limit,door="Sidedøra",event="Høstutstillingen")=>`${door} til ${event} tar gjenstander opptil ${limit} cm brede. Brede gjenstander skal via vareporten.`;
 const side="Bruk sidedøra til radioskapet på Høstutstillingen. Skapet får plass.";
 const other="Bruk vareporten til radioskapet på Høstutstillingen. Skapet er for bredt for sidedøra.";
 const open="Avklar om radioskapet kan fraktes gjennom sidedøra til Høstutstillingen.";
 for(const [note,quote,tail,answer,expected] of [
   [buildNote(86),buildArticle(88),"",side,1],
   [buildNote(88),buildArticle(88),"",side,1],
   [buildNote(91),buildArticle(88),"",side,0],
   [buildNote(86),buildArticle(83),"",side,0],
   [buildNote(91),buildArticle(88),"",other,1],
   [buildNote(86),buildArticle(88),"",other,0],
   [buildNote(86),buildArticle(88,"Hoveddøra"),"",side,0],
   [buildNote(86),buildArticle(88,"Sidedøra","Vårutstillingen"),"",side,0],
   [buildNote(86),buildArticle(88),"\n\nGrensen gjelder bare uten transportkasse.",side,0],
   [buildNote(86),buildArticle(83),"",open,1],
   [buildNote("86,2"),buildArticle("86,25"),"",side,1],
   [buildNote("86,3"),buildArticle("86,25"),"",side,0]
 ]) {
   const pair={note,article:quote+tail};
   const c={...observationCandidate({note,article:quote},answer),
     abstraction:"Bredden på skapet må vurderes mot åpningen.",why_it_matters:"Avklar inngangen før flyttingen.",
     uncertainty:"Dette gjelder bare bredden."};
   const {response,calls}=await run([[c]],undefined,pair);
   assert.equal(response.synthesis.candidates.length,expected,JSON.stringify({note,quote,tail,answer,errors:response.validation_errors}));
   if(!expected) assert.match(calls[1].input[0].content,/paired_width_decision/);
 }
});

test("a valid alternate transport route needs its own cited rule; retries can choose it",async()=>{
 const note="Flyttekassa til Formiddagsmarkedet er 107 cm bred.";
 const narrow="Bakdøra til Formiddagsmarkedet tar gjenstander opptil 105 cm brede.";
 const full=narrow+" Brede gjenstander skal via hallporten.";
 const make=(article,place)=>observationCandidate({note,article},`Bruk ${place} til flyttekassa på Formiddagsmarkedet.`);
 const pair={note,article:full};
 const result=await run([[make(full,"bakdøra")],[make(full,"hallporten")]],undefined,pair);
 assert.equal(result.calls.length,2);
 assert.deepEqual(result.response.synthesis.candidates,[make(full,"hallporten")]);
 for(const [a,quoted] of [[narrow,narrow],[full,narrow],[full+" Oppdatert grense: 112 cm.",full]]) {
   const {response}=await run([[make(quoted,"hallporten")]],undefined,{note,article:a});
   assert.equal(response.synthesis.candidates.length,0,JSON.stringify([a,quoted,response.validation_errors]));
   assert.ok(response.validation_errors.includes("candidate:0:paired_width_decision_needs_review"));
 }
});

test("a room recommendation verifies the deadline without treating earliest arrival as confirmed",async()=>{
 const event="Lesekvelden", day="12. november 2027";
 const on=(time,mode="har bekreftet oppmøte",date=day)=>`Lydteknikeren til ${event}${date?" "+date:""} ${mode} klokken ${time}.`;
 const rule=(time,op="innen",date=day,role="lydteknikeren")=>`${event}${date?" "+date:""} får hovedsalen hvis ${role} møter ${op} klokken ${time}. Ellers brukes sidesalen.`;
 const standard=`Bruk hovedsalen til ${event}. Lydteknikeren rekker fristen.`;
 const fallback=`Bruk sidesalen til ${event}. Fristen for hovedsalen kan ikke holdes med den oppgitte tiden.`;
 const question=`Avklar om lydteknikeren kan bekrefte oppmøte før fristen for ${event}.`;
 for(const [note,quote,tail,answer,expected] of [
   [on("17:40"),rule("17.45"),"",standard,1],
   [on("17:45"),rule("17.45"),"",standard,1],
   [on("17:45"),rule("17.45","før"),"",standard,0],
   [on("17:45"),rule("17.45","før"),"",fallback,1],
   [on("17:50"),rule("17.45"),"",standard,0],
   [on("17:40"),rule("17.35"),"",standard,0],
   [on("17:50"),rule("17.45"),"",fallback,1],
   [on("17:40","kan møte tidligst"),rule("17.45"),"",standard,0],
   [on("17:40","kan møte tidligst"),rule("17.45"),"",question,1],
   [on("17:50","kan møte tidligst"),rule("17.45"),"",fallback,1],
   [on("17:40","har bekreftet oppmøte",""),rule("17.45","innen",""),"",standard,0],
   [on("17:40","har bekreftet oppmøte","2027-11-13"),rule("17.45"),"",standard,0],
   [on("17:40"),rule("17.45","innen",day,"vakten"),"",standard,0],
   [on("17:40"),rule("17.45"),"\n\nRettelse: Fristen er flyttet til klokken 17.35.",standard,0]
 ]) {
   const pair={note,article:quote+tail};
   const c={...observationCandidate({note,article:quote},answer),
    abstraction:"Oppmøtetid må vurderes mot fristen.",
    why_it_matters:"Bekreft rommet før programmet deles.",uncertainty:"Dette gjelder oppmøtevilkåret."};
   const {response,calls}=await run([[c]],undefined,pair);
   assert.equal(response.synthesis.candidates.length,expected,JSON.stringify({note,quote,tail,answer,errors:response.validation_errors}));
   if(!expected) assert.match(calls[1].input[0].content,/paired_deadline_decision/);
 }
});

test("two independent facts and a generic overview are not a new conclusion",async()=>{
 const pair={note:"På fredagsseminaret har 18 deltakere meldt seg på.",article:"For fredagsseminaret har det lille rommet plass til 20 deltakere. Ved flere brukes sal B."};
 const answer={...recap,
  insight:"Fredagsseminaret har 18 deltakere, og det lille rommet har plass til 20 deltakere.",
  abstraction:"To opplysninger om seminaret.",why_it_matters:"Dette gir en oversikt.",
  evidence:Object.values(pair).map(quote=>({quote,role:"supports"}))
 };
 const plain=await run([[answer]],undefined,pair);
 assert.equal(plain.response.synthesis.candidates.length,0,JSON.stringify(plain.response.validation_errors));
 assert.ok(plain.response.validation_errors.includes("candidate:0:paired_summary_only"));
 for(const overrides of [
  {insight:"Det lille rommet dekker det oppgitte behovet for fredagsseminaret: 18 påmeldte innenfor 20 plasser."},
  {why_it_matters:"Sammenlign påmelding og kapasitet før rommet bestilles."},
  {why_it_matters:"Dette gir en oversikt over kapasiteten som kan brukes til å planlegge en terskel for bytte av rom."}
 ]){
  const useful=await run([[{...answer,...overrides}]],undefined,pair);
  assert.equal(useful.response.synthesis.candidates.length,1,JSON.stringify(useful.response.validation_errors));
 }
});

test("a two-sentence route recommendation binds measured width and limit to different fresh sources",async()=>{
 const note="Utstillingsskapet til Vårmessen er 92 cm bredt.";
 const quote="Lagerdøra til Vårmessen tar gjenstander opptil 100 cm brede. Større gjenstander skal via port 2.";
 const base="Bruk lagerdøra til Vårmessen. Utstillingsskapet på 92 cm er innenfor bredden på 100 cm.";
 const alternate="Bruk port 2 til Vårmessen. Utstillingsskapet på 108 cm er bredere enn lagerdøras 100 cm.";
 const wider=note.replace("92","108");
 const narrower=quote.replace("100","90");
 const cases=[
  [note,quote,base,1],
  [wider,quote,base,0],
  [note,narrower,base,0],
  [wider,quote,alternate,1],
  [note,narrower,alternate.replace("108","92").replace("100","90"),1],
  [note,quote,base.replace("92 cm","100 cm").replace("på 100 cm.","på 92 cm."),0],
  [wider,quote,alternate.replace("lagerdøras","hoveddøras"),0],
  [wider,quote.replace(" Større gjenstander skal via port 2.",""),alternate,0],
  [quote,wider,base,0],
  [quote,wider,alternate,1]
 ];
 for(const [note,article,insight,wanted] of cases) {
  const pair={note,article};
  const c={...observationCandidate(pair,insight),why_it_matters:"Velg inngang før utstillingsskapet flyttes."};
  const {response}=await run([[c]],undefined,pair);
  assert.equal(response.synthesis.candidates.length,wanted,JSON.stringify({note,article,insight,errors:response.validation_errors}));
  if(!wanted) assert.ok(response.validation_errors.some(code=>code.includes("paired_width_")));
 }
});

test("a verified exact width comparison does not depend on matching the doorway's vocabulary",async()=>{
 const note="Kassen til Høstmarkedet er 74,5 cm bred.";
 const article="Sidedøra til Høstmarkedet tar gjenstander opptil 75 cm brede.";
 const pair={note,article};
 const insight="Kassen på 74,5 cm er innenfor grensen på 75 cm.";
 for (const [claim,source,wanted] of [
  [insight,article,1],
  [insight,article.replace("75","74"),0],
  [insight+" Legg frem en oversikt over bemanning.",article,0],
  [insight,article+" Rettelse: grensen er 70 cm.",0],
 ]) {
  const c=observationCandidate({note,article:source},claim);
  const {response}=await run([[c]],undefined,{note,article:source});
  assert.equal(response.synthesis.candidates.length,wanted,JSON.stringify(response.validation_errors));
  if(wanted) assert.deepEqual(response.evidence_sources,[["note","article"]]);
 }
});

test("room advice uses current signup and room-limit roles, not a previous comparison",async()=>{
 const note="På søndagskurset har 16 deltakere meldt seg på.";
 const article="For søndagskurset har det lille rommet plass til 21 deltakere. Ved flere brukes sal C.";
 const fit="Behold det lille rommet til søndagskurset. De 16 deltakerne er innenfor kapasiteten på 21.";
 const over="Bruk sal C til søndagskurset. De 23 deltakerne får ikke plass når det lille rommet tar 21.";
 const more=note.replace("16","23"), less=article.replace("21","14");
 const cases=[
  [note,article,fit,1], [more,article,fit,0], [note,less,fit,0],
  [more,article,over,1], [note,less,over.replace("23","16").replace("21","14"),1],
  [note.replace("16","17"),article,fit,0],
  [note,article,fit.replace("16","21").replace("på 21.","på 16."),0],
  [note,article,fit.replace("søndagskurset","mandagskurset"),0],
  [note,article.replace("søndagskurset","mandagskurset"),fit,0],
  [more,article,over.replace("sal C","sal D"),0],
  [more,article.replace(" Ved flere brukes sal C.",""),over,0],
  [note,article+" Fire plasser er reservert.",fit,0],
  [article,more,over,1],
 ];
 for(const [note,article,insight,wanted] of cases){
  const pair={note,article};
  const c={...observationCandidate(pair,insight),why_it_matters:"Velg rom før kursprogrammet deles."};
  const {response}=await run([[c]],undefined,pair);
  assert.equal(response.synthesis.candidates.length,wanted,JSON.stringify({note,article,insight,errors:response.validation_errors}));
  if(!wanted) assert.ok(response.validation_errors.some(code=>code.includes("paired_signup_room_")));
 }
});

test("a dated room recommendation cannot reuse an old arrival time or deadline even when the room stays right",async()=>{
 const day="13. september 2027",event="Kunstkurset";
 const booked=(time,mode="har bekreftet oppmøte")=>`Kursholder til ${event} ${day} ${mode} klokken ${time}.`;
 const limit=(time,condition="innen")=>`${event} ${day} får sal C hvis kursholder møter ${condition} klokken ${time}. Ellers brukes sal D.`;
 const main=`Bruk sal C til ${event} ${day}. Kursholder har bekreftet klokken 17:10 og rekker fristen klokken 17:30.`;
 const late=`Bruk sal D til ${event} ${day}. Kursholder kan møte tidligst klokken 17.40, etter fristen klokken 17:30.`;
 const cases=[
  [booked("17:10"),limit("17:30"),main,{},1],
  [booked("17:15"),limit("17:30"),main,{},0],
  [booked("17:10"),limit("17:35"),main,{},0],
  [booked("17:15"),limit("17:35"),main.replace("17:10","17:15").replace("17:30","17:35"),{},1],
  [booked("17:10"),limit("17:30"),main.replace("17:10","17:30").replace("klokken 17:30.","klokken 17:10."),{},0],
  [booked("17:10"),limit("17:30"),main.replace("Kursholder","Vakten"),{},0],
  [booked("17:40","kan møte tidligst"),limit("17:30"),late,{},1],
  [booked("17:40","kan møte tidligst"),limit("17:30"),late.replace("kan møte tidligst","har bekreftet"),{},0],
  [booked("17:30"),limit("17:30","før"),late.replace("kan møte tidligst","har bekreftet").replace("17.40","17.30"),{},0],
  [booked("17:10"),limit("17:30"),main,{uncertainty:"Kursholder har bekreftet klokken 17:25 og rekker fristen klokken 17:30."},0],
 ];
 for(const [note,article,insight,override,wanted] of cases){
   const pair={note,article};
   const c={...observationCandidate(pair,insight),why_it_matters:"Bekreft rommet før kursprogrammet deles.",...override};
   const {response}=await run([[c]],undefined,pair);
   assert.equal(response.synthesis.candidates.length,wanted,JSON.stringify({note,article,insight,override,errors:response.validation_errors}));
   if(!wanted) assert.ok(response.validation_errors.some(code=>code.includes("paired_deadline_decision_")));
 }
});

test("undated course excerpts can support confirmation, not a booking instruction",async()=>{
 const note="Høstmøtet har avtalt med foredragsholder at hun kan komme tidligst klokken 18.";
 const article="Høstmøtet får hovedsalen hvis foredragsholder kommer innen klokken 18. Ellers brukes sal D.";
 for(const [insight,wanted] of [
  ["Bruk hovedsalen til Høstmøtet. Foredragsholder kan komme klokken 18 og rekker fristen klokken 18.",0],
  ["Avklar om foredragsholder har bekreftet klokken 18 før hovedsalen bestilles.",1],
 ]){
   const pair={note,article};
   const c={...observationCandidate(pair,insight),why_it_matters:"Bekreft rommet før programmet deles."};
   const {response}=await run([[c]],undefined,pair);
   assert.equal(response.synthesis.candidates.length,wanted,JSON.stringify(response.validation_errors));
   if(!wanted) assert.ok(response.validation_errors.includes("candidate:0:paired_deadline_decision_needs_review"));
 }
});

test("a scoped arrival question recognizes a Norwegian role inflection but not a different room or event",async()=>{
 const note="Kursleder til Årsmøtet 2027-11-03 kan møte tidligst klokken 17:10.";
 const article="Årsmøtet 3. november 2027 får møterom D hvis kursleder møter innen klokken 17:25. Ellers brukes sal E.";
 const question="Avklar om kurslederen kan bekrefte oppmøte før fristen for møterom D.";
 const exact=question.replace("kurslederen","kursleder");
 const scoped=question.replace("oppmøte før","oppmøte til Årsmøtet 3. november 2027 før");
 for (const [n,a,insight,wanted] of [
  [note,article,question,1], [note,article,exact,1], [note,article,scoped,1],
  [note,article,question.replace("møterom D","Årsmøtet"),1],
  [note,article,scoped.replace("møterom D","Årsmøtet"),0],
  [note,article,exact.replace("møterom D","møterom X"),0],
  [note,article,exact.replace("møterom D","sal E"),0],
  [note,article,exact.replace("kursleder","vaktleder"),0],
  [note,article,scoped.replace("3. november","4. november"),0],
  [note,article,scoped.replace("Årsmøtet","Samlingen"),0],
  [note,article.replace("3. november","4. november"),exact,0],
  [note,article+" Rettelse: Fristen er flyttet.",exact,0],
  [note,article,question+" Bestill møterom D uten bekreftelse.",0],
 ]){
  const pair={note:n,article:a};
  const c={...observationCandidate(pair,insight),why_it_matters:"Bekreft rommet før programmet deles."};
  const {response}=await run([[c]],undefined,pair);
  assert.equal(response.synthesis.candidates.length,wanted,JSON.stringify({n,a,insight,errors:response.validation_errors}));
  if(wanted) assert.deepEqual(response.evidence_sources,[["note","article"]]);
 }
});

test("room advice varies by source deadline, not the instruction's wording",async()=>{
 const day="18. oktober 2027",event="Høstmøtet";
 const note=(time,mode="har bekreftet oppmøte")=>`Møteleder til ${event} ${day} ${mode} klokken ${time}.`;
 const article=`${event} ${day} får møterom H hvis møteleder møter innen klokken 10:40. Ellers brukes møterom K.`;
 const room=(verb,r,extra="")=> `${verb} møterom ${r} til ${event} ${day}.${extra ? " "+extra : ""}`;
 const cases=[
 ["control-on-time",note("10:30"),article,room("Bruk","H"),1],
 ["control-late",note("10:53"),article,room("Bruk","K"),1],
 ["choose-on-time",note("10:30"),article,room("Velg","H"),1],
 ["choose-late",note("10:53"),article,room("Velg","K"),1],
 ["book-on-time",note("10:30"),article,room("Bestill","H"),1],
 ["book-late",note("10:53"),article,room("Bestill","K"),1],
 ["choose-wrong",note("10:30"),article,room("Velg","K"),0],
 ["book-wrong",note("10:53"),article,room("Bestill","H"),0],
 ["use-unconfirmed",note("10:30","kan møte tidligst"),article,room("Bruk","H"),0],
 ["choose-unconfirmed",note("10:30","kan møte tidligst"),article,room("Velg","H"),0],
 ["book-unconfirmed",note("10:30","kan møte tidligst"),article,room("Bestill","H"),0],
 ["book-stale-time",note("10:30"),article,room("Bestill","H","Møteleder har bekreftet klokken 10:20 og rekker fristen klokken 10:40."),0],
 ["book-later-cutoff",note("10:53"),article.replace("10:40","10:55"),room("Bestill","K"),0],
 ["book-other-day",note("10:30"),article.replace("18. oktober","19. oktober"),room("Bestill","H"),0],
 ["reserve-on-time",note("10:30"),article,room("Reserver","H"),1],
 ["set-aside-late",note("10:53"),article,room("Sett av","K"),1],
 ["reserve-wrong",note("10:53"),article,room("Reserver","H"),0],
 ["set-aside-wrong",note("10:53"),article,room("Sett av","H"),0],
 ["confirmed-vs-negated",note("10:30","har ikke bekreftet oppmøte"),article,room("Bestill","H"),0],
 ["confirmed-vs-canceled",note("10:30").replace("har bekreftet oppmøte klokken 10:30","har avlyst oppmøte klokken 10:30"),article,room("Bestill","H"),0],
 ["book-after-correction",note("10:30")+" Rettelse: Møteleder har trukket bekreftelsen.",article,room("Bestill","H"),0],
 ];
 for(const [id,n,a,insight,wanted] of cases){
   const pair={note:n,article:a};
   const c={...observationCandidate(pair,insight),why_it_matters:"Bruk oppmøtet til å velge møterom før programmet deles."};
   const {response}=await run([[c]],undefined,pair);
   assert.equal(response.synthesis.candidates.length,wanted,JSON.stringify({id,errors:response.validation_errors}));
   if(!wanted) assert.ok(response.validation_errors.some(code=>code.includes("paired_deadline_decision_")),id);
 }
});

test("unseen wording and revised times change venue advice consistently",async()=>{
 const day="6. februar 2028",event="Åpningsseminaret";
 const n=(time,mode="har bekreftet oppmøte")=>`Programleder til ${event} 2028-02-06 ${mode} klokken ${time}.`;
 const a=(time,op="innen")=>`${event} ${day} får sal F hvis programleder møter ${op} klokken ${time}. Ellers brukes sal G.`;
 const advice=(verb,r)=>`${verb} sal ${r} til ${event} ${day}.`;
 const cases=[
 ["exact-inclusive",n("19:20"),a("19:20"),advice("Reserver","F"),1],
 ["exact-strict-fallback",n("19:20"),a("19:20","før"),advice("Reserver","G"),1],
 ["exact-strict-no-main",n("19:20"),a("19:20","før"),advice("Reserver","F"),0],
 ["shift-closes-window",n("19:20"),a("19:15"),advice("Sett av","F"),0],
 ["change-note-moves-room",n("19:25"),a("19:20"),advice("Velg","G"),1],
 ["no-commitment",n("19:03","kan møte tidligst"),a("19:20"),advice("Bestill","F"),0],
 ["cautious-part",n("19:03","kan møte tidligst"),a("19:20"),"Avklar om programlederen kan bekrefte oppmøte før fristen for sal F.",1],
 ["cautious-wrong-room",n("19:03","kan møte tidligst"),a("19:20"),"Avklar om programlederen kan bekrefte oppmøte før fristen for sal P.",0],
 ["cautious-plus-unsupported",n("19:03","kan møte tidligst"),a("19:20"),"Avklar om programlederen kan bekrefte oppmøte før fristen for sal F. Programlederen har bekreftet.",0],
 ["cautious-other-role",n("19:03","kan møte tidligst"),a("19:20"),"Avklar om vaktsjefen kan bekrefte oppmøte før fristen for sal F.",0],
 ["stale-explanation",n("19:10"),a("19:20"),advice("Reserver","F")+" Programleder har bekreftet klokken 19:00 og rekker fristen klokken 19:20.",0],
 ["manual-policy-review",n("19:10"),a("19:20").replace("får","kan få"),advice("Sett av","F"),0],
 ["wrong-event",n("19:10"),a("19:20").replace(event,"Vintermøtet"),advice("Velg","F"),0]
 ];
 for(const [id,note,article,insight,wanted] of cases){
  const pair={note,article};
  const c={...observationCandidate(pair,insight),why_it_matters:"Bruk oppmøtet til å velge sal før programmet deles."};
  const {response}=await run([[c]],undefined,pair);
  assert.equal(response.synthesis.candidates.length,wanted,JSON.stringify({id,errors:response.validation_errors}));
 }
});
