const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

const runtimeSource = fs.readFileSync("js/ahaChatIngestRuntime.js", "utf8");
const context = { window: null, console };
context.window = context;
vm.runInNewContext(runtimeSource, context, { filename: "js/ahaChatIngestRuntime.js" });

const api = context.AHASemanticDocument;
assert.ok(api);

const sourceText = [
  "Karl von Appen arbeidet med politisk økologi ved NRK.",
  "Politisk økologi undersøker makt og miljø i samfunn.",
  "Hva betyr dette?",
  "Kort fragment.",
  "",
  "Dette avsnittet har en lengre eksplisitt påstand uten et canonical begrep."
].join("\n");

const subjectMatches = [
  {
    subject_id: "sub_samfunn",
    subject_label: "Samfunnsvitenskap",
    emne_id: "emne_karl_von_appen",
    title: "Karl von Appen",
    type: "thinker",
    score: 8.2,
    matched_terms: ["Karl von Appen"],
    provenance: {
      kind: "canonical_fagverk",
      evidence_role: "reference_support_not_source_evidence",
      canonical_subject_id: "sub_samfunn",
      chapter_id: "chapter_people"
    }
  },
  {
    subject_id: "sub_samfunn",
    subject_label: "Samfunnsvitenskap",
    emne_id: "emne_politisk_okologi",
    title: "Politisk økologi",
    type: "concept",
    score: 11.4,
    matched_terms: ["politisk økologi", "økologi", "samfunn"],
    provenance: {
      kind: "canonical_fagverk",
      evidence_role: "reference_support_not_source_evidence",
      canonical_subject_id: "sub_samfunn",
      chapter_id: "chapter_political_ecology"
    }
  }
];

