import { reviewablePairedClause, splitPairedContrasts } from "./ahaPairedClaimClausesV2.js";

// Recognize explicitly scoped annual observations in short Norwegian prose.
// No unit conversion or inferred populations. Only explicit ordinal references resolve across citations.
const amount = String.raw`(?:[1-9]\d{0,2}(?:[ \u00a0\u202f]\d{3})+|0|[1-9]\d{0,8})(?:,\d{1,3})?`;
const unit = String.raw`(?:liter|m³|kg|kWh|tonn|minutter)`;
const group = "innbygger|husholdning|person|anlegg|elev|bedrift";
const year = String.raw`(?:19|20)\d{2}`;
const metric = String.raw`[\p{L}][\p{L} -]{1,99}?`;
const groupTail = new RegExp(String.raw`\s+per\s+(${group})$`,"iu");
const fromToClaim = new RegExp(String.raw`^(?<subject>${metric})\s+(?<direction>falt|sank|steg|økte|gikk ned|gikk opp|gikk)\s+fra\s+(?<start>${amount})\s+(?<unitA>${unit})(?:\s+per\s+(?<groupA>${group}))?\s+i\s+(?<yearA>${year})\s+til\s+(?<end>${amount})\s+(?<unitB>${unit})(?:\s+per\s+(?<groupB>${group}))?\s+i\s+(?<yearB>${year})(?:\s+per\s+(?<groupEnd>${group}))?(?<tail>[, ].+)?$`,"iu");
const unchangedClaim = new RegExp(String.raw`^(?<subject>${metric})\s+(?:(?:var|forble)\s+uendret|(?:endret|forandret)\s+seg\s+ikke)\s+per\s+(?<group>${group})\s+fra\s+(?<yearA>${year})\s+til\s+(?<yearB>${year})$`,"iu");
const noDifferenceClaim = new RegExp(String.raw`^det\s+var\s+ingen\s+forskjell\s+i\s+(?<subject>${metric})\s+per\s+(?<group>${group})\s+mellom\s+(?<yearA>${year})\s+og\s+(?<yearB>${year})$`,"iu");
const displayedEquality = new RegExp(String.raw`^de\s+oppgitte\s+tallene\s+for\s+(?<subject>${metric})\s+(?:er|var)\s+like\s+per\s+(?<group>${group})\s+i\s+(?<yearA>${year})\s+og\s+(?<yearB>${year})$`,"iu");
const inferentialScope = String.raw`(?<result>ingen|en)\s+statistisk\s+signifikant\s+forskjell\s+i\s+(?<subject>${metric})\s+per\s+(?<group>${group})\s+mellom\s+(?<yearA>${year})\s+og\s+(?<yearB>${year})$`;
const inferentialClaim = new RegExp(String.raw`^det\s+var\s+${inferentialScope}`,"iu");
const inferentialResult = new RegExp(String.raw`^(?:rettelse\s*:\s*)?(?:testen|den\s+statistiske\s+testen)\s+(?:viste|påviste|fant)\s+${inferentialScope}`,"iu");
const neutralClaim = new RegExp(String.raw`^(?<subject>${metric})\s+(?:var|lå på|ble målt til)\s+(?<start>${amount})\s+(?<unitA>${unit})(?:\s+per\s+(?<groupA>${group}))?\s+i\s+(?<yearA>${year})\s+og\s+(?<end>${amount})\s+(?<unitB>${unit})(?:\s+per\s+(?<groupB>${group}))?\s+i\s+(?<yearB>${year})(?:\s+per\s+(?<groupEnd>${group}))?(?<tail>[, ].+)?$`,"iu");
const smallWords = ["null","en","to","tre","fire","fem","seks","sju","åtte","ni","ti","elleve","tolv"];
const relativeClaim = new RegExp(String.raw`^(?<subject>${metric})\s+var\s+(?<average>i snitt |i gjennomsnitt )?(?<difference>${amount}|${smallWords.join("|")}|syv|ett)\s+(?<unit>${unit})\s+(?<direction>kortere|lengre|mindre|mer|lavere|høyere)\s+per\s+(?<group>${group})\s+i\s+(?<yearB>${year})\s+enn\s+(?:i\s+)?(?<yearA>${year})$`,"iu");
const scope = String.raw`(?:ved|på|i)\s+(?<place>\p{Lu}[\p{L} -]{1,70}?)`;
const observation = String.raw`(?<value>${amount})\s+(?<unit>${unit})\s+per\s+(?<group>${group})`;
const rowEndYear = new RegExp(String.raw`^(?<metric>${metric})\s+(?:var|lå på|ble målt til)\s+${observation}\s+(?:i|for)\s+(?<year>${year})(?:\s+${scope})?$`,"u");
const rowStartYear = new RegExp(String.raw`^[Ii]\s+(?<year>${year})\s+var\s+(?<metric>${metric})\s+${observation}(?:\s+${scope})?$`,"u");
const scopedClaimInversion = /^(?<prefix>(?:[Vv]ed|[Pp]å|[Ii])\s+\p{Lu}[\p{L} -]{1,70}?)\s+(?<verb>falt|sank|steg|økte|gikk ned|gikk opp|gikk|var|lå på|ble målt til)\s+(?<subject>[\p{L}][\p{L} -]+?)\s+(?<rest>(?:fra\s+)?\d.+|i (?:snitt|gjennomsnitt) .+)$/u;
const recordedAt = new RegExp(String.raw`^[Pp]å\s+(?<place>\p{Lu}[\p{L} -]{1,70}?)\s+ble\s+det\s+registrert\s+(?<value>${amount})\s+(?<unit>${unit})\s+(?<metric>${metric})\s+per\s+(?<group>${group})\s+i\s+(?<year>${year})$`,"u");
const usedWater = new RegExp(String.raw`^[Ii]\s+(?<year>${year})\s+brukte\s+(?<place>\p{Lu}[\p{L} -]{1,70}?)\s+(?<value>${amount})\s+(?<unit>liter)\s+vann\s+per\s+(?<group>${group})$`,"u");
const comparisonHeader = new RegExp(String.raw`^[Bb]egge målingene gjelder (?<metric>${metric}) per (?<group>${group}) i (?<unit>${unit}) ${scope}$`,"u");
const firstReading = new RegExp(String.raw`^[Dd]en første (?:viste|målte)\s+${observation}\s+i\s+(?<year>${year})$`,"u");
const secondReading = new RegExp(String.raw`^[Vv]ed\s+(?<place>\p{Lu}[\p{L} -]{1,70}?)\s+målte den andre\s+${observation}\s+i\s+(?<year>${year})$`,"u");
const trailingPlace = /^(?<topic>[\p{L}][\p{L} -]+?)\s+(?:ved|på|i)\s+(?<place>\p{Lu}[\p{L} -]{1,70})$/u;
const deltaPattern = new RegExp(String.raw`\b(?:(?<kind>fall|nedgang|økning|oppgang|endring)\s+på\s+(?<value>${amount})\s+(?<unit>${unit})|(?<value2>${amount})\s+(?<unit2>${unit})\s+(?<kind2>mindre|mer|lavere|høyere))(?:\s+per\s+(?<deltaGroup>[\p{L}]+))?(?=\s|$)`,"giu");
const revisedScopedValue = new RegExp(String.raw`^[Rr]iktig\s+tall\s+for\s+(?<place>\p{Lu}[\p{L} -]{1,70}?)\s+i\s+(?<year>${year})\s+er\s+${observation}$`,"u");
const measurementQualification = /^(?:(?:men|og)\s+)?(?:tallet|verdien|målingen|estimatet|dette tallet)\s+(?:gjelder|dekker|omfatter|inkluderer|er målt for)\s+(?:bare|kun|utelukkende)\s+(?!ikke\b)\p{L}/iu;
const countedSubset = /^(?:men\s+)?det er (?:bare|kun|utelukkende) (?<subset>[\p{L}][\p{L} -]{2,88}?) vi (?:har regnet|regnet) med$/iu;
const lateQualification = /\b(?:rettelse|korrigering|korrigert|revidert|gjelder bare|omfatter bare|kun for|oppdatert tall)\b/iu;

