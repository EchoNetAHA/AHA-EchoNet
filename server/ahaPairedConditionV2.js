// A measurement and a report can describe the same location, but a
// measurement under one condition does not settle the other. Extract
// explicit weather labels; do not infer rain from wet surfaces.
import { reviewablePairedClause, splitPairedContrasts } from "./ahaPairedClaimClausesV2.js";

const sides = ["note","article"];
const measurement = /\b[\p{L}-]*(?:måling|kontroll|test)(?:en|ene|er)?\b/iu;
const report = /\b(?:meldte|melder|oppga|rapporterte|beskrev|sa|fortalte|opplevde)\b/iu;
const site = /\b(?:[Vv]ed|[Ii]|[Pp]å|[Ff]or)\s+(?<site>\p{Lu}[\p{L}-]{2,49})(?!\p{L})/gu;
const sourceWeather = {
  dry: /\b(?:i|under)\s+tørt\s+vær\b/iu,
  rain: /\b(?:i|under)\s+(?:regn(?:et|vær)?|nedbør)\b|\bnår\s+det\s+regner\b/iu
};
const directGap = /\b(?:dekker|omfatter|testet|målte)\s+ikke\b|\b(?:ble|er)\s+ikke\s+(?:testet|målt)\b/iu;
const dismisses = /\b(?:viser|beviser|betyr|slår fast)\s+at\b[^.!?]{0,160}\b(?:ikke\s+(?:trenger|behøver|er\s+nødvendig)|ikke\s+lenger\s+er\s+et\s+problem)\b|\b(?:avkrefter|avfeier|utelukker)\b/iu;
const rainWords = /\b(?:regn(?:et|vær|situasjonen)?|regner|nedbør)\b/iu;
const dryWords = /\btørt\s+vær\b/iu;
const scopedCorrection = /^(?:rettelse|oppdatert|korrigering):\s*(?:målingen|kontrollen|testen)\b/iu;

const lines = text => String(text ?? "").split(/(?<=[.!?])\s+|[\r\n]+/u).map(s=>s.trim());
const sitesOf = line => [...line.matchAll(site)].map(m=>m.groups.site.toLowerCase());
function scopes(line, vocabulary = sourceWeather) {
  const found = new Set();
  for (const clause of splitPairedContrasts(line)) {
    for (const [condition,pattern] of Object.entries(vocabulary)) {
      const match=pattern.exec(clause);
      if (!match) continue;
      const lead=clause.slice(0,match.index);
      // Denials and proposed tests do not supply a witnessed condition.
      if (/\b(?:ikke|aldri|kunne|ville|skulle|bør|dersom|hvis)\b/iu.test(lead)) continue;
      found.add(condition);
    }
  }
  return [...found];
}
function rows(text, marker) {
  return String(text ?? "").split(/\r?\n[\t ]*\r?\n/u).flatMap(paragraph=>{
    let prior = [];
    return lines(paragraph).flatMap(line=>{
      const conditions = scopes(line);
      const explicit = !line.endsWith("?") && marker.test(line) ? sitesOf(line) : [];
      // A nearby explicit correction can contradict a quote without
      // repeating the site. Do not silently choose one of the two readings.
      const names = explicit.length ? explicit : marker===measurement && scopedCorrection.test(line)
        && conditions.length && prior.length===1 ? prior : [];
      prior = explicit;
      return names.map(name=>({name,conditions}));
    });
  });
}
function explicitCondition(rows,name) {
  const sameSite = rows.filter(row=>row.name===name).flatMap(row=>row.conditions);
  return [...new Set(sameSite)];
}

