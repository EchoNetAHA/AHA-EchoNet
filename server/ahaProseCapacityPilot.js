// Offline pilot for explicit room/seat comparisons, not a general interpreter.
// Only complete supported sentences participate. Unparsed surrounding text
// can contain a qualifier or correction and therefore sends the pair to review.
import { deriveReviewedThresholdDecision, validateReviewedThresholdClaim } from "./ahaReviewedThresholdDecision.js";
import {sourceSnapshotDigest} from "./ahaReviewedAnnualComparison.js";

const slot = String.raw`([\p{L}\p{N}][\p{L}\p{N} .-]{0,64})`;
// Match a single numeric token, then admit only a closed set of exact cardinal
// values. Do not coerce approximations, ranges or unrelated words.
const cardinals = "null én to tre fire fem seks sju åtte ni ti elleve tolv tretten fjorten femten seksten sytten atten nitten".split(" ");
const numberWords = new Map(cardinals.map((word,i)=>[word,i]));
numberWords.set("en",1);
numberWords.set("syv",7);
const tens = ["tjue","tretti","førti","femti","seksti","sytti","åtti","nitti"];
for (const [i,tenth] of tens.entries()) {
  const base = (i+2)*10;
  numberWords.set(tenth,base);
  for (let unit=1; unit<10; unit++) numberWords.set(tenth+cardinals[unit].replace("é","e"),base+unit);
}
function parseCardinal(raw) {
  if (/^(?:0|[1-9]\d{0,4})$/u.test(raw)) return Number(raw);
  return numberWords.get(raw);
}
const seats = String.raw`(0|[1-9]\d{0,4}|[\p{Ll}]+)`;
const seatNoun = "sitteplass(?:er)?";
const rx = (source) => new RegExp(source,"u");
const demandPatterns = [
  [rx(`^Til ${slot} trengs ${seats} ${seatNoun} i ${slot}\\.$`), [1,3,2]],
  [rx(`^For ${slot} trenger vi ${seats} ${seatNoun} i ${slot}\\.$`), [1,3,2]],
  [rx(`^${slot} trenger ${seats} ${seatNoun} i ${slot}\\.$`), [1,3,2]],
  [rx(`^Behovet på ${slot} er ${seats} ${seatNoun} i ${slot}\\.$`), [1,3,2]],
  [rx(`^Til ${slot} er det behov for ${seats} ${seatNoun} i ${slot}\\.$`), [1,3,2]],
  [rx(`^Det trengs ${seats} ${seatNoun} i ${slot} til ${slot}\\.$`), [3,2,1]],
];
const capacityPatterns = [
  [rx(`^Til ${slot} har ${slot} ${seats} ${seatNoun}\\.$`), [1,2,3]],
  [rx(`^For ${slot} har ${slot} ${seats} ${seatNoun}\\.$`), [1,2,3]],
  [rx(`^${slot} har ${seats} ${seatNoun} til ${slot}\\.$`), [3,1,2]],
  [rx(`^Sitteplasskapasiteten i ${slot} til ${slot} er ${seats}\\.$`), [2,1,3]],
  [rx(`^Det er ${seats} ${seatNoun} i ${slot} til ${slot}\\.$`), [3,2,1]],
];

// Closed labels rather than free-form clause capture: in particular do not
// swallow "bare ...", "hvis ...", "inntil ...", or an embedded comparison.
// Seats can be managed without importing transport or zoning assumptions.
const namedEvent = /^([\p{Lu}][\p{L}\p{N}-]*(?: [\p{Lu}][\p{L}\p{N}-]*){0,2}) (.+)$/u;
const months = "januar februar mars april mai juni juli august september oktober november desember".split(" ");
const roomLabel = /^(?:sal|rom|møterom|auditorium) [A-ZÆØÅ0-9][A-ZÆØÅ0-9-]{0,7}$/iu;
const label = (text) => text.normalize("NFC").replace(/ +/g," ");
const comparable = (text) => label(text).toLocaleLowerCase("nb-NO");