const sentences = text => text.split(/(?<=[.!?])\s+|[\r\n]+/u).map(line=>line.trim().replace(/\.$/u,""));
const metricKey = text => text.toLowerCase().trim().replace(/^(?:(?:det|den)\s+målte|målt)\s+/u,"").replace(/\s+/g," ");
function thousandths(text) {
  const [whole,fraction=""] = text.replace(/[ \u00a0\u202f]/gu,"").split(",");
  const result = Number(whole)*1000 + Number(fraction.padEnd(3,"0"));
  return Number.isSafeInteger(result) ? result : NaN;
}
const placeKey = text => (text ?? "").toLowerCase().trim().replace(/\s+/gu," ");
const metricAliases = new Map([["matavfall","matavfallet"],["utslippsmengde","utslippet"]]);
const canonicalMetric = text => {
  const label = metricKey(text);
  const key = label.replace(/^gjennomsnittlig /u,"");
  return metricAliases.get(key) ?? key.replace(/tid(?:en|a)$/u,"tid");
};
function splitScope(subject) {
  const trailing = trailingPlace.exec(subject)?.groups;
  if (trailing) return trailing;
  return {topic:subject,place:""};
}
const presentationNote = /^(?:tallet|tallene|verdien|verdiene|det oppgitte tallet|de oppgitte verdiene|oppgitte verdier)\s+(?:er|ble)\s+(?:avrundet|rundet av)(?:\s+til\s+(?:nærmeste\s+heltall|\d{1,2}\s+desimal(?:er)?))?$/iu;
// A transparent recording note adds no new measurement. A named subject
// only preserves the reference if it matches the quoted metric, not its site.
const recordingNote = /^(?<subject>tallene|verdiene|innkjøpene) ble (?:registrert|ført) i (?:regnearket|et (?:kommunalt )?regneark|det (?:kommunale )?regnearket)$/iu;
const datedExclusion = /^(?:men\s+)?i\s+(?:tallet|verdien|målingen|estimatet)\s+for\s+(?<year>(?:19|20)\d{2})\s+er\s+(?<excluded>[\p{L}][\p{L} -]{1,82}?)\s+(?:utelatt|holdt utenfor|ikke med|ikke inkludert)(?=$|[,;])/iu;

