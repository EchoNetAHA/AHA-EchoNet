import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { bank } from "./aha-paired-blind-evaluation.mjs";
import { createSemanticModelHandler } from "../server/ahaSemanticModelEndpoint.js";

export const CAP = 60;
export const MAX_OUTPUT = 480;
const conditions = ["both","noteOnly","articleOnly"];
const revisions = ["before","after"];
const format = "aha_insight_synthesis_output_v2";
export const ACK = "RUN_AHA_PAIRED_BLIND_60";
const BASE = "552b00051b8db275313d6a6f8c6c538001ce26a5";
const TRIAL = [
  "Før du skriver innsikten, identifiser den opplysningen bare notatet gir, og den opplysningen bare artikkelen gir.",
  "Formuler én ny slutning som faller bort eller endres vesentlig hvis hver av opplysningene skjules etter tur.",
  "To referater ved siden av hverandre teller ikke. Si hva slutningen konkret endrer i en vurdering, beslutning eller undersøkelse.",
  "Ikke bland måleenheter, tidspunkt, grupper eller skala. Dersom kildene ikke endrer en slik slutning, avstå.",
  "Dette er en intern sjekk; returner bare eksisterende svarformat."
].join(" ");

const LIMIT_DETAILS = new Map([
  ["insufficient_quota","api_quota_exhausted"],
  ["credit_balance_exhausted","api_credit_balance_exhausted"],
  ["organization_usage_limit_exceeded","api_organization_usage_limit"],
  ["organization_spend_limit_exceeded","api_spend_limit"],
  ["project_spend_limit_exceeded","api_spend_limit"],
  ["rate_limit_exceeded","api_throughput_limit"]
]);
function describeProviderFailure(error) {
  const status = Number(error?.status ?? error?.error?.status);
  if (!Number.isInteger(status) || status < 100 || status > 599) return { reason:"provider_unavailable",detail:null };
  if (status !== 429) return { reason:"provider_http_"+status,detail:null };
  // Only fixed local labels can reach Actions logs; never copy error bodies or messages.
  const codes = [error?.code,error?.type,error?.error?.code,error?.error?.type];
  const detail = codes.map(code=>LIMIT_DETAILS.get(code)).find(x=>x && x!=="api_throughput_limit")
    ?? codes.map(code=>LIMIT_DETAILS.get(code)).find(Boolean) ?? "api_429_unclassified";
  return { reason:"provider_http_429",detail };
}

export async function capture({ send, model, provenance="synthetic-smoke" } = {}) {
  let attempts = 0;
  let stopReason = null;
  let stopDetail = null;
  const result = { provenance, config:{model,settings:"Same handler, model, temperature and max output; 1 attempt per condition; no tools or storage",
    beforeRevision:BASE,afterRevision:BASE+"+removal-prompt-v1" }, cases:[] };
  for (const [index, pair] of bank.entries()) {
    const row = { id:pair.id, before:{}, after:{} };
    // Balance which variant goes first without picking convenient responses.
    const order = index % 2 === 0 ? revisions : [...revisions].reverse();
    for (const condition of conditions) for (const version of order) {
      if (stopReason) { row[version][condition] = { status:"error" }; continue; }
      const source = condition==="noteOnly" ? "note" : "article";
      const texts = condition==="both" ? [pair.note,pair.article] : [pair[source]];
      const input = condition==="both" ? { source_pair:{ note:pair.note,article:pair.article } } : { text:pair[source] };
      const openai = { responses:{ async create(request) {
        if (attempts >= CAP) throw new Error("capture_cap_reached");
        attempts++;
        request.store = false;
        request.max_output_tokens = MAX_OUTPUT;
        request.text.format.schema.properties.candidates.maxItems = 1;
        // Keep the single-source controls the same across versions.
        if (condition==="both" && version==="after") request.input[0].content += "\n\n"+TRIAL;
        try {
          const output = await send(request);
          if (output?.status && output.status !== "completed") return {};
          return output;
        }
        catch (error) {
          const failure = describeProviderFailure(error);
          stopReason = failure.reason;
          stopDetail = failure.detail;
          throw error;
        }
      } } };
      const handler = createSemanticModelHandler({ openai,model,hasOpenAIKey:true });
      const res = { code:200,status(code){this.code=code;return this;},json(value){this.value=value;} };
      await handler({ body:{ ...input,format,
        semantic_context:{ entities:[],concepts:[],relations:[],source_claims:texts.map(text=>({text})) },
        context:{cost_control:{schema:"aha_insight_synthesis_cost_control_v1", mode:"live_smoke",
          budget_id:"aha-paired-blind-v1", synthesis_validation_attempt_limit:1}}
      } },res);
      const candidate = res.value?.synthesis?.candidates?.[0];
      if (res.code !== 200 || res.value?.validation_status !== "passed")
        row[version][condition] = { status:"error" };
      else if (!candidate) row[version][condition] = { status:"abstain" };
      else row[version][condition] = { status:"answer", answer:{ insight:candidate.insight,
        implication:candidate.why_it_matters, uncertainty:candidate.uncertainty,
        evidence:candidate.evidence.map((item,i)=>({quote:item.quote,
          source:condition==="both"?res.value.evidence_sources[0][i]:source})) }};
    }
    result.cases.push(row);
  }
  return { ...result, run:{ attempts,cap:CAP,maxOutputTokens:MAX_OUTPUT,stopReason,stopDetail } };
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [mode,arg,path] = process.argv.slice(2);
  if (!mode || mode==="plan") {
    console.log(JSON.stringify({ cases:bank.length,conditions,revisions,maxRequests:CAP,maxOutputTokensPerRequest:MAX_OUTPUT,
      providerKeyConfigured:Boolean(process.env.OPENAI_API_KEY),modelConfigured:Boolean(process.env.AHA_BLIND_MODEL),
      liveRequestsSent:0 },null,2));
  } else if (mode==="run") {
    if (arg!==ACK || !path || !process.env.OPENAI_API_KEY || !process.env.AHA_BLIND_MODEL)
      throw new Error("Live capture needs explicit approval token, output path, and configured OPENAI_API_KEY and AHA_BLIND_MODEL.");
    // Reserve exclusively before any call to avoid overwriting or accidentally rerunning.
    writeFileSync(path,JSON.stringify({ status:"started" })+"\n",{flag:"wx",mode:0o600});
    const { default:OpenAI } = await import("openai");
    const client = new OpenAI({apiKey:process.env.OPENAI_API_KEY,timeout:45000,maxRetries:0});
    const output = await capture({send:request=>client.responses.create(request),model:process.env.AHA_BLIND_MODEL,provenance:"model-capture"});
    writeFileSync(path,JSON.stringify(output,null,2)+"\n");
    console.log(JSON.stringify(output.run));
    if (output.run.stopReason) process.exitCode = 1;
  } else throw new Error("Use plan, or run ACK OUTPUT.json after explicit approval.");
}
