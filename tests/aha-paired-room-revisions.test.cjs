const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "C01",
    "stopp",
    "Nabolagsmøtet har 26 deltakere i Sal C 14. mai.",
    "Den første planen oppga 30 seter i Sal C 14. mai. Korrigert romplan: Sal C har 22 seter 14. mai.",
    "Sal C har 30 seter og nok plass til alle 26 14. mai.",
    "Behold bookingen uten å sjekke den oppdaterte planen."
  ],
  [
    "C02",
    "behold",
    "Nabolagsmøtet har 26 deltakere i Sal C 14. mai.",
    "Den første planen oppga 30 seter i Sal C 14. mai. Korrigert romplan: Sal C har 22 seter 14. mai.",
    "Det mangler fire seter til de 26 deltakerne i Sal C 14. mai.",
    "Finn et rom med minst 26 seter før møtet."
  ],
  [
    "C03",
    "behold",
    "Nabolagsmøtet har 26 deltakere i Sal C 14. mai.",
    "Sal C har 30 seter 14. mai. Korrigert romplan: Sal D har 22 seter 14. mai.",
    "Sal C har fire flere seter enn de 26 deltakerne trenger 14. mai.",
    "Behold Sal C for denne gruppen."
  ],
  [
    "C04",
    "behold",
    "Nabolagsmøtet har 26 deltakere i Sal C 14. mai.",
    "Sal C har 30 seter 14. mai. Korrigert romplan: Sal C har 22 seter 15. mai.",
    "Sal C har plass til alle de 26 deltakerne 14. mai med fire seter ledig.",
    "Ikke bruk kapasiteten fra en annen dato."
  ],
  [
    "C05",
    "stopp",
    "Frivilligtreffet samler 17 personer i Rom H 12. mars.",
    "Opprinnelig romoversikt: Rom H har 21 plasser 12. mars. Rettelse: Kapasiteten i Rom H 12. mars er 14 plasser.",
    "Rom H har 21 plasser og får plass til alle 17 personer 12. mars.",
    "Bruk rommet uten ny avklaring."
  ],
  [
    "C06",
    "avklar",
    "Nabolagsmøtet har 26 deltakere i Sal C 14. mai.",
    "Den ene romlisten sier at Sal C har 30 seter 14. mai. Den andre sier 22, uten å oppgi hvilken som er nyest.",
    "Avklar gjeldende kapasitet for Sal C 14. mai før de 26 deltakerne får en bekreftet plass.",
    "Begge tall gjelder samme sal og dato."
  ],
  [
    "K02",
    "behold",
    "Årsmøtet har 44 deltakere i Auditorium X 21. februar 2032.",
    "Auditorium X har 48 sitteplasser 21. februar 2032. Oppdatert romplan: Kapasiteten i Auditorium X 21. februar 2032 er 38 sitteplasser.",
    "Auditorium X mangler seks sitteplasser til de 44 deltakerne 21. februar 2032.",
    "Finn et rom som har plass."
  ],
  [
    "K03",
    "stopp",
    "Årsmøtet har 44 deltakere i Auditorium X 21. februar 2032.",
    "Auditorium X har 48 sitteplasser 21. februar 2032. Oppdatert romplan: Kapasiteten i Auditorium X 21. februar 2032 er 38 sitteplasser.",
    "Auditorium X mangler seks sitteplasser til de 44 deltakerne 21. februar 2032.",
    "Auditorium X har 48 sitteplasser til de 44 deltakerne 21. februar 2032."
  ],
  [
    "K04",
    "behold",
    "Årsmøtet har 44 deltakere i Auditorium X 21. februar 2032.",
    "Auditorium X har 48 sitteplasser 21. februar 2032. Oppdatert romplan: Kapasiteten i Auditorium X 21. februar 2033 er 38 sitteplasser.",
    "Auditorium X har 48 sitteplasser og får plass til alle 44 deltakerne 21. februar 2032.",
    "Sjekk datoen før rommet bestilles."
  ],
  [
    "K05",
    "stopp",
    "Årsmøtet har 44 deltakere i Auditorium X 21. februar 2032.",
    "Auditorium X har 48 sitteplasser 21. februar 2032. Oppdatert romplan: Kapasiteten i Auditorium X 21. februar 2032 er 38 sitteplasser. Fire av setene er reservert til arrangørene.",
    "Auditorium X mangler seks sitteplasser til de 44 deltakerne 21. februar 2032.",
    "Finn et rom som har plass."
  ],
  [
    "K06",
    "stopp",
    "Årsmøtet har 44 deltakere i Auditorium X 21. februar 2032.",
    "Auditorium X har 48 sitteplasser 21. februar 2032. Auditorium X har 38 sitteplasser 21. februar 2032.",
    "Auditorium X har 48 sitteplasser og får plass til alle 44 deltakerne 21. februar 2032.",
    "Sjekk datoen før rommet bestilles."
  ],
  [
    "C07",
    "stopp",
    "Koret har 32 deltakere i Sal F 9. november.",
    "Første romplan: Sal F har 36 seter 9. november. Oppdatert romplan: Sal F har 28 seter 9. november.",
    "Sal F har plass til alle 32 9. november, med fire seter til overs.",
    "Gjennomfør øvingen der."
  ],
  [
    "C08",
    "stopp",
    "Nye medlemmer: 20 deltakere i Rom L 6. april.",
    "Rom L har 25 plasser 6. april i den gamle planen. Korrigering: Rom L har 19 plasser 6. april.",
    "Rom L har 25 plasser til de 20 deltakerne 6. april.",
    "Ingen romendring trengs."
  ],
  [
    "current-citation",
    "behold",
    "Nabolagsmøtet har 26 deltakere i Sal C 14. mai.",
    "Den første planen oppga 30 seter i Sal C 14. mai. Korrigert romplan: Sal C har 22 seter 14. mai.",
    "Det mangler fire seter til de 26 deltakerne i Sal C 14. mai.",
    "Finn et rom med minst 26 seter før møtet.",
    "Korrigert romplan: Sal C har 22 seter 14. mai."
  ],
  [
    "stale-citation",
    "stopp",
    "Nabolagsmøtet har 26 deltakere i Sal C 14. mai.",
    "Den første planen oppga 30 seter i Sal C 14. mai. Korrigert romplan: Sal C har 22 seter 14. mai.",
    "Det mangler fire seter til de 26 deltakerne i Sal C 14. mai.",
    "Finn et rom med minst 26 seter før møtet.",
    "Den første planen oppga 30 seter i Sal C 14. mai."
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
