// Review explicit, quantified work plans without treating a plan as a log.
const actions = [
  ["fullføre","fullføres","fullførte"],
  ["restaurere","restaureres","restaurerte"],
  ["reparere","repareres","reparerte"],
  ["sette opp","settes opp","satte opp"],
  ["telle","telles","telte"],
  ["kontrollere","kontrolleres","kontrollerte"],
  ["flytte","flyttes","flyttet"],
  ["montere","monteres","monterte"],
  ["utbedre","utbedres","utbedret"]
];
const participles = ["fullført","restaurert","reparert","satt opp","telt","kontrollert","flyttet","montert","utbedret"];
const actionByForm = new Map(actions.flatMap(([name,passive,past],i)=>[[name,name],[passive,name],[past,name],[participles[i],name]]));
const numberWords = new Map("null én to tre fire fem seks sju åtte ni ti elleve tolv tretten fjorten femten seksten sytten atten nitten".split(" ").map((word,n)=>[word,n]));
numberWords.set("en",1);
numberWords.set("syv",7);
const quantity = "(?<count>\\d{1,5}|"+[...numberWords.keys()].join("|")+")";
const label = "[\\p{L}][\\p{L}\\p{N} -]{0,99}?";
const actor = "(?<actor>"+label+")";
const object = "(?<object>"+label+")";
const months = "januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember";
const period = "(?<period>i (?:(?:"+months+")(?: 20\\d{2})?|uke (?:[1-9]|[1-4][0-9]|5[0-3])(?: i 20\\d{2})?))";
const tempo = "(?<action>"+actions.map(x=>x[0]).join("|")+")";
const passive = "(?<action>"+actions.map(x=>x[1]).join("|")+")";
const past = "(?<action>"+actions.map(x=>x[2]).join("|")+")";
const endPlan = "(?: som del av (?:en |et )?planlagt "+label+")?$";
const plannedPatterns = [
  new RegExp("^(?:ved )?"+actor+" (?:skal|skulle) "+quantity+" "+object+" "+passive+" "+period+endPlan,"u"),
  new RegExp("^(?:ved )?"+actor+" (?:skal|skulle) "+tempo+" "+quantity+" "+object+" "+period+endPlan,"u"),
  new RegExp("^planen for "+actor+" (?:er|var) å "+tempo+" "+quantity+" "+object+" "+period+endPlan,"u"),
  new RegExp("^"+period+" skulle "+actor+" "+tempo+" "+quantity+" "+object+"$","u"),
  new RegExp("^(?:årsplanen|månedsplanen|arbeidsplanen|planen) (?:sier|viser|oppgir) at "+quantity+" "+object+" (?:skal|skulle) "+passive+" "+period+" ved "+actor+"$","u")
];
const completed = new RegExp("^(?:ved )?"+actor+" "+past+" "+quantity+" "+object+" "+period+"(?:, .{1,140})?$","u");
const citedPassive = new RegExp("^"+quantity+" "+object+" ble (?<action>"+participles.join("|")+") "+period+" ved "+actor+"$","u");
const quantifiedComparison = / og (?:doblet|tredoblet|halverte) (?:[\p{L}\p{N} -]{2,100})$/u;
const recordLead = /^(?:driftsloggen|vaktloggen|loggen|protokollen|rapporten|arbeidsloggen) (?:sier|viser|oppgir|bekrefter|dokumenterer) at /u;
const uncertainOrNegative = /\b(?:ikke|aldri|anslagsvis|cirka|omtrent|eventuelt|kanskje|hvis|dersom)\b/u;
const normalize = text=>text.normalize("NFC").trim().toLowerCase().replace(/\s+/gu," ").replace(/[.!]$/u,"");
const statements = text=>String(text??"").split(/(?<=[.!?])\s+|[\r\n]+/u).map(normalize);
function matchKey(fields) {
  return JSON.stringify([fields.actor,actionByForm.get(fields.action),
    numberWords.get(fields.count)??Number(fields.count),fields.object,fields.period]);
}
function taskPeriod(key) {
  const [actorName,action,,objectName,time]=JSON.parse(key);
  return JSON.stringify([actorName,action,objectName,time]);
}
function completedKey(line) {
  if (line.endsWith("?")) return null;
  const independentlyAsserted=line.replace(quantifiedComparison,"");
  if (uncertainOrNegative.test(independentlyAsserted.split(",")[0])) return null;
  const assertion=independentlyAsserted.replace(recordLead,"");
  const m=completed.exec(assertion) ?? (recordLead.test(line) ? citedPassive.exec(assertion) : null);
  return m ? matchKey(m.groups) : null;
}
// The completion must itself be cited. A plan in one quote plus a prior
// completed count, or a plan plus a citation of the wrong task, cannot supply it.
export function hasPlannedWorkAssertedComplete(assertions, sourcePair, support) {
  const plans = new Set(Object.values(sourcePair).flatMap(statements).flatMap(line=>{
    if (uncertainOrNegative.test(line) || line.endsWith("?")) return [];
    const hit=plannedPatterns.map(pattern=>pattern.exec(line)?.groups).find(Boolean);
    return hit ? [taskPeriod(matchKey(hit))] : [];
  }));
  if (!plans.size) return false;
  const citedCompletions = new Set(Object.values(support).flat().flatMap(statements).map(completedKey).filter(Boolean));
  return assertions.map(normalize).map(completedKey).some(key=>key && plans.has(taskPeriod(key)) && !citedCompletions.has(key));
}

