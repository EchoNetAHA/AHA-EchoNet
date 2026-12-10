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