function measurementContextNarrowsScope(after, measurementYear, topic) {
  if (!/^[.!?]/u.test(after)) return false;
  const [withinParagraph] = after.slice(1).split(/\r?\n[ \t]*\r?\n/u,1);
  const neighbors = sentences(withinParagraph).filter(Boolean).slice(0,3);
  for (const neighbor of neighbors) {
    if (measurementQualification.test(neighbor)) return true;
    const subset = countedSubset.exec(neighbor)?.groups?.subset;
    if (subset && !/(?:^|\s)(?:alle|alt|hele|ikke|ingen)(?:\s|$)/iu.test(subset)) return true;
    const excluded = datedExclusion.exec(neighbor)?.groups;
    if (excluded) return excluded.year===measurementYear && !/(?:^|\s)(?:ikke|ingen)(?:\s|$)/iu.test(excluded.excluded);
    // Only explicitly non-substantive text preserves ownership. Once a new
    // metric, action or other subject is mentioned, a later “tallet” could
    // refer to it instead. Never jump over that sentence.
    const recorded = recordingNote.exec(neighbor)?.groups?.subject.toLowerCase();
    const sameRecording = recorded === "tallene" || recorded === "verdiene" ||
      (recorded === "innkjøpene" && /innkjøp(?:et|ene)?$/iu.test(topic));
    if (!presentationNote.test(neighbor) && !sameRecording) break;
  }
  return false;
}

