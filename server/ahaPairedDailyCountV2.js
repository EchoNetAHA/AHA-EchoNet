// Verify explicit day-to-day comparisons without changing the measured unit.
const numbers = new Map("null én to tre fire fem seks sju åtte ni ti elleve tolv tretten fjorten femten seksten sytten atten nitten".split(" ").map((value,index)=>[value,index]));
numbers.set("en",1);
numbers.set("syv",7);
const integer = value => /^\d{1,6}$/u.test(value) ? Number(value) : numbers.get(value);
const normalize = value => value.normalize("NFC").trim().toLowerCase().replace(/\s+/gu," ");
const weekday = "mandag|tirsdag|onsdag|torsdag|fredag|lørdag|søndag";
const actor = String.raw`(?<actor>[\p{L}\p{N}][-\p{L}\p{N} ]{1,78}?)`;
const metric = String.raw`(?<metric>\p{L}+(?:[- ]\p{L}+){0,3}?)`;
const week = String.raw`(?: i (?:uke (?<week>[1-9]|[1-4][0-9]|5[0-3])(?: i (?<year>20\d{2}))?|(?<same>samme uke)))?`;
const record = new RegExp(String.raw`^${actor} registrerte (?<count>\d{1,6}|\p{L}+) ${metric} (?<day>${weekday})${week}\.$`,"u");
const difference = new RegExp(String.raw`^${actor} hadde (?<amount>\d{1,6}|\p{L}+) (?<direction>flere|færre) ${metric} (?<to>${weekday}) enn (?<from>${weekday})${week}\.$`,"u");
const separate = /(?<=[.!?])\s+|[\r\n]+/u;
function exactScope(a,b,claim) {
  if (claim.same || a.same && b.same) return false;
  if (claim.week) return a.week===claim.week && b.week===claim.week &&
    a.year===claim.year && b.year===claim.year;
  if (a.week || b.week) return Boolean(a.week && b.week) && a.week===b.week && a.year===b.year;
  return Boolean(a.same || b.same);
}
export function dailyCountEvidence(candidate,sources,quotes) {
  const anchors=new Set(), errors=new Set();
  const sides=["note","article"];
  const claims=sides.map(side=>record.exec(normalize(sources[side]))?.groups);
  if (!claims.every(Boolean)) return {anchors,errors};
  const validQuotes=sides.map(side=>quotes[side].find(quote=>quote.trim()===sources[side].trim()));
  for (const field of ["insight","abstraction","why_it_matters","uncertainty"]) {
    for (const sentence of String(candidate[field]??"").split(separate)) {
      const finding=difference.exec(normalize(sentence))?.groups;
      if (!finding) continue;
      const before=claims.find(row=>row.day===finding.from), after=claims.find(row=>row.day===finding.to);
      if (!before || !after || finding.from===finding.to ||
          !claims.every(row=>row.actor===finding.actor && row.metric===finding.metric) ||
          !exactScope(before,after,finding) || !validQuotes.every(Boolean)) {
        errors.add("paired_daily_count_scope_not_supported");
        continue;
      }
      const delta=integer(after.count)-integer(before.count);
      if (!Number.isInteger(delta) || delta===0 || integer(finding.amount)!==Math.abs(delta) ||
          (delta>0)!==(finding.direction==="flere")) {
        errors.add("paired_daily_count_difference_wrong");
      } else if (field==="insight") {
        for (const quote of validQuotes) anchors.add(quote);
      }
    }
  }
  return {anchors,errors};
}
