/* Local preview bundle: logic from AHA draft e236376. Not for publication. */
(() => {
"use strict";
function makeRoomCheck(sourceSnapshotDigest) {
// Offline only. Accepts two explicit, complete source records; no extraction
// from prose. Each comparison has a separately named scope and quantity.
const identity = String.raw`([\p{L}\p{N}][\p{L}\p{N} ._–-]{0,79})`;
const amount = String.raw`(0|[1-9]\d{0,8})(?:,(\d{1,3}))?`;
const unit = "(personer|minutter|cm|kg|kWh)";
const measurement = new RegExp(`^Omfang: ${identity}\nStørrelse: ${identity}\nMålt: ${amount} ${unit}$`, "u");
const rule = new RegExp(`^Omfang: ${identity}\nStørrelse: ${identity}\nGrense: (<=|<|>=|>) ${amount} ${unit}$`, "u");
const relations = { "<=":(m,b)=>m<=b, "<":(m,b)=>m<b, ">=":(m,b)=>m>=b, ">":(m,b)=>m>b };
const symbols = { "<=":"≤", "<":"<", ">=":"≥", ">":">" };

const read = (text, pattern) => {
  if (typeof text !== "string" || text.length > 250) return null;
  const normalized = text.replace(/\r\n/g, "\n").trim().normalize("NFC");
  const fields = pattern.exec(normalized);
  // JS $ can also match immediately before a line terminator.
  return fields?.[0] === normalized ? fields : null;
};
const asThousandths = (integer, decimals) => Number(integer)*1000 + Number((decimals ?? "").padEnd(3,"0"));
const numberLabel = (whole, decimals) => whole + (decimals ? `,${decimals}` : "");
const abstain = reason => ({ status:"needs_review", reason });

function deriveReviewedThresholdDecision({ note, article } = {}) {
  const m = read(note, measurement);
  const b = read(article, rule);
  if (!m || !b) return abstain("missing_or_unrecognized_premise");
  const [,scope,quantity,actual,actualDecimals,actualUnit] = m;
  const [,ruleScope,ruleQuantity,operator,limit,limitDecimals,limitUnit] = b;
  if (scope !== ruleScope || quantity !== ruleQuantity) return abstain("scope_or_quantity_mismatch");
  if (actualUnit !== limitUnit) return abstain("unit_mismatch");
  if ([actualUnit,limitUnit].includes("personer") && (actualDecimals || limitDecimals)) {
    return abstain("fractional_person_count");
  }

  const met = relations[operator](asThousandths(actual, actualDecimals), asThousandths(limit, limitDecimals));
  const claim = {
    scope, quantity, unit:actualUnit, operator,
    measured:asThousandths(actual, actualDecimals),
    threshold:asThousandths(limit, limitDecimals),
    met
  };
  const explanation = `${scope}: ${quantity}, ${numberLabel(actual,actualDecimals)} ${actualUnit}. Kravet er ${symbols[operator]} ${numberLabel(limit,limitDecimals)} ${limitUnit}. Vilkåret er ${met ? "oppfylt" : "ikke oppfylt"}.`;
  return { status:"derived", claim, explanation, evidence:[{ source:"note", quote:note }, { source:"article", quote:article }] };
}

// Optional check for a complete previously produced claim. Never coerce
// values or return the candidate's prose as a verified decision.
function validateReviewedThresholdClaim(sources, claim) {
  const derived = deriveReviewedThresholdDecision(sources);
  if (derived.status !== "derived") return derived;
  const keys = Object.keys(derived.claim);
  if (!claim || typeof claim !== "object" || Object.keys(claim).length !== keys.length
      || !keys.every(key => Object.hasOwn(claim,key) && claim[key] === derived.claim[key])) {
    return abstain("claim_not_equal_to_derived_decision");
  }
  return derived;
}

// Offline pilot for explicit room/seat comparisons, not a general interpreter.
// Only complete supported sentences participate. Unparsed surrounding text
// can contain a qualifier or correction and therefore sends the pair to review.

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

function evaluateProseCapacityPair({note,article} = {}) {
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

// Preserve date ordinals such as "8. desember" in their original sentence.
const monthNames = months.join("|");
const correctionBoundary = new RegExp(
  String.raw`(?<=[!?])\s+|(?<=\.)(?:(?<!\d\.)|(?!\s+(?:${monthNames})(?!\p{L})))\s+`, "iu");
const correctionHeading = /^\s*(?:rettelse|korrigering|presisering|oppdatert)\s*[:–—-]\s*/iu;
const correctionDate = String.raw`(?:20\d{2}-\d{2}-\d{2}|\d{1,2}\. (?:${monthNames}) 20\d{2})`;
const correctionRoom = "(?:sal|rom|møterom|auditorium) [A-ZÆØÅ0-9][A-ZÆØÅ0-9-]{0,7}";
const correctionCount = String.raw`(?:bare |kun )?(?<count>\d+|[\p{L}]+) (?:sitte)?plass(?:er)?`;
const simpleCapacityCorrections = [
  new RegExp(String.raw`^(?<room>${correctionRoom}) har ${correctionCount}(?: (?<date>${correctionDate}))?\.$`, "iu"),
  new RegExp(String.raw`^(?<date>${correctionDate}) har (?<room>${correctionRoom}) ${correctionCount}\.$`, "iu"),
];

function correctionIsElsewhere(paragraph, main, role, patterns) {
  // Exclude only a complete, separately scoped correction. Extra sentences,
  // broad qualifiers and ambiguous dates still require a person to review.
  const heading = correctionHeading.exec(paragraph);
  if (!heading) return false;
  const body = label(paragraph.slice(heading[0].length));
  const full = readPremise(body, patterns);
  if (full) return comparable(full.room) !== comparable(main.room) ||
    full.event.date !== main.event.date ||
    comparable(full.event.name) !== comparable(main.event.name);
  if (role !== "article") return false;
  const short = simpleCapacityCorrections.map(pattern => pattern.exec(body)).find(Boolean)?.groups;
  if (!short ||
      !Number.isInteger(parseCardinal(short.count.toLocaleLowerCase("nb-NO")))) return false;
  const dateText = short.date;
  const event = dateText && datedEvent("Møte " + dateText.toLocaleLowerCase("nb-NO"));
  if (dateText && !event) return false;
  return comparable(short.room) !== comparable(main.room) ||
    Boolean(event && event.date !== main.event.date);
}

// A possible correction is a reason to stop, not a new premise to calculate from.
function findPossibleSeatCorrection(paragraphs, quote, main, role, patterns) {
  const heading = /(?:^|\n)\s*(?:rettelse|korrigering|presisering|oppdatert)\s*[:–—-]/iu;
  const seats = /(?:^|[^\p{L}])(?:sitteplass(?:en|er|ene)?|plass(?:en|er|ene)?|kapasitet(?:en)?|plassbehov(?:et)?)(?!\p{L})/iu;
  const replacement = /(?:^|\n)\s*det riktige tallet er\s+(?:\d+|[\p{L}]+)/iu;
  const change = /(?:nedjustert|oppjustert|endret|korrigert)\s+til|(?:\d+|[\p{L}]+),\s*ikke\s+(?:\d+|[\p{L}]+),/iu;
  for (const paragraph of paragraphs) {
    if (paragraph.trim() === quote || correctionIsElsewhere(paragraph.trim(), main, role, patterns)) continue;
    for (const raw of paragraph.split(correctionBoundary)) {
      const sentence = raw.trim();
      if ((seats.test(sentence) && (heading.test(sentence) || change.test(sentence))) ||
          replacement.test(sentence) ||
          (heading.test(sentence) && /det riktige tallet er\s+/iu.test(sentence))) {
        return sentence.length > 240 ? sentence.slice(0, 240).trimEnd() : sentence;
      }
    }
  }
  return null;
}

// Local experiment: only the caller that reviewed the complete sources may
// supply these records. A digest detects edits; it is not reviewer authority.
// Do not expose this function to an HTTP body or pass model annotations here.
function evaluateReviewedCapacityPair(sources, reviews) {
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
    // Use only the same supported, explicit statements as the selected quote.
    // Do not infer that arbitrary surrounding prose is free of corrections.
    const patterns = role === "note" ? demandPatterns : capacityPatterns;
    const main = readPremise(quote, patterns);
    const conflict = main && paragraphs.some(paragraph => {
      const other = readPremise(paragraph, patterns);
      return other && other.n !== main.n && other.event.date === main.event.date &&
        comparable(other.event.name) === comparable(main.event.name) &&
        comparable(other.room) === comparable(main.room);
    });
    if (conflict) return review("conflicting_source_numbers", role);
    const cue = main && findPossibleSeatCorrection(paragraphs, quote, main, role, patterns);
    if (cue) return {...review("possible_source_correction", role), cue};
    excerpts[role]=quote;
    bindings[role]={offset,digest:record.digest};
  }
  const decision=evaluateProseCapacityPair(excerpts);
  if (decision.status!=="derived") return decision;
  return {...decision,evidence:decision.evidence.map(row=>({...row,...bindings[row.source]}))};
}
return evaluateReviewedCapacityPair;
}
const roles=["note","article"];
const el=id=>document.getElementById(id);
const result=el("kw-room-result");
const evidenceList=el("kw-room-evidence");
const sourceTitles={note:"Behov fra notatet",article:"Kapasitet fra artikkelen"};
function clearEvidence(){
  evidenceList.hidden=true;
  evidenceList.replaceChildren();
}
function showDecision(decision){
  const remaining=decision.available-decision.needed;
  const seatCount=count=>count+" "+(count===1?"sitteplass":"sitteplasser");
  const scope=decision.event.name+" "+decision.event.date+": "+decision.room;
  if(remaining<0){
    result.textContent=scope+" har ikke nok sitteplasser. Det mangler "+seatCount(-remaining)+
      ". Se etter et rom med minst "+seatCount(decision.needed)+".";
  }else if(remaining===0){
    result.textContent=scope+" har akkurat nok sitteplasser: "+decision.needed+" trengs og "+decision.available+" er oppgitt.";
  }else{
    result.textContent=scope+" har nok sitteplasser: "+seatCount(remaining)+" til overs ("+
      decision.needed+" trengs, "+decision.available+" er oppgitt).";
  }
  for(const {source,quote} of decision.evidence){
    const item=document.createElement("li");
    const title=document.createElement("strong");
    const citation=document.createElement("blockquote");
    title.textContent=sourceTitles[source];
    citation.textContent=quote;
    item.append(title,citation);
    evidenceList.append(item);
  }
  evidenceList.hidden=false;
}
const controls=Object.fromEntries(roles.map(role=>[role,el("kw-room-"+role+"-review")]));
const snapshot=()=>Object.fromEntries(roles.map(role=>[role,[
  el("kw-"+role+"-text").value, el("kw-"+role+"-quote").value.trim()
]]));
let current=JSON.stringify(snapshot()),revision=0;
function invalidate() {
  const next=JSON.stringify(snapshot());
  if(next===current)return;
  current=next; revision++;
  clearEvidence();
  for(const role of roles) controls[role].value="";
  result.textContent="En kilde eller et sitat er endret. Vurder begge på nytt.";
}
for (const event of ["input","change","click"]) document.addEventListener(event,()=>queueMicrotask(invalidate));
for (const role of roles) controls[role].addEventListener("change",()=>{
  revision++;
  clearEvidence();
  result.textContent="";
});
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",
  new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,"0")).join("");
