// server/ahaInsightSynthesisEndpointV2.js
// Testable shadow-only HTTP handler for Interpretation / Insight Synthesis V2.

import {
  SYNTHESIS_OUTPUT_SCHEMA,
  SYNTHESIS_MAX_SOURCE_CHARS,
  synthesisResponseRequirements,
  buildSynthesisResponsesRequest,
  requireValidSynthesisPayload,
  parseSynthesisPayload,
  buildSynthesisResponseEnvelope
} from "./ahaInsightSynthesisContractV2.js";
import {
  MAX_VALIDATION_ATTEMPTS,
  applyStabilityRequestPolicy,
  validateStabilitySynthesis,
  resolvePairedEvidence,
  addRetryInstruction
} from "./ahaInsightSynthesisStabilityV2.js";
import { pairedCapacityCandidate } from "./ahaProseCapacityPilot.js";
import { pairedRateCandidate } from "./ahaPairedRates.js";
import { pairedGrowthCandidate } from "./ahaGrowthContrast.js";
import { pairedDeadlineTension } from "./ahaPairedDeadlineTension.js";
import { pairedResourceTension } from "./ahaPairedResourceTension.js";
import { pairedWordChoice } from "./ahaPairedWordChoice.js";
import { pairedAtlas } from "./ahaPairedAtlas.js";
import { visitUnitContrast } from "./ahaCountMethods.js";
import { pairedSourceConflict } from "./ahaPairedSourceConflict.js";
import { pairedScheduleCandidate, separateReceivingAdvice } from "./ahaPairedTimingV2.js";
import { repairDirectionalBusGap } from "./ahaPairedBusGapV2.js";
import { buildRuntimeManifest } from "./ahaRuntimeManifest.js";
import { classifyOpenAIError } from "./ahaOpenAIError.js";
import {
  resolveSynthesisCostControl,
  costControlEvidence
} from "./ahaInsightSynthesisCostControlV1.js";

function synthesisFailurePolicy() {
  return {
    source_text_returned: false,
    raw_model_output_returned: false,
    shadow_synthesis_generated: false,
    production_gate_authority: false,
    synthesis_allowed: false,
    canonical_write: false,
    chamber_write: false,
    persistent_write: false,
    meta_write: false
  };
}

function sendJson(res, status, body) {
  if (typeof res.status === "function") res.status(status);
  return res.json(body);
}

function safeValidationErrors(error) {
  const errors = Array.isArray(error?.validation?.errors) ? error.validation.errors : [];
  return errors.map((item) => String(item || "").slice(0, 180)).filter(Boolean).slice(0, 32);
}

function synthesisErrorBody(error, extra = {}) {
  return Object.assign({
    ok: false,
    error,
    policy: synthesisFailurePolicy()
  }, extra);
}

// This is narrower than a model retry: only a quote may change, and only
// within its original paragraph. Every validator still sees the new result.
function repairPairedAnnualQuote(synthesis, sourcePair, sourceText, requirements, errors) {
  if (synthesis.candidates.length !== 1 ||
      !errors.includes("candidate:0:paired_annual_values_not_supported") ||
      errors.some(code => code !== "candidate:0:paired_annual_values_not_supported" &&
        !/^candidate:0:paired_year_not_cited:\d{4}$/u.test(code))) return null;

  const [candidate] = synthesis.candidates;
  const repairs = [];
  for (const [index, evidence] of candidate.evidence.entries()) {
    if (evidence.role !== "supports") continue;
    const originals = [sourcePair.note, sourcePair.article].filter(text => text.includes(evidence.quote));
    if (originals.length !== 1 || originals[0].indexOf(evidence.quote) !== originals[0].lastIndexOf(evidence.quote)) continue;
    const [source] = originals;
    const matches = source.split(/\r?\n[ \t]*\r?\n/u).map(paragraph => paragraph.trim())
      .filter(paragraph => paragraph.includes(evidence.quote));
    if (matches.length !== 1 || matches[0].length > 420 || matches[0] === evidence.quote) continue;

    const expanded = {...synthesis,candidates:[{...candidate,evidence: candidate.evidence.map((entry,j) =>
      j === index ? {...entry,quote:matches[0]} : entry)}]};
    let validated;
    try {
      validated = requireValidSynthesisPayload(expanded, sourceText, requirements);
    } catch {
      continue;
    }
    const provenance = resolvePairedEvidence(validated, sourcePair);
    if (provenance.errors.length || !validateStabilitySynthesis(validated, sourceText).ok) continue;
    repairs.push({synthesis: validated, evidenceSources: provenance.evidenceSources});
  }
  return repairs.length === 1 ? repairs[0] : null;
}

