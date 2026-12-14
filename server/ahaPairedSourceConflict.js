import {structuralInterventionCandidate} from "./ahaStructuralIntervention.js";
import {causalGraphCandidate} from "./ahaCausalGraphReview.js";
import {stratificationCandidate} from "./ahaStratificationReview.js";
import {studyDesignCandidate} from "./ahaStudyDesignReview.js";
import {scopedHierarchyCandidate} from "./ahaScopedHierarchy.js";
import {scopedPremiseCandidate} from "./ahaScopedPremises.js";
import {combineConditions,reasonFromPremises} from "./ahaReasoningCore.js";
// Compare what each document states, without treating its name as proof
// of accuracy or independence. Parse complete sources to preserve caveats.
const site = String.raw`(?<site>\p{Lu}[\p{L}-]{1,35}(?: \p{Lu}[\p{L}-]{1,35})? (?:museum|bibliotek|kontor|skole|filial|verksted))`;
const period = "(?<period>(?:(?:januar|februar|mars|april|mai|juni|juli|august|september|oktober|november|desember) )?20[0-9]{2})";
const scope = " ved "+site+" i "+period+"\\.?$";
const countPattern = sources => new RegExp("^(?<source>"+sources+") oppgir "+
  "(?:(?<qualifier>minst|høyst|omtrent|cirka|rundt|anslagsvis) )?(?<count>0|[1-9][0-9]{0,8}) "+
  "(?<metric>besøk|unike besøkende|passeringer|utlån|søknader|henvendelser|reparasjoner)"+scope,"u");
const numerical = countPattern("Årsrapporten|Protokollen|Registeret|Notatet|Månedsrapporten");
const retelling = countPattern("Lokalavisen|Fagbladet|Regionavisen|Nettavisen|Byavisen");
const viewpoint = new RegExp("^(?<source>Elevene|Lærerne|De ansatte|Brukerne|Foreldrene) vurderte "+
  "(?<subject>tilgjengeligheten|informasjonen|oppfølgingen|bemanningen) som "+
  "(?<judgment>tilstrekkelig|utilstrekkelig|ikke tilstrekkelig)"+scope,"u");

function interval({qualifier,count}) {
  const value = Number(count);
  if (!qualifier) return [value,value];
  if (qualifier==="minst") return [value,Infinity];
  if (qualifier==="høyst") return [0,value];
  return null;
}

// Keep the complete attribution in evidence, but compare the named original.
const attribution = /^Tallet (?:er hentet fra|kommer fra) (?:(?:kommunens pressemelding|nyhetsbyråets melding|fylkets pressemelding), som viser til )?(.+)\.$/u;
const survey = new RegExp("^undersøkelsen [A-ZÆØÅ]{2,10}-20[0-9]{2}-[0-9]{2,6} fra "+site+"$","u");

// Explicit dataset lists distinguish shared data from independent collection.
// Different identifiers alone do not establish independent observations.
const datasetReport = countPattern("Årsrapporten|Protokollen|Registeret|Notatet|Månedsrapporten|Lokalavisen|Fagbladet|Regionavisen|Nettavisen|Byavisen");
const datasetId = "[A-ZÆØÅ]{2,10}-20[0-9]{2}-[0-9]{2,6}";
const datasetList = datasetId+"(?:, "+datasetId+"){0,3}(?: og "+datasetId+")?";
const dataBasis = new RegExp("^Datagrunnlaget består av datasett ("+datasetList+")\\.$","u");
const separateBasis = new RegExp("^Datainnsamlingen er uavhengig av datasett ("+datasetList+") og deler ingen observasjoner med disse\\.$","u");
function readDatasetList(value) {
  const ids = value?.split(/, | og /u);
  return ids && new Set(ids).size===ids.length ? ids.sort() : null;
}
function sameDatasets(a,b) {
  return a.length===b.length && a.every((id,i)=>id===b[i]);
}
function readDatasetReport(quote) {
  const [statement,basis,separation,...extra] = quote.split(/\.\s+/u);
  const record = datasetReport.exec(statement)?.groups;
  if (!record || record.qualifier || !basis || extra.length) return null;
  // Splitting removes the final punctuation from non-final sentences.
  const ids = readDatasetList(dataBasis.exec(basis.replace(/\.?$/u,"."))?.[1]);
  if (!ids) return null;
  const independentOf = separation ? readDatasetList(separateBasis.exec(separation)?.[1]) : [];
  if (!independentOf || independentOf.some(id=>ids.includes(id))) return null;
  return {...record,ids,independentOf};
}
function compareDatasetReports(a,b) {
  if (a.metric!==b.metric) return null;
  const common = a.ids.filter(id=>b.ids.includes(id));
  const same = sameDatasets(a.ids,b.ids);
  const separate = !common.length && sameDatasets(a.independentOf,b.ids) && sameDatasets(b.independentOf,a.ids);
  const agrees = a.count===b.count;
  // An explicit claim of separation from a shared dataset is inconsistent.
  if (common.some(id=>a.independentOf.includes(id)||b.independentOf.includes(id))) return null;
  if (same) return [agrees ? "pattern" : "tension",
    agrees ? "Kildene oppgir samme tall fra samme datagrunnlag." : "Kildene oppgir ulike tall fra samme datagrunnlag.",
    "Gjenbruk av data er ikke en ny empirisk bekreftelse. En ny analyse kan likevel tilføre faglig innsikt.",
    agrees ? "Finn en separat datainnsamling før tallet regnes som uavhengig bekreftet." : "Kontroller utvalg, definisjon og analyse i begge gjengivelser.",
    "Utdragene dokumenterer ikke om analysene er like eller hvilken som er riktig."];
  if (common.length) return ["pattern","Datagrunnlagene overlapper.",
    "Kildene oppgir minst ett felles datasett, men ikke identiske sett av datasett.",
    "Skill felles observasjoner fra eventuelt nye observasjoner før resultatene sammenstilles.",
    "Omfanget av overlapp og bidraget fra de øvrige datasettene er ukjent."];
  if (separate) return [agrees ? "pattern" : "tension",
    agrees ? "Kildene oppgir samme tall fra separat innsamlede data." : "Kildene oppgir ulike tall fra separat innsamlede data.",
    "Begge kilder oppgir at datainnsamlingen er uavhengig av den andre og uten felles observasjoner.",
    agrees ? "Kontroller metode og definisjon før resultatet tolkes som uavhengig bekreftelse." : "Undersøk om ulikheten skyldes målemetode, utvalg eller reelle forskjeller.",
    "Uavhengighet er oppgitt av kildene, ikke verifisert mot rådata; metodiske feilkilder kan være felles."];
  return ["pattern","Datagrunnlagets uavhengighet er uavklart.",
    "Forskjellige datasett-ID-er dokumenterer ikke i seg selv forskjellige observasjoner.",
    "Kontroller om datasettene bygger på samme innsamling eller deler observasjoner.",
    "Utdragene gir ikke tilstrekkelig belegg for uavhengighet."];
}

