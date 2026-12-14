// Offline pilot only. Reviews are trusted annotations, never model or client
// inputs. Hashes detect textual edits but don't authorize reviews or prove
// that an annotator interpreted the article correctly.
import { createHash } from "node:crypto";

const fields = ["measure","unit","denominator","group","coverage","series"];
const sourceKeys = new Set(["note","article"]);
const numberFormat = new Intl.NumberFormat("nb-NO");
const abstain = (reason,field) => ({status:"needs_review",reason,...(field?{field}:{})});

export const sourceSnapshotDigest = text => createHash("sha256").update(text,"utf8").digest("hex");

const validLabel = s => typeof s==="string" && s.length<=120 &&
  /^[\p{L}\p{N}][\p{L}\p{N} .,()_/-]*$/u.test(s) && s===s.trim() && s===s.normalize("NFC");
const validYear = n => Number.isInteger(n) && n>=1900 && n<=2199;
const validInteger = n => Number.isSafeInteger(n) && n>=0;

function normalizeScope(raw) {
  if (!raw || typeof raw!=="object" || Object.keys(raw).length!==fields.length
      || !fields.every(key=>Object.hasOwn(raw,key)&&validLabel(raw[key]))) return null;
  return Object.fromEntries(fields.map(key=>[key,raw[key]]));
}

function verifiedFact(sources, row) {
  if (!row || !sourceKeys.has(row.source) || !Object.hasOwn(sources,row.source)
      || typeof row.quote!=="string" || row.quote.length<15 || row.quote.length>2000
      || row.period!=="calendar_year" || !validYear(row.year) || !validInteger(row.value) || typeof row.exact!=="boolean") return null;
  const scope=normalizeScope(row.scope);
  const source=sources[row.source];
  if (!scope || typeof source!=="string" || !source.trim() || source.length>200000
      || sourceSnapshotDigest(source)!==row.digest) return null;
  const offset=source.indexOf(row.quote);
  if (offset<0 || source.indexOf(row.quote,offset+1)>=0) return null;
  // Check the reviewed numeric literal and its position in the selected quote
  // rather than letting an unrelated matching number elsewhere validate it.
  const {numberLiteral,numberOffset}=row;
  if (typeof numberLiteral!=="string" || !/^(?:0|[1-9]\d*|[1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3})+)$/u.test(numberLiteral)
      || !validInteger(numberOffset) || row.quote.slice(numberOffset,numberOffset+numberLiteral.length)!==numberLiteral
      || Number(numberLiteral.replace(/[ \u00a0\u202f]/gu,""))!==row.value) return null;
  const digits = /[\d.,]/u;
  const valueEnd=numberOffset+numberLiteral.length;
  const prefix=row.quote.slice(0,numberOffset);
  const suffix=row.quote.slice(valueEnd);
  if (digits.test(prefix.at(-1)??"") || /^(?:\d|[.,]\d|[ \u00a0\u202f]\d{3}\b)/u.test(suffix)
      || /\d[ \u00a0\u202f]$/u.test(prefix)) return null;
  return {year:row.year,value:row.value,scope,exact:row.exact,source:row.source,quote:row.quote};
}

export function deriveReviewedAnnualComparison(sources,fromReview,toReview) {
  if (!sources || typeof sources!=="object") return abstain("unreviewed_premise");
  const from=verifiedFact(sources,fromReview), to=verifiedFact(sources,toReview);
  if (!from || !to) return abstain("unreviewed_premise");
  for (const key of fields) if (from.scope[key]!==to.scope[key]) return abstain("noncomparable_scope",key);
  if (!from.exact || !to.exact) return abstain("approximate_value");
  if (from.year>=to.year) return abstain("nonchronological_periods");
  const delta=to.value-from.value;
  const comparison={scope:from.scope,fromYear:from.year,toYear:to.year,fromValue:from.value,toValue:to.value,delta};
  return {
    status:"derived",comparison,
    evidence:[from,to].map(({source,quote,year})=>({source,quote,year})),
    // No language about causes, forecasts, or every member of the population.
    explanation:`${from.scope.measure}, ${from.scope.group}, ${from.scope.coverage}, ${from.scope.denominator}: ${from.year}: ${numberFormat.format(from.value)} ${from.scope.unit}. ${to.year}: ${to.value} ${to.scope.unit}. Endring: ${delta>0?"+":""}${numberFormat.format(delta)} ${from.scope.unit}.`,
  };
}

// Compare an entire typed statement against the independently calculated
// result. Never approve the prose or the annotations supplied by the model.
export function verifyReviewedAnnualComparison(sources,fromReview,toReview,proposed) {
  const result=deriveReviewedAnnualComparison(sources,fromReview,toReview);
  if (result.status!=="derived") return result;
  const actual=result.comparison;
  const keys=Object.keys(actual);
  if (!proposed || typeof proposed!=="object" || Object.keys(proposed).length!==keys.length
      || !keys.every(key=>Object.hasOwn(proposed,key))) return abstain("different_claim");
  const scope=normalizeScope(proposed.scope);
  if (!scope || fields.some(key=>scope[key]!==actual.scope[key])) return abstain("different_claim_scope");
  if (keys.filter(key=>key!=="scope").some(key=>proposed[key]!==actual[key])) return abstain("different_claim_values");
  return result;
}
