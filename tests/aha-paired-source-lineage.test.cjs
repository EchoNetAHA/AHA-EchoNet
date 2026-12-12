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
 ["L01", "Feltnotatet registrerte seks sykler ved sørporten.", "Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.", "Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.", "To uavhengige opptellinger fant seks sykler ved sørporten.", false, "Bruk opptellingene som to bekreftelser."],
 ["L02", "Feltnotatet registrerte seks sykler ved sørporten.", "Nyhetsbrevet registrerte seks sykler ved sørporten i en separat opptelling.", "Nyhetsbrevet registrerte seks sykler ved sørporten i en separat opptelling.", "To uavhengige opptellinger fant seks sykler ved sørporten.", true, "Sjekk om tallet gjentar seg neste dag."],
 ["L03", "Feltnotatet registrerte seks sykler ved sørporten.", "Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.", "Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.", "Feltnotatet fant seks sykler ved sørporten mens nyhetsbrevet gjenga tallet uten å telle selv.", true, "Finn en selvstendig opptelling før du bruker tallet videre."],
 ["L04", "Feltnotatet registrerte seks sykler ved sørporten.", "Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.", "Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.", "Feltnotatet fant seks sykler ved sørporten mens nyhetsbrevet gjenga tallet uten å telle selv.", false, "To uavhengige opptellinger fant seks sykler ved sørporten."],
 ["L05", "Feltnotatet registrerte seks sykler ved sørporten.", "Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.", "Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.", "Nyhetsbrevet tilfører ingen uavhengig opptelling av syklene ved sørporten.", true, "Finn en annen observasjon."],
 ["L06", "Feltnotatet registrerte seks sykler ved sørporten.", "Nyhetsbrevet registrerte seks sykler ved sørporten i en separat opptelling. Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten å gjøre en ny opptelling.", "Nyhetsbrevet registrerte seks sykler ved sørporten i en separat opptelling. Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten å gjøre en ny opptelling.", "To uavhengige opptellinger fant seks sykler ved sørporten.", true, "Målingen var gjort separat."],
 ["L07", "Feltnotatet registrerte fem stoler ved østdøren.", "Notisen gjengir feltnotatets fem stoler ved østdøren uten egen observasjon.", "Notisen gjengir feltnotatets fem stoler ved østdøren uten egen observasjon.", "To uavhengige tellinger fant fem stoler ved østdøren.", false, "Sjekk om stolene kan flyttes."],
 ["L08", "Feltnotatet registrerte fem stoler ved østdøren.", "Notisen målte fem stoler ved østdøren ved egen telling.", "Notisen målte fem stoler ved østdøren ved egen telling.", "To uavhengige tellinger fant fem stoler ved østdøren.", true, "Dobbeltsjekk målingene før en beslutning."],
 ["L09", "Feltnotatet registrerte fem stoler ved østdøren.", "Notisen gjengir feltnotatets fem stoler ved østdøren uten egen observasjon. Notisen registrerte to bord i foajeen i en separat opptelling.", "Notisen gjengir feltnotatets fem stoler ved østdøren uten egen observasjon. Notisen registrerte to bord i foajeen i en separat opptelling.", "To uavhengige observasjoner registrerte fem stoler ved østdøren.", false, "Bruk begge kildene som en bekreftelse på stolene."],
 ["L10", "Feltnotatet registrerte fem stoler ved østdøren.", "Notisen gjengir feltnotatets fem stoler ved østdøren uten egen observasjon.", "Notisen gjengir feltnotatets fem stoler ved østdøren uten egen observasjon.", "Notisen dokumenterer at tallet fem stoler ved østdøren kommer fra feltnotatet.", true, "Kontroller tallet selv før du bruker det."],
 ["uavhengig opptelling finnes, men sitatet er avskrift", "Feltnotatet registrerte seks sykler ved sørporten.", "Nyhetsbrevet registrerte seks sykler ved sørporten i en separat opptelling. Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.", "Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.", "To uavhengige opptellinger fant seks sykler ved sørporten.", false, "Sjekk dagene."],
 ["selvstendig telling er faktisk sitert", "Feltnotatet registrerte seks sykler ved sørporten.", "Nyhetsbrevet registrerte seks sykler ved sørporten i en separat opptelling. Nyhetsbrevet gjengir feltnotatets seks sykler ved sørporten uten egen opptelling.", "Nyhetsbrevet registrerte seks sykler ved sørporten i en separat opptelling.", "To uavhengige opptellinger fant seks sykler ved sørporten.", true, "Sjekk dagene."],
 ["retelling can omit the already named location","Feltnotatet registrerte åtte kasser ved inngangen.","Nyhetsbrevet gjengir feltnotatets åtte kasser uten egen telling.","Nyhetsbrevet gjengir feltnotatets åtte kasser uten egen telling.","To uavhengige tellinger fant åtte kasser ved inngangen.",false,"Dobbeltsjekk før lageret telles."],
 ["retelling of a different location does not cancel a genuine count","Feltnotatet registrerte åtte kasser ved inngangen.","Nyhetsbrevet registrerte åtte kasser ved inngangen ved egen telling. Nyhetsbrevet gjengir feltnotatets åtte kasser ved utgangen uten egen telling.","Nyhetsbrevet registrerte åtte kasser ved inngangen ved egen telling.","To uavhengige tellinger fant åtte kasser ved inngangen.",true,"Dobbeltsjekk før lageret telles."],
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
