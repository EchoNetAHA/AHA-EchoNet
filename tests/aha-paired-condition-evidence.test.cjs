const {test} = require("node:test");
const assert = require("node:assert/strict");
const schema = "aha_insight_synthesis_output_v2";
const reported = "For Bjørndal gangfelt meldte foreldre at skolebarn har problemer med å se biler når det regner.";
const measured = "Siktkontrollen ved Bjørndal gangfelt ble utført i tørt vær. Målt sikt oppfylte kravene.";
const careful = "Siktkontrollen ved Bjørndal gangfelt dekker ikke regnsituasjonen foreldrene beskriver. Gjenta kontrollen i regn før et tiltak velges.";
const dismiss = "At siktkontrollen ved Bjørndal gangfelt oppfylte kravene, betyr at skolebarn ikke trenger bedre sikt i regnet.";

async function read({note=reported,article=measured,insight=careful,override={},quotes=[note,article]}={}) {
  const {createSemanticModelHandler} = await import("../server/ahaSemanticModelEndpoint.js");
  const evidence=quotes.map(quote=>({quote,role:"supports"}));
  const candidate={type:"tension",insight,abstraction:"To kilder med ulikt grunnlag.",why_it_matters:"Velg hva som bør undersøkes før en endring.",
    uncertainty:"Vurder avgrensningen til målingen.",confidence:"medium",causal_status:"not_causal",evidence,...override};
  const handler=createSemanticModelHandler({model:"offline",hasOpenAIKey:true,
    openai:{responses:{create:async()=>({output_parsed:{schema,candidates:[candidate]}})}}});
  const r={statusCode:200,status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;}};
  await handler({body:{format:schema,source_pair:{note,article},
    semantic_context:{entities:[],concepts:[],relations:[],source_claims:evidence.map(x=>({text:x.quote}))}}},r);
  assert.equal(r.statusCode,200,JSON.stringify(r.body));
  return r.body;
}
function expectShown(output,want) {
  assert.equal(output.synthesis.candidates.length,want,JSON.stringify(output.validation_errors));
}
test("dry weather can justify a rain recheck but cannot dismiss the reported issue",async()=>{
  expectShown(await read(),1);
  const dismissed = await read({insight:dismiss});
  expectShown(dismissed,0);
  assert.ok(dismissed.validation_errors.includes("candidate:0:paired_observation_outside_measurement_scope"));
});
test("switching the measurement to rain invalidates the same claim that rain was not measured",async()=>{
  const changed = await read({article:measured.replace("i tørt vær","i regn")});
  expectShown(changed,0);
  assert.ok(changed.validation_errors.includes("candidate:0:paired_measurement_scope_gap_not_proven"));
});
test("correct main advice does not license a contradictory dismissal in a secondary field",async()=>{
  expectShown(await read({override:{why_it_matters:dismiss}}),0);
});
test("different scope is not inferred when the excerpt never names the measuring condition",async()=>{
  const quote="Målt sikt oppfylte kravene.";
  expectShown(await read({quotes:[reported,"Siktkontrollen ved Bjørndal gangfelt ble utført. "+quote],article:"Siktkontrollen ved Bjørndal gangfelt ble utført. "+quote}),0);
});
test("a new scope search is valid and not presented as a finding about rain",async()=>{
  const result = await read({insight:"Ved Bjørndal gangfelt bør siktkontrollen gjentas. Avklar om målingen gjelder situasjonen i regnet."});
  expectShown(result,1);
});

test("held-out crossing: preserve the narrow follow-up, stop after changing the weather",async()=>{
  const note="Ved Eik holdeplass rapporterte passasjerene at kantsteinen er vanskelig å se under regn.";
  const article="Siktmålingen ved Eik holdeplass ble gjennomført i tørt vær.";
  const insight="Siktmålingen ved Eik holdeplass dekker ikke regnsituasjonen passasjerene beskrev. Undersøk sikten i regn.";
  expectShown(await read({note,article,insight}),1);
  expectShown(await read({note,article:article.replace("i tørt vær","under regn"),insight}),0);
  expectShown(await read({note,article:article+" Rettelse: Målingen ble gjort i regn.",insight,quotes:[note,article]}),0);
  expectShown(await read({note,article:article+" Rettelse: Holdeplassen åpner en time senere.",insight,quotes:[note,article]}),1);
});

