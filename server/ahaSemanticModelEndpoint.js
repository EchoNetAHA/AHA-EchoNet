// server/ahaSemanticModelEndpoint.js
// Testable HTTP handler for source-direct Semantic Model V1 plus shadow-only
// Interpretation / Insight Synthesis V2. Both stay fail-closed and write-disabled.

import {
  SEMANTIC_MODEL_SCHEMA,
  SEMANTIC_MODEL_MAX_SOURCE_CHARS,
  buildSemanticModelResponsesRequest,
  requireValidSemanticModelPayload,
  buildSemanticModelResponseEnvelope
} from "./ahaSemanticModelContract.js";
import { SYNTHESIS_OUTPUT_SCHEMA } from "./ahaInsightSynthesisContractV2.js";
import { createInsightSynthesisHandlerV2 } from "./ahaInsightSynthesisEndpointV2.js";
import { classifyOpenAIError } from "./ahaOpenAIError.js";
import { evaluateProseCapacityPair } from "./ahaProseCapacityPilot.js";

const CAPACITY_DECISION_FORMAT = "aha_capacity_decision_pilot_v1";
const CAPACITY_SOURCE_LIMIT = 2000;

function failurePolicy() {
  return {
    source_text_returned: false,
    raw_model_output_returned: false,
    canonical_write: false,
    persistent_write: false,
    meta_write: false,
    synthesis_allowed: false
  };
}

function sendJson(res, status, body) {
  if (typeof res.status === "function") res.status(status);
  return res.json(body);
}

function safeValidationErrors(error) {
  const errors = Array.isArray(error?.validation?.errors) ? error.validation.errors : [];
  return errors
    .map((item) => String(item || "").slice(0, 180))
    .filter(Boolean)
    .slice(0, 24);
}

function semanticModelErrorBody(error, extra = {}) {
  return Object.assign({
    ok: false,
    error,
    policy: failurePolicy()
  }, extra);
}

// An explicit offline experiment. It cannot be enabled by request content.
function sendCapacityDecision(res, body, enabled) {
  const policy = {...failurePolicy(), production_gate_authority:false};
  if (!enabled) {
    return sendJson(res, 404, {ok:false,error:"capacity_decision_pilot_disabled",policy});
  }
  const pair = body.source_pair;
  if (Object.keys(body).length !== 2 || !Object.hasOwn(body,"source_pair") ||
      !pair || typeof pair !== "object" || Array.isArray(pair) ||
      Object.keys(pair).length !== 2 || !Object.hasOwn(pair,"note") || !Object.hasOwn(pair,"article") ||
      [pair.note,pair.article].some(value=>typeof value !== "string" || value.length > CAPACITY_SOURCE_LIMIT)) {
    return sendJson(res, 400, {ok:false,error:"invalid_capacity_decision_input",policy});
  }
  const {status,...result} = evaluateProseCapacityPair(pair);
  if (status !== "derived") {
    return sendJson(res, 200, {ok:true,schema:CAPACITY_DECISION_FORMAT,status,
      reason:result.reason,unresolved:result.unresolved??[],policy});
  }
  return sendJson(res, 200, {ok:true,schema:CAPACITY_DECISION_FORMAT,status,decision:result,
    policy:{...policy,source_text_returned:true}});
}

function createSemanticModelHandler({ openai, model, hasOpenAIKey, enableCapacityDecisionPilot = false } = {}) {
  const synthesisHandler = createInsightSynthesisHandlerV2({ openai, model, hasOpenAIKey });

  return async function semanticModelHandler(req, res) {
    const body = req?.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};

    if (body.format === CAPACITY_DECISION_FORMAT) {
      return sendCapacityDecision(res, body, enableCapacityDecisionPilot === true);
    }

    // V2 is a separate model step behind the same already-deployed source-direct
    // semantic route. The explicit format value is the dispatch boundary.
    if (body.format === SYNTHESIS_OUTPUT_SCHEMA) {
      return synthesisHandler(req, res);
    }

    if (!hasOpenAIKey || !openai) {
      return sendJson(res, 503, semanticModelErrorBody("missing_openai_api_key"));
    }
    if (!openai.responses || typeof openai.responses.create !== "function") {
      return sendJson(res, 503, semanticModelErrorBody("semantic_model_responses_unavailable"));
    }

    if (body.format != null && body.format !== SEMANTIC_MODEL_SCHEMA) {
      return sendJson(res, 400, semanticModelErrorBody("invalid_semantic_model_format", {
        expected_format: SEMANTIC_MODEL_SCHEMA
      }));
    }
    if (typeof body.text !== "string" || !body.text.trim()) {
      return sendJson(res, 400, semanticModelErrorBody("invalid_text"));
    }
    if (body.text.length > SEMANTIC_MODEL_MAX_SOURCE_CHARS) {
      return sendJson(res, 400, semanticModelErrorBody("text_too_long", {
        limit: SEMANTIC_MODEL_MAX_SOURCE_CHARS
      }));
    }
    if (body.context != null && (typeof body.context !== "object" || Array.isArray(body.context))) {
      return sendJson(res, 400, semanticModelErrorBody("invalid_context"));
    }

    const sourceText = body.text;
    let request;
    try {
      request = buildSemanticModelResponsesRequest({
        model,
        sourceText,
        context: body.context || {}
      });
    } catch (error) {
      return sendJson(res, 400, semanticModelErrorBody("invalid_semantic_model_request", {
        reason: String(error?.message || "invalid_request").slice(0, 180)
      }));
    }

    let response;
    try {
      response = await openai.responses.create(request);
    } catch (error) {
      const providerError = classifyOpenAIError(error, {
        defaultError: "semantic_model_openai_error"
      });
      return sendJson(res, providerError.httpStatus, semanticModelErrorBody(providerError.error, {
        status: providerError.status,
        type: providerError.type,
        code: providerError.code,
        retryable: providerError.retryable
      }));
    }

    const rawPayload = response?.output_parsed && typeof response.output_parsed === "object"
      ? response.output_parsed
      : response?.output_text;

    let analysis;
    try {
      analysis = requireValidSemanticModelPayload(rawPayload, sourceText);
    } catch (error) {
      return sendJson(res, 502, semanticModelErrorBody("semantic_model_validation_failed", {
        validation_errors: safeValidationErrors(error)
      }));
    }

    return sendJson(res, 200, buildSemanticModelResponseEnvelope({
      analysis,
      model: response?.model || model,
      responseId: response?.id || null
    }));
  };
}

export {
  failurePolicy,
  semanticModelErrorBody,
  createSemanticModelHandler
};