export function pairedConditionErrors(candidate, quotesBySource, sourcePair) {
  const assertions = ["insight","abstraction","why_it_matters","uncertainty"].flatMap(
    field=>lines(candidate[field]).flatMap(splitPairedContrasts).map(reviewablePairedClause).filter(Boolean)
  ).filter(line=>measurement.test(line) && (rainWords.test(line) || dryWords.test(line)) &&
    !/^(?:hvis|dersom)\b/iu.test(line) && !line.endsWith("?"));
  if (!assertions.length) return [];
  const errors = new Set();
  for (const statement of assertions) {
    const gap=directGap.test(statement);
    const named = [rainWords.test(statement) && "rain", dryWords.test(statement) && "dry"].filter(Boolean);
    const dismissal=!gap && dismisses.test(statement) && !/\b(?:viser|betyr|avkrefter|utelukker)\s+ikke\b/iu.test(statement);
    if (!gap && !dismissal) continue;
    for (const name of sitesOf(statement)) {
      for (const [i,measured] of sides.entries()) {
        const reported=sides[1-i];
        const measuredCitations=(quotesBySource[measured] || []).flatMap(quote=>rows(quote,measurement));
        const reportedCitations=(quotesBySource[reported] || []).flatMap(quote=>rows(quote,report));
        if (!measuredCitations.some(row=>row.name===name) || !reportedCitations.some(row=>row.name===name)) continue;
        const actual=explicitCondition(rows(sourcePair[measured],measurement),name);
        const experienced=explicitCondition(rows(sourcePair[reported],report),name);
        const citedActual=explicitCondition(measuredCitations,name);
        const citedExperienced=explicitCondition(reportedCitations,name);
        // One comparable, explicit pair in the quotes AND full context.
        // Multiple or absent scopes do not prove a difference.
        const disjoint=actual.length===1 && experienced.length===1 && actual[0]!==experienced[0]
          && citedActual.length===1 && citedActual[0]===actual[0]
          && citedExperienced.length===1 && citedExperienced[0]===experienced[0];
        if (gap && (!disjoint || !named.includes(experienced[0]))) errors.add("paired_measurement_scope_gap_not_proven");
        if (dismissal && experienced.length>0 && (actual.length!==1 || !experienced.every(scope=>actual.includes(scope) && citedActual.includes(scope)))) {
          errors.add("paired_observation_outside_measurement_scope");
        }
      }
    }
  }
  return [...errors];
}

// Only disjoint day-part families are compared. For example, afternoon
// and end of day both belong to "later" and cannot prove a mismatch.
const dayParts = {
  morning:/\b(?:(?:om|på)\s+morgenen|om\s+formiddagen|på\s+formiddagen)\b/iu,
  later:/\b(?:(?:om|på)\s+(?:ettermiddagen|kvelden)|ved\s+slutten\s+av\s+(?:skole|arbeids)?dagen)\b/iu
};
const roomPattern = /(?<![\p{L}-])([\p{L}-]+?(?:sal(?:en)?|rom(?:met)?|hall(?:en)?))(?![\p{L}-])/giu;
const roomsOf = line => [...new Set([...line.matchAll(roomPattern)].map(([,word])=>
  word.toLowerCase().replace(/(sal|hall)en$|(rom)met$/u,"$1$2")))];
const separateTimes = /\b(?:gjelder|dekker|viser)\s+ulike\s+tidspunkt(?:er)?\b|\b(?:dekker|omfatter)\s+ikke\s+(?:slutten\s+av\s+(?:skole|arbeids)?dagen|ettermiddagen|kvelden|morgenen|formiddagen)\b/iu;
const saysTooSmall = /\bfor\s+(?:liten|lite|svak)\s+til\s+at\b[^.!?]{0,100}\b(?:trenger|behøver)\b/iu;

function locatedDayRows(value, marker) {
  return String(value ?? "").split(/\r?\n[\t ]*\r?\n/u).flatMap(paragraph=>{
    let prior = null;
    return lines(paragraph).flatMap(line=>{
      const names = sitesOf(line);
      const rooms = roomsOf(line);
      const parts = scopes(line,dayParts);
      const explicit = !line.endsWith("?") && marker.test(line)
        && names.length===1 && rooms.length===1 ? {name:names[0],room:rooms[0]} : null;
      const bound = explicit || (marker===measurement && !names.length && !rooms.length
        && parts.length && scopedCorrection.test(line) ? prior : null);
      prior = explicit;
      return bound ? [{...bound,parts}] : [];
    });
  });
}
const placeKey = row => row.name+"\u0000"+row.room;

