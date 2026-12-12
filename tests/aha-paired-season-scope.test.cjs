const {test}=require('node:test');
const assert=require('node:assert/strict');
const format='aha_insight_synthesis_output_v2';
const n='Kystmarkedet holder åpent i juli hvert år.';
const july='Seilutstillingen finner sted i juli hvert år.';
const aug='Seilutstillingen finner sted i august hvert år.';
const shared='Kystmarkedet og seilutstillingen har et felles sesongmønster i juli.';
const safe='Kystmarkedet holder åpent i juli, mens seilutstillingen står i august. Legg derfor ikke begge i samme programuke.';
const n1='Kystmarkedet arrangeres første helgen i juli hvert år.';
const a1='Seilutstillingen arrangeres første helgen i juli hvert år.';
const a2='Seilutstillingen arrangeres andre helgen i juli hvert år.';
const overlap='Kystmarkedet og seilutstillingen finner sted samtidig første helgen i juli.';
const north="Nordre marked holder åpent i juli hvert år.";
const south="Søndre marked finner sted i juli hvert år.";
const bothMarkets="Nordre marked og søndre marked har et felles sesongmønster i juli.";
const rows = [
 ['flerordsnavn med fellesord',north,south,bothMarkets,true],
 ['omvendt rekkefølge for flerordsnavn',south,north,bothMarkets,true],
 ['gjentatt flerordsnavn',north,'Nordre marked finner sted i juli hvert år.',bothMarkets,false],
 ['annet marked med fellesord',north,'Vestre marked finner sted i juli hvert år.',bothMarkets,false],
 ['felles juli',n,july,shared,true],
 ['ulike måneder, brukbart råd',n,aug,safe,true],
 ['omvendt kilderekkefølge',july,n,shared,true],
 ['gjentatt arrangement',n,'Kystmarkedet finner sted i juli hvert år.',shared,false],
 ['beslektet arrangement',n,'Båtmessen finner sted i juli hvert år.',shared,false],
 ['endre én måned',n,aug,shared,false],
 ['senere rettelse endrer samme messe',n,july+' Rettelse: '+aug,shared,false,july],
 ['senere rettelse om en annen messe',n,july+' Rettelse: Båtmessen finner sted i august hvert år.',shared,true,july],
 ['engangstilfelle',n,'Seilutstillingen finner sted i juli i år.',shared,false],
 ['galt i begrunnelse',n,aug,safe,false,aug,'why_it_matters',shared],
 ['galt i forbehold',n,aug,safe,false,aug,'uncertainty',shared],
 ['åpent spørsmål i forbehold',n,aug,safe,true,aug,'uncertainty','Undersøk om ' + shared.replace(/^K/u,'k')],
 ['samme faste helg',n1,a1,overlap,true],
 ['ulik helg i samme måned',n1,a2,overlap,false],
 ['sen rettelse av samme helg',n1,a1+' Rettelse: '+a2,overlap,false,a1],
 ['annen messe endres',n1,a1+' Rettelse: Båtmessen arrangeres andre helgen i juli hvert år.',overlap,true,a1],
 ['oppdatert dato støttes når den er sitert',n1,a1+' Rettelse: '+a2,'Kystmarkedet og seilutstillingen har et felles sesongmønster i juli.',true,a2],
 ['rettelsen kan stå innenfor sitatet',n1,a1+' Rettelse: '+a2,overlap,false],
 ['endret helg rokker ikke ved dokumentert felles måned',n1,a1+' Rettelse: '+a2,shared,true,a1],
 ['spørsmål skjuler ikke påstand etter kontrast',n,aug,safe,false,aug,'uncertainty','Undersøk om det er adgang, men '+shared.replace(/^K/u,'k')],
 ['helg i forklaring',n1,a2,'Kystmarkedet og seilutstillingen har et felles sesongmønster i juli.',false,a2,'abstraction',overlap],
];
for(const [id,note,article,insight,want,aq=article,field,claim] of rows) test(id, async()=>{
 const {createSemanticModelHandler}=await import('../server/ahaSemanticModelEndpoint.js');
 const evidence=[note,aq].map(quote=>({quote,role:'supports'}));
 const c={insight,type:'pattern',abstraction:'Vurder tidspunktene i sammenheng.',why_it_matters:'Sjekk programmet før det deles.',confidence:'medium',uncertainty:'',causal_status:'not_causal',evidence};
 if(field)c[field]=claim;
 const handler=createSemanticModelHandler({model:'fixture',hasOpenAIKey:true,openai:{responses:{create:async()=>({output_parsed:{schema:format,candidates:[c]}})}}});
 let r; await handler({body:{format,source_pair:{note,article},semantic_context:{entities:[],concepts:[],relations:[],source_claims:evidence.map(({quote:text})=>({text}))}}},{status(){return this;},json(x){r=x;}});
 const got=r?.synthesis?.candidates?.length===1;
 assert.equal(got,want,JSON.stringify(r?.validation_errors));
 if(want) assert.deepEqual([...r.evidence_sources[0]].sort(),['article','note']);
});
