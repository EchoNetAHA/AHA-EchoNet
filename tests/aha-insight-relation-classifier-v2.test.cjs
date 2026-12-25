const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

const context = { window: null, console };
context.window = context;
vm.runInNewContext(fs.readFileSync("js/ahaInsightRelationClassifierV2.js", "utf8"), context, { filename: "js/ahaInsightRelationClassifierV2.js" });
const api = context.AHAInsightRelationClassifierV2;
assert.ok(api);
assert.equal(api.RELATION_SCHEMA, "aha_insight_relation_classification_v2");
assert.deepEqual(Array.from(api.RELATIONS), ["equivalent", "resonant", "distinct", "uncertain"]);

function makeInsight({ id, insight, concepts, causal_status = "not_causal", quality = 0.84, reviewed = true, source = id }) {
  return {
    id,
    source_event_id: `source_${source}`,
    source_text_hash: "a".repeat(64),
    semantic_concepts: concepts,
    candidate: {
      insight,
      type: "principle",
      causal_status,
      evidence: [
        { quote: `Første dokumenterte belegg for ${source}.`, role: "supports" },
        { quote: `Andre dokumenterte belegg for ${source}.`, role: "supports" }
      ]
    },
    gate_decision: reviewed ? {
      eligible_for_insight_review: true,
      blocking_reasons: [],
      metrics: { quality_score: quality }
    } : {
      eligible_for_insight_review: false,
      blocking_reasons: ["quality_score_below_threshold"],
      metrics: { quality_score: quality }
    }
  };
}

const equivalentA = makeInsight({
  id: "ins_a",
  insight: "Delvis standardisering bevarer sammenlignbarhet samtidig som valgfrie felt gir nødvendig fleksibilitet.",
  concepts: ["standardisering", "sammenlignbarhet", "fleksibilitet"],
  source: "a"
});
const equivalentB = makeInsight({
  id: "ins_b",
  insight: "En felles standardisering bevarer sammenlignbarhet når valgfrie felt gir nødvendig fleksibilitet.",
  concepts: ["fleksibilitet", "standardisering", "sammenlignbarhet"],
  source: "b"
});
const resonanceC = makeInsight({
  id: "ins_c",
  insight: "Fleksibilitet gjennom valgfrie felt kan gjøre lokal kvalitetssikring mer krevende.",
  concepts: ["standardisering", "fleksibilitet", "kvalitetssikring"],
  source: "c"
});

{
  const relation = api.classifyPair(equivalentA, equivalentB);
  assert.equal(relation.relation, "equivalent", JSON.stringify(relation));
  assert.equal(relation.dedupe_eligible, false, JSON.stringify(relation));
  assert.ok(relation.dedupe_blocking_reasons.includes("dedupe_requires_exact_replay_or_semantic_review"));
  assert.ok(relation.features.semantic_score >= api.EQUIVALENCE_THRESHOLD);
  assert.equal(relation.features.causal_resolved, true);
  assert.equal(relation.policy.production_gate_authority, false);
  assert.equal(relation.policy.dedupe_write, false);
  assert.equal(relation.policy.chamber_write, false);
  assert.equal(relation.policy.meta_write, false);
  assert.equal(relation.policy.persistent_write, false);
}

{
  const relation = api.classifyPair(equivalentA, resonanceC);
  assert.equal(relation.relation, "resonant", JSON.stringify(relation));
  assert.equal(relation.dedupe_eligible, false);
  assert.ok(relation.reasons.includes("resonance_preserves_distinct_insights"));
  assert.ok(relation.dedupe_blocking_reasons.includes("dedupe_requires_equivalence"));
}

{
  const causalA = structuredClone(equivalentA);
  causalA.candidate.causal_status = "causal";
  const relation = api.classifyPair(causalA, equivalentB);
  assert.equal(relation.relation, "resonant", JSON.stringify(relation));
  assert.equal(relation.features.causal_conflict, true);
  assert.equal(relation.dedupe_eligible, false);
  assert.ok(relation.reasons.includes("equivalence_blocked_causal_conflict"));
}