export function pairedDaypartReview(candidate, exactQuotes, sourcePair) {
  const errors = new Set(), anchors = new Set();
  const statements = ["insight","abstraction","why_it_matters","uncertainty"].flatMap(field=>
    lines(candidate[field]).flatMap(splitPairedContrasts).map(reviewablePairedClause)
      .filter(line=>line && measurement.test(line) && !line.endsWith("?") && !/^(?:hvis|dersom)\b/iu.test(line))
      .map(line=>({line,field})));
  for (const {line,field} of statements) {
    const gap=separateTimes.test(line);
    const dismissal=!gap && (dismisses.test(line) || saysTooSmall.test(line)) &&
      !/\b(?:viser|betyr|avkrefter|utelukker)\s+ikke\b/iu.test(line);
    if (!gap && !dismissal) continue;
    const rooms=roomsOf(line), sites=sitesOf(line);
    if (!rooms.length && !sites.length) continue;
    const relevant = row=>(!rooms.length || rooms.includes(row.room)) && (!sites.length || sites.includes(row.name));
    const pairs=[];
    let roleContext = false;
    for (const [i,measured] of sides.entries()) {
      const reported=sides[1-i];
      const measuredQuotes=(exactQuotes[measured] || []).flatMap(quote=>
        locatedDayRows(quote,measurement).map(row=>({...row,quote})));
      const reportedQuotes=(exactQuotes[reported] || []).flatMap(quote=>
        locatedDayRows(quote,report).map(row=>({...row,quote})));
      if (!measuredQuotes.length || !reportedQuotes.length) continue;
      roleContext=true;
      const measuredFull=locatedDayRows(sourcePair[measured],measurement);
      const reportedFull=locatedDayRows(sourcePair[reported],report);
      for (const m of measuredQuotes.filter(relevant)) for (const r of reportedQuotes.filter(relevant)) {
        const key=placeKey(m);
        if (key!==placeKey(r) || r.parts.length!==1) continue;
        const known = (rows)=>[...new Set(rows.filter(row=>placeKey(row)===key).flatMap(row=>row.parts))];
        const observed=known(reportedFull), measuredAt=known(measuredFull);
        const bothCited=m.parts.length===1 && observed.length===1 && measuredAt.length===1
          && r.parts[0]===observed[0] && m.parts[0]===measuredAt[0];
        const disjoint=bothCited && observed[0]!==measuredAt[0];
        pairs.push({key,m,r,disjoint,matches:bothCited && !disjoint});
      }
    }
    const resolved=pairs.length>0 && new Set(pairs.map(row=>row.key)).size===1;
    if (gap && roleContext && !(resolved && pairs.every(row=>row.disjoint))) {
      errors.add("paired_measurement_daypart_gap_not_proven");
    }
    if (gap && field==="insight" && resolved && pairs.every(row=>row.disjoint)) {
      pairs.forEach(({m,r})=>{anchors.add(m.quote);anchors.add(r.quote);});
    }
    if (dismissal && resolved && !pairs.every(row=>row.matches)) {
      errors.add("paired_observation_outside_daypart_scope");
    }
  }
  return {errors:[...errors],anchors};
}

// Waiting times for booked visits and the walk-in queue are separate
// populations. Counts of complaints are reports, not wait-time measures.
const visitGroups = {
  booked: /\b(?:med\s+(?:timebestilling|bestilt\s+time|timeavtale)|(?:som\s+)?hadde\s+bestilt\s+time)\b/iu,
  walkIn: /\b(?:uten\s+(?:timebestilling|timeavtale|time)|drop[ -]?in)\b/iu
};
const serviceVenue = /\b(?:ved|på|i)\s+(servicetorget|kundesenteret|servicesenteret|resepsjonen|legekontoret|klinikken|biblioteket)\b/giu;
const waitMeasure = /\b(?:ventetid(?:en|er)?|køtid(?:en|er)?)\b/iu;
const reportedQueue = /\b(?:klager|klaget|meldte|rapporterte|oppga|beskrev|fortalte)\b/iu;
const visitScopeGap = /\b(?:sier|viser)\s+ikke\s+om\b|\b(?:dekker|omfatter|måler)\s+ikke\b/iu;
const visitInference = /\b(?:underbygger|viser|beviser|betyr|fastslår)\b[^.!?]{0,190}\b(?:ikke\s+lenger|alle\s+besøkende|kortere\s+ventetid\s+for\s+alle)\b/iu;
const broadVisits = /\balle\s+(?:besøkende|brukere|kunder)\b|\bfor\s+alle\b/iu;