function getRows(supportQuotes, sourcePair) {
  const results = [], scopedReadings = [];
  const append = (fields, quote, line) => {
    const {metric,year,value,unit,group,place} = fields;
    const {topic,place:metricPlace} = splitScope(metric);
    if (place && metricPlace && placeKey(place)!==placeKey(metricPlace)) return;
    const scope = placeKey(place || metricPlace), measurement = unit.toLowerCase();
    const sources = Object.entries(sourcePair??{}).filter(([,source])=>typeof source==="string"&&source.includes(quote));
    const sourceKey = sources.length===1 ? sources[0][0] : null;
    const qualified = sources.some(([,source])=>{
      // Bind a qualifier to the actual measurement row, not the end of
      // a long citation. A paragraph break does not bind anaphora.
      const rowOffset = quote.indexOf(line);
      if (!line || rowOffset<0) return false;
      for (let at=source.indexOf(quote); at>=0; at=source.indexOf(quote,at+1)) {
        if (measurementContextNarrowsScope(source.slice(at+rowOffset+line.length),year,topic)) return true;
      }
      return false;
    });
    const rounded = sources.some(([,source])=>{
      const offset=quote.indexOf(line);
      if (offset<0) return false;
      for (let at=source.indexOf(quote);at>=0;at=source.indexOf(quote,at+1)) {
        const after=source.slice(at+offset+line.length);
        if (!/^[.!?]/u.test(after)) continue;
        const next=after.slice(1).split(/\r?\n[ \t]*\r?\n/u,1)[0];
        if (presentationNote.test(sentences(next).filter(Boolean)[0] || "")) return true;
      }
      return false;
    });
    const corrected = sources.some(([,source]) => {
      const at = source.indexOf(quote);
      const after = source.slice(at+quote.length).replace(/^\s*\.\s*/u,"");
      const next = sentences(after)[0] ?? "";
      // Only an adjacent correction is recognized. Use either the old
      // figure explicitly repeated, or a revised figure with the same
      // named place, year, unit and denominator. Do not infer a new value.
      const cue = /^(?:en\s+)?(?:rettelse|korrigering|oppdatert tall)\s*:\s*/iu.exec(next);
      if (!cue) return false;
      const repeated = new RegExp(String.raw`(?:^|[^\d.,])${value}\s+${unit}(?=[\s,;:]|$)`,"iu");
      const correctedRow = revisedScopedValue.exec(next.slice(cue[0].length))?.groups;
      if (correctedRow && scope) {
        return placeKey(correctedRow.place)===scope && correctedRow.year===year &&
          correctedRow.unit.toLowerCase()===measurement && correctedRow.group.toLowerCase()===group.toLowerCase() &&
          thousandths(correctedRow.value)!==thousandths(value);
      }
      return repeated.test(next);
    });
    results.push({metric:canonicalMetric(topic),year,value:thousandths(value),unit:measurement,group:group.toLowerCase(),place:scope,sourceKey,corrected,qualified,rounded,average:/^gjennomsnittlig /iu.test(topic)});
  };
  for (const quote of supportQuotes) {
    const lines = sentences(quote);
    if (lines.some(line=>lateQualification.test(line) && !measurementQualification.test(line))) continue;
    for (const line of lines) {
      const m = rowEndYear.exec(line) ?? rowStartYear.exec(line) ?? recordedAt.exec(line);
      if (m) append(m.groups,quote,line);
      const water = usedWater.exec(line)?.groups;
      if (water) append({...water,metric:"vannforbruket"},quote,line);
      const second = secondReading.exec(line)?.groups;
      if (second) scopedReadings.push({second,quote,line});
    }
    for (let i=0; i<lines.length-1; i++) {
      const header = comparisonHeader.exec(lines[i])?.groups;
      const first = firstReading.exec(lines[i+1])?.groups;
      if (header && first && first.unit===header.unit && first.group===header.group) {
        scopedReadings.push({header,first,quote,line:lines[i+1]});
      }
    }
  }
  // Resolve "the second [measurement]" only in this explicit two-measure
  // construction, across uniquely anchored quotes at the same site.
  const starts = scopedReadings.filter(r=>r.first), ends = scopedReadings.filter(r=>r.second);
  if (starts.length===1 && ends.length===1) {
    const [{first,header,quote:firstQuote,line:firstLine}] = starts, [{second,quote:secondQuote,line:secondLine}] = ends;
    if (firstQuote!==secondQuote && placeKey(header.place)===placeKey(second.place) &&
        first.group===second.group && first.unit===second.unit && first.year<second.year) {
      append({...first,metric:header.metric,place:header.place},firstQuote,firstLine);
      append({...second,metric:header.metric},secondQuote,secondLine);
    }
  }
  return results;
}

// Test outcomes are separate facts. Do not calculate or infer one from
// two measurements, even when those numbers match exactly.
function testScope(record) {
  const scope=splitScope(record.subject);
  return JSON.stringify([canonicalMetric(scope.topic),placeKey(scope.place),record.group.toLowerCase(),
    ...[record.yearA,record.yearB].sort()]);
}

function reportedTestResult(claim, supportQuotes, sourcePair) {
  const key=testScope(claim), want=claim.result.toLowerCase();
  const read = texts => texts.flatMap(sentences).map(line=>inferentialResult.exec(line)?.groups)
    .filter(row=>row&&testScope(row)===key)
    .map(row=>row.result.toLowerCase());
  const cited=read(supportQuotes);
  const full=read(Object.values(sourcePair ?? {}));
  return cited.includes(want) && cited.every(value=>value===want) && full.every(value=>value===want);
}

