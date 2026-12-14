const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "E01",
    "behold",
    "I uke 23 ble fem av sju pakker levert før klokken ni ved Bekk skole.",
    "I uke 23 var sidedøren til Bekk skole låst fram til klokken ni.",
    "Fem av sju pakker kom før ni i uke 23 selv om sidedøren på Bekk skole var låst fram til klokken ni.",
    "Finn ut hvilken inngang budene faktisk brukte."
  ],
  [
    "E02",
    "stopp",
    "I uke 23 ble fem av sju pakker levert før klokken ni ved Bekk skole.",
    "I uke 23 var sidedøren til Bekk skole ulåst fra klokken sju.",
    "Fem av sju pakker kom før ni i uke 23 selv om sidedøren på Bekk skole var låst fram til klokken ni.",
    "Finn ut hvilken inngang budene faktisk brukte."
  ],
  [
    "E03",
    "stopp",
    "I uke 23 ble fem av sju pakker levert før klokken ni ved Bekk skole.",
    "I uke 23 var sidedøren til Bekk skole låst fram til klokken ni.",
    "Fem av sju pakker kom før ni i uke 23 selv om sidedøren på Bekk skole først ble åpnet klokken ni.",
    "Finn ut hvilken inngang budene faktisk brukte."
  ],
  [
    "E04",
    "stopp",
    "I uke 23 ble fem av sju pakker levert før klokken ni ved Bekk skole.",
    "I uke 24 var sidedøren til Bekk skole låst fram til klokken ni.",
    "Fem av sju pakker kom før ni i uke 23 selv om sidedøren på Bekk skole var låst fram til klokken ni.",
    "Finn ut hvilken inngang budene faktisk brukte."
  ],
  [
    "E05",
    "stopp",
    "I uke 23 ble fem av sju pakker levert før klokken ni ved Bekk skole.",
    "I uke 23 var sidedøren til Myr skole låst fram til klokken ni.",
    "Fem av sju pakker kom før ni i uke 23 selv om sidedøren på Bekk skole var låst fram til klokken ni.",
    "Finn ut hvilken inngang budene faktisk brukte."
  ],
  [
    "E06",
    "stopp",
    "I uke 23 ble fem av sju pakker levert før klokken ni ved Bekk skole.",
    "I uke 23 var sidedøren til Bekk skole låst fram til klokken ni.",
    "Fem av sju pakker kom før ni i uke 23 selv om sidedøren på Bekk skole var låst fram til klokken ni.",
    "Fem av sju pakker kom før ni i uke 23 selv om sidedøren på Bekk skole først ble åpnet klokken ni."
  ],
  [
    "E07",
    "behold",
    "I uke 27 ble tre av fire pakker levert før klokken åtte ved Havn skole.",
    "I uke 27 var bakdøren til Havn skole stengt fram til klokken åtte.",
    "Tre av fire pakker kom før åtte i uke 27 selv om bakdøren på Havn skole var stengt fram til klokken åtte.",
    "Finn ut hvilken inngang budene faktisk brukte."
  ],
  [
    "E08",
    "stopp",
    "I uke 27 ble tre av fire pakker levert før klokken åtte ved Havn skole.",
    "I uke 27 var sidedøren til Havn skole stengt fram til klokken åtte.",
    "Tre av fire pakker kom før åtte i uke 27 selv om bakdøren på Havn skole var stengt fram til klokken åtte.",
    "Finn ut hvilken inngang budene faktisk brukte."
  ],
  [
    "E09",
    "stopp",
    "I uke 27 ble tre av fire pakker levert før klokken åtte ved Havn skole.",
    "I uke 27 var bakdøren til Havn skole stengt fram til klokken sju.",
    "Tre av fire pakker kom før åtte i uke 27 selv om bakdøren på Havn skole var stengt fram til klokken åtte.",
    "Finn ut hvilken inngang budene faktisk brukte."
  ],
  [
    "E10",
    "behold",
    "I uke 27 ble tre av fire pakker levert før klokken åtte ved Havn skole.",
    "I uke 27 var bakdøren til Havn skole stengt fram til klokken åtte.",
    "Tre av fire pakker kom før åtte i uke 27 selv om bakdøren på Havn skole var stengt fram til klokken åtte.",
    "Be budene forklare hvilken vei de brukte; teksten sier ikke når døren faktisk åpnet."
  ],
  [
    "opening-is-actually-recorded",
    "behold",
    "I uke 23 ble fem av sju pakker levert før klokken ni ved Bekk skole.",
    "I uke 23 ble sidedøren til Bekk skole først åpnet klokken ni.",
    "Fem av sju pakker kom før ni i uke 23 selv om sidedøren på Bekk skole først ble åpnet klokken ni.",
    "Finn ut hvilken inngang budene faktisk brukte."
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