{
  const negated = structuredClone(equivalentB);
  negated.id = "ins_negated";
  negated.candidate.insight = "Delvis standardisering bevarer ikke sammenlignbarhet samtidig som valgfrie felt gir nødvendig fleksibilitet.";
  const relation = api.classifyPair(equivalentA, negated);
  assert.equal(relation.relation, "resonant", JSON.stringify(relation));
  assert.equal(relation.features.polarity_conflict, true);
  assert.equal(relation.dedupe_eligible, false);
  assert.ok(relation.reasons.includes("equivalence_blocked_polarity_conflict"));
}

{
  const unreviewed = structuredClone(equivalentB);
  unreviewed.id = "ins_unreviewed";
  unreviewed.gate_decision.eligible_for_insight_review = false;
  unreviewed.gate_decision.metrics.quality_score = 0.91;
  const relation = api.classifyPair(equivalentA, unreviewed);
  assert.equal(relation.relation, "equivalent", JSON.stringify(relation));
  assert.equal(relation.dedupe_eligible, false);
  assert.ok(relation.reasons.includes("equivalence_not_dedupe_ready"));
  assert.ok(relation.dedupe_blocking_reasons.some((reason) => reason.endsWith("quality_not_ready")));
}

{
  const noProvenance = structuredClone(equivalentB);
  noProvenance.id = "ins_no_provenance";
  noProvenance.source_event_id = null;
  noProvenance.source_text_hash = null;
  noProvenance.candidate.evidence = [];
  const relation = api.classifyPair(equivalentA, noProvenance);
  assert.equal(relation.relation, "equivalent", JSON.stringify(relation));
  assert.equal(relation.dedupe_eligible, false);
  assert.ok(relation.dedupe_blocking_reasons.some((reason) => reason.endsWith("provenance_not_ready")));
}

{
  const unresolved = structuredClone(equivalentB);
  unresolved.id = "ins_causal_unknown";
  delete unresolved.candidate.causal_status;
  const relation = api.classifyPair(equivalentA, unresolved);
  assert.equal(relation.relation, "equivalent", JSON.stringify(relation));
  assert.equal(relation.dedupe_eligible, false);
  assert.ok(relation.dedupe_blocking_reasons.includes("causal_status_unresolved"));
}

{
  const reverse = api.classifyPair(equivalentB, equivalentA);
  const forward = api.classifyPair(equivalentA, equivalentB);
  assert.deepEqual(reverse, forward, "pair classification must be symmetric and deterministic");
}

{
  const beforeA = JSON.stringify(equivalentA);
  const beforeB = JSON.stringify(equivalentB);
  api.classifyPair(equivalentA, equivalentB);
  assert.equal(JSON.stringify(equivalentA), beforeA, "left input must not mutate");
  assert.equal(JSON.stringify(equivalentB), beforeB, "right input must not mutate");
}

{
  const result = api.classifySet([equivalentA, equivalentB, resonanceC]);
  assert.equal(result.item_count, 3);
  assert.equal(result.pair_count, 3);
  assert.equal(result.dedupe_eligible_pair_count, 0, JSON.stringify(result));
  assert.equal(result.equivalence_groups.length, 0, JSON.stringify(result));
  assert.ok(result.resonance_edges.some((edge) => edge.left_id === "ins_a" && edge.right_id === "ins_c"));
  assert.ok(result.resonance_edges.every((edge) => edge.dedupe_eligible === false));
  assert.ok(result.equivalence_groups.every((group) => !group.member_ids.includes("ins_c")), "resonance must never enter an equivalence group");
  assert.equal(result.policy.projection_write, false);
}

{
  const incomplete = makeInsight({
    id: "ins_incomplete",
    insight: "",
    concepts: ["standardisering"],
    source: "incomplete"
  });
  const relation = api.classifyPair(equivalentA, incomplete);
  assert.equal(relation.relation, "uncertain");
  assert.equal(relation.dedupe_eligible, false);
}

