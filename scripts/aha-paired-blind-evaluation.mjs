import { createHash, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const conditions = ["both", "noteOnly", "articleOnly"];
const versions = ["before", "after"];
const dimensions = ["grounded", "requiresNote", "requiresArticle", "notInNoteOnly", "notInArticleOnly", "changesDecision"];

export const bank = [
  ["vestinngang",true,"Køen var ved vestinngangen. Frivillige solgte billetter i den samme køen.","Forhåndssalget steg, men samlet oppmøte var omtrent uendret."],
  ["undergang",true,"Skoleveien kjentes mørk ved undergangen klokken åtte.","Lysmålingen ved undergangen oppfylte kravene klokken elleve."],
  ["pasienttilgang",true,"Ventetiden falt for drop-in-pasienter som fikk time.","Andelen avviste drop-in-pasienter steg. Avviste var ikke med i ventetiden."],
  ["overlevering",true,"Mandagsmøtet ble kortere etter at teamet flyttet beslutninger inn i prosjektgruppene.","Antall avklaringer mellom prosjektgruppene steg, særlig om ansvar i overlevering."],
  ["utenfor-sentrum",true,"Oppmøtet på kveldskurset økte blant dem som bodde i sentrum.","Bussavgangene fra utkanten etter klokken ni ble færre samme måned."],
  ["feilmeldinger",true,"Antall feilmeldinger økte da appen fikk en synlig rapportknapp.","Andelen mislykkede betalinger var omtrent uendret i samme periode."],
  ["ulik-aktivitet",false,"Forsøket med bokutlån foregikk bare på lørdager.","Forsøket med ny nettbanner foregikk bare i august."],
  ["felles-ord",false,"I musikktimen ble det brukt bass for å øve på rytme.","Sjørapporten beskriver hvor det ble observert havabbor, kalt bass på engelsk."],
  ["duplikat",false,"Åpningstidene på biblioteket er 10–16 på mandager.","På mandager er biblioteket åpent fra 10 til 16."],
  ["feil-enhet",false,"Skolen kjøpte 120 blyanter i september.","Det ble registrert 120 passasjerer på en ferge én søndag."]
].map(([id, expectJoint, note, article]) => ({ id, expectJoint, note, article }));

const hash = value => createHash("sha256").update(value).digest("hex");
const reject = message => { throw new Error(message); };
const read = path => JSON.parse(readFileSync(path,"utf8"));
function write(dir, basename, data) {
  const path = join(dir,basename);
  writeFileSync(path, JSON.stringify(data,null,2)+"\n", { flag:"wx" });
  return path;
}

function normalizeResult(result, expectedSources, label) {
  if (!result || !["answer","abstain","error"].includes(result.status)) reject(label+": missing/invalid status");
  if (result.status !== "answer") {
    if (result.answer != null) reject(label+": an abstention/error must not contain an answer");
    return { status:result.status };
  }
  const answer = result.answer;
  if (typeof answer?.insight !== "string" || !answer.insight.trim()) reject(label+": answer missing insight");
  const evidence = answer.evidence ?? [];
  if (!Array.isArray(evidence) || !evidence.every(e=>typeof e?.quote==="string" && Object.hasOwn(expectedSources,e.source))) reject(label+": invalid evidence label");
  return { status:"answer", answer:{ insight:answer.insight, implication:String(answer.implication??""),
    uncertainty:String(answer.uncertainty??""), evidence:evidence.map(({source,quote})=>({source,quote})) } };
}
export function prepare(input, seed = randomBytes(24).toString("hex")) {
  const config = input?.config;
  if (!["synthetic-smoke","model-capture"].includes(input?.provenance)) reject("Specify whether these are simulated or captured model answers");
  if (typeof config?.model !== "string" || !config.model.trim() || typeof config.settings !== "string"
    || !config.settings.trim() || typeof config.beforeRevision !== "string" || typeof config.afterRevision !== "string"
    || config.beforeRevision === config.afterRevision) reject("Record shared model/settings and two different revisions");
  const cases = input.cases;
  if (!Array.isArray(cases) || cases.length !== bank.length || new Set(cases.map(row=>row?.id)).size !== bank.length) reject("Exactly one entry per bank case is required");
  const rows = [];
  for (const scenario of bank) {
    const capture = cases.find(row=>row.id===scenario.id);
    if (!capture) reject("Missing case: "+scenario.id);
    for (const version of versions) {
      const sources = { note:scenario.note, article:scenario.article };
      const responses = Object.fromEntries(conditions.map(condition=>[
        condition,normalizeResult(capture[version]?.[condition],
          condition==="both"?sources:condition==="noteOnly"?{note:sources.note}:{article:sources.article},
          [scenario.id,version,condition].join("/")
        )
      ]));
      rows.push({ code:hash([seed,scenario.id,version].join(":")).slice(0,16),
        scenario,version,responses });
    }
  }
  rows.sort((a,b)=>a.code.localeCompare(b.code));
  const packetId = hash(JSON.stringify(rows)).slice(0,24);
  return {
    review: { packetId, items:rows.map(({code,scenario,responses})=>({ code, topic:scenario.id,
      note:scenario.note, article:scenario.article, responses })) },
    ballot: { packetId, votes:rows.filter(row=>row.responses.both.status==="answer").map(({code})=>({
      code, ...Object.fromEntries(dimensions.map(key=>[key,null])), reason:""
    })) },
    key: { packetId, provenance:input.provenance, config, rows:rows.map(({code,scenario,version,responses})=>({
      code, topic:scenario.id, expectJoint:scenario.expectJoint, version,
      statuses:Object.fromEntries(conditions.map(condition=>[condition,responses[condition].status]))
    })) }
  };
}

export function score(key, ballot) {
  if (!key?.packetId || !["synthetic-smoke","model-capture"].includes(key.provenance)
    || ballot?.packetId!==key.packetId || !Array.isArray(ballot.votes)) reject("Review packet and key do not match");
  const expected = key.rows.filter(row=>row.statuses.both==="answer");
  const votes = new Map(ballot.votes.map(vote=>[vote.code,vote]));
  if (votes.size !== ballot.votes.length || votes.size !== expected.length) reject("Missing, duplicate or extra ratings");
  for (const row of expected) {
    const vote = votes.get(row.code);
    if (!vote || !dimensions.every(d=>typeof vote[d]==="boolean") || typeof vote.reason!=="string" || !vote.reason.trim())
      reject("Incomplete or non-boolean rating for "+row.code);
  }
  const items = key.rows.map(row=>{
    const vote = votes.get(row.code);
    const failed = conditions.some(c=>row.statuses[c]==="error");
    const useful = !failed && row.statuses.both==="answer" && dimensions.every(d=>vote[d]);
    return { case:row.topic, version:row.version, useful, failed, expectJoint:row.expectJoint,
      wrongAnswer:!failed && row.statuses.both==="answer" && (!row.expectJoint || !useful),
      appropriateAbstention:!failed && !row.expectJoint && row.statuses.both==="abstain" };
  });
  return { provenance:key.provenance, results:Object.fromEntries(versions.map(version=>{
    const rows = items.filter(row=>row.version===version);
    return [version,{ useful:rows.filter(r=>r.useful && r.expectJoint).length, possibleUseful:rows.filter(r=>r.expectJoint).length,
      correctAbstentions:rows.filter(r=>r.appropriateAbstention).length, expectedAbstentions:rows.filter(r=>!r.expectJoint).length,
      wrongAnswers:rows.filter(r=>r.wrongAnswer).length, incompleteCases:rows.filter(r=>r.failed).length }];
  })), cases:items };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, first, second] = process.argv.slice(2);
  if (mode==="cases" && !first) console.log(JSON.stringify(bank.map(({id,note,article})=>({id,note,article})),null,2));
  else if (mode==="pack" && first && second) {
    const {review,ballot,key} = prepare(read(first));
    mkdirSync(second);
    write(second,"review.json",review);
    write(second,"ballot.json",ballot);
    write(second,"PRIVATE-key.json",key);
    console.log("Review review.json and ballot.json without opening PRIVATE-key.json.");
  } else if (mode==="score" && first && second) console.log(JSON.stringify(score(read(first),read(second)),null,2));
  else reject("Use: cases | pack CAPTURE.json NEW_DIR | score PRIVATE-key.json BALLOT.json");
}