el("kw-room-check").addEventListener("click",async()=>{
  invalidate();
  clearEvidence();
  const captured=snapshot(), run=++revision;
  const sources=Object.fromEntries(roles.map(role=>[role,captured[role][0]]));
  const verdicts=Object.fromEntries(roles.map(role=>[role,controls[role].value]));
  if(roles.some(role=>!verdicts[role])){
    result.textContent="Vurder begge kildene først.";return;
  }
  if(roles.some(role=>verdicts[role]!=="no_effect")){
    result.textContent="Ingen konklusjon: minst én av kildene har et forbehold eller er uklar.";return;
  }
  try{
    const digests=new Map(await Promise.all(roles.map(async role=>[sources[role],await digest(sources[role])])));
    if(run!==revision||JSON.stringify(snapshot())!==current)return;
    const reviews=Object.fromEntries(roles.map(role=>[role,{quote:captured[role][1],
      digest:digests.get(sources[role]),verdict:verdicts[role]}]));
    const r=makeRoomCheck(text=>digests.get(text))(sources,reviews);
    if(r.reason==="possible_source_correction"){
      const sourceLabel = r.unresolved[0] === "note" ? "notatet" : "artikkelen";
      result.textContent="Ingen konklusjon. Mulig rettelse eller presisering i "+sourceLabel+": «"+r.cue+"»";
      return;
    }
    if(r.reason==="conflicting_source_numbers"){
      const sourceLabel = r.unresolved[0] === "note" ? "Notatet" : "Artikkelen";
      result.textContent=sourceLabel+" oppgir ulike tall for samme rom, arrangement og dato. Avklar hvilket tall som gjelder før du trekker en konklusjon.";
      return;
    }
    if(r.status==="derived"){showDecision(r);return;}
    result.textContent="Ingen konklusjon. Sjekk at begge sitatene er hele, entydige avsnitt om samme rom, arrangement og dato.";
  } catch {
    if(run===revision)result.textContent="Den lokale kildesjekken kunne ikke fullføres.";
  }
});
})();