{
  const same=structuredClone(equivalentA);
  same.id="replay";
  const r=api.classifyPair(equivalentA,same);
  assert.equal(r.features.same_source_exact_replay,true);
  assert.equal(r.dedupe_eligible,true);
  for(const mutate of [
    x=>x.source_event_id="different",
    x=>x.source_text_hash="b".repeat(64),
    x=>x.candidate.evidence[0].quote+=" rettet",
    x=>x.candidate.evidence[0].role="limits",
    x=>x.candidate.insight=x.candidate.insight.replace(".","?"),
    x=>x.candidate.source_event_id="inconsistent"
  ]) {
    const changed=structuredClone(same);mutate(changed);
    const next=api.classifyPair(equivalentA,changed);
    assert.equal(next.dedupe_eligible,false);
    assert.equal(next.features.same_source_exact_replay,false);
  }
  assert.equal(api.classifySet([equivalentA,same]).dedupe_eligible_pair_count,1);
}
{
  const duplicateId=structuredClone(equivalentA);
  duplicateId.candidate.insight="En annen påstand med samme ID.";
  const replay=structuredClone(equivalentA);replay.id="replay";
  const result=api.classifySet([equivalentA,duplicateId,replay]);
  assert.equal(result.dedupe_eligible_pair_count,0);
  assert.equal(result.equivalence_groups.length,0);
  assert.ok(result.pairs.every(p=>p.dedupe_blocking_reasons.includes("ambiguous_insight_id")));
}
const literalPairs=[
["quantity","I samme lokale avdeling telte rapporten 25 registrerte besøk torsdag.","I samme lokale avdeling telte rapporten 35 registrerte besøk torsdag.","literal_quantity_change"],
["date","Undersøkelsen registrerte akkurat 25 besøk i samme lokale avdeling torsdag.","Undersøkelsen registrerte akkurat 25 besøk i samme lokale avdeling fredag.","literal_time_change"],
["scope","Undersøkelsen registrerte samme resultat for alle deltakere i den avgrensede gruppen.","Undersøkelsen registrerte samme resultat for noen deltakere i den avgrensede gruppen.","literal_scope_change"],
["status","Rapporten hadde planlagt 30 besøk for samme lokale gruppe torsdag.","Rapporten hadde registrert 30 besøk for samme lokale gruppe torsdag.","literal_status_change"],
["decimal","Gjennomsnittet var 1,5 enheter i samme lokale måling.","Gjennomsnittet var 15 enheter i samme lokale måling.","literal_quantity_change"],
["assignment","Rapporten registrerte 20 besøk i A og 32 besøk i B.","Rapporten registrerte 32 besøk i A og 20 besøk i B.","literal_quantity_change"],
["year","Rapporten viser aktiviteten ved det samme lokale kulturhuset i 2025.","Rapporten viser aktiviteten ved det samme lokale kulturhuset i 2026.","literal_quantity_change"],
["subset","Rapporten beskriver bare den lokale undersøkelsens første deltakere.","Rapporten beskriver den lokale undersøkelsens første deltakere.","literal_scope_change"],
["earlier","Rapporten beskriver registrerte besøk før tiltaket ved den lokale arenaen.","Rapporten beskriver registrerte besøk etter tiltaket ved den lokale arenaen.","literal_time_change"],
["added","Kilden oppgir registrerte besøk for den lokale gruppen torsdag.","Kilden oppgir 25 registrerte besøk for den lokale gruppen torsdag.","literal_quantity_change"],
["percent","Kilden registrerte endring i antall besøk på 25% i den lokale gruppen.","Kilden registrerte endring i antall besøk på 25 i den lokale gruppen.","literal_quantity_change"],
["status2","Det lokale prosjektet hadde mål om en forbedring av deltakelsen i gruppen.","Det lokale prosjektet hadde målt en forbedring av deltakelsen i gruppen.","literal_status_change"]]

for(const [name,x,y,flag] of literalPairs){
  const a=makeInsight({id:"literal_a",insight:x,concepts:[]});
  const b=makeInsight({id:"literal_b",insight:y,concepts:[]});
  const r=api.classifyPair(a,b);
  assert.equal(r.features[flag],true,name);
  assert.notEqual(r.relation,"equivalent",name);
  assert.equal(r.features.literal_changes_are_verified_conflicts,false);
  assert.equal(r.dedupe_eligible,false);
  assert.deepEqual(r,api.classifyPair(b,a));
}
for(const text of [literalPairs[0][1],literalPairs[1][1],literalPairs[3][1]]){
  const a=makeInsight({id:"literal_replay",insight:text,concepts:[]});
  const b=structuredClone(a);b.id="literal_replay2";
  const r=api.classifyPair(a,b);
  assert.equal(r.relation,"equivalent");assert.equal(r.dedupe_eligible,true);
  for(const key of ["literal_quantity_change","literal_time_change","literal_scope_change","literal_status_change"])
    assert.equal(r.features[key],false);
}
console.log("aha-insight-relation-classifier-v2.test.cjs: OK");
