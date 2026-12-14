// Questions written before changing the route. A local, authored regression set,
// not a random sample of queries or general AI quality measure.
import {readFile} from "node:fs/promises";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const {planStatbankAnnualQuestion:plan,answerStatbankAnnualQuestion:answer}=await import(
  process.argv[2]?pathToFileURL(resolve(process.argv[2])):new URL("../server/ahaStatbankQuestionPilot.js",import.meta.url));
const root=process.argv[3]?pathToFileURL(resolve(process.argv[3])+"/"):new URL("../tests/fixtures/sourced/",import.meta.url);
const fixtures=new Map(await Promise.all([["13929","2023-2025"],["06669","2024-2025"]].map(async ([t,y])=>
  [t,await readFile(new URL(`ssb-${t}-${y}.json`,root),"utf8")])));
const electricity="13929",bus="06669",hh="ForbElBolig",person="ForbElPers",boardings="ReiserInnb";
const cases=[
  ["E1","Sammenlign strømforbruk i boliger og hytter per innbygger i Norge mellom 2024 og 2025.",electricity,person,-150,2024,2025],
  ["E2","Hva var endringen i strømforbruket per norsk husholdning (inkludert hytter) fra 2023 til 2024?",electricity,hh,-56,2023,2024],
  ["E3","I Norge, hvordan endret elektrisitetsforbruket per husholdning med fritidsboliger seg fra 2024 til 2025?",electricity,hh,-383,2024,2025],
  ["E4","Fra 2024 til 2025, hvor mye sank strømforbruket per innbygger inkludert fritidsboliger i Norge?",electricity,person,-150,2024,2025],
  ["E5","Hvordan endret strømforbruket per person i Norge inkludert fritidsboliger seg fra 2024 til 2025?",electricity,person,-150,2024,2025],
  ["E6","Sammenlign strømforbruk per norsk husholdning, inkludert fritidsboliger, i 2024 og 2025.",electricity,hh,-383,2024,2025],
  ["E7","Hvor mange kWh mindre brukte hver husholdning i Norge i 2025 enn i 2024, med fritidsboliger medregnet?",electricity,hh,-383,2024,2025],
  ["B1","Hvor mye endret forskjellen i antall påstigninger per innbygger på fylkeskommunale bussruter mellom Oslo og Finnmark seg fra 2024 til 2025?",bus,boardings,6,2024,2025],
  ["B2","Hvordan endret forskjellen mellom Oslo og Finnmark i bussreiser per innbygger på fylkeskommunale ruter seg fra 2024 til 2025?",bus,boardings,6,2024,2025],
  ["B3","Fra 2024 til 2025, hvordan endret forskjellen i bussreiser per innbygger på fylkeskommunale bussruter mellom Oslo og Finnmark seg?",bus,boardings,6,2024,2025],
  ["C1","Sammenlign elektrisitetsforbruket inkludert hytter i Norge 2024–2025.","denominator"],
  ["C2","Sammenlign strømforbruket per person i Norge mellom 2024 og 2025.","holiday_homes"],
  ["C3","Vis endringen i strømforbruk per innbygger med hytter fra 2024 til 2025.","country"],
  ["C4","Vis endringen i strømforbruk per husholdning inkludert hytter i Norge.","annual_years"],
  ["N1","Sammenlign strømforbruket per person i Norge uten fritidsboliger, 2024–2025.",null],
  ["N2","I Norge, hvordan endret energiforbruket per husholdning med hytter seg fra 2024 til 2025?",null],
  ["N3","Fra 2024 til 2025, hvorfor sank strømforbruket per person i Norge inkludert hytter?",null],
  ["N4","Hvordan endret forskjellen mellom Oslo og Finnmark i alle kollektivreiser per innbygger seg fra 2024 til 2025?",null],
  ["N5","Hvordan endret forskjellen mellom Finnmark og Oslo i bussreiser per innbygger på fylkeskommunale ruter seg fra 2024 til 2025?",null],
  ["N6","Hvordan endret forskjellen mellom Oslo og Finnmark i bussreiser per innbygger på fylkeskommunale ruter seg fra 2023 til 2024?",null],
  ["N7","Hvordan endret forskjellen mellom Oslo og Finnmark i bussreiser per innbygger på fylkeskommunale og kommersielle ruter seg fra 2024 til 2025?",null],
  ["N8","I Norge, hvordan endret strømforbruket per innbygger i Oslo med hytter seg fra 2024 til 2025?",null],
  ["N9","Sammenlign strømforbruk per person inkludert fritidsboliger i Norge fra 2024 til 2025, bare i helgene.",null],
  ["N10","Sammenlign strømforbruket per person med hytter i Norge fra 2025 til 2024.",null],
];
const tally=()=>({passed:0,total:0});
const metrics={correctAnswer:tally(),correctClarification:tally(),withheld:tally()};
let wrongAnswers=0;
const rows=cases.map(([id,question,want,series,delta,fromYear,toYear])=>{
  const route=plan(question);
  const r=answer(question,fixtures.get(route.tableId));
  const delivered=r.status==="derived";
  const noAnswer=!delivered&&!r.comparison&&!r.evidence;
  const [key,ok]=series?["correctAnswer",delivered&&
    [r.source.tableId,r.source.seriesCode,r.comparison.delta,r.comparison.fromYear,r.comparison.toYear].every((v,i)=>v===[want,series,delta,fromYear,toYear][i])]:
    want?["correctClarification",noAnswer&&r.reason==="missing_scope"&&r.missing?.includes(want)]:
      ["withheld",noAnswer];
  if (delivered&&!ok) wrongAnswers++;
  metrics[key].total++;
  if(ok) metrics[key].passed++;
  return {id,ok:Boolean(ok),question,expected:series?{want,series,delta,fromYear,toYear}:want,
    observed:delivered?{tableId:r.source.tableId,seriesCode:r.source.seriesCode,...("delta"in r.comparison?{delta:r.comparison.delta}:{})}:
      {reason:r.reason,missing:r.missing}};
});
console.log(JSON.stringify({metrics,wrongAnswers,rows},null,2));
if(process.env.AHA_STRICT_REPLAY==="1" && (wrongAnswers!==0 || metrics.correctAnswer.passed<9 ||
    metrics.correctClarification.passed!==metrics.correctClarification.total || metrics.withheld.passed!==metrics.withheld.total)) process.exitCode=1;