const serviceSites = line=>[...new Set([...sitesOf(line),...[...line.matchAll(serviceVenue)].map(([,term])=>term.toLowerCase())])];
const waitingCorrection=/^(?:rettelse|oppdatert|korrigering):\s*(?:ventetiden|køtiden)\b/iu;
const independentAction=/,\s+og\s+|\s+og\s+(?=(?:mange|flere|noen|andre|den\s+andre)\s+)/iu;
function queueRows(value, marker) {
  return String(value ?? "").split(/\r?\n[\t ]*\r?\n/u).flatMap(paragraph=>{
    let prior=[];
    return lines(paragraph).flatMap(line=>{
      const own=marker.test(line) && !line.endsWith("?") ? serviceSites(line) : [];
      const names=own.length ? own : marker===waitMeasure && waitingCorrection.test(line) && prior.length===1 ? prior : [];
      prior=own;
      const matched=line.split(independentAction).filter(clause=>marker.test(clause));
      const conditions=[...new Set(matched.flatMap(clause=>scopes(clause,visitGroups)))];
      return names.map(name=>({name,conditions}));
    });
  });
}

export function pairedVisitGroupErrors(candidate, exactQuotes, sourcePair) {
  const assertions = ["insight","abstraction","why_it_matters","uncertainty"].flatMap(field=>
    lines(candidate[field]).flatMap(splitPairedContrasts).map(reviewablePairedClause).filter(Boolean)
  ).filter(line=>waitMeasure.test(line) && !line.endsWith("?") && !/^(?:hvis|dersom)\b/iu.test(line));
  const errors=new Set();
  for (const statement of assertions) {
    const parts = statement.split(visitScopeGap);
    const gap=parts.length===2 && visitGroups.booked.test(parts[0]) && visitGroups.walkIn.test(parts[1]);
    const conclusion=statement.split(/\bat\s+/iu).at(-1);
    const expands=!gap && visitInference.test(statement) &&
      (visitGroups.walkIn.test(conclusion) || broadVisits.test(conclusion));
    if (!gap && !expands) continue;
    const named=serviceSites(statement);
    for (const [i,measured] of sides.entries()) {
      const reported=sides[1-i];
      const m=(exactQuotes[measured] || []).flatMap(q=>queueRows(q,waitMeasure));
      const r=(exactQuotes[reported] || []).flatMap(q=>queueRows(q,reportedQueue))
        .filter(row=>row.conditions.includes("walkIn"));
      const possible=[...new Set(m.map(row=>row.name).filter(name=>r.some(row=>row.name===name)))];
      if (!m.length || !r.length) continue;
      const selected=named.length ? possible.filter(name=>named.includes(name)) : possible;
      if (selected.length!==1) {
        if (gap) errors.add("paired_visit_group_gap_not_proven");
        continue;
      }
      const [name]=selected;
      const measuredCohorts=explicitCondition(queueRows(sourcePair[measured],waitMeasure),name);
      const citedCohorts=explicitCondition(m,name);
      const reports=explicitCondition(queueRows(sourcePair[reported],reportedQueue),name);
      if (gap && !(citedCohorts.includes("booked") && measuredCohorts.length===1
          && measuredCohorts[0]==="booked" && reports.includes("walkIn"))) {
        errors.add("paired_visit_group_gap_not_proven");
      }
      if (expands && (broadVisits.test(conclusion) ? !["booked","walkIn"].every(g=>citedCohorts.includes(g))
          : !citedCohorts.includes("walkIn"))) {
        errors.add("paired_visit_group_outside_measurement_scope");
      }
    }
  }
  return [...errors];
}