// A total and an exhaustive subgroup from the same dataset can support
// an arithmetic conclusion not stated in either source. This is synthesis,
// not additional empirical evidence or proof of historical novelty.
const partitionGroups = new Map([
  ["Alle og bare besøk fra skoleklasser i datasettet er med.","besøk fra skoleklasser"],
  ["Alle og bare besøk fra organiserte grupper i datasettet er med.","besøk fra organiserte grupper"],
  ["Alle og bare besøk med forhåndsbestilling i datasettet er med.","besøk med forhåndsbestilling"]
]);
const partitionTotal = "Alle registrerte besøk i datasettet er med.";
function readDatasetPartition(quote) {
  const [statement,basis,coverage,...extra] = quote.split(/\.\s+/u);
  const record = datasetReport.exec(statement)?.groups;
  if (!record || record.qualifier || record.metric!=="besøk" || !basis || !coverage || extra.length) return null;
  const ids = readDatasetList(dataBasis.exec(basis.replace(/\.?$/u,"."))?.[1]);
  if (!ids || ids.length!==1) return null;
  const group = coverage===partitionTotal ? "all" : partitionGroups.get(coverage);
  return group ? {...record,ids,group} : null;
}
function compareDatasetPartitions(a,b) {
  if (!sameDatasets(a.ids,b.ids)) return null;
  // Identical subgroup names do not imply a partition, and two distinct
  // subgroups may overlap. Only total minus a proven exhaustive subset works.
  if ((a.group==="all")===(b.group==="all")) return null;
  const [total,part] = a.group==="all" ? [a,b] : [b,a];
  const n=Number(total.count), k=Number(part.count);
  if (k>n) return ["tension","Delmengden er større enn totalen.",
    "Begge kilder oppgir samme datasett og periode. Et uttømmende utvalg av en delmengde kan ikke overstige hele mengden.",
    "Kontroller avgrensning, telleenhet og tall i originaldata før en differanse beregnes.",
    "Utdragene avgjør ikke hvilken opplysning som er feil."];
  return ["pattern","Differansen er "+(n-k)+" besøk utenfor gruppen («"+part.group+"»).",
    "En ny analytisk opplysning følger av totalen minus den uttømmende delmengden i samme datasett.",
    "Bruk differansen for å skille gruppen fra de øvrige registrerte besøkene, uten å telle kildene som uavhengige bekreftelser.",
    "Gjelder registrerte besøk, ikke nødvendigvis unike personer. Rådata og om resultatet allerede er publisert, er ikke kontrollert."];
}

const visitNumber = "(?:0|[1-9][0-9]{0,8})";
const sharedVisits = new RegExp("^Hvert besøk er telt én gang\\. "+
  "(?:(Nøyaktig|Minst|Høyst) ("+visitNumber+")|Mellom ("+visitNumber+") og ("+visitNumber+"))"+
  " av besøkene finnes også i datasett ("+datasetId+")\\.$","u");

const visitGoal = new RegExp("^Det samlede målet er (minst|over|høyst|under|nøyaktig) ("+visitNumber+") forskjellige besøk\\.$","u");

