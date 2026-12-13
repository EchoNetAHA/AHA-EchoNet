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
export function parseCardinal(raw) {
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

// A dated room inventory can contain both the old count and its explicit
// replacement. Resolve the room and date before comparing counts.
const roomScope = String.raw`(?<room>(?:sal|rom|møterom|auditorium) [a-zæøå0-9][a-zæøå0-9-]{0,7})`;
const roomDate = String.raw`(?<date>\d{1,2}\. (?:${months.join("|")})(?: 20\d{2})?)`;
const chairs = "(?:seter|sitteplasser|plasser)";
const personNoun = "(?:deltakere|personer)";
const roomRx = body => new RegExp(body,"iu");
const roomSentence = roomRx(String.raw`(?<=[!?])\s+|(?<!\d\.)(?<=\.)\s+|(?<=\d\.)\s+(?!(?:${months.join("|")})\b)|[\r\n]+`);
const headDemand = [
  roomRx(String.raw`^[\p{L}\p{N} -]{2,90} (?:har|samler|dokumenterer) (?<need>\d{1,5}) ${personNoun} i ${roomScope} ${roomDate}\.$`),
  roomRx(String.raw`^[\p{L}\p{N} -]{2,90}: (?<need>\d{1,5}) ${personNoun} i ${roomScope} ${roomDate}\.$`)
];
const inventory = [
  roomRx(String.raw`^${roomScope} har (?<capacity>\d{1,5}) ${chairs} ${roomDate}\.$`),
  roomRx(String.raw`^Kapasiteten i ${roomScope} ${roomDate} er (?<capacity>\d{1,5}) ${chairs}\.$`),
  roomRx(String.raw`^Den første (?:planen|romplanen) oppga (?<capacity>\d{1,5}) ${chairs} i ${roomScope} ${roomDate}\.$`)
];
const twoLists = roomRx(String.raw`^Den ene romlisten sier at ${roomScope} har (?<capacity>\d{1,5}) ${chairs} ${roomDate}\. Den andre sier (?<other>\d{1,5}), uten å oppgi hvilken som er nyest\.$`);
const roomStatements = [
  [roomRx(String.raw`^${roomScope} har (?<capacity>\d{1,5}) ${chairs} til de (?<need>\d{1,5}) deltakerne ${roomDate}\.?$`), "capacity"],
  [roomRx(String.raw`^${roomScope} har plass til alle (?<need>\d{1,5})(?: deltakerne)? ${roomDate},? med (?<gap>\p{L}+|\d{1,5}) ${chairs} (?:til overs|ledig)\.?$`), "surplus"],
  [roomRx(String.raw`^${roomScope} mangler (?<gap>\p{L}+|\d{1,5}) ${chairs} til de (?<need>\d{1,5}) deltakerne ${roomDate}\.?$`), "shortfall"],
  [roomRx(String.raw`^${roomScope} har (?<capacity>\d{1,5}) ${chairs} og (?:nok plass|får plass) til alle (?<need>\d{1,5})(?: ${personNoun}| deltakerne)? ${roomDate}\.?$`), "fits"],
  [roomRx(String.raw`^Det mangler (?<gap>\p{L}+|\d{1,5}) ${chairs} til de (?<need>\d{1,5}) deltakerne i ${roomScope} ${roomDate}\.?$`), "shortfall"],
  [roomRx(String.raw`^${roomScope} har (?<gap>\p{L}+|\d{1,5}) flere ${chairs} enn de (?<need>\d{1,5}) deltakerne trenger ${roomDate}\.?$`), "surplus"],
  [roomRx(String.raw`^${roomScope} har plass til alle de (?<need>\d{1,5}) deltakerne ${roomDate} med (?<gap>\p{L}+|\d{1,5}) ${chairs} ledig\.?$`), "surplus"],
  [roomRx(String.raw`^Avklar gjeldende kapasitet for ${roomScope} ${roomDate} før de (?<need>\d{1,5}) deltakerne får en bekreftet plass\.?$`), "question"]
];
function roomFacts(line, patterns) {
  return patterns.map(re=>re.exec(line)?.groups).find(Boolean);
}
function roomKey(fact) {
  const [day,month,year]=comparable(fact.date).split(" ");
  const m=months.indexOf(month), d=Number(day.slice(0,-1));
  // No year is not interchangeable with any explicit year.
  const date=new Date(Date.UTC(Number(year??2000),m,d));
  if (m<0 || date.getUTCMonth()!==m || date.getUTCDate()!==d) return null;
  return comparable(fact.room)+"|"+(year??"year-unknown")+":"+m+":"+d;
}
const revisedRoomLine = /^(?:korrigert(?: romplan)?|rettelse|oppdatert(?: romplan)?|korrigering):\s*/iu;
const archivalRoomLine = /^(?:opprinnelig (?:romoversikt|romplan)|første romplan):\s*/iu;
const archivalRoomSuffix = / i den gamle (?:planen|romplanen)\.$/iu;

export function ordinaryRoomEvidence(candidate,sources,quotes) {
  const anchors=new Set(), errors=new Set();
  const required=roomFacts(sources.note.trim(),headDemand);
  if (!required || !roomKey(required) || Number(required.need)<1) return {anchors,errors};
  const article=sources.article.trim();
  const contradictory=twoLists.exec(article)?.groups;
  const lines=article.split(roomSentence).map(line=>line.trim()).filter(Boolean);
  const rows=lines.map(line=>{
    const correction=revisedRoomLine.test(line);
    const archived=archivalRoomLine.test(line)||archivalRoomSuffix.test(line)||/^Den første /u.test(line);
    const fact=roomFacts(line.replace(revisedRoomLine,"").replace(archivalRoomLine,"").replace(archivalRoomSuffix,"."),inventory);
    return fact ? {...fact,correction,archived,line} : null;
  });
  const validRows=rows.filter(row=>row && roomKey(row)===roomKey(required));
  const latest=validRows.filter(row=>row.correction);
  const current=latest.length ? latest : validRows.filter(row=>!row.archived);
  const capacities=new Set(current.map(row=>Number(row.capacity)));
  if (contradictory && roomKey(contradictory)===roomKey(required)) {
    capacities.add(Number(contradictory.capacity));
    capacities.add(Number(contradictory.other));
  }
  const noteQuote=quotes.note.find(quote=>quote.trim()===sources.note.trim());
  const articleQuote=quotes.article.find(quote=>quote.trim()===article);
  // A whole-source correction is checked even when the model selected a stale
  // snippet. An answer can cite the current complete sentence instead.
  const currentQuotes=current.map(({line})=>quotes.article.find(quote=>quote.trim()===line));
  const citedArticle=articleQuote ? [articleQuote] :
    currentQuotes.length && currentQuotes.every(Boolean) ? currentQuotes : [];
  const exact=Boolean(noteQuote && citedArticle.length);
  const conflictCited=Boolean(articleQuote || (capacities.size>1 && citedArticle.length>1));
  const complete=rows.every(Boolean)||Boolean(contradictory);
  for (const field of ["insight","abstraction","why_it_matters","uncertainty"]) {
    for (const sentence of String(candidate[field]??"").split(roomSentence)) {
      for (const [pattern,kind] of roomStatements) {
        const fact=pattern.exec(sentence.trim())?.groups;
        if (!fact) continue;
        const comparableScope=roomKey(fact)===roomKey(required);
        const need=Number(required.need), capacity=[...capacities][0];
        const gap=fact.gap ? parseCardinal(comparable(fact.gap)) : undefined;
        const proof=kind==="question" ? capacities.size>1 && conflictCited :
          capacities.size===1 && (kind==="fits" || kind==="capacity" ? Number(fact.capacity)===capacity && (kind==="capacity" || capacity>=need) :
            kind==="shortfall" ? gap>0 && gap===need-capacity : gap>=0 && gap===capacity-need);
        if (!exact || !complete || !comparableScope || Number(fact.need)!==need || !proof) {
          errors.add(!exact || !complete || !comparableScope || kind==="question" ? "paired_seat_decision_needs_review" :
            capacities.size>1 ? "paired_seat_values_conflict" :
            capacities.size===1 ? "paired_seat_decision_counts" : "paired_seat_decision_needs_review");
        } else if (field==="insight") {
          anchors.add(noteQuote);
          for (const quote of citedArticle) anchors.add(quote);
        }
      }
    }
  }
  return {anchors,errors};
}

// An earlier head count is not a room capacity rule. A monthly rule
// can cover a dated booking only when stated for that whole month.
const venueName=String.raw`(?<venue>[\p{L}][\p{L}\p{N}-]{2,39})`;
const capacityMonth=String.raw`(?<month>${months.join("|")})(?: (?<year>20\d{2}))?`;
const attendanceDate=String.raw`(?<day>\d{1,2})\. ${capacityMonth}`;
const periodCapacitySource=roomRx(String.raw`^${venueName} (?<basis>tok|har plass til) (?<capacity>\d{1,5}) personer i (?<whole>hele )?${capacityMonth}\.$`);
const datedRegistration=roomRx(String.raw`^Møtenotatet oppgir (?<need>\d{1,5}) påmeldte i ${venueName} ${attendanceDate}\.$`);
const explicitSeatMargin=roomRx(String.raw`^Det (?<direction>er|mangler) akkurat (?<margin>\d{1,5}|\p{L}+) (?:ledig(?:e)? )?plass(?:er)? i ${venueName} ${attendanceDate}\.?$`);
function periodDay(fact) {
  const month=months.indexOf(comparable(fact.month)), day=Number(fact.day);
  const checked=new Date(Date.UTC(Number(fact.year??2000),month,day));
  return checked.getUTCDate()===day && checked.getUTCMonth()===month ? day : null;
}
const sameCapacityPeriod=(a,b)=>comparable(a.venue)===comparable(b.venue) &&
  comparable(a.month)===comparable(b.month) && a.year===b.year;
export function datedCapacityMargin(candidate,sources,quotes) {
  const errors=new Set();
  const pairs=[["note","article"],["article","note"]].flatMap(([capSide,regSide])=>{
    const capacity=periodCapacitySource.exec(sources[capSide].trim())?.groups;
    const signup=datedRegistration.exec(sources[regSide].trim())?.groups;
    return capacity && signup ? [{capSide,regSide,capacity,signup}] : [];
  });
  if (pairs.length!==1) return errors;
  const {capSide,regSide,capacity,signup}=pairs[0];
  const hasBoth=[capSide,regSide].every(side=>quotes[side].some(quote=>quote.trim()===sources[side].trim()));
  for (const field of ["insight","abstraction","why_it_matters","uncertainty"]) {
    for (const raw of String(candidate[field]??"").split(roomSentence)) {
      const fact=explicitSeatMargin.exec(raw.trim())?.groups;
      if (!fact) continue;
      if (!hasBoth || !capacity.whole || comparable(capacity.basis)!=="har plass til" ||
          !sameCapacityPeriod(capacity,signup) || !sameCapacityPeriod(signup,fact) ||
          !periodDay(fact) || periodDay(signup)!==periodDay(fact)) {
        errors.add("paired_room_period_not_supported");
        continue;
      }
      const margin=Number(capacity.capacity)-Number(signup.need);
      const asserted=parseCardinal(comparable(fact.margin));
      if (Math.abs(margin)!==asserted || margin===0 ||
          (margin>0)!==(comparable(fact.direction)==="er")) {
        errors.add("paired_seat_decision_counts");
      }
    }
  }
  return errors;
}

// Capacity includes the driver only when the source says so. An unresolved
// membership statement can justify a question, not a booking.
const vehicleNumber=String.raw`(?<part>\d{1,3}|\p{L}{2,18})`;
const vehicleNames="bilen|minibussen|varebilen";
const travelGroup="reiselaget|reisefølget|gruppen";
const passengerCount=roomRx(String.raw`^(?:${travelGroup}) består av ${vehicleNumber} personer\.$`);
const totalVehicleSeats=roomRx(String.raw`^(?<vehicle>${vehicleNames}) har ${vehicleNumber} seter inkludert førersetet, (?<answer>men bestillingen sier ikke om føreren er en av de \p{L}+|og føreren er en av de \p{L}+|og føreren kommer i tillegg)\.$`);
const vehicleQuestion=roomRx(String.raw`^Avklar om føreren er medregnet i (?:${travelGroup}) før (?<vehicle>${vehicleNames}) reserveres[.?]$`);
const vehicleFitAssertion=roomRx(String.raw`^(?=.*\b(?:${vehicleNames})\b)(?=.*\b(?:${travelGroup})\b)(?=.*\b(?:får plass|kan reservere|garantert nok plass)\b).{4,180}[.!]$`);
const uncertaintySentence=roomRx(String.raw`^Ellers kan (?:én|en) av de ${vehicleNumber} mangle sete\.$`);
export function driverSeatEvidence(candidate,sources,quotes) {
  const errors=new Set(), anchors=new Set();
  const note=sources.note.trim(), article=sources.article.trim();
  const demand=passengerCount.exec(note)?.groups;
  const rule=totalVehicleSeats.exec(article)?.groups;
  if (!demand || !rule) return {errors,anchors};
  const people=parseCardinal(comparable(demand.part)), seatsAvailable=parseCardinal(comparable(rule.part));
  const answer=comparable(rule.answer), explicitAdd=answer.endsWith("kommer i tillegg");
  const unknown=answer.startsWith("men ");
  const membershipCount=explicitAdd ? people : parseCardinal(answer.split(" ").at(-1));
  const settled=!unknown && membershipCount===people;
  const exact=quotes.note.find(q=>q.trim()===note) && quotes.article.find(q=>q.trim()===article);
  for (const field of ["insight","abstraction","why_it_matters","uncertainty"]) {
    for (const raw of String(candidate[field]??"").split(roomSentence)) {
      const sentence=raw.trim();
      if (vehicleFitAssertion.test(sentence) && (!settled || people+(explicitAdd ? 1 : 0)>seatsAvailable)) {
        errors.add("paired_vehicle_driver_seat_unproven");
      }
      const question=vehicleQuestion.exec(sentence)?.groups;
      if (question) {
        if (!unknown || !exact || membershipCount!==people ||
            !Number.isInteger(people) || people<1 || seatsAvailable!==people ||
            comparable(question.vehicle)!==comparable(rule.vehicle)) {
          errors.add("paired_vehicle_driver_question_not_supported");
        } else if (field==="insight") {
          for (const q of [...quotes.note,...quotes.article]) {
            if (q.trim()===note || q.trim()===article) anchors.add(q);
          }
        }
      }
      const conditional=uncertaintySentence.exec(sentence)?.groups;
      if (conditional && parseCardinal(comparable(conditional.part))!==people) {
        errors.add("paired_vehicle_driver_question_not_supported");
      }
    }
  }
  return {errors,anchors};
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

// Both records must describe the same activity. Keep any trailing correction
// or qualifier outside this automatic calculation.
const schoolNeed = rx(`^Skolen har ${seats} elever som alle skal ha hver sin fungerende maskin under (prøven|eksamen)\\.$`);
const schoolSupply = rx(`^Av skolens ${seats} maskiner er ${seats} ute av drift under (prøven|eksamen)\\.$`);
const weekday = "(mandag|tirsdag|onsdag|torsdag|fredag|lørdag|søndag)";
const swimNeed = rx(`^Svømmeklubben har ${seats} påmeldte barn til ${weekday}ens trening\\. Alle skal ha plass i bassenget samtidig\\.$`);
const swimSupply = rx(`^(?:Klubben|Svømmeklubben) har reservert ${seats} baner med plass til ${seats} barn i hver på ${weekday}\\.$`);

function capacityFacts(demand, supply) {
  const school = schoolNeed.exec(demand);
  const need = school ?? swimNeed.exec(demand);
  if (!need) return null;
  const stock = (school ? schoolSupply : swimSupply).exec(supply);
  if (!stock || need[2] !== stock[3]) return null;
  const needed = parseCardinal(need[1]);
  const units = parseCardinal(stock[1]);
  const adjustment = parseCardinal(stock[2]);
  if (!needed || !units || adjustment === undefined) return null;
  if (school) {
    if (adjustment > units) return null;
    return {
      needed, available:units-adjustment, singular:"maskin", plural:"maskiner",
      detail:`Av skolens ${units} maskiner er ${adjustment} ute av drift under ${need[2]}.`,
      condition:`Hvis alle ${needed} elever skal ta ${need[2]} samtidig`
    };
  }
  if (!adjustment) return null;
  return {
    needed, available:units*adjustment, singular:"plass", plural:"plasser",
    detail:`Svømmeklubben har reservert ${units} baner med plass til ${adjustment} barn i hver på ${need[2]}.`,
    condition:`Hvis alle ${needed} barn skal trene samtidig`
  };
}

// Resolve the activity and resource independently in each source before
// arithmetic. A maximum supports a lower bound on shortages only.
const resources = new Map([
  ["kamera","kameraer"], ["maskin","maskiner"], ["sykkel","sykler"],
  ["nettbrett","nettbrett"], ["hjelm","hjelmer"], ["mikrofon","mikrofoner"]
]);
const activity = "([a-zæøå-]{3,40})";
const personalNeed = new RegExp(String.raw`^alle ${seats} deltakerne (?:i|på) ${activity} trenger (?:hvert sitt|hver sin|hvert sitt fungerende|hver sin fungerende) ${activity} samtidig\.$`,"u");
const scheduledNeed = new RegExp(String.raw`^til ${activity} skal ${seats} (elever|deltakere|studenter) bruke (?:én|en|ett) (?:fungerende )?${activity} hver (?:på samme tid|samtidig)\.$`,"u");
const equipmentStock = new RegExp(String.raw`^(?:vi har|skolen disponerer|klubben har) ${seats} ${activity} til ${activity}(?:, hvorav ${seats} er ute av drift|\. ${seats} er til reparasjon og resten er klare til bruk)\.$`,"u");
const groupNeed = new RegExp(String.raw`^alle de ${seats} gjestene må få omvisning samtidig\.$`,"u");
const groupLimit = new RegExp(String.raw`^(?:museet|arrangøren|vi) stiller med ${seats} guider til omvisningen\. hver guide kan ta med inntil ${seats} gjester\.$`,"u");

function demandRecord(text) {
  const personal = personalNeed.exec(text);
  if (personal) return {needed:parseCardinal(personal[1]), activity:personal[2], resource:personal[3], people:"deltakere"};
  const scheduled = scheduledNeed.exec(text);
  if (scheduled) return {needed:parseCardinal(scheduled[2]), activity:scheduled[1], resource:scheduled[4], people:scheduled[3]};
  const group = groupNeed.exec(text);
  if (group) return {needed:parseCardinal(group[1]), activity:"omvisning", resource:"plass", people:"gjester"};
  return null;
}

function stockRecord(text) {
  const stock = equipmentStock.exec(text);
  if (stock) {
    const total = parseCardinal(stock[1]);
    const unavailable = parseCardinal(stock[4] ?? stock[5]);
    if (!total || unavailable === undefined || unavailable > total) return null;
    return {activity:stock[3], plural:stock[2], available:total-unavailable,
      detail:`Til ${stock[3]} er ${unavailable} av ${total} ${stock[2]} ute av drift.`};
  }
  const group = groupLimit.exec(text);
  if (!group) return null;
  const guides = parseCardinal(group[1]);
  const limit = parseCardinal(group[2]);
  if (!guides || !limit) return null;
  return {activity:"omvisning", plural:"plasser", maximum:true, available:guides*limit,
    detail:`Med ${guides} guider og inntil ${limit} gjester per guide er det plass til høyst ${guides*limit} på omvisningen.`};
}

function matchedCapacity(demand,supply) {
  const need = demandRecord(demand.toLowerCase());
  if (!need?.needed) return null;
  const stock = stockRecord(supply.toLowerCase());
  if (!stock || need.activity !== stock.activity) return null;
  const plural = need.resource === "plass" && stock.maximum ? "plasser" : resources.get(need.resource);
  if (plural !== stock.plural) return null;
  return {...need,...stock,singular:need.resource,
    condition:`Hvis alle ${need.needed} ${need.people} skal delta samtidig`};
}

function chairCapacity(demand,supply) {
  const need = /^På (samlingen|møtet|kurset|seminaret) trengs ([1-9]\d{0,5}) sitteplasser\.?$/iu.exec(demand);
  const stock = /^(Salen|rommet|lokalet) har ([1-9]\d{0,5}) stoler, hvorav (0|[1-9]\d{0,5}) er (?:ødelagt|ubrukelige)\.?$/iu.exec(supply);
  if (!need || !stock || Number(stock[3]) > Number(stock[2])) return null;
  return {
    needed:Number(need[2]), available:Number(stock[2])-Number(stock[3]), singular:"stol", plural:"stoler",
    detail:`Av ${stock[2]} stoler i ${stock[1].toLowerCase()} er ${stock[3]} ubrukelige.`,
    planning:`Sjekk at de brukbare stolene er tilgjengelige for ${need[1]}.`,
    condition:`Hvis ${need[1]} holdes der med behov for ${need[2]} sitteplasser`
  };
}

const tableNeed = rx(`^(utstillingen|messen|kurset|seminaret) trenger ${seats} bord[.] hvert bord må være helt[.]$`);
const tableStock = rx(`^(lageret|salen|lokalet) har ${seats} bord[.] ${seats} av bordene er (?:ødelagt|ubrukelige)[.]$`);
function tableCapacity(demand,supply) {
  const need = tableNeed.exec(demand.toLowerCase());
  const stock = tableStock.exec(supply.toLowerCase());
  if (!need || !stock) return null;
  const needed = parseCardinal(need[2]);
  const total = parseCardinal(stock[2]);
  const broken = parseCardinal(stock[3]);
  if (!needed || !total || broken === undefined || broken > total) return null;
  const available = total-broken;
  return {
    needed,available,singular:"bord",plural:"bord",
    detail:`Av ${total} bord er ${broken} ubrukelige. Det gjenstår ${available} hele bord.`,
    condition:`Hvis ${need[1]} skal bruke ${needed} bord fra ${stock[1]}`,
    planning:`Sjekk at de resterende bordene er tilgjengelige for ${need[1]}.`
  };
}

function resolveCapacity(quotes) {
  for (const [need,stock] of [quotes,[quotes[1],quotes[0]]]) {
    const facts = capacityFacts(need,stock) ?? chairCapacity(need,stock) ?? tableCapacity(need,stock) ?? matchedCapacity(need,stock);
    if (facts) return facts;
  }
  return null;
}

export function unsupportedCapacityMargin(candidate, pair) {
  const quotes = [pair.note.trim(),pair.article.trim()];
  if (!quotes.some(text=>demandRecord(text.toLowerCase()))) return false;
  const fields = [candidate.insight,candidate.why_it_matters,candidate.abstraction,candidate.uncertainty];
  if (!fields.some(text=>/\b(?:mangler|underskudd|til overs|akkurat nok|nok til alle|dekker behovet)\b/iu.test(text))) return false;
  return !resolveCapacity(quotes);
}

export function pairedCapacityCandidate({note,article}) {
  const quotes = [note.trim(),article.trim()];
  const facts = resolveCapacity(quotes);
  if (!facts) return null;
  const {needed,available,singular,plural,detail,condition} = facts;
  const margin = available-needed;
  const amount = Math.abs(margin);
  const unit = amount === 1 ? singular : plural;
  let result = "er det akkurat nok";
  if (margin < 0) result = `mangler det ${facts.maximum ? "minst " : ""}${amount} ${unit}`;
  if (margin > 0) result = `er det ${amount} ${unit} til overs`;
  if (facts.maximum && margin >= 0) result = "er de innenfor den oppgitte grensen";
  return {
    type:"pattern", confidence:"medium", causal_status:"not_causal",
    insight:`${detail} ${condition}, ${result}.`,
    abstraction:"Sammenlign tilgjengelig kapasitet med samtidig behov.",
    why_it_matters:facts.planning ?? (facts.maximum ? "Sjekk hvor mange gjester hver guide faktisk kan ta med." : `Planlegg for ${needed} deltakere med ${available} tilgjengelige ${available === 1 ? singular : plural}.`),
    uncertainty:"Beregningen bygger på kapasiteten som er oppgitt i utdragene.",
    evidence:quotes.map(quote=>({quote,role:"supports"}))
  };
}