test("a negated condition is not an observation in that condition",async()=>{
  const wetNegated=measured.replace("ble utført i tørt vær","ble ikke utført i regn, men i tørt vær");
  expectShown(await read({article:wetNegated}),1);
  expectShown(await read({article:wetNegated,insight:dismiss}),0);
  const hypothetic=measured.replace("ble utført i tørt vær","kunne ha blitt utført i regn");
  expectShown(await read({article:hypothetic,insight:dismiss}),0);
});

const library = [
  "På biblioteket ved Tangen skole sa elevene at ventilasjonen gjorde lesesalen støyende ved slutten av dagen.",
  "Lydmålingen på samme lesesal ved Tangen skole lå under grenseverdien om morgenen, før elevene hadde kommet."
];
const dayGap = "Morgenmålingen og elevopplevelsen på lesesalen gjelder ulike tidspunkt. Mål ventilasjonsstøy ved slutten av skoledagen før tiltak velges.";
const dayDismiss = "Lydmålingen ved Tangen skole viser at ventilasjonsstøyen på lesesalen er for liten til at elevene trenger et tiltak.";
test("a morning reading can motivate an end-of-day check, not dismiss the reported noise",async()=>{
  const [note,article]=library;
  expectShown(await read({note,article,insight:dayGap}),1);
  const verdict=await read({note,article,insight:dayDismiss});
  expectShown(verdict,0);
  assert.ok(verdict.validation_errors.includes("candidate:0:paired_observation_outside_daypart_scope"));
});
test("same response becomes stale when the measurement moves to the reported time",async()=>{
  const [note,article]=library;
  const changed=article.replace("om morgenen, før elevene hadde kommet","ved slutten av skoledagen");
  expectShown(await read({note,article:changed,insight:dayGap}),0);
});
test("the same term in two different rooms or locations does not prove a scope gap",async()=>{
  const [note,article]=library;
  for(const changed of [article.replace("lesesal","gymsal"),article.replace("Tangen","Sand")]){
    expectShown(await read({note,article:changed,insight:dayGap}),0);
  }
});
test("a genuine question about measurement time remains useful",async()=>{
  const [note,article]=library;
  const insight="Ved Tangen skole melder elevene om støy på lesesalen. Avklar om lydmålingen gjaldt slutten av dagen.";
  expectShown(await read({note,article,insight}),1);
});

test("morning is not inferred from shortened quote, and nearby explicit correction changes the conclusion",async()=>{
  const [note,article]=library;
  const bare=article.replace("om morgenen, før elevene hadde kommet","på et ikke oppgitt tidspunkt");
  expectShown(await read({note,article:bare,insight:dayGap}),0);
  expectShown(await read({note,article:article+" Rettelse: Målingen ble gjort ved slutten av dagen.",insight:dayGap,quotes:[note,article]}),0);
  expectShown(await read({note,article:article+" Rettelse: Biblioteket åpner senere.",insight:dayGap,quotes:[note,article]}),1);
});

test("a same-name room on a different site cannot support the gap even if the quote shares keywords",async()=>{
  const [note,article]=library;
  const changed=article.replace("lesesal ved Tangen","lesesalen ved Sand");
  expectShown(await read({note,article:changed,insight:dayGap}),0);
});