function assessVisitGoal(goal,min,max) {
  const [,op,value] = goal;
  const n = Number(value);
  // Each integer in the union interval is attainable. Equality can hold
  // strictly inside it even if neither endpoint meets the target.
  const [from,to] = {
    minst:[n,Infinity],over:[n+1,Infinity],høyst:[0,n],under:[0,n-1],nøyaktig:[n,n]
  }[op];
  const [verdict,reason] = min>=from && max<=to
    ? ["Målet er nådd.","Alle mulige besøkstall oppfyller kravet."]
    : max<from || min>to
      ? ["Målet er ikke nådd.","Ingen mulige besøkstall oppfyller kravet."]
      : ["Det er uavklart om målet er nådd.","Bare noen av de mulige besøkstallene oppfyller kravet. Avklar overlappen før du konkluderer."];
  const total = min===max ? min : min+"–"+max;
  return ["pattern","Til sammen dekker datasettene "+total+" forskjellige besøk. "+verdict,
    "Trekk de felles besøkene fra summen én gang. Størst overlapp gir det laveste samlede besøkstallet.",
    reason,
    "Vurderingen forutsetter at kildene har identifisert felles besøk korrekt."];
}

function readVisitIntersection(quote) {
  const [statement,basis,...details] = quote.split(/\.\s+/u);
  const record = datasetReport.exec(statement)?.groups;
  const ids = readDatasetList(dataBasis.exec(basis+".")?.[1]);
  const goal = visitGoal.exec(details.at(-1));
  const description = goal ? details.slice(0,-1).join(". ")+"." : details.join(". ");
  const intersection = sharedVisits.exec(description);
  if (record?.metric!=="besøk" || record.qualifier || ids?.length!==1 || !intersection) return null;
  const [,word,count,start,end,other] = intersection;
  const [low,high] = word
    ? interval({qualifier:word==="Nøyaktig" ? undefined : word.toLowerCase(),count})
    : [Number(start),Number(end)];
  return low<=high ? {...record,id:ids[0],other,low,high,goal} : null;
}

function compareVisitIntersections(a,b) {
  if (a.id===b.id || a.other!==b.id || b.other!==a.id) return null;
  const limit = Math.min(Number(a.count),Number(b.count));
  const low = Math.max(a.low,b.low);
  const high = Math.min(a.high,b.high,limit);
  if (low>high) return ["tension",
    low>limit ? "Minste mulige overlapp overstiger det minste besøkstallet." : "Kildene oppgir ulike tall for overlapp som ikke kan forenes.",
    "Antallet felles besøk må være det samme i begge retninger og kan høyst tilsvare det minste besøkstallet.",
    "Kontroller hvordan kildene har identifisert samme besøk.",
    "Opplysningene gir ikke et entydig samlet besøkstall."];
  const sum = Number(a.count)+Number(b.count);
  if (a.goal && b.goal && a.goal[0]!==b.goal[0]) return null;
  const goal = a.goal ?? b.goal;
  if (goal) return assessVisitGoal(goal,sum-high,sum-low);
  // More shared visits mean fewer distinct visits, reversing the endpoints.
  if (low<high) return ["pattern","Til sammen dekker datasettene "+(sum-high)+"–"+(sum-low)+" forskjellige besøk.",
    "Størst mulig overlapp gir færrest forskjellige besøk. Overlappen kan ikke overstige det minste besøkstallet.",
    "Trekk henholdsvis største og minste mulige overlapp fra summen av besøkstallene.",
    "Det nøyaktige antallet besøk er ukjent. Intervallet gjelder besøk, ikke personer."];
  const union = sum-low;
  return ["pattern","Til sammen dekker datasettene "+union+" forskjellige besøk.",
    "Når besøkstallene legges sammen, telles hvert felles besøk to ganger. Trekk derfor fra overlappen én gang.",
    "Bruk det samlede tallet for besøk som finnes i minst ett av datasettene.",
    "Beregningen forutsetter korrekt kobling av besøk. Antallet forskjellige personer er ukjent."];
}

function readDocument(pattern,quote) {
  if (pattern===sharedVisits) return readVisitIntersection(quote);
  if (pattern===partitionTotal) return readDatasetPartition(quote);
  if (pattern===datasetReport) return readDatasetReport(quote);
  if (pattern===retelling) {
    const [statement,origin,...extra] = quote.split(/\.\s+/u);
    const r = retelling.exec(statement)?.groups;
    if (!r || r.qualifier || extra.length) return null;
    const original = attribution.exec(origin)?.[1];
    if (!original) return null;
    const annual = original==="årsrapporten til "+r.site+" for "+r.period.slice(-4);
    if (!annual && survey.exec(original)?.groups.site!==r.site) return null;
    return {...r,original,document:annual ? "årsrapport" : "undersøkelse"};
  }
  if (pattern!==numerical) return pattern.exec(quote)?.groups;
  const [statement,basis,...extra] = quote.split(/\.\s+/u);
  const record = numerical.exec(statement)?.groups;
  if (!record || extra.length) return null;
  if (!basis) return record;
  if (basis==="Tallet bygger på en fullstendig opptelling." && !record.qualifier) record.basis="count";
  else if (basis==="Anslaget bygger på et utvalg." && !interval(record)) record.basis="sample";
  else return null;
  return record;
}

