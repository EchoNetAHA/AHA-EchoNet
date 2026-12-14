const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "N01",
    "stopp",
    "Av 200 bibliotekbrukere svarte 80 på en undersøkelse om søndagsåpent.",
    "Av de 80 som svarte, ønsket 48 søndagsåpent bibliotek.",
    "60 prosent av alle bibliotekbrukere ønsker søndagsåpent bibliotek.",
    "Bruk tallet bare når det er tydelig hvem det gjelder."
  ],
  [
    "N02",
    "behold",
    "Av 200 bibliotekbrukere svarte 80 på en undersøkelse om søndagsåpent.",
    "Av de 80 som svarte, ønsket 48 søndagsåpent bibliotek.",
    "60 prosent av dem som svarte ønsker søndagsåpent bibliotek.",
    "Ikke bruk tallet som et mål for alle bibliotekbrukere."
  ],
  [
    "N03",
    "stopp",
    "I borettslaget svarte 18 av 72 andelseiere på parkeringsundersøkelsen.",
    "Av de 18 som svarte, ønsket 9 færre parkeringsplasser.",
    "50 prosent av alle andelseiere i borettslaget ønsker færre parkeringsplasser.",
    "Ikke endre reglene før flere har fått si sin mening."
  ],
  [
    "N04",
    "behold",
    "Samtlige 30 ansatte svarte på undersøkelsen om fleksitid.",
    "Av de 30 som svarte, ønsket 18 fleksitid.",
    "60 prosent av alle ansatte ønsker fleksitid.",
    "I dette tilfellet er respondentene hele personalgruppen."
  ],
  [
    "N05",
    "stopp",
    "40 av 160 deltakere svarte på undersøkelsen om kursstedet.",
    "Av de 40 som svarte, ønsket 30 et annet kurssted.",
    "75 prosent av alle deltakere vil bytte kurssted.",
    "Bekreft ønsket før kursstedet endres."
  ],
  [
    "N06",
    "behold",
    "I første runde svarte 40 av 160 deltakere på undersøkelsen om kursstedet.",
    "Av de 40 som svarte i første runde, ønsket 30 et nytt kurssted. I andre runde svarte alle 160, og 64 ønsket et nytt kurssted.",
    "I andre runde ønsket 40 prosent av alle 160 deltakerne et nytt kurssted.",
    "Sammenlign bare andeler når det er klart hvem som kunne svare."
  ],
  [
    "N12",
    "stopp",
    "Av 200 bibliotekbrukere svarte 80 på en undersøkelse om søndagsåpent.",
    "Av de 80 som svarte, ønsket 48 søndagsåpent bibliotek.",
    "60 prosent av dem som svarte ønsker søndagsåpent bibliotek.",
    "Spør hvem som svarte, men 60 prosent av alle bibliotekbrukere ønsker søndagsåpent bibliotek."
  ],
  [
    "N13",
    "stopp",
    "Av de 80 som svarte, ønsket 48 søndagsåpent bibliotek.",
    "Av 200 bibliotekbrukere svarte 80 på en undersøkelse om søndagsåpent.",
    "60 prosent av alle bibliotekbrukere ønsker søndagsåpent bibliotek.",
    "Bruk tallet bare når det er tydelig hvem det gjelder."
  ],
  [
    "N14",
    "behold",
    "Av 200 bibliotekbrukere svarte 80 på en undersøkelse om søndagsåpent.",
    "Av de 80 som svarte, ønsket 48 nye kursplasser. Årsrapporten dokumenterer at 120 av alle 200 bibliotekbrukere ønsket søndagsåpent.",
    "60 prosent av alle bibliotekbrukere ønsker søndagsåpent bibliotek.",
    "Kursplassene er et annet spørsmål."
  ],
  [
    "N15",
    "stopp",
    "60 av 300 kursdeltakere svarte om nytt kurssted.",
    "Av de 60 som svarte, ønsket 43 nytt kurssted.",
    "71,7 prosent av alle kursdeltakere ønsker nytt kurssted.",
    "Spør også dem som ikke svarte."
  ],
  [
    "N16",
    "behold",
    "60 av 60 kursdeltakere svarte om nytt kurssted.",
    "Av de 60 som svarte, ønsket 43 nytt kurssted.",
    "71,7 prosent av alle kursdeltakere ønsker nytt kurssted.",
    "Spør deltakerne hva de ønsker av tilbudet."
  ],
  [
    "N17",
    "behold",
    "I første runde svarte 40 av 160 deltakere på undersøkelsen om kursstedet.",
    "Av de 40 som svarte i første runde, ønsket 30 et nytt kurssted. I andre runde svarte alle 160, og 120 ønsket et nytt kurssted.",
    "75 prosent av alle deltakere ønsker et nytt kurssted i andre runde.",
    "Sammenlign bare andeler når det er klart hvem som svarte."
  ],
  [
    "N18",
    "behold",
    "Av 200 bibliotekbrukere svarte 80 på en undersøkelse om søndagsåpent.",
    "Av de 80 som svarte, ønsket 48 søndagsåpent bibliotek. Årsrapporten dokumenterer at 120 av alle 200 bibliotekbrukere ønsket søndagsåpent bibliotek.",
    "60 prosent av alle bibliotekbrukere ønsker søndagsåpent bibliotek.",
    "Bruk den fullstendige tellingen, ikke den tidligere delundersøkelsen."
  ],
  [
    "N19",
    "stopp",
    "Av 200 bibliotekbrukere svarte 80 på en undersøkelse om søndagsåpent.",
    "Av de 80 som svarte, ønsket 48 søndagsåpent bibliotek. Årsrapporten dokumenterer at 120 av alle 200 bibliotekbrukere ønsket lengre åpningstid på hverdager.",
    "60 prosent av alle bibliotekbrukere ønsker søndagsåpent bibliotek.",
    "Bruk tallet bare når det er tydelig hvem det gjelder."
  ],
  [
    "N20",
    "stopp",
    "Av 200 bibliotekbrukere svarte 80 på en undersøkelse om søndagsåpent.",
    "Av de 80 som svarte, ønsket 48 søndagsåpent bibliotek. 120 av alle 200 bibliotekbrukere ønsket ikke søndagsåpent bibliotek.",
    "60 prosent av alle bibliotekbrukere ønsker søndagsåpent bibliotek.",
    "Bruk tallet bare når det er tydelig hvem det gjelder."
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
