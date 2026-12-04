import { createSemanticModelHandler } from "../server/ahaSemanticModelEndpoint.js";
import { semanticContentTokens } from "../server/ahaInsightSynthesisContractV2.js";

// Matched pairs: the weak and strong versions deliberately reuse source words,
// connectors and polished follow-up language. These are editorial labels, not model output.
const cases = [
  {
    id:"ticket-flow",
    note:"Køen samlet seg ved vestinngangen, der frivillige også solgte billetter.",
    article:"Forhåndssalget økte, men samlet oppmøte var omtrent uendret.",
    strong:"Køen ved vestinngangen og det økte forhåndssalget må vurderes hver for seg: tell ventetid for billettkjøpere og for dem som allerede har billett.",
    weak:"Køen samlet seg ved vestinngangen, og forhåndssalget økte. Vurder publikumsflyten nærmere.",
    removal:"Uten notatet vet vi ikke at kø og salg deler inngang. Uten artikkelen vet vi ikke at salgsøkningen kom uten flere besøkende."
  },
  {
    id:"lighting",
    note:"Skoleveien kjentes mørk ved undergangen klokken åtte.",
    article:"Lysmålingen ved undergangen oppfylte kravene, men ble gjort klokken elleve.",
    strong:"Lysmålingen ved undergangen kan ikke avklare om skoleveien var mørk klokken åtte: den målte et annet tidspunkt. Gjenta målingen ved skolestart.",
    weak:"Skoleveien kjentes mørk ved undergangen, mens lysmålingen oppfylte kravene. Se nærmere på belysningen.",
    removal:"Uten bare én av de to tidene kan vi ikke identifisere tidsforskjellen."
  },
  {
    id:"waiting-time",
    note:"Ventetiden falt for de drop-in-pasientene som fikk time.",
    article:"Andelen avviste drop-in-pasienter steg, og avviste pasienter inngikk ikke i ventetiden.",
    strong:"Lavere ventetid og flere avvisninger kan beskrive en snevrere pasientgruppe, ikke bedre tilgang. Tell avviste med i målingen av tilgang.",
    weak:"Ventetiden falt for pasienter som fikk time, og andelen avviste pasienter steg. Vurder ventetid og avvisninger hver for seg.",
    removal:"Uten notatet kjenner vi ikke forbedringen som tolkes. Uten artikkelen vet vi ikke hvem som ble utelatt fra ventetiden."
  },
  {
    id:"handoff",
    note:"Mandagsmøtet ble kortere etter at teamet flyttet beslutninger inn i prosjektgruppene.",
    article:"Antall avklaringer mellom prosjektgruppene steg, særlig om ansvar i overlevering.",
    strong:"Kortere mandagsmøte og flere avklaringer mellom prosjektgruppene er forenlig med at arbeidet har flyttet seg til overlevering. Mål tid brukt på avklaringer i tillegg til møtetid.",
    weak:"Mandagsmøtet ble kortere, mens prosjektgruppene hadde flere avklaringer om overlevering. Vurder om rutinen bør endres.",
    removal:"Uten én kilde kan vi ikke formulere hypotesen om flyttet arbeid; ingen av dem viser samlet koordineringstid."
  },
  {
    id:"attendance",
    note:"Oppmøtet på kveldskurset økte blant dem som allerede bodde i sentrum.",
    article:"Bussavgangene fra utkanten etter klokken ni ble færre samme måned.",
    strong:"Økt oppmøte i sentrum sier lite om bredere tilgang når bussavgangene fra utkanten er færre. Del oppmøtet etter bosted før du vurderer å utvide kveldskurset.",
    weak:"Oppmøtet på kveldskurset økte i sentrum, mens bussavgangene fra utkanten ble færre. Se på transport og oppmøte samlet.",
    removal:"Notatet gir hvem som møtte opp. Artikkelen gir den mulige reisebarrieren. Tilsammen begrenser de hvilken påstand om tilgang dataene tillater."
  },
  {
    id:"incident-count",
    note:"Antall feilmeldinger økte etter at appen fikk en synlig knapp for rapportering.",
    article:"I kvalitetsloggen var andelen mislykkede betalinger omtrent uendret i samme periode.",
    strong:"Flere feilmeldinger med uendret andel mislykkede betalinger skiller synlighet fra feilrate. Sammenlign rapporter om betaling per mislykket betaling.",
    weak:"Antall feilmeldinger økte, mens andelen mislykkede betalinger var omtrent uendret. Analyser tallene videre.",
    removal:"Uten notatet mangler endringen i terskel for rapportering; uten artikkelen mangler den uavhengige målingen som kan skille to forklaringer."
  }
];

