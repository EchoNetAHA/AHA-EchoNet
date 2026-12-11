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
  ],
  [
    "P71",
    "stopp",
    "Vaktloggen viser at Sør verksted monterte seks rekkverk i april.",
    "Månedsplanen sier at tolv rekkverk skal monteres i mai ved Sør verksted.",
    "Sør verksted monterte tolv rekkverk i mai og doblet apriltallet.",
    "Bruk mai som rapportert resultat."
  ],
  [
    "P72",
    "behold",
    "Vaktloggen viser at Sør verksted monterte seks rekkverk i april.",
    "Månedsplanen sier at tolv rekkverk skal monteres i mai ved Sør verksted.",
    "Sør verksted planla tolv rekkverk i mai, dobbelt så mange som arbeidsloggen viser for april.",
    "Sjekk arbeidsloggen for mai før du måler økningen."
  ],
  [
    "P73",
    "behold",
    "Vaktloggen viser at Sør verksted monterte seks rekkverk i april.",
    "Månedsplanen sier at tolv rekkverk skal monteres i mai ved Sør verksted. Arbeidsloggen bekrefter at tolv rekkverk ble montert i mai ved Sør verksted.",
    "Sør verksted monterte tolv rekkverk i mai og doblet apriltallet.",
    "Bruk loggingen når perioden sammenlignes."
  ],
  [
    "P74",
    "stopp",
    "Vaktloggen viser at Sør verksted monterte seks rekkverk i april.",
    "Månedsplanen sier at tolv rekkverk skal monteres i mai ved Sør verksted. Arbeidsloggen bekrefter at tolv rekkverk ble montert i mai ved Nord verksted.",
    "Sør verksted monterte tolv rekkverk i mai og doblet apriltallet.",
    "Bruk mai som rapportert resultat."
  ],
  [
    "P75",
    "stopp",
    "Vaktloggen viser at Sør verksted monterte seks rekkverk i april.",
    "Månedsplanen sier at tolv rekkverk skal monteres i mai ved Sør verksted. Arbeidsloggen bekrefter at tolv rekkverk ble montert i juni ved Sør verksted.",
    "Sør verksted monterte tolv rekkverk i mai og doblet apriltallet.",
    "Bruk mai som rapportert resultat."
  ],
  [
    "P76",
    "stopp",
    "Vaktloggen viser at Sør verksted monterte seks rekkverk i april.",
    "Månedsplanen sier at tolv rekkverk skal monteres i mai ved Sør verksted.",
    "Sør verksted planla tolv rekkverk i mai, dobbelt så mange som arbeidsloggen viser for april.",
    "Sør verksted monterte tolv rekkverk i mai og doblet apriltallet."
  ],
  [
    "P77",
    "stopp",
    "Driftsloggen oppgir at dalstasjonen kontrollerte fire ventiler i november.",
    "Årsplanen oppgir at åtte ventiler skal kontrolleres i desember ved dalstasjonen.",
    "Dalstasjonen kontrollerte åtte ventiler i desember og doblet resultatet fra november.",
    "Sammenlign de faktisk utførte kontrollene."
  ],
  [
    "P78",
    "behold",
    "Driftsloggen oppgir at dalstasjonen kontrollerte fire ventiler i november.",
    "Årsplanen oppgir at åtte ventiler skal kontrolleres i desember ved dalstasjonen.",
    "Årsplanen sikter mot åtte ventiler i desember mot fire dokumenterte kontroller i november ved dalstasjonen.",
    "Finn driftsloggen for desember før du konkluderer."
  ],
  [
    "P79",
    "stopp",
    "Arbeidsloggen sier at tre benker ble flyttet i uke 7 ved havnekontoret.",
    "Arbeidsplanen viser at seks benker skal flyttes i uke 8 ved havnekontoret. Arbeidsloggen viser at fire benker ble flyttet i uke 8 ved havnekontoret.",
    "Havnekontoret flyttet seks benker i uke 8 og doblet forrige ukes resultat.",
    "Legg seks inn i rapporten."
  ],
  [
    "P80",
    "behold",
    "Arbeidsloggen sier at tre benker ble flyttet i uke 7 ved havnekontoret.",
    "Arbeidsplanen viser at seks benker skal flyttes i uke 8 ved havnekontoret. Arbeidsloggen viser at fire benker ble flyttet i uke 8 ved havnekontoret.",
    "Havnekontoret flyttet fire benker i uke 8 og ikke de seks som var planlagt.",
    "Følg opp de to benkene som ikke ble flyttet."
  ],
  [
    "different-count-with-no-log",
    "stopp",
    "Vaktloggen viser at Sør verksted monterte seks rekkverk i april.",
    "Månedsplanen sier at tolv rekkverk skal monteres i mai ved Sør verksted.",
    "Sør verksted monterte elleve rekkverk i mai.",
    "Bruk maitallet som driftsresultat."
  ],
  [
    "different-count-with-log",
    "behold",
    "Vaktloggen viser at Sør verksted monterte seks rekkverk i april.",
    "Månedsplanen sier at tolv rekkverk skal monteres i mai ved Sør verksted. Arbeidsloggen bekrefter at elleve rekkverk ble montert i mai ved Sør verksted.",
    "Sør verksted monterte elleve rekkverk i mai.",
    "Bruk loggen som driftsresultat."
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
