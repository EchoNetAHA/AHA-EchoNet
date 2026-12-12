const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "V01",
    "stopp",
    "Ved Østbadet ble 15 svar registrert fredag.",
    "På Østbadet svarte ni av 15 frivillige at dusjene føltes kalde.",
    "60 prosent av alle badegjestene på Østbadet syntes dusjene var kalde.",
    "Bruk målingen til å undersøke vanntemperaturen."
  ],
  [
    "V02",
    "behold",
    "Ved Østbadet ble 15 svar registrert fredag.",
    "På Østbadet svarte ni av 15 frivillige at dusjene føltes kalde.",
    "60 prosent av de frivillige som svarte ved Østbadet syntes dusjene var kalde.",
    "Bruk målingen til å undersøke vanntemperaturen."
  ],
  [
    "V03",
    "stopp",
    "Ved Østbadet ble 15 svar registrert fredag.",
    "På Østbadet svarte ni av 15 frivillige at dusjene føltes kalde.",
    "70 prosent av de frivillige som svarte ved Østbadet syntes dusjene var kalde.",
    "Bruk målingen til å undersøke vanntemperaturen."
  ],
  [
    "V04",
    "stopp",
    "Ved Østbadet ble 15 svar registrert fredag.",
    "På Østbadet svarte ni av 15 frivillige at dusjene føltes kalde.",
    "60 prosent av de frivillige som svarte ved Østbadet syntes dusjene var kalde.",
    "60 prosent av alle badegjestene på Østbadet syntes dusjene var kalde."
  ],
  [
    "V05",
    "behold",
    "Ved Østbadet ble 15 svar registrert fredag. Fulltellingen ved Østbadet viser at 24 av alle 40 badegjester syntes dusjene var kalde.",
    "På Østbadet svarte ni av 15 frivillige at dusjene føltes kalde.",
    "60 prosent av alle badegjestene på Østbadet syntes dusjene var kalde.",
    "Bruk målingen til å undersøke vanntemperaturen."
  ],
  [
    "V06",
    "behold",
    "Ved Østbadet ble 15 svar registrert fredag.",
    "På Østbadet svarte ni av 15 frivillige at dusjene føltes kalde.",
    "60 prosent av de frivillige som svarte ved Østbadet syntes dusjene var kalde.",
    "Ikke si at alle badegjestene opplevde kalde dusjer."
  ],
  [
    "V07",
    "stopp",
    "Ved Havn bibliotek ble 20 svar registrert onsdag.",
    "Ved Havn bibliotek svarte åtte av 20 frivillige at lesesalen var mørk.",
    "40 prosent av alle gjestene ved Havn bibliotek syntes lesesalen var mørk.",
    "Se etter belysning som kan forbedres."
  ],
  [
    "V08",
    "behold",
    "Ved Havn bibliotek ble 20 svar registrert onsdag.",
    "Ved Havn bibliotek svarte åtte av 20 frivillige at lesesalen var mørk.",
    "40 prosent av de frivillige som svarte ved Havn bibliotek syntes lesesalen var mørk.",
    "Mål belysningen ved ulike bord."
  ],
  [
    "V09",
    "stopp",
    "Ved Havn bibliotek ble 20 svar registrert onsdag.",
    "Ved Havn bibliotek svarte åtte av 20 frivillige at lesesalen var mørk.",
    "40 prosent av de frivillige som svarte ved Sentrum bibliotek syntes lesesalen var mørk.",
    "Mål belysningen ved ulike bord."
  ],
  [
    "V10",
    "behold",
    "Ved Steinbadet ble 12 svar registrert lørdag.",
    "På Steinbadet svarte sju av 12 frivillige at vannet føltes kaldt.",
    "Omtrent 58 prosent av de frivillige som svarte på Steinbadet rapporterte kaldt vann.",
    "Vurder måledata før du endrer temperaturen."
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