// Keep a document-based deferral and its announced filing separate from
// actual receipt. The file identifier and week must come from the sources.
const documentTerm=String.raw`(?<file>[\p{L}][\p{L}-]{3,65})`;
const weekNumber=String.raw`uke (?<week>[1-9]|[1-4][0-9]|5[0-3])(?: i (?<year>20\d{2}))?`;
const recordName=String.raw`(?<publisher>møtereferatet|referatet|protokollen|notatet)`;
const deferredDocument=new RegExp(String.raw`^(?:notatet|referatet|protokollen) (?:sier|oppgir|viser) at (?:avgjørelsen|møtet|avstemningen|behandlingen) ble utsatt fordi ${documentTerm} ikke var ferdig$`,"u");
const filingPlan=new RegExp(String.raw`^${recordName} (?:sier|oppgir|viser) at ${documentTerm} skulle ettersendes i ${weekNumber}$`,"u");
const filed=new RegExp(String.raw`^${recordName} (?:bekrefter|viser|dokumenterer) at ${documentTerm} ble (?<status>ettersendt|mottatt) i ${weekNumber}$`,"u");
const deferralReading=new RegExp(String.raw`^utsettelsen gjaldt et (?<kind>vedlegg|notat|dokument) som ifølge ${recordName} skulle komme i ${weekNumber}$`,"u");
const claimedArrival=new RegExp(String.raw`^${documentTerm} (?<status>kom|ble ettersendt|ble levert|ble mottatt) i ${weekNumber}$`,"u");
const grammarByKind={vedlegg:/vedlegget$/u,notat:/notatet$/u,dokument:/dokumentet$/u};
const sameFilingWeek=(a,b)=>a.week===b.week && a.year===b.year;
const filingState=value=>value.endsWith("ettersendt") ? "sent" : "received";
export function documentDeferralEvidence(candidate,sourcePair,exactQuotes) {
  const errors=new Set(), anchors=new Set();
  const sides=["note","article"];
  const all=Object.fromEntries(sides.map(side=>[side,statements(sourcePair[side])]));
  const records=(side,pattern)=>all[side].flatMap(line=>{
    const f=pattern.exec(line)?.groups;
    if (!f) return [];
    return [{...f,quote:(exactQuotes[side]??[]).find(q=>statements(q).includes(line))}];
  });
  const joined=[["note","article"],["article","note"]].flatMap(([delaySide,planSide])=>
    records(delaySide,deferredDocument).flatMap(delay=>records(planSide,filingPlan)
      .filter(plan=>plan.file===delay.file).map(plan=>({delay,plan,planSide}))));
  const schedules=new Set(joined.map(({plan})=>JSON.stringify([plan.file,plan.week,plan.year,plan.publisher])));
  for (const field of ["insight","abstraction","why_it_matters","uncertainty"]) {
    for (const line of statements(candidate[field])) {
      const deferral=deferralReading.exec(line)?.groups;
      if (deferral) {
        const proof=schedules.size===1 && joined.find(({delay,plan})=>delay.quote && plan.quote &&
          plan.publisher===deferral.publisher && sameFilingWeek(plan,deferral) && grammarByKind[deferral.kind].test(plan.file));
        if (!proof) errors.add("paired_document_deferral_not_supported");
        else if (field==="insight") for (const quote of [proof.delay.quote,proof.plan.quote]) anchors.add(quote);
      }
      const arrival=claimedArrival.exec(line)?.groups ?? filed.exec(line)?.groups;
      if (arrival && joined.some(({plan})=>plan.file===arrival.file) &&
          !sides.some(side=>records(side,filed).some(file=>file.quote && file.file===arrival.file &&
            sameFilingWeek(file,arrival) && filingState(file.status)===filingState(arrival.status) && (!arrival.publisher || arrival.publisher===file.publisher)))) {
        errors.add("paired_document_filing_not_confirmed");
      }
    }
  }
  return {errors,anchors};
}
