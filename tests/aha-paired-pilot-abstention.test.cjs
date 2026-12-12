const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const source=fs.readFileSync(path.join(__dirname,"../js/ahaPairedPilot.js"),"utf8");
function element() {
  return {handlers:{},textContent:"",value:"",hidden:false,disabled:false,
    addEventListener(name,callback){this.handlers[name]=callback;},replaceChildren(){}};
}
async function evaluate(validation_status,validation_errors,ok=true) {
  const nodes=new Map();
  const pick=id=>{ if(!nodes.has(id)) nodes.set(id,element()); return nodes.get(id); };
  let requests=0;
  const response={ok:true,validation_status,validation_errors,synthesis:{candidates:[]},
    policy:{persistent_write:false,canonical_write:false,chamber_write:false,meta_write:false}};
  vm.runInNewContext(source,{
    document:{getElementById:pick},location:{search:"?modell=1"},URLSearchParams,AbortController,
    window:{AHA_AGENT_API:"https://aha.invalid"},fetch:async()=>{requests++;return {ok,json:async()=>response};}
  });
  pick("note").value="Notatet beskriver åpningstider og kø ved inngangen.";
  pick("article").value="Artikkelen angir hva som ble målt ved inngangen.";
  await pick("sources").handlers.submit({preventDefault(){}});
  assert.equal(requests,1);
  assert.equal(pick("result").hidden,true);
  assert.equal(pick("evidence").textContent,"");
  return pick("status").textContent;
}
test("mapped abstention reasons give a next step without exposing raw output",async()=>{
  assert.match(await evaluate("blocked",["candidate:0:paired_support_missing:article"]),/Finn ett relevant utdrag fra hver kilde/);
  assert.match(await evaluate("blocked",["candidate:0:paired_typed_annual_visible_qualification"]),/sjekk om tallene gjelder samme gruppe/iu);
  assert.match(await evaluate("blocked",["candidate:0:paired_summary_only"]),/hva den ene kilden endrer/iu);
  assert.match(await evaluate("blocked",["candidate:0:paired_timing_difference_incorrect"]),/sjekk klokkeslett, dato og sted/iu);
  const unknown=await evaluate("blocked",["uhåndtert detalj fra leverandøren"]);
  assert.match(unknown,/Ingen innsikt vises/);
  assert.doesNotMatch(unknown,/leverandøren/);
  assert.match(await evaluate("passed",[]),/Ingen godt nok underbygd innsikt/);
  assert.match(await evaluate("blocked",[],false),/Modellen svarte ikke/);
});

test("comparisons give concrete next steps for missing measurements and inconsistent scope",async()=>{
  assert.match(await evaluate("blocked",["candidate:0:paired_bus_gap_not_supported"]),/begge fylkene.*begge årene/iu);
  assert.match(await evaluate("blocked",["candidate:0:paired_bus_annual_values_not_supported"]),/samme fylke.*samme type bussruter/iu);
  assert.match(await evaluate("blocked",["candidate:0:paired_annual_values_not_supported"]),/verdi og år.*samme serie/iu);
  assert.match(await evaluate("blocked",["candidate:0:paired_annual_coverage_unclear"]),/fritidsboliger.*begge tallene/iu);
  assert.match(await evaluate("blocked",["candidate:0:paired_energy_measure_not_supported"]),/strøm.*samlet energi/iu);
  assert.match(await evaluate("blocked",["candidate:0:paired_typed_annual_change_incorrect"]),/beregn forskjellen på nytt/iu);
  assert.match(await evaluate("blocked",["candidate:0:paired_typed_annual_visible_correction"]),/rettelse.*eldre tallet/iu);
});

test("condition mismatches suggest what to check in the sources",async()=>{
  assert.match(await evaluate("blocked",["candidate:0:paired_observation_outside_measurement_scope"]),/været.*målingen.*situasjonen/iu);
  assert.match(await evaluate("blocked",["candidate:0:paired_measurement_scope_gap_not_proven"]),/hvilket vær.*begge kildene/iu);
});

