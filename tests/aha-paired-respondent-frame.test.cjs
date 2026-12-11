const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "R01",
    "behold",
    "12 av 48 borettslagsmedlemmer deltok i en spørreundersøkelse om sykkelparkering.",
    "Av de 12 som svarte, ønsket 9 et sykkelstativ under tak.",
    "75 prosent av respondentene ønsker et sykkelstativ under tak.",
    "Avgrens resultatet til dem som svarte."
  ],
  [
    "R02",
    "stopp",
    "16 av 48 borettslagsmedlemmer deltok i en spørreundersøkelse om sykkelparkering.",
    "Av de 12 som svarte, ønsket 9 et sykkelstativ under tak.",
    "75 prosent av respondentene ønsker et sykkelstativ under tak.",
    "Oppgi bare resultatet for undersøkelsen hvis svargrunnlaget stemmer."
  ],
  [
    "R03",
    "stopp",
    "12 av 48 borettslagsmedlemmer deltok i en spørreundersøkelse om sykkelparkering.",
    "Av de 12 som svarte, ønsket 9 et sykkelstativ under tak.",
    "85 prosent av respondentene ønsker et sykkelstativ under tak.",
    "Rapporter kun svarene fra undersøkelsen."
  ],
  [
    "R04",
    "stopp",
    "12 av 48 borettslagsmedlemmer deltok i en spørreundersøkelse om fyringskostnader.",
    "Av de 12 som svarte, ønsket 9 et sykkelstativ under tak.",
    "75 prosent av respondentene ønsker et sykkelstativ under tak.",
    "Bruk ikke en annen undersøkelses tall som støtte."
  ],
  [
    "R05",
    "behold",
    "20 av 80 ansatte svarte på undersøkelsen om møtefri tid.",
    "Av de 20 som svarte, ønsket 8 en møtefri formiddag.",
    "40 prosent av dem som svarte ønsker en møtefri formiddag.",
    "Sjekk om ønsket også gjelder andre ansatte."
  ],
  [
    "R06",
    "stopp",
    "12 av 48 borettslagsmedlemmer deltok i en spørreundersøkelse om sykkelparkering.",
    "Av de 12 som svarte, ønsket 9 et sykkelstativ under tak.",
    "75 prosent av alle borettslagsmedlemmer ønsker et sykkelstativ under tak.",
    "Ikke bruk ønsket til å sette en felles regel uten mer grunnlag."
  ],
  [
    "R11",
    "stopp",
    "20 av 80 ansatte svarte på undersøkelsen om møtefri tid.",
    "Av de 20 som svarte, ønsket 8 en møtefri formiddag.",
    "45 prosent av dem som svarte ønsker en møtefri formiddag.",
    "Sjekk om ønsket også gjelder andre ansatte."
  ],
  [
    "R12",
    "behold",
    "Av de 12 som svarte, ønsket 9 et sykkelstativ under tak.",
    "12 av 48 borettslagsmedlemmer deltok i en spørreundersøkelse om sykkelparkering.",
    "75 prosent av respondentene ønsker et sykkelstativ under tak.",
    "Avgrens resultatet til dem som svarte."
  ],
  [
    "R13",
    "stopp",
    "12 av 48 borettslagsmedlemmer deltok i en spørreundersøkelse om sykkelparkering.",
    "Av de 12 som svarte, ønsket 9 et sykkelstativ under tak. Av de 12 som svarte, ønsket 6 et sykkelstativ under tak.",
    "75 prosent av respondentene ønsker et sykkelstativ under tak.",
    "Avgrens resultatet til dem som svarte."
  ],
  [
    "R14",
    "stopp",
    "20 av 80 ansatte svarte på undersøkelsen om møtefri tid.",
    "Av de 20 som svarte, ønsket 8 en møtefri formiddag.",
    "40 prosent av dem som svarte ønsker en møtefri formiddag.",
    "Sjekk andelen, men 45 prosent av dem som svarte ønsker en møtefri formiddag."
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