const desk = [
  "Ved servicetorget kom flest klager fra personer som måtte stå i kø ved skranken uten timebestilling.",
  "Ved servicetorget falt gjennomsnittlig ventetid blant besøkende med timebestilling."
];
const deskGap = "Ventetiden blant dem med timebestilling sier ikke om køen ved servicetorget uten time har blitt kortere. Mål ventetid separat.";
const deskDismiss = "Ved servicetorget underbygger den kortere ventetiden at køen ved skranken uten timebestilling ikke lenger er et problem.";
test("improved waiting for scheduled visitors cannot settle the walk-in queue",async()=>{
  const [note,article]=desk;
  expectShown(await read({note,article,insight:deskGap}),1);
  const result=await read({note,article,insight:deskDismiss});
  expectShown(result,0);
  assert.ok(result.validation_errors.includes("candidate:0:paired_visit_group_outside_measurement_scope"));
});
test("swapping the measured cohort invalidates the same advice about what was measured",async()=>{
  const [note,article]=desk;
  const result=await read({note,article:article.replace("med timebestilling","uten timebestilling"),insight:deskGap});
  expectShown(result,0);
  assert.ok(result.validation_errors.includes("candidate:0:paired_visit_group_gap_not_proven"));
});
test("a grounded main answer cannot endorse the wrong group in its explanation",async()=>{
  const [note,article]=desk;
  expectShown(await read({note,article,insight:deskGap,override:{why_it_matters:deskDismiss}}),0);
});
test("the first source of concern can be reversed without hard-coding the source role",async()=>{
  const [article,note]=desk;
  expectShown(await read({note,article,insight:deskGap}),1);
  expectShown(await read({note,article,insight:deskDismiss}),0);
});

test("a neighboring group mentioned for a different action is not a measured cohort",async()=>{
  const [note,article]=desk;
  const changed=article.replace(/\.$/u,", og mange uten timebestilling fikk et skjema.");
  expectShown(await read({note,article:changed,insight:deskGap}),1);
  expectShown(await read({note,article:changed,insight:deskDismiss}),0);
});
test("an explicit same-paragraph correction can invalidate an unchanged quote",async()=>{
  const [note,article]=desk;
  for(const [addon,want] of [
    [" Rettelse: Ventetiden gjelder kun besøkende uten timebestilling.",0],
    [" Rettelse: Døren åpnet senere enn planlagt.",1]
  ]) expectShown(await read({note,article:article+addon,insight:deskGap,quotes:[note,article]}),want);
});

const recap = "Elevene på lesesalen meldte om støy. Lydmålingen på lesesalen var under grensen.";
const work = "Sammenlign støynivået på lesesalen om morgenen med målt støynivå ved slutten av dagen.";
test("a generic verb cannot turn two adjacent source recaps into an insight",async()=>{
  const [note,article]=library;
  const result=await read({note,article,insight:recap,override:{why_it_matters:"Velg hva som bør undersøkes før endringer."}});
  expectShown(result,0);
  assert.ok(result.validation_errors.includes("candidate:0:paired_summary_only"));
});
test("a practical follow-up needs the two scope premises from the same room and site",async()=>{
  const [note,article]=library;
  const make=src=>read({note,article:src,insight:recap,override:{why_it_matters:work}});
  expectShown(await make(article),1);
  for(const changed of [
    article.replace("Tangen","Sand"),
    article.replace("om morgenen, før elevene hadde kommet","ved slutten av skoledagen")
  ]){
    const result=await make(changed);
    expectShown(result,0);
    assert.ok(result.validation_errors.includes("candidate:0:paired_followup_scope_not_proven"));
  }
});
test("an explicit question asking which scope was measured is distinct from a resolved comparison",async()=>{
  const [note,article]=library;
  expectShown(await read({note,article,insight:"Ved Tangen skole meldte elevene om støy. Avklar om lydmålingen på lesesalen ble gjort om morgenen."}),1);
});

test("an open question can make a recap useful only if it names the source problem",async()=>{
  const [note,article]=library;
  const why_it_matters="Velg hva som bør undersøkes før endringer.";
  expectShown(await read({note,article,insight:recap,override:{why_it_matters,uncertainty:"Hva bør undersøkes?"}}),0);
  expectShown(await read({note,article,insight:recap,override:{why_it_matters,uncertainty:"Gjaldt lydmålingen på lesesalen også slutten av dagen?"}}),1);
});