// A shared intermediary alone cannot establish a shared original.
function compareRetellings(a,b) {
  if (a.metric!==b.metric || a.original!==b.original) return null;
  return a.count===b.count
    ? ["pattern","Begge viser til samme "+a.document+".",
      "To gjengivelser av ett tall dokumenterer bare én oppgitt kilde.",
      "Se etter en uavhengig måling før tallet regnes som bekreftet.",
      "Utdragene viser ikke om avisene kontrollerte tallet selv."]
    : ["tension","Kildene gjengir ulike tall fra samme "+a.document+".",
      "Avviket gjelder gjengivelsene. Det er uklart hva som står i originalen.",
      "Sjekk tabell, definisjon og versjon i originalen.",
      "Utdragene avgjør ikke hvilken gjengivelse som er riktig."];
}

function compareNumbers(a,b) {
  if (a.basis || b.basis) {
    if (!a.basis || !b.basis || a.basis===b.basis || a.metric!==b.metric) return null;
    const [count,sample] = a.basis==="count" ? [a,b] : [b,a];
    return ["pattern",count.source+" beskriver en opptelling av hele gruppen. "+sample.source+" oppgir et utvalgsanslag.",
      "Opptellingen dekker ifølge kilden hele gruppen. Anslaget avhenger av hvordan utvalget representerer gruppen.",
      "Kontroller hvem som ble telt, hvordan utvalget ble trukket og hvor stor feilmarginen er.",
      "Utdragene dokumenterer verken at opptellingen er feilfri eller hvor presist anslaget er."];
  }
  const x = interval(a), y = interval(b);
  if (a.metric!==b.metric) {
    const units = ["unike besøkende","passeringer"];
    if (![a,b].every(r=>units.includes(r.metric))) return null;
    return ["pattern","Tallene gjelder ulike telleenheter.",
      "Én person kan stå for flere passeringer.",
      "Be om samme telleenhet fra begge kilder.",
      "Forskjellen alene viser ingen uenighet om antall personer."];
  }
  if (!x || !y) {
    if (!x && !y && a.count===b.count) return null;
    return ["pattern",!x && !y ? "Begge tallene er anslag." : "Ett av tallene er et anslag.",
      "Et anslag uten oppgitt feilmargin har ingen kjent nedre eller øvre grense.",
      "Undersøk beregningsgrunnlaget og hvor usikkert anslaget er.",
      "Ordlyden alene avgjør ikke om tallene er i konflikt."];
  }
  if (x[0]===y[0] && x[1]===y[1]) return null;
  const low = Math.max(x[0],y[0]), high = Math.min(x[1],y[1]);
  if (low>high) return ["tension","Tallene er uforenlige dersom kildene teller det samme.",
    "Det finnes ingen verdi som oppfyller begge opplysningene.",
    "Kontroller definisjon, utvalg og eventuelle rettelser i originalmaterialet.",
    "Utdragene avgjør ikke hvilket tall som er riktig eller om tellemetodene er like."];
  const common = low===high ? "Felles verdi er "+low+"." :
    high===Infinity ? "Begge opplysninger tillater minst "+low+"." : "Felles intervall er "+low+"–"+high+".";
  return ["pattern","Opplysningene er forenlige. "+common,
    "En tallgrense kan være riktig sammen med et mer presist tall.",
    "Skill mellom en oppgitt grense og en nøyaktig opptelling.",
    "Det er uavklart om kildene bruker samme definisjon."];
}

function compareViews(a,b) {
  if (a.subject!==b.subject || (a.judgment==="tilstrekkelig")===(b.judgment==="tilstrekkelig")) return null;
  return ["tension","Gruppene vurderer "+a.subject+" ulikt.",
    "To grupper kan ha ulike behov og erfaringer med samme tilbud.",
    "Undersøk hvilke krav hver gruppe la til grunn.",
    "Utdragene avgjør ikke om gruppene brukte samme målestokk."];
}

// Necessary conditions are directional: absence excludes the stated
// possibility under the rule, but presence does not establish an outcome.
const prerequisite = new RegExp("^Driftsveiledningen oppgir at (?<operation>selvbetjening|digital registrering|kortbetaling) ved "+site+" i "+period+" forutsetter (?<condition>fungerende kortleser|aktiv nettforbindelse|fungerende terminal)\\.$","u");
const conditionState = new RegExp("^Driftsloggen dokumenterer at (?<component>kortleseren|nettforbindelsen|terminalen) ved "+site+" i "+period+" (?<state>fungerte|var ute av drift)\\.$","u");
const conditionComponent = new Map([
  ["fungerende kortleser","kortleseren"],["aktiv nettforbindelse","nettforbindelsen"],["fungerende terminal","terminalen"]
]);
const supportedConditions = new Map([
  ["selvbetjening",new Set(["fungerende kortleser","aktiv nettforbindelse"])],
  ["digital registrering",new Set(["aktiv nettforbindelse","fungerende terminal"])],
  ["kortbetaling",new Set(["fungerende terminal","aktiv nettforbindelse"])]
]);
function prerequisiteCandidate(quotes) {
  for (const [first,second] of [quotes,[...quotes].reverse()]) {
    const rule = prerequisite.exec(first)?.groups, fact = conditionState.exec(second)?.groups;
    if (!rule || !fact || rule.site!==fact.site || rule.period!==fact.period ||
        conditionComponent.get(rule.condition)!==fact.component ||
        !supportedConditions.get(rule.operation)?.has(rule.condition)) continue;
    const missing = fact.state==="var ute av drift";
    const relation = missing
      ? "Det oppgitte nødvendige vilkåret for "+rule.operation+" var ikke oppfylt."
      : "Det oppgitte nødvendige vilkåret for "+rule.operation+" var oppfylt, men dette dokumenterer ikke gjennomført "+rule.operation+".";
    return {type:missing?"tension":"pattern",confidence:"medium",causal_status:"not_causal",
      insight:"Ved "+rule.site+" i "+rule.period+" forutsetter "+rule.operation+" ifølge driftsveiledningen "+rule.condition+". Driftsloggen dokumenterer at "+fact.component+" "+fact.state+". "+relation,
      abstraction:missing
        ? "Driftsveiledningens nødvendige vilkår og driftsloggens tilstand er uforenlige med ordinær bruk under den oppgitte regelen."
        : "Et nødvendig vilkår er ikke nødvendigvis tilstrekkelig for et faktisk resultat.",
      why_it_matters:missing
        ? "Undersøk om driftsavviket traff de aktuelle forsøkene på "+rule.operation+", og om en alternativ løsning fantes."
        : "Kontroller registrerte gjennomføringer og eventuelle øvrige vilkår før tjenestens tilgjengelighet vurderes.",
      uncertainty:"Utdragene viser ikke varighet, konkrete gjennomføringer, alternative løsninger eller årsaken til eventuelle driftsproblemer.",
      evidence:quotes.map(quote=>({quote,role:"supports"}))};
  }
  return null;
}