function independentYears(rows, from, to) {
  return rows.some(first=>first.year===from && first.sourceKey &&
    rows.some(second=>second.year===to && second.sourceKey && second.sourceKey!==first.sourceKey));
}

export function pairedTypedAnnualErrors(insight, supportQuotes, sourcePair, {secondary = false} = {}) {
  let rows, fullRows;
  const errors = new Set();
  const chunks = sentences(insight);
  const claims = secondary ? chunks.flatMap(splitPairedContrasts).map(reviewablePairedClause).filter(Boolean) : chunks;
  for (const sentence of claims) {
    const inverse = scopedClaimInversion.exec(sentence)?.groups;
    const comparable = inverse ? `${inverse.subject} ${inverse.prefix[0].toLowerCase()}${inverse.prefix.slice(1)} ${inverse.verb} ${inverse.rest}` : sentence;
    const equalityClause = reviewablePairedClause(comparable);
    const testClaim=equalityClause ? inferentialClaim.exec(equalityClause)?.groups : null;
    if (testClaim) {
      if (testClaim.yearA===testClaim.yearB || !reportedTestResult(testClaim,supportQuotes,sourcePair)) {
        errors.add("paired_typed_annual_test_result_not_cited");
      }
      continue;
    }
    const equality = equalityClause ? (unchangedClaim.exec(equalityClause) || noDifferenceClaim.exec(equalityClause))?.groups : null;
    const reportedEquality = equalityClause ? displayedEquality.exec(equalityClause)?.groups : null;
    if (equality || reportedEquality) {
      const claim=equality || reportedEquality;
      const scope=splitScope(claim.subject);
      const metric=canonicalMetric(scope.topic), place=placeKey(scope.place), population=claim.group.toLowerCase();
      rows ??= getRows(supportQuotes,sourcePair);
      const matching=rows.filter(row=>row.metric===metric && row.place===place && row.group===population
        && row.average===/^gjennomsnittlig /iu.test(scope.topic) && [claim.yearA,claim.yearB].includes(row.year));
      if (matching.some(row=>row.qualified)) { errors.add("paired_typed_annual_visible_qualification"); continue; }
      if (matching.some(row=>row.corrected)) { errors.add("paired_typed_annual_visible_correction"); continue; }
      const units=new Set(matching.map(row=>row.unit));
      if (units.size!==1 || claim.yearA>=claim.yearB) { errors.add("paired_typed_annual_scope_unclear"); continue; }
      const [unit]=units;
      const witnessed = year => [...new Set(matching.filter(row=>row.year===year).map(row=>row.value))];
      const a=witnessed(claim.yearA), b=witnessed(claim.yearB);
      if (a.length!==1 || b.length!==1) { errors.add("paired_typed_annual_values_not_cited"); continue; }
      if (sourcePair && !independentYears(matching,claim.yearA,claim.yearB)) {
        errors.add("paired_typed_annual_sources_not_independent"); continue;
      }
      // Catch conflicting same-scope measurements outside the chosen quotes.
      if (sourcePair) fullRows ??= getRows(Object.values(sourcePair).flatMap(sentences).filter(Boolean),sourcePair);
      if (fullRows?.some(row=>
        row.metric===metric && row.place===place && row.group===population && row.unit===unit &&
        row.average===matching[0].average &&
        ((row.year===claim.yearA && row.value!==a[0]) || (row.year===claim.yearB && row.value!==b[0])))) {
        errors.add("paired_typed_annual_values_not_cited"); continue;
      }
      if (a[0]!==b[0]) { errors.add("paired_typed_annual_change_incorrect"); continue; }
      if (equality && matching.some(row=>row.rounded)) errors.add("paired_typed_annual_equality_precision_unclear");
      continue;
    }
    const relative = relativeClaim.exec(comparable)?.groups;
    if (relative) {
      const scope = splitScope(relative.subject);
      rows ??= getRows(supportQuotes, sourcePair);
      const topic = canonicalMetric(scope.topic), place = placeKey(scope.place);
      const matching = rows.filter(row=>row.metric===topic && row.place===place &&
        row.unit===relative.unit.toLowerCase() && row.group===relative.group.toLowerCase() &&
        row.average===Boolean(relative.average || /^gjennomsnittlig /iu.test(scope.topic)) &&
        [relative.yearA,relative.yearB].includes(row.year));
      if (matching.some(row=>row.qualified)) {
        errors.add("paired_typed_annual_visible_qualification");
        continue;
      }
      if (matching.some(row=>row.corrected)) {
        errors.add("paired_typed_annual_visible_correction");
        continue;
      }
      const distinct = year => [...new Set(matching.filter(row=>row.year===year).map(row=>row.value))];
      const before = distinct(relative.yearA), after = distinct(relative.yearB);
      if (relative.yearA>=relative.yearB || before.length!==1 || after.length!==1) {
        errors.add("paired_typed_annual_values_not_cited");
        continue;
      }
      if (sourcePair && !independentYears(matching,relative.yearA,relative.yearB)) {
        errors.add("paired_typed_annual_sources_not_independent");
        continue;
      }
      const label = relative.difference.toLowerCase().replace(/^syv$/u,"sju").replace(/^ett$/u,"en");
      const magnitude = /^\d/u.test(label) ? thousandths(label) : smallWords.indexOf(label)*1000;
      const direction = /^(?:kortere|mindre|lavere)$/iu.test(relative.direction) ? -1 : 1;
      if (magnitude<=0 || after[0]-before[0]!==direction*magnitude) {
        errors.add("paired_typed_annual_change_incorrect");
      }
      continue;
    }
    const claim = (fromToClaim.exec(comparable) ?? neutralClaim.exec(comparable))?.groups;
    if (!claim) continue;
    const prefixGroup = groupTail.exec(claim.subject)?.[1];
    const groups = new Set([prefixGroup,claim.groupA,claim.groupB,claim.groupEnd].filter(Boolean).map(word=>word.toLowerCase()));
    if (!groups.size) continue;
    const measurement = claim.unitA.toLowerCase();
    // The existing, separate electricity household pilot handles implicit
    // table rows and holiday-home coverage for these three denominators.
    if (measurement==="kwh" && claim.unitB.toLowerCase()===measurement &&
        groups.size===1 && ["husholdning","person","innbygger"].includes([...groups][0])) continue;
    if (groups.size!==1 || measurement!==claim.unitB.toLowerCase() || claim.yearA>=claim.yearB) {
      errors.add("paired_typed_annual_scope_unclear");
      continue;
    }
    const [population] = groups;
    const scope = splitScope(claim.subject.replace(groupTail,""));
    const topic = canonicalMetric(scope.topic), place = placeKey(scope.place);
    const first = thousandths(claim.start), second = thousandths(claim.end);
    rows ??= getRows(supportQuotes, sourcePair);
    const appropriate = rows.filter(row=>row.metric===topic && row.unit===measurement && row.group===population && row.place===place && row.average===/^gjennomsnittlig /iu.test(scope.topic));
    if (appropriate.some(row=>row.qualified && (row.year===claim.yearA || row.year===claim.yearB))) {
      errors.add("paired_typed_annual_visible_qualification");
      continue;
    }
    if (appropriate.some(row=>row.corrected && (row.year===claim.yearA || row.year===claim.yearB))) {
      errors.add("paired_typed_annual_visible_correction");
      continue;
    }
    const matches = (year, amount) => {
      const candidates = new Set(appropriate.filter(row=>row.year===year).map(row=>row.value));
      return Number.isSafeInteger(amount) && candidates.size===1 && candidates.has(amount);
    };
    if (!matches(claim.yearA,first) || !matches(claim.yearB,second)) {
      errors.add("paired_typed_annual_values_not_cited");
      continue;
    }
    if (sourcePair && !independentYears(appropriate,claim.yearA,claim.yearB)) {
      errors.add("paired_typed_annual_sources_not_independent");
      continue;
    }
    const change = second - first, direction = (claim.direction??"").toLowerCase();
    if ((["falt","sank","gikk ned"].includes(direction) && change>=0) ||
        (["steg","økte","gikk opp"].includes(direction) && change<=0) ||
        Array.from((claim.tail??"").matchAll(deltaPattern), m=>m.groups).some(({kind,kind2,value,value2,unit,unit2,deltaGroup})=>{
          const sign = (kind??kind2).toLowerCase();
          return (unit??unit2).toLowerCase()!==measurement || thousandths(value??value2)!==Math.abs(change) ||
            Boolean(deltaGroup && deltaGroup.toLowerCase()!==population) ||
            (["fall","nedgang","mindre","lavere"].includes(sign)&&change>=0) ||
            (["økning","oppgang","mer","høyere"].includes(sign)&&change<=0);
        })) errors.add("paired_typed_annual_change_incorrect");
  }
  return [...errors];
}