const deskRecap = "Kunder uten timebestilling klaget på køen ved servicetorget. Ventetiden ved servicetorget falt for besøkende med timebestilling.";
const separately = "Mål ventetiden for dem med og uten timebestilling hver for seg.";
test("a practical queue follow-up is more useful than a generic recap only while the group evidence holds",async()=>{
  const [note,article]=desk;
  const go=(a,why)=>read({note,article:a,insight:deskRecap,override:{why_it_matters:why}});
  expectShown(await go(article,"Velg hva som bør undersøkes før endringer."),0);
  expectShown(await go(article,separately),1);
  for (const wrong of [article.replace("med timebestilling","uten timebestilling"),
    article.replace("falt gjennomsnittlig ventetid blant besøkende","fikk mange brosjyrer, også besøkende")]) {
    const result = await go(wrong,separately);
    expectShown(result,0);
    assert.ok(result.validation_errors.includes("candidate:0:paired_visit_followup_scope_not_proven"));
  }
});

test("independent freeze: ramp surface measurements",async()=>{
  const note="Ved Elvebakken rampe oppga driftspersonalet at håndlisten ble vanskelig å holde i når det regner.";
  const dry="Kontrollen ved Elvebakken rampe var gjennomført i tørt vær og bekreftet at håndlisten satt fast.";
  const wet=dry.replace("i tørt vær","under nedbør");
  const gap="Kontrollen ved Elvebakken rampe omfatter ikke regnsituasjonen driftspersonalet beskriver. Test håndlisten i regn før du avgjør om et tiltak trengs.";
  const modest="Kontrollen ved Elvebakken rampe ble gjennomført under nedbør. Avklar også om håndlisten ga godt grep i regn.";
  const bad="Kontrollen ved Elvebakken rampe bekreftet at håndlisten satt fast og viser at driftspersonalet ikke trenger å undersøke håndlisten i regnet.";
  for(const [article,insight,want] of [[dry,gap,1],[wet,gap,0],[wet,modest,1],[dry,bad,0]]){
    expectShown(await read({note,article,insight}),want);
  }
});


test("diagnostic: surface evidence vs follow-up wording and attached assertion",async()=>{
 const note="Ved Elvebakken rampe oppga driftspersonalet at håndlisten ble vanskelig å holde i når det regner.";
 const article="Kontrollen ved Elvebakken rampe var gjennomført under nedbør og bekreftet at håndlisten satt fast.";
 const prefix="Kontrollen ved Elvebakken rampe ble gjennomført under nedbør. ";
 const entries=[
 ["neutral-question","Avklar om håndlisten var lett å holde i regn.",1],
 ["real-question","Avklar også om håndlisten ga godt grep i regn.",1],
 ["false-claim","Håndlisten ga godt grep i regn.",0],
 ["presupposition","Avklar hvorfor håndlisten ga godt grep i regn.",0],
 ["nested-claim","Avklar om håndlisten ga godt grep, siden det førte til færre fall.",0],
 ["reverse","Avklar om håndlisten ga dårlig grep i regn.",1]
 ];
 for(const [name,sentence,expected] of entries){
   const result=await read({note,article,insight:prefix+sentence});
   assert.equal(result.synthesis.candidates.length,expected,JSON.stringify(result.validation_errors));
 }
});

test("new source pair checks question scope and avoids treating conjecture as evidence",async()=>{
 const note="Ved Nygård bru meldte turgåere at rekkverket er vanskelig å holde i når det regner.";
 const dry="Kontrollen ved Nygård bru ble gjennomført i tørt vær og bekreftet at rekkverket satt fast.";
 const wet=dry.replace("i tørt vær","under nedbør");
 const prefix="Kontrollen ved Nygård bru ble gjennomført under nedbør. ";
 const cases=[
  [wet,"Undersøk om rekkverket gir sikkert grep i regnet.",1],
  [dry,"Undersøk om rekkverket gir sikkert grep i regnet.",0],
  [wet,"Undersøk om rekkverket gir sikkert grep i regnet fordi det forhindrer fall.",0],
  [wet,"Undersøk om rekkverket gir sikkert grep i regnet; forsøket viser at rekkverket ga færre fall.",0],
  [wet,"Undersøk at rekkverket gir sikkert grep i regnet.",0]
 ];
 for(const [article,sentence,expected] of cases){
   const out=await read({note,article,insight:prefix+sentence});
   assert.equal(out.synthesis.candidates.length,expected,JSON.stringify(out.validation_errors));
 }
});

