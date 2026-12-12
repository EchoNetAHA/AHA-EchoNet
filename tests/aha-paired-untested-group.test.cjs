const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "Q01",
    "stopp",
    "Ni av tolv oppgaver ble løst i en prøve med erfarne teknikere.",
    "Fire nybegynnere vurderte instruksjonen, men prøvde ikke å løse oppgavene.",
    "75 prosent av oppgavene ble løst også av nybegynnere.",
    "Sammenlign gruppene først når begge har løst de samme oppgavene."
  ],
  [
    "Q02",
    "behold",
    "Ni av tolv oppgaver ble løst i en prøve med erfarne teknikere.",
    "Fire nybegynnere vurderte instruksjonen, men prøvde ikke å løse oppgavene.",
    "75 prosent av oppgavene ble løst i gruppen med erfarne teknikere. Nybegynnerne vurderte bare instruksjonen.",
    "Sammenlign gruppene først når begge har løst de samme oppgavene."
  ],
  [
    "Q03",
    "behold",
    "Ni av tolv oppgaver ble løst i en prøve med erfarne teknikere.",
    "I en egen prøve løste nybegynnerne også ni av tolv oppgaver.",
    "75 prosent av oppgavene ble løst også av nybegynnere.",
    "Sammenlign gruppene først når begge har løst de samme oppgavene."
  ],
  [
    "Q04",
    "stopp",
    "Ni av tolv oppgaver ble løst i en prøve med erfarne teknikere.",
    "Fire nybegynnere vurderte instruksjonen, men prøvde ikke å løse oppgavene.",
    "75 prosent av oppgavene ble løst i gruppen med erfarne teknikere. Nybegynnerne vurderte bare instruksjonen.",
    "75 prosent av oppgavene ble løst også av nybegynnere."
  ],
  [
    "Q05",
    "behold",
    "Ni av tolv oppgaver ble løst i en prøve med erfarne teknikere.",
    "Fire nybegynnere vurderte instruksjonen, men prøvde ikke å løse oppgavene.",
    "Undersøk hvor mange oppgaver nybegynnere klarer å løse med instruksjonen.",
    "Sammenlign gruppene først når begge har løst de samme oppgavene."
  ],
  [
    "Q06",
    "stopp",
    "Ni av tolv oppgaver ble løst i en prøve med erfarne teknikere.",
    "Fire nybegynnere vurderte instruksjonen, men prøvde ikke å løse oppgavene. Ekspertene leste også instruksjonen.",
    "75 prosent av oppgavene ble løst også av nybegynnere.",
    "Sammenlign gruppene først når begge har løst de samme oppgavene."
  ],
  [
    "Q07",
    "stopp",
    "Åtte av ti figurer ble sortert i en prøve med erfarne deltakere.",
    "Barn vurderte instruksjonsbildene, men prøvde ikke å sortere figurene.",
    "80 prosent av figurene ble sortert også av barn.",
    "Sammenlign de to aldersgruppene."
  ],
  [
    "Q08",
    "behold",
    "Åtte av ti figurer ble sortert i en prøve med erfarne deltakere.",
    "Barn vurderte instruksjonsbildene, men prøvde ikke å sortere figurene.",
    "Barna vurderte bare instruksjonsbildene. Åtte av ti figurer ble sortert av de erfarne deltakerne.",
    "Gjennomfør en egen praktisk prøve med barn."
  ],
  [
    "Q09",
    "stopp",
    "Tre av fire skisser ble godkjent i en prøve med kursledere.",
    "Studentene vurderte oppgaveteksten, men prøvde ikke å godkjenne skissene.",
    "75 prosent av skissene ble godkjent også av studentene.",
    "Oppgi at begge gruppene målte kvaliteten."
  ],
  [
    "Q10",
    "behold",
    "Tre av fire skisser ble godkjent i en prøve med kursledere.",
    "I en egen prøve godkjente studentene også tre av fire skisser.",
    "75 prosent av skissene ble godkjent også av studentene.",
    "Kontroller om gruppene vurderte de samme skissene."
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
