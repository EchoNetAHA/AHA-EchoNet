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