function datedEvent(raw) {
  const match = namedEvent.exec(raw);
  if (!match) return null;
  const [, name, date] = match;
  const iso = /^(20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.exec(date);
  const local = /^(0?[1-9]|[12]\d|3[01])\. ([a-z]+) (20\d{2})$/u.exec(date);
  const month = local && months.indexOf(local[2])+1;
  if (!iso && !month) return null;
  const [y,m,d] = (iso ? iso.slice(1) : [local[3],month,local[1]]).map(Number);
  const checked = new Date(Date.UTC(y,m-1,d));
  if (checked.getUTCMonth()!==m-1 || checked.getUTCDate()!==d) return null;
  return { name, date:checked.toISOString().slice(0,10) };
}

function readPremise(source,patterns) {
  if (typeof source !== "string" || source.length > 2000) return null;
  // Retain exact uncropped spelling for the eventual citation.
  const quote = source.trim();
  const sentence = label(quote);
  for (const [pattern,[e,r,n]] of patterns) {
    const fields=pattern.exec(sentence);
    if (fields?.[0] !== sentence) continue;
    const event = datedEvent(fields[e]);
    const room = fields[r];
    const count = parseCardinal(fields[n]);
    if (event && roomLabel.test(room) && Number.isInteger(count)) return {event,room,n:count,quote};
  }
  return null;
}

export function evaluateProseCapacityPair({note,article} = {}) {
  const demand = readPremise(note,demandPatterns);
  const capacity = readPremise(article,capacityPatterns);
  if (!demand || !capacity) return {status:"needs_review",reason:"unresolved_prose",unresolved:[
    ...(!demand ? ["note"] : []), ...(!capacity ? ["article"] : [])
  ]};
  if (comparable(demand.event.name)!==comparable(capacity.event.name)
    || demand.event.date!==capacity.event.date || comparable(demand.room)!==comparable(capacity.room)) {
    return {status:"needs_review",reason:"different_event_or_room",unresolved:["note","article"]};
  }
  const eventLabel = demand.event.name+" "+demand.event.date;
  const scope = eventLabel+" - "+demand.room;
  const quantity = "Sitteplassbehov";
  const header = `Omfang: ${scope}\nStørrelse: ${quantity}`;
  const scored = deriveReviewedThresholdDecision({
    note:`${header}\nMålt: ${demand.n} personer`,
    article:`${header}\nGrense: <= ${capacity.n} personer`
  });
  if (scored.status!=="derived") return scored;
  const fit=scored.claim.met;
  return {
    status:"derived",
    fits:fit,
    needed:demand.n,
    available:capacity.n,
    room:demand.room,
    event:demand.event,
    explanation:`${eventLabel}: ${demand.room} har ${fit ? "nok" : "ikke nok"} sitteplasser for det oppgitte behovet (${demand.n} trengs, ${capacity.n} i oppgitt kapasitet).`,
    evidence:[{ source:"note", quote:demand.quote },{ source:"article", quote:capacity.quote }],
  };
}

// Gate only complete, explicitly dated seat decisions; this doesn't activate
// the separate capacity endpoint or authorize human review of longer inputs.
const seatTotals = rx(`^(.{1,25}) trenger ${seats} ${seatNoun} og har ${seats} ${seatNoun}\\.?$`);

// An event-specific signup limit is not a measurement of chairs or a
// confirmed booking. Compare the two quoted counts and follow only a
// fallback explicitly stated by the organizer.
const signupEvent = String.raw`[\p{L}\p{N}][\p{L}\p{N}-]{1,45}`;
const signupRoom = String.raw`(?:det (?:lille|store) rommet|(?:sal|rom|møterom|auditorium) [\p{L}\p{N}][\p{L}\p{N}-]{0,7})`;
const signupCount = String.raw`(?:0|[1-9]\d{0,4})`;
const signupRx = body => new RegExp(body,"iu");
const signupSource = signupRx(`^På (?<event>${signupEvent}) har (?<actual>${signupCount}) deltakere meldt seg på\\.`);
const roomSource = signupRx(`^For (?<event>${signupEvent}) har (?<room>${signupRoom}) plass til (?<limit>${signupCount}) deltakere\\.(?: Ved flere brukes (?<fallback>${signupRoom})\\.)?`);
const within = signupRx(`^De (?<actual>${signupCount}) deltakerne er innenfor kapasiteten på (?<limit>${signupCount})\\.?$`);
const above = signupRx(`^De (?<actual>${signupCount}) deltakerne får ikke plass når (?<room>${signupRoom}) tar (?<limit>${signupCount})\\.?$`);
const roomAction = signupRx(`^(?:Behold|Bruk) (?<room>${signupRoom}) til (?<event>${signupEvent})\\.?$`);
function signupRoomErrors(statementsByField, sources, support) {
  const errors = new Set();
  const roles = [["note","article"],["article","note"]].flatMap(([a,b])=>{
    const actual=sources[a]?.trim(), rule=sources[b]?.trim();
    const demand=signupSource.exec(actual?.normalize("NFC") ?? "");
    const capacity=roomSource.exec(rule?.normalize("NFC") ?? "");
    return demand && capacity ? [{actual,rule,demand,capacity,a,b}] : [];
  });
  if (roles.length !== 1) return errors;
  const claims=[], actions=[];
  for (const lines of statementsByField) {
    lines.forEach((line,i)=>{
      const fits=within.exec(line)?.groups, over=above.exec(line)?.groups;
      if (!fits && !over) return;
      claims.push({... (fits ?? over),met:Boolean(fits)});
      const action=roomAction.exec(lines[i-1]??"")?.groups;
      if (action) actions.push(action);
    });
  }
  if (!claims.length) return errors;
  const {actual,rule,demand,capacity,a,b}=roles[0];
  const proof=demand.groups, limit=capacity.groups;
  const same=(x,y)=>comparable(x)===comparable(y);
  const cited=(key,text)=>support[key]?.some(quote=>quote.trim()===text);
  if (demand[0] !== actual.normalize("NFC") || capacity[0] !== rule.normalize("NFC") ||
      !same(proof.event,limit.event) || !cited(a,actual) || !cited(b,rule)) {
    errors.add("paired_signup_room_needs_review");
    return errors;
  }
  const header=`Omfang: ${proof.event} i ${limit.room}\nStørrelse: Påmeldte deltakere`;
  const pair=(value,max)=>({
    note:`${header}\nMålt: ${value} personer`,
    article:`${header}\nGrense: <= ${max} personer`,
  });
  const current=pair(proof.actual,limit.limit);
  const decision=deriveReviewedThresholdDecision(current);
  if (decision.status!=="derived") {
    errors.add("paired_signup_room_needs_review");
    return errors;
  }
  for (const claim of claims) {
    if (claim.room && !same(claim.room,limit.room)) {
      errors.add("paired_signup_room_needs_review");
      continue;
    }
    const proposed=deriveReviewedThresholdDecision(pair(claim.actual,claim.limit));
    if (proposed.status!=="derived" ||
        validateReviewedThresholdClaim(current,{...proposed.claim,met:claim.met}).status!=="derived") {
      errors.add("paired_signup_room_counts");
    }
  }
  for (const action of actions) {
    const expected=decision.claim.met ? limit.room : limit.fallback;
    if (!expected || !same(action.event,proof.event)) errors.add("paired_signup_room_needs_review");
    else if (!same(action.room,expected)) errors.add("paired_signup_room_wrong");
  }
  return errors;
}

// Resolve a few complete, explicitly scoped formulations to the same
// event, room and fit claim. Word order does not change available seating.
const pairedSeatAssertions = [
  /^(?<room>.{1,25}) har (?<negative>ikke )?nok sitteplasser til (?<event>.{1,100}?)\.?$/iu,
  /^Til (?<event>.{1,100}?) er det (?<negative>ikke )?nok sitteplasser i (?<room>.{1,25}?)\.?$/iu,
  /^Vi får (?<negative>ikke )?plass til alle i (?<room>.{1,25}?) under (?<event>.{1,100}?)\.?$/iu
];

function isolatedSeatPremise(raw,quotes,patterns) {
  const source=raw.trim();
  const candidates=(quotes??[]).flatMap(quote=>{
    const proof=readPremise(quote,patterns);
    if (!proof) return [];
    const pos=source.indexOf(proof.quote);
    if (pos<0 || source.indexOf(proof.quote,pos+1)!==-1 ||
        (pos>0&&!/\.\s+$/u.test(source.slice(0,pos))) ||
        (pos+proof.quote.length<source.length&&!/\s/u.test(source[pos+proof.quote.length]))) return [];
    const extra=[source.slice(0,pos),source.slice(pos+proof.quote.length)].flatMap(part=>
      part.trim().split(/(?<!\d\.)(?<=\.)\s+|[\r\n]+/u).map(x=>x.trim()).filter(Boolean));
    for (const line of extra) {
      const statement=line.replace(/^(?:rettelse|oppdatert|korrigering):\s*/iu,"");
      const other=readPremise(statement,demandPatterns)??readPremise(statement,capacityPatterns);
      if (!other || (other.event.date===proof.event.date &&
          comparable(other.event.name)===comparable(proof.event.name) &&
          comparable(other.room)===comparable(proof.room))) return [];
    }
    return [proof.quote];
  });
  const unique=[...new Set(candidates)];
  return unique.length===1 ? unique[0] : source;
}

function hasSeatValueConflict(sources,support,event,room) {
  const scoped=f=>f && f.event.date===event.date && comparable(f.event.name)===comparable(event.name) &&
    comparable(f.room)===comparable(room);
  // Compare numbers only inside the same role. A need of 26 and a
  // capacity of 28 are two compatible facts, not a contradiction.
  const paragraphs=Object.values(sources).flatMap(source=>source.trim()
    .split(/(?<!\d\.)(?<=\.)\s+|[\r\n]+/u)
    .map(line=>line.trim().replace(/^(?:rettelse|oppdatert|korrigering):\s*/iu,"")));
  return [demandPatterns,capacityPatterns].some(patterns=>{
    const cited=Object.values(support).flat().map(quote=>readPremise(quote,patterns)).filter(scoped);
    if (!cited.length) return false;
    return paragraphs.map(line=>readPremise(line,patterns)).filter(scoped)
      .some(f=>cited.some(p=>p.n!==f.n));
  });
}

export function validatePairedSeatAssertions(candidate, sources, support) {
  let decision;
  let hasScopedEvidence = false;
  const statementsByField = ["insight","abstraction","why_it_matters","uncertainty"].map(field =>
    // Don't split "14. mars" into two sentences.
    String(candidate[field] ?? "").split(/(?<=[!?])\s+|(?<!\d\.)(?<=\.)\s+|[\r\n]+/u).map(line=>line.trim())
  );
  const errors = signupRoomErrors(statementsByField,sources,support);
  const statements = statementsByField.flat();
  for (const sentence of statements) {
    const claim = pairedSeatAssertions.map(pattern=>pattern.exec(sentence)?.groups).find(Boolean);
    if (!claim || !roomLabel.test(claim.room)) continue;
    const {room,negative} = claim;
    const event = datedEvent(claim.event);
    if (!event) continue;
    decision ??= evaluateProseCapacityPair({
      note:isolatedSeatPremise(sources.note,support.note,demandPatterns),
      article:isolatedSeatPremise(sources.article,support.article,capacityPatterns)
    });
    if (decision.status !== "derived" || decision.event.date !== event.date ||
        comparable(decision.event.name) !== comparable(event.name) ||
        comparable(decision.room) !== comparable(room) ||
        !decision.evidence.every(({source,quote}) => support[source]?.some(cited => cited.trim() === quote))) {
      errors.add(hasSeatValueConflict(sources,support,event,room)
        ? "paired_seat_values_conflict" : "paired_seat_decision_needs_review");
    } else {
      hasScopedEvidence = true;
      if (decision.fits !== !negative) errors.add("paired_seat_decision_wrong");
    }
  }
  // In a decision already bound to one event/room, a bare same-room
  // restatement of both counts cannot switch the numbers or their roles.
  if (hasScopedEvidence) for (const sentence of statements) {
    const counts = seatTotals.exec(comparable(sentence));
    if (!counts || counts[1] !== comparable(decision.room)) continue;
    if (parseCardinal(counts[2]) !== decision.needed || parseCardinal(counts[3]) !== decision.available) {
      errors.add("paired_seat_decision_counts");
    }
  }
  return errors;
}

// Local experiment: only the caller that reviewed the complete sources may
// supply these records. A digest detects edits; it is not reviewer authority.
// Do not expose this function to an HTTP body or pass model annotations here.
export function evaluateReviewedCapacityPair(sources, reviews) {
  const review=(reason,role)=>({status:"needs_review",reason,unresolved:[role]});
  const excerpts={}, bindings={};
  for (const role of ["note","article"]) {
    const source=sources && Object.hasOwn(sources,role) ? sources[role] : undefined;
    const record=reviews && Object.hasOwn(reviews,role) ? reviews[role] : undefined;
    if (typeof source!=="string" || !source.trim() || source.length>12000 ||
        !record || typeof record!=="object" || Array.isArray(record) ||
        !["quote","digest","verdict"].every(key=>Object.hasOwn(record,key))) {
      return review("missing_or_invalid_source_review",role);
    }
    if (sourceSnapshotDigest(source)!==record.digest) return review("stale_source_review",role);
    if (record.verdict!=="no_effect") return review("context_not_cleared",role);
    const quote=record.quote;
    if (typeof quote!=="string" || !quote || quote.length>2000 || quote.trim()!==quote) {
      return review("invalid_reviewed_excerpt",role);
    }
    const offset=source.indexOf(quote);
    const paragraphs=source.split(/\r?\n[ \t]*\r?\n/u);
    if (offset<0 || source.indexOf(quote,offset+1)!==-1 || !paragraphs.some(p=>p.trim()===quote)) {
      return review("invalid_reviewed_excerpt",role);
    }
    excerpts[role]=quote;
    bindings[role]={offset,digest:record.digest};
  }
  const decision=evaluateProseCapacityPair(excerpts);
  if (decision.status!=="derived") return decision;
  return {...decision,evidence:decision.evidence.map(row=>({...row,...bindings[row.source]}))};
}