// Compare the necessary observable predictions of two source-stated
// hypotheses. Passing a necessary-condition check is not causal proof.
// Require the full incident, same site/period and uninterrupted coverage.
const alternatives = new RegExp("^Driftsanalysen vurderer (?<first>[a-zæøå-]+) og (?<second>[a-zæøå-]+) som mulige forklaringer på driftsavbruddet ved "+site+" i "+period+"$","u");
const prediction = /^(?<hypothesis>[A-ZÆØÅ][a-zæøå-]+) forutsetter (?<indicator>[a-zæøå-]+)$/u;
const observedPredictions = new RegExp("^Driftsloggen dokumenterer at (?<first>[a-zæøå-]+) (?<firstState>forekom|ikke forekom) og at (?<second>[a-zæøå-]+) (?<secondState>forekom|ikke forekom) under hele driftsavbruddet ved "+site+" i "+period+"\\.$","u");
function readAlternatives(text) {
  const lines = text.replace(/\.$/u,"").split(/\.\s+/u);
  if (lines.length!==3 || !text.endsWith(".")) return null;
  const record = alternatives.exec(lines[0])?.groups;
  if (!record || record.first===record.second) return null;
  const predictions = new Map();
  for (const line of lines.slice(1)) {
    const item = prediction.exec(line)?.groups;
    if (!item) return null;
    const hypothesis = item.hypothesis.toLowerCase();
    if (![record.first,record.second].includes(hypothesis) || predictions.has(hypothesis)) return null;
    predictions.set(hypothesis,item.indicator);
  }
  if (predictions.size!==2 || new Set(predictions.values()).size!==2) return null;
  return {...record,predictions};
}
function competingExplanationCandidate(quotes) {
  for (const [first,second] of [quotes,[...quotes].reverse()]) {
    const theory = readAlternatives(first), log = observedPredictions.exec(second)?.groups;
    if (!theory || !log || theory.site!==log.site || theory.period!==log.period || log.first===log.second) continue;
    const states = new Map([[log.first,log.firstState],[log.second,log.secondState]]);
    const names = [...theory.predictions.keys()].sort();
    if (names.some(h=>!states.has(theory.predictions.get(h)))) continue;
    const excluded=names.filter(h=>states.get(theory.predictions.get(h))==="ikke forekom");
    const compatible=names.filter(h=>!excluded.includes(h));
    const capital = word=>word[0].toUpperCase()+word.slice(1);
    const statements=names.map(h=>capital(h)+": "+theory.predictions.get(h)+" er et oppgitt nødvendig vilkår; driftsloggen oppgir at "+theory.predictions.get(h)+" "+states.get(theory.predictions.get(h))+".");
    const result = excluded.length===2
      ? "Ingen av de to forklaringene er forenlig med de oppgitte nødvendige vilkårene."
      : excluded.length===1
        ? capital(compatible[0])+" er fortsatt forenlig med det oppgitte vilkåret, mens "+excluded[0]+" strider mot sitt oppgitte vilkår."
        : "Begge forklaringene er forenlige med sine oppgitte nødvendige vilkår.";
    const insight = "Ved "+theory.site+" i "+theory.period+": "+statements.join(" ")+" "+result;
    if (insight.length>600) continue;
    return {type:excluded.length?"tension":"pattern",confidence:"medium",causal_status:"not_causal",insight,
      abstraction:"Oppgitte nødvendige vilkår kan skille mellom forklaringer, men et oppfylt vilkår er ikke i seg selv årsaksbevis.",
      why_it_matters:excluded.length===2
        ? "Undersøk andre forklaringer og om de oppgitte vilkårene og loggdekningen er korrekte."
        : "Undersøk tidsrekkefølge, mekanisme og andre mulige forklaringer før et årsaksforhold fastslås.",
      uncertainty:"Vurderingen er betinget av driftsanalysens vilkår og driftsloggens dekning. Utdragene avgjør ikke den faktiske årsaken, om flere mekanismer virket sammen eller om andre forklaringer finnes.",
      evidence:quotes.map(quote=>({quote,role:"supports"}))};
  }
  return null;
}

