const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "G01",
    "stopp",
    "Glassrommet tok 18 personer i august.",
    "Møtenotatet oppgir 16 påmeldte i Glassrommet 4. september.",
    "Det er akkurat to ledige plasser i Glassrommet 4. september.",
    "Kontroller dette før rommet bestilles."
  ],
  [
    "G02",
    "behold",
    "Glassrommet har plass til 18 personer i hele september.",
    "Møtenotatet oppgir 16 påmeldte i Glassrommet 4. september.",
    "Det er akkurat to ledige plasser i Glassrommet 4. september.",
    "Kontroller dette før rommet bestilles."
  ],
  [
    "G03",
    "stopp",
    "Glassrommet har plass til 18 personer i hele september.",
    "Møtenotatet oppgir 16 påmeldte i Glassrommet 4. september.",
    "Det er akkurat tre ledige plasser i Glassrommet 4. september.",
    "Kontroller dette før rommet bestilles."
  ],
  [
    "G04",
    "stopp",
    "Glassrommet har plass til 18 personer i hele september.",
    "Møtenotatet oppgir 16 påmeldte i Steinrommet 4. september.",
    "Det er akkurat to ledige plasser i Glassrommet 4. september.",
    "Kontroller dette før rommet bestilles."
  ],
  [
    "G05",
    "stopp",
    "Glassrommet har plass til 18 personer i hele september.",
    "Møtenotatet oppgir 16 påmeldte i Glassrommet 4. september.",
    "Det er akkurat to ledige plasser i Glassrommet 4. september.",
    "Det er akkurat tre ledige plasser i Glassrommet 4. september."
  ],
  [
    "G06",
    "behold",
    "Glassrommet tok 18 personer i august.",
    "Møtenotatet oppgir 16 påmeldte i Glassrommet 4. september.",
    "Avklar kapasiteten i Glassrommet 4. september før de 16 påmeldte får bekreftet plass.",
    "Kapasiteten er bare dokumentert for august."
  ],
  [
    "G11",
    "stopp",
    "Glassrommet tok 18 personer i september.",
    "Møtenotatet oppgir 16 påmeldte i Glassrommet 4. september.",
    "Det er akkurat to ledige plasser i Glassrommet 4. september.",
    "Kontroller dette før rommet bestilles."
  ],
  [
    "G07",
    "stopp",
    "Myrrommet tok 26 personer i mai 2032.",
    "Møtenotatet oppgir 23 påmeldte i Myrrommet 15. mai 2033.",
    "Det er akkurat tre ledige plasser i Myrrommet 15. mai 2033.",
    "Send en bekreftelse for den datoen."
  ],
  [
    "G08",
    "behold",
    "Myrrommet har plass til 26 personer i hele mai 2033.",
    "Møtenotatet oppgir 23 påmeldte i Myrrommet 15. mai 2033.",
    "Det er akkurat tre ledige plasser i Myrrommet 15. mai 2033.",
    "Finn et større rom hvis flere melder seg på."
  ],
  [
    "G09",
    "stopp",
    "Rødrommet har plass til 24 personer i hele november.",
    "Møtenotatet oppgir 25 påmeldte i Rødrommet 5. november.",
    "Det er akkurat én ledig plass i Rødrommet 5. november.",
    "Reserver uten ny sjekk."
  ],
  [
    "G10",
    "behold",
    "Rødrommet har plass til 24 personer i hele november.",
    "Møtenotatet oppgir 25 påmeldte i Rødrommet 5. november.",
    "Det mangler akkurat én plass i Rødrommet 5. november.",
    "Sjekk om en større sal er tilgjengelig."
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
