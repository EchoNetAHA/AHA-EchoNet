// Pair an explicitly counted response group with its sampling frame.
// A percentage for part of a group is not automatically a percentage of all.
const n="[1-9]\\d{0,5}";
const count="(?<count>"+n+")";
const total="(?<total>"+n+")";
const group="(?<group>[\\p{L}][\\p{L}-]{2,45})";
const responseVerb="(?:svarte|deltok|besvarte)";
const frameRows=[
  new RegExp("^av "+total+" "+group+" "+responseVerb+" "+count+" (?<topic>.+)$","u"),
  new RegExp("^"+count+" av "+total+" "+group+" "+responseVerb+" (?<topic>.+)$","u"),
  new RegExp("^"+responseVerb+" "+count+" av "+total+" "+group+" (?<topic>.+)$","u")
];
const measured="(?<measured>"+n+")";
const supportCount="(?<support>"+n+")";
const measuredLabel="(?:som svarte|respondentene|svarene)";
const voted="(?:ønsket|ville|støttet|foretrakk|valgte|sa ja til)";
const responseRows=[
  new RegExp("^(?:av|blant) de "+measured+" "+measuredLabel+"(?: i (?:første|andre|tredje|fjerde) runde)?[,]? "+voted+" "+supportCount+" (?<topic>.+)$","u"),
  new RegExp("^"+supportCount+" av de "+measured+" "+measuredLabel+" "+voted+" (?<topic>.+)$","u")
];
const wholeReading=new RegExp("^"+supportCount+" av (?:alle|samtlige) "+total+" "+group+" "+voted+" (?<topic>.+)$","u");
const candidateRate=new RegExp("^(?<rate>\\d{1,3}(?:[,.]\\d{1,2})?)\\s*(?:prosent|%) av (?:alle|samtlige) (?:("+n+") )?"+group+" (?<topic>.+)$","u");
const round = /\bi ((?:første|andre|tredje|fjerde) runde)\b/u;
const caveat = /\b(?:ikke|aldri|kanskje|hypotetisk|muligens)\b/u;
const excerpt = text=>String(text??"").split(/(?<=[.!?])\s+|[\r\n]+/u).map(clean);
function clean(text) {
  return text.normalize("NFC").trim().toLowerCase().replace(/\s+/gu," ").replace(/[.!]$/u,"");
}
function frameReading(raw) {
  // A survey frame can be introduced by its reporting source or explicitly
  // scoped to a survey round or named site before the response count.
  const sentence=raw.replace(/^(?:rapporten|undersøkelsen|notatet) (?:sier|oppgir|viser) at /u,"")
    .replace(/^i [\p{L} -]{3,55}?(?= svarte |\d)/u,"").trim()
    .replace(/^(?:bare|kun)\s+/u,"");
  if (caveat.test(sentence) || sentence.endsWith("?")) return [];
  return frameRows.map(rule=>rule.exec(sentence)?.groups).filter(Boolean)
    .map(hit=>({...hit,round:round.exec(raw)?.[1]}));
}
function sampleReading(raw) {
  if (caveat.test(raw) || raw.endsWith("?")) return [];
  return responseRows.map(rule=>rule.exec(raw)?.groups).filter(Boolean)
    .map(hit=>({...hit,round:round.exec(raw)?.[1]}));
}
function sameRoundedRate(value, numerator, denominator) {
  if (numerator>denominator) return false;
  const asDecimal=value.replace(",",".");
  const scale=10**(asDecimal.split(".")[1]?.length??0);
  return Number(asDecimal)===Math.round((100*numerator*scale)/denominator)/scale;
}
function fullPopulationReading(raw) {
  if (caveat.test(raw) || raw.endsWith("?")) return [];
  const sentence=raw.replace(/^(?:årsrapporten|rapporten|fulltellingen|registeret) (?:viser|dokumenterer|bekrefter) at /u,"");
  const hit=wholeReading.exec(sentence)?.groups;
  return hit ? [{...hit,round:round.exec(raw)?.[1]}] : [];
}
const claimPreference = /^(?:ønsker|ønsket|vil|ville|støtter|støttet|foretrekker|foretrakk|velger|valgte)\s+/u;
const withoutRound = text=>text.replace(/\s+i (?:første|andre|tredje|fjerde) runde$/u,"");
const nounKey = value=>value.replace(/(?:ene|ane)$/u,"er");
function sameRound(a,b){return !a || !b || a===b;}
export function overstatesRespondentPercentage(assertions, citations, anchorTokens) {
  const related = (a,b)=>anchorTokens(a).some(x=>anchorTokens(b).some(y=>
    x===y || (Math.min(x.length,y.length)>=7 && x.slice(0,7)===y.slice(0,7))));
  const fullCounts=Object.values(citations).flat().flatMap(excerpt).flatMap(fullPopulationReading);
  return assertions.map(clean).some(statement=>{
    if (caveat.test(statement) || statement.endsWith("?")) return false;
    const broad=candidateRate.exec(statement);
    if (!broad) return false;
    const claim=broad.groups;
    const claimRound=round.exec(statement)?.[1];
    return [["note","article"],["article","note"]].some(([frameSide,sampleSide])=>{
      const frames=(citations[frameSide]??[]).flatMap(excerpt).flatMap(frameReading)
        .filter(x=>nounKey(x.group)===nounKey(claim.group)&&sameRound(x.round,claimRound)&&related(x.topic,claim.topic));
      const samples=(citations[sampleSide]??[]).flatMap(excerpt).flatMap(sampleReading);
      return samples.some(sample=>{
        const matching=frames.filter(f=>f.count===sample.measured&&sameRound(sample.round,f.round)&&sameRound(sample.round,claimRound));
        // Unknown or contradictory denominators are not resolved by guessing
        // which one participated. Only an unambiguous partial frame applies.
        if (new Set(matching.map(f=>f.total)).size!==1) return false;
        const frame=matching[0];
        const wholeGroupProof=fullCounts.some(f=>nounKey(f.group)===nounKey(claim.group)&&f.total===frame.total&&
          (claimRound ? f.round===claimRound : sameRound(f.round,frame.round))&&
          withoutRound(f.topic)===withoutRound(claim.topic.replace(claimPreference,""))&&
          sameRoundedRate(claim.rate,Number(f.support),Number(f.total)));
        return !wholeGroupProof && Number(frame.count)<Number(frame.total)&&related(sample.topic,claim.topic)&&
          sameRoundedRate(claim.rate,Number(sample.support),Number(sample.measured));
      });
    });
  });
}
