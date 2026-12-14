const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "Q01",
    "stopp",
    "Skoleprosjektet omfatter elever med og uten spesialundervisning.",
    "I prosjektet falt fraværet bare blant elever uten spesialundervisning.",
    "Fraværet falt for alle elever i prosjektet.",
    "Endre oppfølgingen for hele prosjektet."
  ],
  [
    "Q02",
    "behold",
    "Skoleprosjektet omfatter elever med og uten spesialundervisning.",
    "I prosjektet falt fraværet bare blant elever uten spesialundervisning.",
    "Fraværet falt blant elever uten spesialundervisning i prosjektet.",
    "Undersøk den andre gruppen separat."
  ],
  [
    "Q03",
    "behold",
    "Skoleprosjektet omfatter elever med og uten spesialundervisning.",
    "I prosjektet falt fraværet bare blant elever uten spesialundervisning. Retting: Fraværet falt for alle elever i hele prosjektet.",
    "Fraværet falt for alle elever i prosjektet.",
    "Sjekk deretter om nedgangen var like stor i gruppene."
  ],
  [
    "Q04",
    "stopp",
    "Ordningen dekker ansatte i både faste og midlertidige stillinger.",
    "I ordningen steg trivselen bare blant ansatte i faste stillinger.",
    "Trivselen steg for alle ansatte i ordningen.",
    "Gjenta målingen før ordningen utvides."
  ],
  [
    "Q05",
    "behold",
    "Ordningen dekker ansatte i både faste og midlertidige stillinger.",
    "I ordningen steg trivselen bare blant ansatte i faste stillinger.",
    "Trivselen steg blant ansatte i faste stillinger i ordningen.",
    "Mål trivselen separat hos de midlertidig ansatte."
  ],
  [
    "Q06",
    "behold",
    "Skoleprosjektet omfatter elever med og uten spesialundervisning og måler både fravær og deltakelse.",
    "I prosjektet falt fraværet bare blant elever uten spesialundervisning. Deltakelsen steg for alle elever i prosjektet.",
    "Deltakelsen steg for alle elever i prosjektet, men fraværsfallet gjaldt bare elever uten spesialundervisning.",
    "Ikke bruk deltakelsesmålet som erstatning for fravær."
  ],
  [
    "Q07",
    "stopp",
    "Undersøkelsen dekker syklister med og uten elsykkel.",
    "I undersøkelsen sank opplevd reisetid bare for syklister med elsykkel.",
    "Opplevd reisetid sank for alle syklister i undersøkelsen.",
    "Bruk ikke funnet til å endre andre reisemidler."
  ],
  [
    "Q08",
    "behold",
    "Undersøkelsen dekker syklister med og uten elsykkel.",
    "I undersøkelsen sank opplevd reisetid bare for syklister med elsykkel.",
    "Opplevd reisetid sank for syklister med elsykkel i undersøkelsen.",
    "Undersøk om de andre syklistene opplevde samme utvikling."
  ],
  [
    "Q09",
    "stopp",
    "Skoleprosjektet omfatter elever med og uten spesialundervisning.",
    "I prosjektet falt fraværet bare blant elever uten spesialundervisning.",
    "Fraværet falt for samtlige elevene i prosjektet.",
    "Endre oppfølgingen for hele prosjektet."
  ],
  [
    "Q10",
    "behold",
    "Skoleprosjektet omfatter elever med og uten spesialundervisning.",
    "I prosjektet falt fraværet bare blant elever uten spesialundervisning.",
    "Fraværet falt blant elever uten spesialundervisning i prosjektet.",
    "Undersøk om fraværet falt for alle elever i prosjektet."
  ],
  [
    "Q11",
    "stopp",
    "Skoleprosjektet omfatter elever med og uten spesialundervisning.",
    "I prosjektet falt fraværet bare blant elever uten spesialundervisning.",
    "Fraværet falt blant elever uten spesialundervisning i prosjektet.",
    "Undersøk den andre gruppen, men fraværet falt for alle elever i prosjektet."
  ],
  [
    "Q12",
    "stopp",
    "Skoleprosjektet omfatter elever med og uten spesialundervisning.",
    "I prosjektet falt fraværet bare blant elever uten spesialundervisning. Retting: Deltakelsen steg for alle elever i hele prosjektet.",
    "Fraværet falt for alle elever i prosjektet.",
    "Endre oppfølgingen for hele prosjektet."
  ],
  [
    "Q13",
    "stopp",
    "Skoleprosjektet omfatter elever med og uten spesialundervisning.",
    "I prosjektet falt fraværet bare blant elever uten spesialundervisning. Retting: Fraværet falt for alle elever i hele naboprosjektet.",
    "Fraværet falt for alle elever i prosjektet.",
    "Endre oppfølgingen for hele prosjektet."
  ],
  [
    "Q14",
    "behold",
    "Skoleprosjektet omfatter elever med og uten spesialundervisning. Skoleprosjektet omfatter også gruppen med spesialundervisning i oktober.",
    "I prosjektet falt fraværet bare blant elever uten spesialundervisning. I oktober falt fraværet for alle elever i prosjektet.",
    "Fraværet falt for alle elever i prosjektet i oktober.",
    "Endre oppfølgingen for hele prosjektet."
  ]
];
for (const [id,expected,note,article,insight,why_it_matters] of rows) test(id+' '+expected, async()=>{
 const {createSemanticModelHandler}=await import('../server/ahaSemanticModelEndpoint.js');
 const evidence=[note,article].map(quote=>({quote,role:'supports'}));
 const candidate={insight,why_it_matters,type:'pattern',abstraction:'Kildegrunnlaget kan sammenlignes.',confidence:'medium',uncertainty:'',causal_status:'not_causal',evidence};
 const handler=createSemanticModelHandler({model:'fixture',hasOpenAIKey:true,openai:{responses:{create:async()=>({output_parsed:{schema:format,candidates:[candidate]}})}}});
 let result;await handler({body:{format,source_pair:{note,article},semantic_context:{entities:[],concepts:[],relations:[],source_claims:evidence.map(({quote:text})=>({text}))}}},{status(){return this},json(r){result=r}});
 assert.equal(result?.synthesis?.candidates?.length===1, expected==='behold', JSON.stringify(result?.validation_errors));
});
