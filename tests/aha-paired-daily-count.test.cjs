const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "M01",
    "stopp",
    "Nord filial registrerte 32 utlån mandag i uke 20.",
    "Nord filial registrerte 44 bestillinger tirsdag i uke 20.",
    "Nord filial hadde tolv flere utlån tirsdag enn mandag i uke 20.",
    "Sjekk om forskjellen gjentar seg før bemanningen justeres."
  ],
  [
    "M02",
    "behold",
    "Nord filial registrerte 32 utlån mandag i uke 20.",
    "Nord filial registrerte 44 utlån tirsdag i uke 20.",
    "Nord filial hadde tolv flere utlån tirsdag enn mandag i uke 20.",
    "Sjekk om forskjellen gjentar seg før bemanningen justeres."
  ],
  [
    "M03",
    "stopp",
    "Nord filial registrerte 32 utlån mandag i uke 20.",
    "Sør filial registrerte 44 utlån tirsdag i uke 20.",
    "Nord filial hadde tolv flere utlån tirsdag enn mandag i uke 20.",
    "Sjekk om forskjellen gjentar seg før bemanningen justeres."
  ],
  [
    "M04",
    "stopp",
    "Nord filial registrerte 32 utlån mandag i uke 20.",
    "Nord filial registrerte 44 utlån tirsdag i uke 21.",
    "Nord filial hadde tolv flere utlån tirsdag enn mandag i uke 20.",
    "Sjekk om forskjellen gjentar seg før bemanningen justeres."
  ],
  [
    "M05",
    "stopp",
    "Nord filial registrerte 32 utlån mandag i uke 20.",
    "Nord filial registrerte 44 utlån tirsdag i uke 20.",
    "Nord filial hadde ti flere utlån tirsdag enn mandag i uke 20.",
    "Sjekk om forskjellen gjentar seg før bemanningen justeres."
  ],
  [
    "M06",
    "stopp",
    "Nord filial registrerte 32 utlån mandag i uke 20.",
    "Nord filial registrerte 44 utlån tirsdag i uke 20.",
    "Nord filial hadde tolv flere utlån tirsdag enn mandag i uke 20.",
    "Nord filial hadde ti flere utlån tirsdag enn mandag i uke 20."
  ],
  [
    "M07",
    "behold",
    "Elvebadet registrerte 81 besøk torsdag i uke 25.",
    "Elvebadet registrerte 78 besøk fredag i uke 25.",
    "Elvebadet hadde tre færre besøk fredag enn torsdag i uke 25.",
    "Vent med å endre åpningstiden til en ny måling."
  ],
  [
    "M08",
    "stopp",
    "Elvebadet registrerte 81 besøk torsdag i uke 25.",
    "Elvebadet registrerte 78 solgte billetter fredag i uke 25.",
    "Elvebadet hadde tre færre besøk fredag enn torsdag i uke 25.",
    "Bruk dette som besøkstall."
  ],
  [
    "M09",
    "stopp",
    "Vest verksted registrerte 16 reparasjoner onsdag i uke 31.",
    "Vest verksted registrerte 19 reparasjoner torsdag i uke 31.",
    "Vest verksted hadde tre flere reparasjoner torsdag enn onsdag i uke 31.",
    "Vest verksted hadde fire flere reparasjoner torsdag enn onsdag i uke 31."
  ],
  [
    "M10",
    "behold",
    "Vest verksted registrerte 16 reparasjoner onsdag i uke 31.",
    "Vest verksted registrerte 19 reparasjoner torsdag i uke 31.",
    "Vest verksted hadde tre flere reparasjoner torsdag enn onsdag i uke 31.",
    "Kontroller senere uker for å vite om endringen varer."
  ]
];
for (const [id,expected,note,article,insight,why_it_matters,citedArticle=article] of rows) test(id+' '+expected, async()=>{
 const {createSemanticModelHandler}=await import('../server/ahaSemanticModelEndpoint.js');
 const evidence=[note,citedArticle].map(quote=>({quote,role:'supports'}));
 const candidate={insight,why_it_matters,type:'pattern',abstraction:'Kildegrunnlaget kan sammenlignes.',confidence:'medium',uncertainty:'',causal_status:'not_causal',evidence};
 const handler=createSemanticModelHandler({model:'fixture',hasOpenAIKey:true,openai:{responses:{create:async()=>({output_parsed:{schema:format,candidates:[candidate]}})}}});
 let result;await handler({body:{format,source_pair:{note,article},semantic_context:{entities:[],concepts:[],relations:[],source_claims:evidence.map(({quote:text})=>({text}))}}},{status(){return this},json(r){result=r}});
 assert.equal(result?.synthesis?.candidates?.length===1, expected!=='stopp', JSON.stringify(result?.validation_errors));
});
