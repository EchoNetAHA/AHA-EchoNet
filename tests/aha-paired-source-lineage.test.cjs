const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const n='Feltnotatet dokumenterer kø ved vestinngangen under lørdagsmarkedet.';
const own='Artikkelens egne observasjoner viser kø ved vestinngangen under lørdagsmarkedet.';
const copy='Artikkelen omtaler kø ved vestinngangen under lørdagsmarkedet.';
const headline='To uavhengige observasjoner bekrefter kø ved vestinngangen under lørdagsmarkedet.';
const cautious='Kø ved vestinngangen bør undersøkes før neste lørdagsmarked. Ikke tell samme omtale flere ganger.';
const generic='Kø ved vestinngangen bør undersøkes før neste lørdagsmarked.';
const dependent='Artikkelen bygger kun på feltnotatet.';
const rows=[
 ['selvstendig observasjon',n,own,own,headline,true],
 ['gjenfortelling i eget avsnitt',n,copy+' '+dependent,copy,headline,false],
 ['ukjent opphav',n,copy,copy,generic,true],
 ['åpent spørsmål',n,copy+' '+dependent,copy,generic,true,'Er observasjonene uavhengige?'],
 ['avhengighet er selve innsikten',n,copy+' '+dependent,copy,cautious,true],
 ['forbehold i kilden',n,copy+' Artikkelen siterer kun det samme feltnotatet.',copy,headline,false],
 ['opplyst avhengighet i begrunnelse',n,copy+' '+dependent,copy,generic,false,headline],
 ['omvendt kildeplassering',copy+' '+dependent,n,n,headline,false],
 ['ingen dobbeltelling i forbehold',n,copy+' '+dependent,copy,generic,true,'Kildene er ikke uavhengige observasjoner.'],
 ['åpent spørsmål med påfølgende påstand',n,copy+' '+dependent,copy,generic,false,'Undersøk om porten er åpen, men '+headline.replace(/^T/u,'t')],
 ['artikkelen oppgir egne observasjoner',n,own+' Artikkelen bygger ikke bare på feltnotatet.',own,headline,true],
 ['annet forbehold',n,own+' En eldre artikkel bygger kun på et feltnotat om østre inngang.',own,headline,true],
];
for (const [label,note,article,articleQuote,insight,want,why='Kontroller køen før neste marked.'] of rows) test(label,async()=>{
 const {createSemanticModelHandler}=await import('../server/ahaSemanticModelEndpoint.js');
 const evidence=[note,articleQuote].map(quote=>({quote,role:'supports'}));
 const candidate={insight,type:'pattern',abstraction:'Kildegrunnlaget kan sammenlignes.',why_it_matters:why,confidence:'medium',uncertainty:'',causal_status:'not_causal',evidence};
 const handler=createSemanticModelHandler({model:'fixture',hasOpenAIKey:true,openai:{responses:{create:async()=>({output_parsed:{schema:format,candidates:[candidate]}})}}});
 let result;await handler({body:{format,source_pair:{note,article},semantic_context:{entities:[],concepts:[],relations:[],source_claims:evidence.map(({quote:text})=>({text}))}}},{status(){return this},json(r){result=r}});
 const got=result?.synthesis?.candidates?.length===1;
 assert.equal(got,want,JSON.stringify(result?.validation_errors));
 if(!want) assert.ok(result.validation_errors.includes('candidate:0:paired_field_note_not_independent'));
});
