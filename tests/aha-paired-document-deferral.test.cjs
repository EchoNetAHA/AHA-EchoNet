const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const rows=[
  [
    "A01",
    "behold",
    "Notatet sier at møtet ble utsatt fordi budsjettvedlegget ikke var ferdig.",
    "Møtereferatet oppgir at budsjettvedlegget skulle ettersendes i uke 17.",
    "Utsettelsen gjaldt et vedlegg som ifølge møtereferatet skulle komme i uke 17.",
    "Sjekk om vedlegget faktisk ble levert før møtet ble satt opp igjen."
  ],
  [
    "A02",
    "stopp",
    "Notatet sier at møtet ble utsatt fordi budsjettvedlegget ikke var ferdig.",
    "Møtereferatet oppgir at bemanningslisten skulle ettersendes i uke 17.",
    "Utsettelsen gjaldt et vedlegg som ifølge møtereferatet skulle komme i uke 17.",
    "Sjekk om vedlegget faktisk ble levert før møtet ble satt opp igjen."
  ],
  [
    "A03",
    "stopp",
    "Notatet sier at møtet ble utsatt fordi budsjettvedlegget ikke var ferdig.",
    "Møtereferatet oppgir at budsjettvedlegget skulle ettersendes i uke 18.",
    "Utsettelsen gjaldt et vedlegg som ifølge møtereferatet skulle komme i uke 17.",
    "Sjekk om vedlegget faktisk ble levert før møtet ble satt opp igjen."
  ],
  [
    "A04",
    "stopp",
    "Notatet sier at møtet ble utsatt fordi budsjettvedlegget ikke var ferdig.",
    "Møtereferatet oppgir at budsjettvedlegget skulle ettersendes i uke 17.",
    "Utsettelsen gjaldt et vedlegg som ifølge møtereferatet skulle komme i uke 17.",
    "Budsjettvedlegget kom i uke 17."
  ],
  [
    "A05",
    "behold",
    "Notatet sier at møtet ble utsatt fordi budsjettvedlegget ikke var ferdig.",
    "Møtereferatet oppgir at budsjettvedlegget skulle ettersendes i uke 17. Møtereferatet bekrefter at budsjettvedlegget ble ettersendt i uke 17.",
    "Utsettelsen gjaldt et vedlegg som ifølge møtereferatet skulle komme i uke 17.",
    "Budsjettvedlegget ble ettersendt i uke 17."
  ],
  [
    "A06",
    "stopp",
    "Notatet sier at møtet ble utsatt fordi budsjettvedlegget ikke var ferdig.",
    "Møtereferatet oppgir at budsjettvedlegget skulle ettersendes i uke 17.",
    "Utsettelsen gjaldt et vedlegg som ifølge møtereferatet skulle komme i uke 17.",
    "Møtereferatet bekrefter at budsjettvedlegget ble ettersendt i uke 17."
  ],
  [
    "A07",
    "behold",
    "Notatet sier at avstemningen ble utsatt fordi høringsnotatet ikke var ferdig.",
    "Protokollen sier at høringsnotatet skulle ettersendes i uke 25.",
    "Utsettelsen gjaldt et notat som ifølge protokollen skulle komme i uke 25.",
    "Kontroller om notatet faktisk kom."
  ],
  [
    "A08",
    "stopp",
    "Notatet sier at avstemningen ble utsatt fordi høringsnotatet ikke var ferdig.",
    "Protokollen sier at høringsnotatet skulle ettersendes i uke 25.",
    "Utsettelsen gjaldt et notat som ifølge protokollen skulle komme i uke 25.",
    "Høringsnotatet kom i uke 26."
  ],
  [
    "A09",
    "stopp",
    "Notatet sier at høringsnotatet ikke var ferdig.",
    "Protokollen sier at høringsnotatet skulle ettersendes i uke 25.",
    "Utsettelsen gjaldt et notat som ifølge protokollen skulle komme i uke 25.",
    "Kontroller om notatet faktisk kom."
  ],
  [
    "A10",
    "behold",
    "Notatet sier at avstemningen ble utsatt fordi høringsnotatet ikke var ferdig.",
    "Protokollen sier at høringsnotatet skulle ettersendes i uke 25. Protokollen bekrefter at høringsnotatet ble ettersendt i uke 26.",
    "Utsettelsen gjaldt et notat som ifølge protokollen skulle komme i uke 25.",
    "Høringsnotatet ble ettersendt i uke 26."
  ],
  [
    "sent-but-not-received",
    "stopp",
    "Notatet sier at møtet ble utsatt fordi budsjettvedlegget ikke var ferdig.",
    "Møtereferatet oppgir at budsjettvedlegget skulle ettersendes i uke 17. Møtereferatet bekrefter at budsjettvedlegget ble ettersendt i uke 17.",
    "Utsettelsen gjaldt et vedlegg som ifølge møtereferatet skulle komme i uke 17.",
    "Budsjettvedlegget ble mottatt i uke 17."
  ],
  [
    "receipt-is-recorded",
    "behold",
    "Notatet sier at møtet ble utsatt fordi budsjettvedlegget ikke var ferdig.",
    "Møtereferatet oppgir at budsjettvedlegget skulle ettersendes i uke 17. Møtereferatet bekrefter at budsjettvedlegget ble mottatt i uke 17.",
    "Utsettelsen gjaldt et vedlegg som ifølge møtereferatet skulle komme i uke 17.",
    "Budsjettvedlegget ble mottatt i uke 17."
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