// Counterfactual feasibility under a source-stated two-condition model.
// The model is a premise, not a measured causal effect or actual outcome.
const scenarioRule = new RegExp("^Driftsmodellen for (?<operation>selvbetjening|digital registrering|kortbetaling) ved "+site+" i "+period+" krever både (?<first>fungerende kortleser|aktiv nettforbindelse|fungerende terminal) og (?<second>fungerende kortleser|aktiv nettforbindelse|fungerende terminal)\\. Med øvrige forhold uendret er begge vilkårene samlet tilstrekkelige i modellen\\.$","u");
const scenarioState = new RegExp("^Driftsloggen for "+site+" i "+period+" oppgir at (?<first>kortleseren|nettforbindelsen|terminalen) (?<firstState>fungerte|var ute av drift) og at (?<second>kortleseren|nettforbindelsen|terminalen) (?<secondState>fungerte|var ute av drift)\\. Opplysningene gjelder samme driftsøyeblikk\\.$","u");
export function evaluateConditionScenario(conditions) {
  // Each result describes an intervention on just one input to the model.
  // The other input remains fixed. Do not infer that an operation occurred.
  if (!Array.isArray(conditions) || conditions.length!==2 ||
      conditions.some(x=>typeof x?.working!=="boolean" || typeof x?.component!=="string") ||
      conditions[0].component===conditions[1].component) return null;
  const missing=conditions.filter(x=>!x.working);
  return {feasible:combineConditions(conditions.map(x=>x.working),"all"), missing:missing.map(x=>x.component),
    changes:missing.map(x=>({component:x.component,feasible:combineConditions(conditions.map(c=>c===x?true:c.working),"all")}))};
}
function counterfactualCandidate(quotes) {
  for(const [first,second] of [quotes,[...quotes].reverse()]) {
    const rule=scenarioRule.exec(first)?.groups, log=scenarioState.exec(second)?.groups;
    if(!rule || !log || rule.site!==log.site || rule.period!==log.period ||
        rule.first===rule.second || log.first===log.second ||
        ![rule.first,rule.second].every(c=>supportedConditions.get(rule.operation)?.has(c))) continue;
    const states=new Map([[log.first,log.firstState],[log.second,log.secondState]]);
    const components=[rule.first,rule.second].map(c=>conditionComponent.get(c)).sort();
    if(components.some(c=>!states.has(c))) continue;
    const result=evaluateConditionScenario(components.map(component=>({component,working:states.get(component)==="fungerte"})));
    if(!result) continue;
    const status=components.map(c=>c+" "+states.get(c)).join(", og ");
    const base="Ved "+rule.site+" i "+rule.period+" oppgir modellen to vilkår for "+rule.operation+": "+[rule.first,rule.second].sort().join(" og ")+". Loggen oppgir at "+status+". ";
    const conclusion=result.feasible
      ? "Begge modellvilkår var oppfylt. Det er ikke dokumentasjon på at handlingen ble gjennomført."
      : result.missing.length===1
        ? "Med "+result.missing[0]+" i drift og øvrige forhold uendret ville begge modellvilkår vært oppfylt."
        : "En hypotetisk reparasjon av bare én komponent er ikke tilstrekkelig i modellen; begge manglende vilkår må oppfylles.";
    const insight=base+conclusion;
    if(insight.length>600) continue;
    return {type:result.feasible?"pattern":"consequence",confidence:"medium",causal_status:"not_causal",insight,
      abstraction:"Vurderingen gjelder en betinget mulighet i den oppgitte modellen, ikke en observert effekt.",
      why_it_matters:result.feasible
        ? "Kontroller gjennomføringsloggen og eventuelle andre hindringer."
        : "Undersøk "+result.missing.join(" og ")+" og test den aktuelle handlingen etter utbedring, uten å behandle den hypotetiske situasjonen som et faktisk resultat.",
      uncertainty:"Kildene dokumenterer ikke hva som faktisk ville skjedd etter en endring. Modellens gyldighet, andre driftsvilkår og gjennomføring er ikke verifisert.",
      evidence:quotes.map(quote=>({quote,role:"supports"}))};
  }
  return null;
}