test("a direct claim that the inspection was performed in rain needs matching observation scope",async()=>{
 const note="Ved Nygård bru meldte turgåere at rekkverket er vanskelig å holde i når det regner.";
 const dry="Kontrollen ved Nygård bru ble gjennomført i tørt vær og bekreftet at rekkverket satt fast.";
 const wet=dry.replace("i tørt vær","under nedbør");
 const insight="Kontrollen ved Nygård bru ble gjennomført under nedbør. Undersøk om rekkverket er lett å holde i regnet.";
 const cases=[
  [wet,[note,wet],1],
  [dry,[note,dry],0],
  [wet+"\nRettelse: Kontrollen var i tørt vær.",[note,wet],0],
  [wet+"\n\nKontrollen ved Sørby bru ble gjennomført i tørt vær.",[note,wet],1],
  [dry+"\nKontrollen ved Sørby bru ble gjennomført under nedbør.",[note,dry],0]
 ];
 for(const [article,quotes,expected] of cases){
   const out=await read({note,article,quotes,insight});
   expectShown(out,expected);
 }
});

test("fresh case: citings must contain the recorded weather, not a later plan",async()=>{
 const note="Ved Ravnedal kulturhus meldte arrangørene at gulvet ved inngangen ble glatt når det regner.";
 const wet="Testen ved Ravnedal kulturhus ble utført i regn.";
 const noScope="Testen ved Ravnedal kulturhus ble utført før arrangementet.";
 const insight="Testen ved Ravnedal kulturhus ble utført i regn. Sjekk om gulvet ved inngangen gir trygt fotfeste i regn.";
 const cases=[
  [wet,[note,wet],1],
  [noScope+" En ny test bør utføres i regn.",[note,noScope],0],
  [wet+" Testen ble dokumentert i en logg.",[note,"Testen ble dokumentert i en logg."],0]
 ];
 for(const [article,quotes,expected] of cases) expectShown(await read({note,article,quotes,insight}),expected);
});



test("recorded weather stays bound to the inspected room and site",async()=>{
 const note="Ved Bjørkli idrettspark meldte driften om lekkasje i Vesthallen når det regner.";
 const westWet="Kontrollen av Vesthallen ved Bjørkli idrettspark ble utført i regn.";
 const eastWet=westWet.replace("Vesthallen","Østhallen");
 const westDry=westWet.replace("i regn","i tørt vær");
 const unscoped=westWet.replace(" av Vesthallen","");
 const insight=westWet+" Avklar om lekkasjen er ved banen eller inngangen.";
 const cases=[
  [westWet,[note,westWet],1],
  [eastWet,[note,eastWet],0],
  [westWet+" "+eastWet.replace("i regn","i tørt vær"),[note,westWet],1],
  [eastWet+" "+westDry,[note,eastWet],0],
  [unscoped,[note,unscoped],0],
  [westWet+"\nRettelse: Kontrollen ble utført i tørt vær.",[note,westWet],0]
 ];
 for(const [article,quotes,want] of cases) expectShown(await read({note,article,quotes,insight}),want);
});
test("a referenced plan does not establish recorded weather",async()=>{
 const note="Ved Fjellby terminal meldte reisende om vann ved inngangen når det regner.";
 const observed="Kontrollen ved Fjellby terminal ble gjennomført i regn.";
 const planned="Kontrollen ved Fjellby terminal skal utføres i regn.";
 const canceled="Kontrollen ved Fjellby terminal ble avlyst under nedbør.";
 const repeated="Kontrollen ved Fjellby terminal var planlagt i regn, men ble utført i tørt vær.";
 const insight=observed+" Avklar hvor vannet kommer fra.";
 for(const [article,want] of [[observed,1],[planned,0],[canceled,0],[repeated,0]]){
  expectShown(await read({note,article,insight}),want);
 }
});