async function run() {
  const base = api.buildShadowSemanticDocument({
    source_event_id: "src_claims_relations_fixture",
    source_text: sourceText,
    source_type: "chat",
    language: "no",
    generated_at: "2026-08-19T21:45:00.000Z"
  });
  const semantic = api.applyEntitiesConcepts(base, sourceText, subjectMatches, {
    subject_engine_status: "provided_matches"
  });
  const enriched = api.applyClaimsRelations(semantic, sourceText);
  const enrichedAgain = api.applyClaimsRelations(semantic, sourceText);

  assert.deepEqual(
    JSON.parse(JSON.stringify(enriched)),
    JSON.parse(JSON.stringify(enrichedAgain)),
    "samme source og semantisk grunnlag skal gi deterministiske claims/relations"
  );
  assert.equal(enriched.status, "claims_relations_shadow");
  assert.equal(enriched.quality.status, "shadow_claims_relations_ready");
  assert.equal(enriched.quality.claim_count, 3, "to faglige setninger + én lengre source-påstand skal bli claims");
  assert.equal(enriched.quality.relation_count, 4, "relasjoner skal bare følge entity/concept mentions i samme claim");
  assert.equal(enriched.quality.semantic_quality_gate.stage, "claims_relations_shadow");
  assert.equal(enriched.quality.semantic_quality_gate.source_grounded, true);
  assert.equal(enriched.quality.semantic_quality_gate.structural_relations_only, true);
  assert.equal(enriched.quality.semantic_quality_gate.interpretation_count, 0);
  assert.equal(enriched.quality.semantic_quality_gate.unresolved_inference_count, 0);
  assert.equal(enriched.quality.semantic_quality_gate.synthesis_allowed, false);
  assert.ok(enriched.quality.semantic_quality_gate.blocking_reasons.includes("dedicated_semantic_model_not_authoritative"));
  assert.equal(enriched.tensions.length, 0);
  assert.equal(enriched.candidate_insights.length, 0, "Phase 1C skal fortsatt ikke opprette synthesized Insights");

  assert.equal(enriched.claims.some((claim) => claim.text.includes("Hva betyr dette?")), false, "spørsmål skal ikke bli source claims");
  assert.equal(enriched.claims.some((claim) => claim.text === "Kort fragment."), false, "korte fragmenter skal ikke bli source claims");
  enriched.claims.forEach((claim) => {
    assert.equal(claim.kind, "source_claim");
    assert.equal(claim.epistemic_status, "source_explicit");
    assert.equal(claim.interpretation_status, "not_interpreted");
    assert.equal(claim.spans.length, 1);
    const span = claim.spans[0];
    assert.equal(sourceText.slice(span.start_offset, span.end_offset), claim.text);
    assert.equal(span.text, claim.text);
  });

  const firstClaim = enriched.claims.find((claim) => claim.text.startsWith("Karl von Appen"));
  assert.ok(firstClaim);
  assert.equal(firstClaim.mentioned_entity_ids.length, 2, "Karl von Appen og NRK skal bindes strukturelt til første claim");
  assert.equal(firstClaim.mentioned_concept_ids.length, 1, "politisk økologi skal bindes strukturelt til første claim");

  const secondClaim = enriched.claims.find((claim) => claim.text.startsWith("Politisk økologi undersøker"));
  assert.ok(secondClaim);
  assert.equal(secondClaim.mentioned_entity_ids.length, 0);
  assert.equal(secondClaim.mentioned_concept_ids.length, 1);

  const lastClaim = enriched.claims.find((claim) => claim.text.startsWith("Dette avsnittet"));
  assert.ok(lastClaim);
  assert.equal(lastClaim.mentioned_entity_ids.length, 0);
  assert.equal(lastClaim.mentioned_concept_ids.length, 0);
  assert.equal(enriched.relations.some((relation) => relation.from_id === lastClaim.id), false, "claim uten semantiske mentions skal ikke få oppdiktede relasjoner");

  const allowedTypes = new Set(["claim_mentions_entity", "claim_mentions_concept"]);
  enriched.relations.forEach((relation) => {
    assert.ok(allowedTypes.has(relation.type));
    assert.equal(relation.epistemic_status, "source_structural");
    assert.equal(relation.source, "co_occurrence_within_source_claim");
    assert.ok(relation.evidence_spans.length >= 2);
    relation.evidence_spans.forEach((span) => {
      assert.equal(sourceText.slice(span.start_offset, span.end_offset), span.text);
    });
  });
  assert.equal(enriched.relations.some((relation) => ["causes", "supports", "contradicts"].includes(relation.type)), false);

  const validation = api.validateSemanticDocument(enriched, sourceText);
  assert.equal(validation.ok, true, validation.errors.join(", "));

  const tamperedClaim = JSON.parse(JSON.stringify(enriched));
  tamperedClaim.claims[0].spans[0].text = "ikke source";
  const tamperedClaimValidation = api.validateSemanticDocument(tamperedClaim, sourceText);
  assert.equal(tamperedClaimValidation.ok, false);
  assert.ok(tamperedClaimValidation.errors.includes("claim_span:0:0_not_exact_source_slice"));

  const causalRelation = JSON.parse(JSON.stringify(enriched));
  causalRelation.relations[0].type = "causes";
  const causalValidation = api.validateSemanticDocument(causalRelation, sourceText);
  assert.equal(causalValidation.ok, false);
  assert.ok(causalValidation.errors.includes("invalid_relation_type:0"), "kausal relasjon skal være eksplisitt forbudt i Phase 1C");

  const wrongTarget = JSON.parse(JSON.stringify(enriched));
  wrongTarget.relations[0].to_id = "con_missing";
  const targetValidation = api.validateSemanticDocument(wrongTarget, sourceText);
  assert.equal(targetValidation.ok, false);
  assert.ok(targetValidation.errors.includes("unknown_relation_target:0"));

  const candidateLeak = JSON.parse(JSON.stringify(enriched));
  candidateLeak.candidate_insights.push({ text: "for tidlig syntese" });
  const candidateValidation = api.validateSemanticDocument(candidateLeak, sourceText);
  assert.equal(candidateValidation.ok, false);
  assert.ok(candidateValidation.errors.includes("shadow_semantic_array_not_empty:candidate_insights"));

  // All IDs exist in the document, but an ID alone is not evidence that
  // the referenced entity occurs in a particular statement.
  const misplacedMention = JSON.parse(JSON.stringify(enriched));
  const otherClaim = misplacedMention.claims.find(c=>c.text.startsWith("Dette avsnittet"));
  otherClaim.mentioned_entity_ids.push(misplacedMention.claims[0].mentioned_entity_ids[0]);
  assert.equal(api.validateSemanticDocument(misplacedMention, sourceText).ok,false);

  const changedKey=JSON.parse(JSON.stringify(enriched));
  changedKey.claims[0].normalized_key="falsk normalisert påstand";
  assert.equal(api.validateSemanticDocument(changedKey,sourceText).ok,false);

  // The literal span is valid but refers to the wrong paragraph anchor.
  assert.notEqual(enriched.claims[0].spans[0].anchor_id,enriched.claims.at(-1).spans[0].anchor_id);
  // Use a claim with no structural relations so the relation validator
  // cannot incidentally catch the wrong claim anchor.
  const cleanWrong=JSON.parse(JSON.stringify(enriched));
  const untouched=cleanWrong.claims.at(-1);
  untouched.spans[0].anchor_id=cleanWrong.claims[0].spans[0].anchor_id;
  untouched.evidence_anchor_ids=[untouched.spans[0].anchor_id];
  assert.equal(api.validateSemanticDocument(cleanWrong,sourceText).ok,false);
  assert.equal(api.validateSemanticDocument(cleanWrong).ok,false);

  // A relation must not cite unrelated anchors just because they contain a
  // separate mention of the same concept.
  const changedRelation=JSON.parse(JSON.stringify(enriched));
  changedRelation.relations[0].evidence_anchor_ids.push(enriched.claims.at(-1).spans[0].anchor_id);
  assert.equal(api.validateSemanticDocument(changedRelation,sourceText).ok,false);

  const repeatingText="Politisk økologi undersøker makt i samfunnet.\n\nPolitisk økologi undersøker miljø i samfunnet.";
  const repeatingBase=api.buildShadowSemanticDocument({source_event_id:"two-paragraphs",source_text:repeatingText,
    source_type:"chat",language:"no",generated_at:"2026-08-19T21:45:00.000Z"});
  const repeated=api.applyClaimsRelations(api.applyEntitiesConcepts(repeatingBase,repeatingText,[subjectMatches[1]]),
    repeatingText);
  assert.equal(repeated.claims.length,2);
  assert.equal(repeated.relations.length,2);
  assert.equal(repeated.concepts[0].evidence_anchor_ids.length,2);
  for(const relation of repeated.relations){
    const claim=repeated.claims.find(c=>c.id===relation.from_id);
    assert.deepEqual(Array.from(relation.evidence_anchor_ids),[claim.spans[0].anchor_id]);
  }
  assert.equal(api.validateSemanticDocument(repeated,repeatingText).ok,true);

  // Short complete declarations are literal source material, not truth
  // verification. Headings, bare fragments and dependent clauses remain out.
  const shortText=["Koret har nøkkelen.","Prisen var lik.","Kandidaten har bestått prøven.",
    "Redaksjonen registrerte 110 tekster.","Alle ti stemte for.","Porten er ikke åpen.",
    "Kort fragment her.","Oversikt over vedlikehold.","Hvis døren er låst.","Når porten er åpen.","At døren var stengt.","Er døren låst?"].join("\n");
  const shortBase=api.buildShadowSemanticDocument({source_event_id:"short-literal-cases",
    source_text:shortText,source_type:"chat",generated_at:"2026-08-19T21:45:00.000Z"});
  const shortDoc=api.applyClaimsRelations(shortBase,shortText);
  assert.deepEqual(Array.from(shortDoc.claims,c=>c.text),shortText.split("\n").slice(0,6));
  assert.equal(api.validateSemanticDocument(shortDoc,shortText).ok,true);
  for(const c of shortDoc.claims){
    assert.equal(c.interpretation_status,"not_interpreted");
    assert.equal(shortText.slice(c.spans[0].start_offset,c.spans[0].end_offset),c.text);
  }
  assert.equal(shortDoc.quality.semantic_quality_gate.synthesis_allowed,false);

  // Existing long literals and their relations keep the old ordinal namespace
  // even when additional short literals appear earlier in the same source.
  const insertedText="NRK har tiltak. "+sourceText;
  const insertedBase=api.buildShadowSemanticDocument({source_event_id:"legacy-ids-with-short",source_text:insertedText,source_type:"chat"});
  const inserted=api.applyClaimsRelations(api.applyEntitiesConcepts(insertedBase,insertedText,subjectMatches),insertedText);
  const prefix=inserted.source_text_hash.slice(0,12);
  const longClaims=inserted.claims.filter(c=>!c.id.includes("_short_"));
  const longRelations=inserted.relations.filter(r=>!r.from_id.includes("_short_"));
  assert.equal(longClaims.length,3);
  assert.equal(longRelations.length,4);
  assert.deepEqual(Array.from(longClaims,c=>c.id),[1,2,3].map(n=>`clm_${prefix}_00${n}`));
  assert.deepEqual(Array.from(longRelations,r=>r.id),[1,2,3,4].map(n=>`rel_${prefix}_00${n}`));
  assert.ok(inserted.claims.some(c=>c.text==="NRK har tiltak."&&c.id===`clm_${prefix}_short_001`));
  assert.ok(inserted.relations.some(r=>r.from_id.endsWith("_short_001")&&r.id===`rel_${prefix}_short_001`));
  assert.equal(api.validateSemanticDocument(inserted,insertedText).ok,true);

  const viaEngine = await api.buildEnrichedShadowSemanticDocument({
    source_event_id: "src_claims_relations_engine",
    source_text: sourceText,
    source_type: "chat",
    language: "no",
    generated_at: "2026-08-19T21:46:00.000Z"
  }, { subjectMatches });
  assert.equal(viaEngine.claims.length, 3);
  assert.equal(viaEngine.relations.length, 4);
  assert.equal(viaEngine.candidate_insights.length, 0);
  assert.equal(api.validateSemanticDocument(viaEngine, sourceText).ok, true);

  console.log("aha-semantic-claims-relations-v1 passed");
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
