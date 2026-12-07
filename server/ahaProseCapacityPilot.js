// Offline pilot for explicit room/seat comparisons, not a general interpreter.
// Only complete supported sentences participate. Unparsed surrounding text
// can contain a qualifier or correction and therefore sends the pair to review.
import { deriveReviewedThresholdDecision } from "./ahaReviewedThresholdDecision.js";

const slot = String.raw`([\p{L}\p{N}][\p{L}\p{N} .-]{0,64})`;
const seats = String.raw`(0|[1-9]\d{0,4})`;
const rx = (source) => new RegExp(source,"u");
const demandPatterns = [
  [rx(`^Til ${slot} trengs ${seats} sitteplasser i ${slot}\\.$`), [1,3,2]],
  [rx(`^For ${slot} trenger vi ${seats} sitteplasser i ${slot}\\.$`), [1,3,2]],
  [rx(`^${slot} trenger ${seats} sitteplasser i ${slot}\\.$`), [1,3,2]],
];
const capacityPatterns = [
  [rx(`^Til ${slot} har ${slot} ${seats} sitteplasser\\.$`), [1,2,3]],
  [rx(`^For ${slot} har ${slot} ${seats} sitteplasser\\.$`), [1,2,3]],
  [rx(`^${slot} har ${seats} sitteplasser til ${slot}\\.$`), [3,1,2]],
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
    if (event && roomLabel.test(room)) return {event,room,n:fields[n],quote};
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
    needed:Number(demand.n),
    available:Number(capacity.n),
    room:demand.room,
    event:demand.event,
    explanation:`${eventLabel}: ${demand.room} har ${fit ? "nok" : "ikke nok"} sitteplasser for det oppgitte behovet (${demand.n} trengs, ${capacity.n} tilgjengelig).`,
    evidence:[{ source:"note", quote:demand.quote },{ source:"article", quote:capacity.quote }],
  };
}
