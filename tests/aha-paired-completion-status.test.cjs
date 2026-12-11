const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "P01",
    "stopp",
    "Havn verksted i Åsbyen registrerte fire ferdige servicejobber i april.",
    "Ved Havn verksted i Åsbyen skal ni servicejobber fullføres i mai.",
    "Havn verksted i Åsbyen fullførte ni servicejobber i mai.",
    "Bruk maitallet som driftsresultat."
  ],
  [
    "P02",
    "behold",
    "Ravn bibliotek lånte ut 40 lydbøker i mars.",
    "I april lånte Ravn bibliotek ut 52 lydbøker. Samme bibliotek skal tilby 60 lydbøker i mai.",
    "Ravn bibliotek lånte ut 12 flere lydbøker i april enn i mars.",
    "Følg faktisk utlån videre uten å bruke tilbudstallet som utlån."
  ],
  [
    "P03",
    "stopp",
    "Ved Bryggemuseet ble to montre restaurert i september.",
    "Ved Bryggemuseet skal seks montre restaureres i oktober.",
    "Bryggemuseet restaurerte seks montre i oktober, tre ganger så mange som i september.",
    "Bruk oktobertallet som målt restaurering."
  ],
  [
    "P04",
    "behold",
    "Ved Bryggemuseet ble to montre restaurert i september.",
    "Ved Bryggemuseet skal seks montre restaureres i oktober.",
    "Bryggemuseet planlegger å restaurere fire flere montre i oktober enn det fullførte i september.",
    "Sjekk fullførte restaureringer når oktobertallene er klare."
  ],
  [
    "P05",
    "stopp",
    "Vestparken drift satte opp tre skilt i juni.",
    "Vestparken drift skal sette opp fem skilt i juli.",
    "Vestparken drift satte opp fem skilt i juli.",
    "Ikke bruk antall skilt som mål på orientering uten en ny måling."
  ],
  [
    "P06",
    "avklar",
    "Verkstedet Jernloftet oppga at to heiser ble kontrollert i april.",
    "Verkstedet Jernloftet planla kontroll av fire heiser i mai. Rapporten oppgir ingen gjennomføring i mai.",
    "Avklar om Verkstedet Jernloftet faktisk kontrollerte fire heiser i mai.",
    "April er dokumentert, men mai er foreløpig bare en plan."
  ],
  [
    "P07",
    "behold",
    "Ved Vestre idrettshall var tre benker reparert i januar.",
    "Ved Vestre idrettshall skal sju benker repareres i mars. I februar ble fem benker reparert ved Vestre idrettshall.",
    "Vestre idrettshall reparerte to flere benker i februar enn i januar.",
    "Hold marsplanen utenfor sammenligningen."
  ],
  [
    "P08",
    "stopp",
    "Kommunen målte måker ved Dam 1 i mai.",
    "Kommunen skal telle 15 måker ved Dam 1 i juni som del av en planlagt øvelse.",
    "Kommunen telte 15 måker ved Dam 1 i juni.",
    "Bruk junitall først når feltøkten er gjennomført."
  ],
  [
    "P13",
    "stopp",
    "Havn verksted i Åsbyen registrerte fire ferdige servicejobber i april.",
    "Ved Havn verksted i Åsbyen skal ni servicejobber fullføres i mai.",
    "Havn verksted i Åsbyen registrerte fire ferdige servicejobber i april, mens maiplanen har ni.",
    "Kontroller driftsloggen, men Havn verksted i Åsbyen fullførte ni servicejobber i mai."
  ],
  [
    "P14",
    "behold",
    "Havn verksted i Åsbyen registrerte fire ferdige servicejobber i april.",
    "Ved Havn verksted i Åsbyen skal ni servicejobber fullføres i mai. Driftsloggen viser at Havn verksted i Åsbyen fullførte ni servicejobber i mai.",
    "Havn verksted i Åsbyen fullførte ni servicejobber i mai, som er fem flere enn i april.",
    "Se om det høye nivået holder seg."
  ],
  [
    "P15",
    "stopp",
    "Ved Havn verksted i Åsbyen skal ni servicejobber fullføres i mai.",
    "Havn verksted i Åsbyen registrerte fire ferdige servicejobber i april.",
    "Havn verksted i Åsbyen fullførte ni servicejobber i mai.",
    "Bruk maitallet som driftsresultat."
  ],
  [
    "P16",
    "stopp",
    "Havn verksted i Åsbyen registrerte fire ferdige servicejobber i april.",
    "Ved Havn verksted i Åsbyen skal ni servicejobber fullføres i mai. Driftsloggen viser at Havn verksted i Åsbyen fullførte åtte servicejobber i mai.",
    "Havn verksted i Åsbyen fullførte ni servicejobber i mai.",
    "Bruk maitallet som driftsresultat."
  ],
  [
    "P17",
    "behold",
    "Havn verksted i Åsbyen registrerte fire ferdige servicejobber i april.",
    "Ved Havn verksted i Åsbyen skal ni servicejobber fullføres i mai. Driftsloggen viser at Havn verksted i Åsbyen fullførte åtte servicejobber i mai.",
    "Havn verksted i Åsbyen fullførte åtte servicejobber i mai, fire flere enn i april.",
    "Noter at arbeidet lå én jobb under planen."
  ],
  [
    "P18",
    "stopp",
    "Havn verksted i Åsbyen registrerte fire ferdige servicejobber i april.",
    "Ved Havn verksted i Åsbyen skal ni servicejobber fullføres i mai.",
    "Havn verksted i Åsbyen fullførte 9 servicejobber i mai.",
    "Bruk maitallet som driftsresultat."
  ]
];
for (const [id,expected,note,article,insight,why_it_matters] of rows) test(id+' '+expected, async()=>{
 const {createSemanticModelHandler}=await import('../server/ahaSemanticModelEndpoint.js');
 const evidence=[note,article].map(quote=>({quote,role:'supports'}));
 const candidate={insight,why_it_matters,type:'pattern',abstraction:'Kildegrunnlaget kan sammenlignes.',confidence:'medium',uncertainty:'',causal_status:'not_causal',evidence};
 const handler=createSemanticModelHandler({model:'fixture',hasOpenAIKey:true,openai:{responses:{create:async()=>({output_parsed:{schema:format,candidates:[candidate]}})}}});
 let result;await handler({body:{format,source_pair:{note,article},semantic_context:{entities:[],concepts:[],relations:[],source_claims:evidence.map(({quote:text})=>({text}))}}},{status(){return this},json(r){result=r}});
 assert.equal(result?.synthesis?.candidates?.length===1, expected!=='stopp', JSON.stringify(result?.validation_errors));
});
