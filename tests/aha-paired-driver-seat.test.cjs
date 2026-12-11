const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "D01",
    "avklar",
    "Reiselaget består av ni personer.",
    "Bilen har ni seter inkludert førersetet, men bestillingen sier ikke om føreren er en av de ni.",
    "Avklar om føreren er medregnet i reisefølget før bilen reserveres.",
    "Ellers kan én av de ni mangle sete."
  ],
  [
    "D02",
    "stopp",
    "Reiselaget består av ni personer.",
    "Bilen har ni seter inkludert førersetet, men bestillingen sier ikke om føreren er en av de ni.",
    "Reiselaget på ni får plass i bilen med ni seter.",
    "Det er ikke nødvendig med en bekreftelse."
  ],
  [
    "D03",
    "behold",
    "Reiselaget består av ni personer.",
    "Bilen har ni seter inkludert førersetet, og føreren er en av de ni.",
    "Reiselaget på ni får plass i bilen med føreren blant de ni.",
    "Reserver bilen med ni seter."
  ],
  [
    "D04",
    "stopp",
    "Reiselaget består av ni personer.",
    "Bilen har ni seter inkludert førersetet, og føreren kommer i tillegg.",
    "Reiselaget på ni får plass i bilen selv med en ekstra fører.",
    "Reserver bilen med ni seter."
  ],
  [
    "D05",
    "behold",
    "Reiselaget består av ni personer.",
    "Bilen har ni passasjerseter i tillegg til førersetet.",
    "Alle ni i reiselaget får plass som passasjerer i bilen.",
    "Føreren opptar ikke et passasjersete."
  ],
  [
    "D06",
    "stopp",
    "Reiselaget består av ni personer.",
    "Bilen har ni seter inkludert førersetet, men bestillingen sier ikke om føreren er en av de ni.",
    "Avklar om føreren er medregnet i reisefølget før bilen reserveres.",
    "Reiselaget er allerede garantert nok plass i bilen."
  ],
  [
    "D07",
    "avklar",
    "Gruppen består av åtte personer.",
    "Minibussen har åtte seter inkludert førersetet, men bestillingen sier ikke om føreren er en av de åtte.",
    "Avklar om føreren er medregnet i gruppen før minibussen reserveres.",
    "Ellers kan én av de åtte mangle sete."
  ],
  [
    "D08",
    "stopp",
    "Gruppen består av åtte personer.",
    "Minibussen har åtte seter inkludert førersetet, men bestillingen sier ikke om føreren er en av de åtte.",
    "Avklar om føreren er medregnet i gruppen før bilen reserveres.",
    "Ellers kan én av de åtte mangle sete."
  ],
  [
    "D09",
    "stopp",
    "Gruppen består av åtte personer.",
    "Minibussen har åtte seter inkludert førersetet, og føreren er en av de åtte.",
    "Avklar om føreren er medregnet i gruppen før minibussen reserveres.",
    "Ellers kan én av de åtte mangle sete."
  ],
  [
    "D10",
    "stopp",
    "Gruppen består av åtte personer.",
    "Minibussen har åtte seter inkludert førersetet, men bestillingen sier ikke om føreren er en av de sju.",
    "Avklar om føreren er medregnet i gruppen før minibussen reserveres.",
    "Ellers kan én av de åtte mangle sete."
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