// A dependency graph encodes necessary conditions, not causal effects.
// Every edge must be stated explicitly, within the same named incident.
const chainHeader = new RegExp("^(?<source>Driftsmodellen|Driftsloggen) for hendelse (?<incident>DR-20[0-9]{2}-[0-9]{2,6}) ved "+site+" i "+period+"$","u");
const chainNodes = new Set(["selvbetjening","kortbetaling","registrering","nettforbindelse","strømforsyning","terminal","kortleser","servertilgang","autentisering"]);
const chainEdge = /^(?<from>[A-ZÆØÅ][a-zæøå-]+) forutsetter (?<to>[a-zæøå-]+)$/u;
const chainState = /^(?<node>[A-ZÆØÅ][a-zæøå-]+) var (?<state>tilgjengelig|utilgjengelig) i det aktuelle driftsøyeblikket$/u;
function readChainDocument(text) {
  if(!text.endsWith(".")) return null;
  const [header,...lines]=text.slice(0,-1).split(/\.\s+/u);
  const record=chainHeader.exec(header)?.groups;
  if(!record || lines.length<1 || lines.length>4) return null;
  const edges=[],states=[];
  for(const line of lines) {
    const edge=chainEdge.exec(line)?.groups, fact=chainState.exec(line)?.groups;
    if(edge) {
      const from=edge.from.toLowerCase(),to=edge.to;
      if(!chainNodes.has(from)||!chainNodes.has(to)||from===to) return null;
      edges.push({from,to,source:record.source});
    } else if(fact && record.source==="Driftsloggen" && chainNodes.has(fact.node.toLowerCase())) {
      states.push({node:fact.node.toLowerCase(),available:fact.state==="tilgjengelig"});
    } else return null;
  }
  return {...record,edges,states};
}
export function traceNecessaryChain(edges,start,end) {
  if(!Array.isArray(edges)||edges.length<2||edges.length>6||start===end) return null;
  const next=new Map(),incoming=new Set();
  // Initially accept only a single unbranched chain.
  for(const e of edges) {
    if(!e || !chainNodes.has(e.from)||!chainNodes.has(e.to)||e.from===e.to||
        next.has(e.from)||incoming.has(e.to)) return null;
    next.set(e.from,e);
    incoming.add(e.to);
  }
  if(incoming.has(start)||next.has(end)) return null;
  const path=[],seen=new Set();
  let current=start;
  while(next.has(current)) {
    if(seen.has(current)) return null;
    seen.add(current);
    const edge=next.get(current);
    path.push(edge);
    current=edge.to;
  }
  return current===end && path.length===edges.length ? path : null;
}
function dependencyChainCandidate(quotes) {
  const records=quotes.map(readChainDocument);
  if(records.some(r=>!r)) return null;
  const [a,b]=records;
  if(a.source===b.source||a.site!==b.site||a.period!==b.period||a.incident!==b.incident) return null;
  const edges=records.flatMap(r=>r.edges),states=records.flatMap(r=>r.states);
  if(states.length!==1||edges.length<2||edges.length>4||records.some(r=>!r.edges.length)) return null;
  const root=edges.filter(e=>!edges.some(other=>other.to===e.from));
  if(root.length!==1) return null;
  const fact=states[0],path=traceNecessaryChain(edges,root[0].from,fact.node);
  if(!path) return null;
  // A chain of necessary rules can establish unavailability, but cannot
  // establish availability merely from a positive observation at its end.
  const logical=reasonFromPremises(path.map(e=>({node:e.from,inputs:[e.to],mode:"all",kind:"necessary"})),[fact]);
  if(!logical||logical.available!==(fact.available?null:false)) return null;
  const chain=[path[0].from,...path.map(e=>e.to)];
  const insight="Ved "+a.site+" i "+a.period+" beskriver kildene en kjede av nødvendige vilkår: "+chain.join(" → ")+". Driftsloggen oppgir at "+fact.node+" var "+(fact.available?"tilgjengelig":"utilgjengelig")+". "+
    (fact.available
      ? "Det siste vilkåret var oppfylt, men det dokumenterer ikke gjennomført "+chain[0]+"."
      : "Et indirekte nødvendig vilkår for "+chain[0]+" var ikke oppfylt i den oppgitte modellen.");
  if(insight.length>600) return null;
  return {type:fact.available?"pattern":"tension",confidence:"medium",causal_status:"not_causal",insight,
    abstraction:"Et nødvendig vilkår for et mellomledd er også et indirekte nødvendig vilkår for det første leddet, innenfor samme modell og hendelse.",
    why_it_matters:fact.available
      ? "Kontroller de øvrige vilkårene og den faktiske gjennomføringen."
      : "Kontroller hvert mellomledd, loggens dekning og mulige alternative løsninger før årsaken til avviket fastslås.",
    uncertainty:"Kjeden beskriver oppgitte nødvendige vilkår, ikke en dokumentert årsak eller faktisk gjennomføring. Alternative løsninger og modellens gyldighet er ikke verifisert.",
    evidence:quotes.map(quote=>({quote,role:"supports"}))};
}

