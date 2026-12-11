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
