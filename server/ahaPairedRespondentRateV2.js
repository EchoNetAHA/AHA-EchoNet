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
// Norwegian compounds may connect a survey heading and its specific answer.
const genericTopic = /^(?:undersøk|spørsmål|respondent|deltak|ønsk|svar)/u;
function topicRelation(anchorTokens) {
  const specific = value=>anchorTokens(value).filter(token=>!genericTopic.test(token));
  return (a,b)=>specific(a).some(x=>specific(b).some(y=>
    x===y || (Math.min(x.length,y.length)>=8 && x.slice(0,6)===y.slice(0,6)) ||
    (Math.min(x.length,y.length)>=7 && x.slice(0,7)===y.slice(0,7))));
}
export function overstatesRespondentPercentage(assertions, citations, anchorTokens) {
  const related=topicRelation(anchorTokens);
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

const boundedRate = /^(?<rate>\d{1,3}(?:[,.]\d{1,2})?)\s*(?:prosent|%) av (?:respondentene|svargruppen|(?:de|dem)(?: spurte)? som svarte) (?<topic>.+)$/u;
export function respondentRateEvidence(insight, citations, anchorTokens) {
  const anchors=new Set();
  const statement=clean(String(insight??""));
  const claim=boundedRate.exec(statement)?.groups;
  if (!claim || caveat.test(statement) || statement.endsWith("?")) return {anchors,wrongRate:false};
  const related=topicRelation(anchorTokens);
  const claimRound=round.exec(statement)?.[1];
  const matches=[];
  for (const [frameSide,sampleSide] of [["note","article"],["article","note"]]) {
    const frames=(citations[frameSide]??[]).flatMap(quote=>excerpt(quote).flatMap(line=>frameReading(line).map(row=>({row,quote}))));
    const samples=(citations[sampleSide]??[]).flatMap(quote=>excerpt(quote).flatMap(line=>sampleReading(line).map(row=>({row,quote}))));
    for (const f of frames) for (const s of samples) {
      if (f.row.count!==s.row.measured || Number(f.row.count)>Number(f.row.total) ||
          Number(s.row.support)>Number(s.row.measured) ||
          !sameRound(f.row.round,s.row.round) || !sameRound(claimRound,f.row.round) ||
          !sameRound(claimRound,s.row.round) || !related(f.row.topic,claim.topic) ||
          !related(s.row.topic,claim.topic)) continue;
      matches.push({f,s});
    }
  }
  // A matching number is not enough when there are competing source records.
  const keys=new Set(matches.map(({f,s})=>JSON.stringify([f.row.count,f.row.total,f.row.group,
    s.row.support,f.row.round??s.row.round??null])));
  if (keys.size!==1) return {anchors,wrongRate:false};
  if (matches.some(({s})=>!sameRoundedRate(claim.rate,Number(s.row.support),Number(s.row.measured)))) {
    return {anchors,wrongRate:true};
  }
  for (const {f,s} of matches) { anchors.add(f.quote); anchors.add(s.quote); }
  return {anchors,wrongRate:false};
}

// A counted volunteer subgroup is not the population, even when the text
// supplies the correct arithmetic for the subgroup. Bind it to the site
// and a separate response tally before interpreting the denominator.
const volunteerSite = String.raw`(?<site>[\p{L}][\p{L} .-]{2,65}?)`;
const volunteerWords = new Map("null én to tre fire fem seks sju åtte ni ti elleve tolv tretten fjorten femten seksten sytten atten nitten".split(" ").map((word,i)=>[word,i]));
volunteerWords.set("en",1);
volunteerWords.set("syv",7);
const volunteerNumeral = String.raw`\d{1,5}|\p{L}{2,18}`;
const volunteerCount = word=>/^\d{1,5}$/u.test(word) ? Number(word) : volunteerWords.get(word);
const volunteerFrame = new RegExp(String.raw`^(?:på|ved|i) ${volunteerSite} ble (?<size>\d{1,5}) svar registrert(?: [\p{L}-]+)?$`,"u");
const volunteerSample = new RegExp(String.raw`^(?:på|ved|i) ${volunteerSite} (?:svarte|oppga) (?<hits>${volunteerNumeral}) av (?<size>${volunteerNumeral}) frivillige at (?<topic>[^.!?]+)$`,"u");
const volunteerRate = String.raw`(?:omtrent |cirka )?(?<rate>\d{1,3}(?:[,.]\d{1,2})?)\s*(?:prosent|%) av`;
const volunteerOpinion = String.raw`(?:syntes|mente|rapporterte|oppga|sa) (?<topic>[^.!?]+)`;
const scopedVolunteerRate = new RegExp(String.raw`^${volunteerRate} (?:de frivillige som svarte|frivillige som svarte) (?:på|ved|i) ${volunteerSite} ${volunteerOpinion}$`,"u");
const expandedVolunteerRate = new RegExp(String.raw`^${volunteerRate} (?:alle|samtlige) ${group} (?:på|ved|i) ${volunteerSite} ${volunteerOpinion}$`,"u");
const volunteerPopulationCount = new RegExp(String.raw`^(?:fulltellingen|registeret) (?:på|ved|i) ${volunteerSite} (?:viser|bekrefter) at (?<hits>\d{1,5}) av (?:alle|samtlige) (?<size>\d{1,5}) ${group} ${volunteerOpinion}$`,"u");

export function volunteerSampleErrors(assertions,citations,anchorTokens) {
  const observed=side=>(citations[side]??[]).flatMap(excerpt).filter(line=>!caveat.test(line)&&!line.endsWith("?"));
  const pairs=[["note","article"],["article","note"]].flatMap(([frameSide,sampleSide])=>{
    const frames=observed(frameSide).map(line=>volunteerFrame.exec(line)?.groups).filter(Boolean);
    return observed(sampleSide).map(line=>volunteerSample.exec(line)?.groups).filter(Boolean).flatMap(sample=>{
      const hits=volunteerCount(sample.hits), size=volunteerCount(sample.size);
      return Number.isInteger(hits) && Number.isInteger(size) && size>=1 && hits<=size &&
        frames.some(frame=>frame.site===sample.site&&Number(frame.size)===size) ? [{...sample,hits,size}] : [];
    });
  });
  const errors=new Set();
  if (new Set(pairs.map(({site,hits,size,topic})=>JSON.stringify([site,hits,size,topic]))).size!==1) return errors;
  const [sample]=pairs;
  const related=topicRelation(anchorTokens);
  const totals=["note","article"].flatMap(observed).map(line=>volunteerPopulationCount.exec(line)?.groups).filter(Boolean);
  for (const line of assertions.map(clean)) {
    if (caveat.test(line) || line.endsWith("?")) continue;
    const scoped=scopedVolunteerRate.exec(line)?.groups;
    if (scoped) {
      if (scoped.site!==sample.site || !related(scoped.topic,sample.topic)) errors.add("paired_volunteer_scope_not_supported");
      else if (!sameRoundedRate(scoped.rate,sample.hits,sample.size)) errors.add("paired_respondent_rate_wrong");
    }
    const broad=expandedVolunteerRate.exec(line)?.groups;
    if (broad && broad.site===sample.site && related(broad.topic,sample.topic) &&
        !totals.some(row=>row.site===broad.site && nounKey(row.group)===nounKey(broad.group) &&
          row.topic===broad.topic && sameRoundedRate(broad.rate,Number(row.hits),Number(row.size)))) {
      errors.add("paired_respondent_rate_not_population");
    }
  }
  return errors;
}