test("a time-of-day mismatch tells the reader what to verify",async()=>{
  assert.match(await evaluate("blocked",["candidate:0:paired_observation_outside_daypart_scope"]),/samme tidspunkt.*situasjonen/iu);
  assert.match(await evaluate("blocked",["candidate:0:paired_measurement_daypart_gap_not_proven"]),/både sted og tidspunkt/iu);
});

test("wait-time scope prompts an independent check of both groups",async()=>{
  for(const reason of ["paired_visit_group_outside_measurement_scope","paired_visit_group_gap_not_proven"]){
    assert.match(await evaluate("blocked",["candidate:0:"+reason]),/med og uten timebestilling/iu);
  }
});

test("a proposed control tells the user which evidence is missing",async()=>{
  assert.match(await evaluate("blocked",["candidate:0:paired_followup_scope_not_proven"]),/samme rom.*begge tidspunktene/iu);
});

test("a proposed queue follow-up names the same desk and the two customer groups",async()=>{
  assert.match(await evaluate("blocked",["candidate:0:paired_visit_followup_scope_not_proven"]),/samme servicested.*med og uten timebestilling/iu);
});

test("equal rounded numbers are explained without asserting no change",async()=>{
  assert.match(await evaluate("blocked",["candidate:0:paired_typed_annual_equality_precision_unclear"]),/avrundede tall.*uavrundede tall/iu);
});

test("statistical significance needs the actual test result",async()=>{
  assert.match(await evaluate("blocked",["candidate:0:paired_typed_annual_test_result_not_cited"]),/statistiske testen.*like/iu);
});

test("an unsupported weather assertion asks for a matching inspection",async()=>{
  assert.match(await evaluate("blocked",["candidate:0:paired_measurement_weather_not_supported"]),/hvilket vær.*samme sted.*rom/iu);
});

test("blocked decision answers tell the reader what to verify, not just that they failed",async()=>{
 const cases=[
   ["paired_deadline_decision_arrival_not_confirmed",/tidligst.*bekreftet.*be om bekreftet oppmøtetid/iu],
   ["paired_deadline_decision_wrong_room",/innen.*før/iu],
   ["paired_deadline_decision_needs_review",/samme arrangement.*dato.*person/iu],
   ["paired_width_decision_wrong_route",/gjenstandens bredde.*grensen.*alternativ/iu],
   ["paired_width_decision_needs_review",/bredde.*inngang.*forbehold/iu],
   ["paired_seat_decision_counts",/sitteplassbehov.*kapasitet/iu],
   ["paired_seat_decision_wrong",/sitteplassbehov.*kapasitet/iu],
   ["paired_seat_decision_needs_review",/samme arrangement.*dato.*sal/iu],
   ["paired_causal_premise_corrected",/rettelse.*gamle sitatet/iu]
 ];
 for (const [code,copy] of cases) {
   const msg=await evaluate("blocked",["candidate:0:"+code,"private-model-detail"]);
   assert.match(msg,copy);
   assert.doesNotMatch(msg,/paired_|private-model-detail/);
 }
});

test("withheld gate advice says what to compare",async()=>{
  const msg=await evaluate("blocked",["candidate:0:paired_delivery_gate_observation_not_supported","private-provider-detail"]);
  assert.match(msg,/porten.*åpen.*stengt.*samme uke/iu);
  assert.doesNotMatch(msg,/paired_|private-provider-detail/);
});
test("port guidance remains specific with incomplete citations",async()=>{
  const msg=await evaluate("blocked",["candidate:0:paired_support_missing:article","candidate:0:paired_delivery_gate_observation_not_supported"]);
  assert.match(msg,/samme uke.*klokkeslett.*utdrag fra hver kilde/iu);
  assert.doesNotMatch(msg,/porten var (åpen|stengt)\./iu);
});

test("repeated field notes call for another observation, not a rewritten quote",async()=>{
  const msg=await evaluate("blocked",["candidate:0:paired_field_note_not_independent","private-model-detail"]);
  assert.match(msg,/samme feltnotat.*egen observasjon/iu);
  assert.doesNotMatch(msg,/paired_|private-model-detail/u);
});