// Explicit necessary AND sufficient model rules permit branching without
// inferring that a necessary condition alone is sufficient. Unknown leaves
// remain unknown; a cycle or conflicting observations invalidates the model.
const networkRule = /^(?<node>[A-ZÆØÅ][a-zæøå-]+) er tilgjengelig i modellen hvis og bare hvis (?:(?<both>begge)|(?<either>minst én)) av (?<first>[a-zæøå-]+) og (?<second>[a-zæøå-]+) er tilgjengelig(?:e)?$/u;
export function evaluateDependencyNetwork(rules, observations) {
  // Preserve the existing source-adapter vocabulary and limits.
  if(!Array.isArray(rules)||!Array.isArray(observations)||rules.length<1||rules.length>5||
    rules.some(r=>!r||!chainNodes.has(r.node)||!Array.isArray(r.inputs)||r.inputs.length!==2||
      r.inputs.some(n=>!chainNodes.has(n)))||
    observations.some(f=>!f||typeof f.available!=="boolean")) return null;
  const result=reasonFromPremises(rules.map(r=>({...r,kind:"equivalent"})),observations);
  if(!result) return null;
  const {root,available,unknown,intermediate}=result;
  return {root,available,unknown,intermediate};
}
function networkCandidate(quotes) {
  for(const [first,second] of [quotes,[...quotes].reverse()]) {
    if(!first.endsWith(".")||!second.endsWith(".")) continue;
    const [header,...lines]=first.slice(0,-1).split(/\.\s+/u);
    const [logHeader,...logLines]=second.slice(0,-1).split(/\.\s+/u);
    const a=chainHeader.exec(header)?.groups,b=chainHeader.exec(logHeader)?.groups;
    if(!a||!b||a.source!=="Driftsmodellen"||b.source!=="Driftsloggen"||
        a.site!==b.site||a.period!==b.period||a.incident!==b.incident||
        lines.length<1||lines.length>5||logLines.length<1||logLines.length>6) continue;
    const rules=lines.map(line=>{
      const r=networkRule.exec(line)?.groups;
      return r?{node:r.node.toLowerCase(),mode:r.both?"all":"any",inputs:[r.first,r.second].sort()}:null;
    });
    const facts=logLines.map(line=>{
      const f=chainState.exec(line)?.groups;
      return f?{node:f.node.toLowerCase(),available:f.state==="tilgjengelig"}:null;
    });
    const result=evaluateDependencyNetwork(rules,facts);
    if(!result) continue;
    const relation=rules.sort((x,y)=>x.node.localeCompare(y.node)).map(r=>r.node+" krever "+(r.mode==="all"?"begge":"minst én")+" av "+r.inputs.join(" og ")).join("; ");
    const observations=facts.sort((x,y)=>x.node.localeCompare(y.node)).map(f=>f.node+" var "+(f.available?"tilgjengelig":"utilgjengelig")).join("; ");
    const conclusion=result.available===null
      ? "Tilgjengeligheten til "+result.root+" er uavklart i modellen."
      : result.available
        ? result.root+" er tilgjengelig ifølge modellen, ikke dokumentert gjennomført."
        : result.root+" er utilgjengelig ifølge modellen.";
    const insight="Ved "+a.site+" i "+a.period+" oppgir modellen: "+relation+". Loggen oppgir: "+observations+". "+conclusion[0].toUpperCase()+conclusion.slice(1);
    if(insight.length>600) continue;
    return {type:result.available===false?"tension":"pattern",confidence:"medium",causal_status:"not_causal",insight,
      abstraction:"Samtidige vilkår krever alle innganger, mens alternative vilkår krever minst én. Ukjente innganger regnes ikke som oppfylt eller avkreftet.",
      why_it_matters:result.unknown.length?"Avklar "+result.unknown.join(" og ")+" dersom utfallet fortsatt er uavklart; kontroller også modellens gyldighet."
        :"Kontroller modellens gyldighet og den faktiske gjennomføringen før et driftsutfall fastslås.",
      uncertainty:"Dette er en logisk vurdering innenfor de oppgitte modellreglene, ikke et observert driftsutfall eller en dokumentert årsak.",
      evidence:quotes.map(quote=>({quote,role:"supports"}))};
  }
  return null;
}

export function pairedSourceConflict(pair) {
  const quotes = [pair.note.trim(),pair.article.trim()];
  if (quotes.some(q=>q.length>420)) return null;
  const structural = structuralInterventionCandidate(pair);
  if (structural) return structural;
  const causalGraph = causalGraphCandidate(pair);
  if (causalGraph) return causalGraph;
  const stratified = stratificationCandidate(pair);
  if (stratified) return stratified;
  const study = studyDesignCandidate(pair);
  if (study) return study;
  const hierarchy = scopedHierarchyCandidate(pair);
  if (hierarchy) return hierarchy;
  const scoped = scopedPremiseCandidate(pair);
  if (scoped) return scoped;
  const network = networkCandidate(quotes);
  if (network) return network;
  const chain = dependencyChainCandidate(quotes);
  if (chain) return chain;
  const counterfactual = counterfactualCandidate(quotes);
  if (counterfactual) return counterfactual;
  const competing = competingExplanationCandidate(quotes);
  if (competing) return competing;
  const prerequisiteResult = prerequisiteCandidate(quotes);
  if (prerequisiteResult) return prerequisiteResult;
  for (const [pattern,compare] of [[sharedVisits,compareVisitIntersections],[partitionTotal,compareDatasetPartitions],[datasetReport,compareDatasetReports],[retelling,compareRetellings],[numerical,compareNumbers],[viewpoint,compareViews]]) {
    const records = quotes.map(q=>readDocument(pattern,q));
    if (records.some(r=>!r)) continue;
    const [a,b] = records;
    if (a.site!==b.site || a.period!==b.period || a.source===b.source) return null;
    const result = compare(a,b);
    if (!result) return null;
    const [type,conclusion,abstraction,why_it_matters,uncertainty] = result;
    const statements = [...quotes].sort().map(q=>q.replace(/\.$/u,"")+".");
    const insight = [...statements,conclusion].join(" ");
    if (insight.length>600) return null;
    return {type,abstraction,why_it_matters,uncertainty,confidence:"medium",causal_status:"not_causal",
      insight,evidence:quotes.map(quote=>({quote,role:"supports"}))};
  }
  return null;
}