function createInsightSynthesisHandlerV2({ openai, model, hasOpenAIKey } = {}) {
  return async function insightSynthesisHandlerV2(req, res) {
    if (!hasOpenAIKey || !openai) {
      return sendJson(res, 503, synthesisErrorBody("missing_openai_api_key"));
    }
    if (!openai.responses || typeof openai.responses.create !== "function") {
      return sendJson(res, 503, synthesisErrorBody("insight_synthesis_responses_unavailable"));
    }

    const body = req?.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
    if (body.format != null && body.format !== SYNTHESIS_OUTPUT_SCHEMA) {
      return sendJson(res, 400, synthesisErrorBody("invalid_insight_synthesis_format", {
        expected_format: SYNTHESIS_OUTPUT_SCHEMA
      }));
    }
    const paired = Object.hasOwn(body, "source_pair");
    let sourcePair;
    if (paired) {
      const pair = body.source_pair;
      if (Object.hasOwn(body, "text") || !pair || typeof pair !== "object" || Array.isArray(pair)
        || Object.keys(pair).length !== 2 || !Object.hasOwn(pair, "note") || !Object.hasOwn(pair, "article")
        || [pair.note, pair.article].some(text => typeof text !== "string" || !text.trim())) {
        return sendJson(res, 400, synthesisErrorBody("invalid_insight_synthesis_source_pair"));
      }
      sourcePair = { note: pair.note, article: pair.article };
    } else if (typeof body.text !== "string" || !body.text.trim()) {
      return sendJson(res, 400, synthesisErrorBody("invalid_text"));
    }
    const sourceText = paired ? [sourcePair.note, sourcePair.article].join("\n\n") : body.text;
    if (sourceText.length > SYNTHESIS_MAX_SOURCE_CHARS) {
      return sendJson(res, 400, synthesisErrorBody("text_too_long", {
        limit: SYNTHESIS_MAX_SOURCE_CHARS
      }));
    }
    if (paired && sourcePair.note.trim().replace(/\s+/g, " ").toLowerCase() === sourcePair.article.trim().replace(/\s+/g, " ").toLowerCase()) {
      return sendJson(res, 400, synthesisErrorBody("duplicate_insight_synthesis_sources"));
    }
    if (!body.semantic_context || typeof body.semantic_context !== "object" || Array.isArray(body.semantic_context)) {
      return sendJson(res, 400, synthesisErrorBody("invalid_semantic_context"));
    }
    if (body.context != null && (typeof body.context !== "object" || Array.isArray(body.context))) {
      return sendJson(res, 400, synthesisErrorBody("invalid_context"));
    }

    let request;
    let responseRequirements;
    let costControl;
    try {
      costControl = resolveSynthesisCostControl(body.context || {}, MAX_VALIDATION_ATTEMPTS);
      responseRequirements = synthesisResponseRequirements({
        context: body.context || {},
        semanticContext: body.semantic_context,
        paired
      });
      request = applyStabilityRequestPolicy(buildSynthesisResponsesRequest({
        model,
        sourceText,
        sourcePair,
        semanticContext: body.semantic_context,
        context: body.context || {}
      }));
    } catch (error) {
      return sendJson(res, 400, synthesisErrorBody("invalid_insight_synthesis_request", {
        reason: String(error?.message || "invalid_request").slice(0, 180),
        validation_errors: safeValidationErrors(error)
      }));
    }

    let response = null;
    let synthesis = null;
    let lastValidationErrors = [];
    let successfulAttempt = 0;
    let evidenceSources;
    let modelCallCount = 0;
    const validationAttemptLimit = costControl.synthesis_validation_attempt_limit;

    const derived = paired && (pairedGrowthCandidate(sourcePair) ?? pairedRateCandidate(sourcePair)
      ?? pairedCapacityCandidate(sourcePair) ?? pairedScheduleCandidate(sourcePair)
      ?? pairedDeadlineTension(sourcePair) ?? pairedResourceTension(sourcePair)
      ?? pairedWordChoice(sourcePair) ?? pairedAtlas(sourcePair) ?? visitUnitContrast(sourcePair)
      ?? pairedSourceConflict(sourcePair));
    // Attempt zero uses the two records directly and consumes no provider budget.
    const firstAttempt = derived ? 0 : 1;
    for (let attempt = firstAttempt; attempt <= validationAttemptLimit; attempt += 1) {
      try {
        if (attempt === 0) {
          response = {output_parsed:{schema:SYNTHESIS_OUTPUT_SCHEMA, candidates:[derived]}};
        } else {
          modelCallCount += 1;
          response = await openai.responses.create(request);
        }
      } catch (error) {
        const providerError = classifyOpenAIError(error, {
          defaultError: "insight_synthesis_openai_error"
        });
        return sendJson(res, providerError.httpStatus, synthesisErrorBody(providerError.error, {
          status: providerError.status,
          type: providerError.type,
          code: providerError.code,
          retryable: providerError.retryable,
          cost_control: costControlEvidence(costControl, modelCallCount)
        }));
      }

      const rawPayload = response?.output_parsed && typeof response.output_parsed === "object"
        ? response.output_parsed
        : response?.output_text;

      try {
        synthesis = requireValidSynthesisPayload(rawPayload, sourceText, responseRequirements);
        lastValidationErrors = [];
      } catch (error) {
        synthesis = null;
        lastValidationErrors = safeValidationErrors(error);
        // Two bounded wording repairs, neither waives source validation.
        // Never repair a candidate bearing another contract error.
        if (paired && lastValidationErrors.length === 1 &&
            lastValidationErrors[0] === "candidate:0:not_causal_contains_causal_language") {
          const parsed = parseSynthesisPayload(rawPayload);
          const corrected = repairDirectionalBusGap(parsed, sourcePair) ?? separateReceivingAdvice(parsed);
          if (corrected) {
            try {
              synthesis = requireValidSynthesisPayload(corrected, sourceText, responseRequirements);
            } catch {
              // Keep the original error and continue along the ordinary retry path.
            }
          }
        }
      }

      if (synthesis) {
        const provenance = paired ? resolvePairedEvidence(synthesis, sourcePair) : null;
        const stability = validateStabilitySynthesis(synthesis, sourceText,
          provenance?.errors.length === 0 ? provenance.provenStructuredAnchors : undefined);
        if (stability.ok && !provenance?.errors.length) {
          evidenceSources = provenance?.evidenceSources;
          successfulAttempt = attempt;
          break;
        }
        const repair = paired && stability.ok
          ? repairPairedAnnualQuote(synthesis, sourcePair, sourceText, responseRequirements, provenance.errors)
          : null;
        if (repair) {
          synthesis = repair.synthesis;
          evidenceSources = repair.evidenceSources;
          successfulAttempt = attempt;
          break;
        }
        lastValidationErrors = [...stability.errors, ...(provenance?.errors ?? [])].map((item) => String(item).slice(0, 180)).slice(0, 32);
        synthesis = null;
      }

      if (attempt > 0 && attempt < validationAttemptLimit) {
        request = addRetryInstruction(request, lastValidationErrors);
      }
    }

    if (!synthesis) {
      const blockedEnvelope = buildSynthesisResponseEnvelope({
        synthesis: { schema: SYNTHESIS_OUTPUT_SCHEMA, candidates: [] },
        model: response?.model || model,
        responseId: response?.id || null
      });
      blockedEnvelope.runtime = buildRuntimeManifest();
      blockedEnvelope.synthesis_attempts = modelCallCount;
      blockedEnvelope.validation_status = "blocked";
      if (paired) blockedEnvelope.evidence_sources = [];
      blockedEnvelope.validation_errors = lastValidationErrors;
      if (costControl.requested) blockedEnvelope.cost_control = costControlEvidence(costControl, modelCallCount);
      return sendJson(res, 200, blockedEnvelope);
    }

    const envelope = buildSynthesisResponseEnvelope({
      synthesis,
      model: modelCallCount ? response?.model || model : null,
      responseId: response?.id || null
    });
    envelope.runtime = buildRuntimeManifest();
    envelope.synthesis_attempts = successfulAttempt;
    envelope.validation_status = "passed";
    if (paired) envelope.evidence_sources = evidenceSources;
    if (costControl.requested) envelope.cost_control = costControlEvidence(costControl, modelCallCount);
    return sendJson(res, 200, envelope);
  };
}

export {
  synthesisFailurePolicy,
  synthesisErrorBody,
  createInsightSynthesisHandlerV2
};