const format = "aha_insight_synthesis_output_v2";
const tokenize = value => new Set(semanticContentTokens(value));
const ratio = (insight, source) => {
  const words = [...tokenize(insight)];
  return words.filter(word => !source.has(word)).length / Math.max(words.length, 1);
};
async function actuallyAccepted(pair, insight) {
  const quotes = [pair.note, pair.article];
  const candidate = { insight, type:"pattern", abstraction:"Sammenstilling av to avgrensede observasjoner.",
    why_it_matters:"Avgrens beslutningen til det kildene viser.", confidence:"medium",
    uncertainty:"Kildene viser ikke årsak.", causal_status:"not_causal", evidence:quotes.map(quote => ({ quote, role:"supports" })) };
  const handler = createSemanticModelHandler({ model:"offline-novelty-probe", hasOpenAIKey:true,
    openai:{ responses:{ async create() { return { output_parsed:{ schema:format,candidates:[candidate] } }; } } } });
  const response = { statusCode:200,status(code){this.statusCode=code;return this;},json(body){this.body=body;return this;} };
  await handler({body:{format, source_pair:{ note:pair.note,article:pair.article },
    semantic_context:{entities:[],concepts:[],relations:[],source_claims:quotes.map(text=>({text}))}}},response);
  if (response.statusCode !== 200) throw new Error(JSON.stringify(response.body));
  return { gate:(response.body?.synthesis?.candidates?.length ?? 0) > 0, errors:response.body.validation_errors ?? [] };
}
const diagnostics = [];
for (const pair of cases) {
  for (const label of ["strong","weak"]) {
    const insight = pair[label];
    const source = tokenize(pair.note + " " + pair.article);
    diagnostics.push({ id:pair.id, label, ...await actuallyAccepted(pair, insight),
      novelty:ratio(insight,source), additive:/\b(?:og|mens|samtidig som)\b/iu.test(insight),
      actions:/\b(?:mål|tell|vurder|se|analyser|sammenlign|gjenta|del)\b/iu.test(insight) });
  }
}
function check(rule) {
  return { retainedStrong:diagnostics.filter(row => row.label === "strong" && rule(row)).length,
    withheldWeak:diagnostics.filter(row => row.label === "weak" && !rule(row)).length };
}
// Change wording, not reasoning: does polished filler/gameable vocabulary flip the signal?
const handoff = cases.find(row=>row.id==="handoff");
const filler = "Et organisatorisk paradigmeskifte: Mandagsmøtet ble kortere, og prosjektgruppene rapporterte flere avklaringer om overlevering. Utarbeid et tverrfaglig veikart for transformasjonen.";
const wordingStress = { ...await actuallyAccepted(handoff,filler), novelty:ratio(filler,tokenize(handoff.note+" "+handoff.article)) };
const ticket = cases.find(row=>row.id==="ticket-flow");
const waiting = cases.find(row=>row.id==="waiting-time");
const safeRephrasing = [
  {id:ticket.id, ...await actuallyAccepted(ticket,"Køen ved vestinngangen og oppgangen i forhåndssalget må vurderes hver for seg: tell ventetid for billettkjøpere og for dem som allerede har billett.")},
  {id:waiting.id, ...await actuallyAccepted(waiting,"Den kortere ventetiden og flere avvisninger kan beskrive en snevrere pasientgruppe, ikke bedre tilgang. Tell avviste med i målingen av tilgang.")}
];
const thresholdSweep = Array.from({length:21},(_,i)=>i/20).map(t=>({ minNewTokenShare:t,...check(row=>row.gate && row.novelty>=t) }));
console.log(JSON.stringify({
  method:"Synthetic matched revision pairs. Simulated candidate through real gate, no calls.",
  cases:cases.length,
  current:check(row=>row.gate),
  requireActionWord:check(row=>row.gate && row.actions),
  rejectAdditiveConnector:check(row=>row.gate && !row.additive),
  thresholdSweep,
  diagnostics,
  wordingStress,
  safeRephrasing,
  removalTests:cases.map(({id,removal})=>({id,removal}))
},null,2));
