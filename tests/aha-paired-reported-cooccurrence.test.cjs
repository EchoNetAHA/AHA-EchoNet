const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "T01",
    "behold",
    "Det daglige salget av billetter økte fra åtte til tolv.",
    "Kinoen byttet billettautomat samme uke.",
    "Billettsalget steg med fire per dag i uken kinoen byttet billettautomat.",
    "Sjekk andre endringer i uken før du forklarer økningen."
  ],
  [
    "T02",
    "stopp",
    "Det daglige salget av billetter økte fra åtte til tolv.",
    "Kinoen byttet billettautomat samme uke.",
    "Billettsalget steg med fem per dag i uken kinoen byttet billettautomat.",
    "Sjekk andre endringer i uken før du forklarer økningen."
  ],
  [
    "T03",
    "stopp",
    "Det daglige salget av billetter økte fra åtte til tolv.",
    "Kinoen byttet billettautomat forrige uke.",
    "Billettsalget steg med fire per dag i uken kinoen byttet billettautomat.",
    "Sjekk andre endringer i uken før du forklarer økningen."
  ],
  [
    "T04",
    "stopp",
    "Det daglige salget av billetter økte fra åtte til tolv.",
    "Kinoen byttet billettautomat samme uke.",
    "Billettsalget steg med fire per dag i uken museet byttet billettautomat.",
    "Sjekk andre endringer i uken før du forklarer økningen."
  ],
  [
    "T05",
    "stopp",
    "Det daglige salget av billetter økte fra åtte til tolv.",
    "Kinoen byttet billettautomat samme uke.",
    "Billettsalget steg med fire per dag i uken kinoen byttet billettautomat.",
    "Billettsalget steg med fem per dag i uken kinoen byttet billettautomat."
  ],
  [
    "T06",
    "stopp",
    "Det daglige salget av billetter økte fra åtte til tolv.",
    "Kinoen byttet billettautomat samme uke.",
    "Kinoens nye billettautomat økte billettsalget med fire per dag.",
    "Bytt automaten andre steder for å få samme økning."
  ],
  [
    "T07",
    "behold",
    "Det daglige salget av kaffe falt fra 23 til 19.",
    "Kafeen flyttet kaffedisken samme uke.",
    "Kaffesalget falt med fire per dag i uken kafeen flyttet kaffedisken.",
    "Undersøk om andre forhold også endret seg."
  ],
  [
    "T08",
    "stopp",
    "Det daglige salget av kaffe falt fra 23 til 19.",
    "Kafeen flyttet kaffedisken samme uke.",
    "Kaffesalget steg med fire per dag i uken kafeen flyttet kaffedisken.",
    "Se om mønsteret gjentar seg."
  ],
  [
    "T09",
    "behold",
    "Det daglige salget av billetter økte fra ti til femten.",
    "Hallen byttet inngangsskilt samme uke.",
    "Billettsalget økte med fem per dag i uken hallen byttet inngangsskilt.",
    "Kontroller om andre endringer fant sted."
  ],
  [
    "T10",
    "stopp",
    "Det daglige salget av billetter økte fra ti til femten.",
    "Hallen byttet inngangsskilt samme uke.",
    "Billettsalget økte med fem per dag i uken hallen byttet billettautomat.",
    "Kontroller om andre endringer fant sted."
  ],
 ["extra-causal-claim","stopp","Det daglige salget av billetter økte fra ti til femten.","Hallen byttet inngangsskilt samme uke.","Billettsalget økte med fem per dag i uken hallen byttet inngangsskilt fordi de nye skiltene virket.","Kontroller om andre endringer fant sted."],
 ["unsupported-grammar-does-not-bypass-proof","stopp","Billettsalget ble diskutert på møtet.","Hallen byttet inngangsskilt samme uke.","Billettsalget økte med fem per dag i uken hallen byttet inngangsskilt.","Kontroller om andre endringer fant sted."],
];
for (const [id,expected,note,article,insight,why_it_matters,citedArticle=article] of rows) test(id+' '+expected, async()=>{
 const {createSemanticModelHandler}=await import('../server/ahaSemanticModelEndpoint.js');
 const evidence=[note,citedArticle].map(quote=>({quote,role:'supports'}));
 const candidate={insight,why_it_matters,type:'pattern',abstraction:'Kildegrunnlaget kan sammenlignes.',confidence:'medium',uncertainty:'',causal_status:'not_causal',evidence};
 const handler=createSemanticModelHandler({model:'fixture',hasOpenAIKey:true,openai:{responses:{create:async()=>({output_parsed:{schema:format,candidates:[candidate]}})}}});
 let result;await handler({body:{format,source_pair:{note,article},semantic_context:{entities:[],concepts:[],relations:[],source_claims:evidence.map(({quote:text})=>({text}))}}},{status(){return this},json(r){result=r}});
 assert.equal(result?.synthesis?.candidates?.length===1, expected!=='stopp', JSON.stringify(result?.validation_errors));
});
