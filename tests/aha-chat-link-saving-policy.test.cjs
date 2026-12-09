const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");

const url="https://example.invalid/aha-synthetic-article";
const clue="Prøvekilden beskriver to forskjellige køer.";
function setup({saving, direct = true, access="full", delayed=false, hasContent=true, httpOk=true, ungroundedClaims=[]}) {
  const writes=[], storage=new Map(), status={textContent:""}, visible=[], processing=[];
  let activeRun, candidateCalls=0, modelCalls=0;
  const draft={id:"run-synthetic"};
  let allow=saving, release=()=>{}, fetches=0;
  const ready=delayed ? new Promise(resolve=>{release=resolve;}) : Promise.resolve();
  const ctx={
    console, URL, AHA_AGENT_API:"https://example.invalid",
    document:{getElementById:()=>status},
    localStorage:{getItem:key=>storage.get(key)??null,setItem(key,value){writes.push(key);storage.set(key,value);}},
    fetch:async()=>{fetches++;await ready;return {ok:httpOk,status:httpOk ? 200 : 503,json:async()=>({ok:true,access_status:access,source:{url,title:"Prøvekilde"},policy:{transient_fulltext_read:true},analysis:hasContent ? {main_points:[clue]} : {claims:ungroundedClaims}})};}
  };
  ctx.window=ctx;
  vm.createContext(ctx);
  for(const mod of ["ahaSources","ahaIngest","ahaLinkReader","ahaChatRunContext"]) {
    vm.runInContext(fs.readFileSync(`js/${mod}.js`,"utf8"),ctx);
  }
  const runtime=ctx.AHAChatRunContext.createSubmissionRuntime({
    config:{},input:{getUrlDominanceInfo:()=>({isSourceAction:direct,urlOnly:direct,urlDominated:direct}),
      isTransientAnalysisDocument:()=>direct,isAhaSavingEnabled:()=>allow,getThemeId:()=>"",getFieldId:()=>"",
      generateAnalysisInsightCandidates(){candidateCalls++;return [];}
    },
    memory:{isMemoryQuestion:()=>false,isMemoryUseEnabled:()=>false,buildMemoryOffContext:()=>({}),
      filterMemoryContextForActiveSource:v=>v,updateMemoryStatus(){}},
    retrieval:{filterForActiveSource:v=>v,buildPersonalMessageContext:()=>null,buildAnswerPackage:()=>null,
      renderPersonalRetrieval(){},renderAnswerComposer(){},renderPersonalContextStatus(){},renderPersonalAiLoopStatus(){}},
    analysis:{createAnalysisRun:()=>draft,setActiveAnalysisRun:run=>{activeRun=run;},
      clearActiveAnalysisState(){},isActiveAnalysisRun:run=>run===activeRun,
      buildArticleSourceTextFromAnalysis:v=>[v.title,...(v.main_points||[])].filter(Boolean).join(" "),
      askAgent(){modelCalls++;throw Error("ikke kall modellen i denne testen");}},
    ui:{renderChatMemoryStatus(){}, appendChat(role,value){visible.push([role,value]);},
      setStatusNote(value){status.textContent=value;},setProcessing(value){processing.push(value);}}
  });
  const input=direct ? url : `Her er mine observasjoner, med ${url} som referanse.`;
  return {run:()=>runtime.prepareSubmission(input), submit:(box)=>runtime.submitAhaChatMessage(input,box),
    prepare:()=>runtime.prepareRetrieval(runtime.prepareSubmission(input)),visible,processing,
    calls:()=>[candidateCalls,modelCalls],
    release, status, writes, fetches:()=>fetches, saved:()=>Array.from(ctx.AHASources.loadSourceEvents(),x=>x.source_type).sort(), stop:()=>{allow=false;}};
}

test("med lagring av kan Chat lese en artikkel uten å skrive kildeloggen",async()=>{
  for(const direct of [true,false]){
    const x=setup({saving:false,direct});
    const submission=x.run();
    const result=await submission.linkReadPromise;
    assert.equal(x.fetches(),1);
    assert.equal(result[0].analysis.main_points[0],clue);
    assert.deepEqual(x.writes,[]);
    assert.match(x.status.textContent,/ikke lagret lokalt/iu);
    assert.doesNotMatch(x.status.textContent,/lagt i Utforsk/iu);
  }
});

test("metadata uten fulltekst følger samme lagringsvalg",async()=>{
  const x=setup({saving:false,access:"metadata_only"});
  await x.run().linkReadPromise;
  assert.deepEqual(x.writes,[]);
  assert.match(x.status.textContent,/metadata/iu);
});

test("å slå av lagring mens lenken lastes stanser den forsinkede lagringen",async()=>{
  const x=setup({saving:true,delayed:true,direct:false});
  const p=x.run().linkReadPromise;
  x.stop();
  x.release();
  await p;
  assert.deepEqual(x.writes,[]);
});

test("lagring på beholder eksisterende kildelogg",async()=>{
  const x=setup({saving:true,access:"metadata_only"});
  await x.run().linkReadPromise;
  assert.deepEqual(x.saved(),["chat_source_action","web_article"]);
});


test("utilgjengelig artikkel blir et synlig neste steg, ikke en usikret analyse",async()=>{
  for(const access of ["metadata_only","paywall","blocked"]){
    const x=setup({saving:false,access});
    const box={value:url};
    const result=await x.submit(box);
    assert.deepEqual(x.calls(),[0,0],access);
    assert.equal(result.type,"source_unavailable",access);
    assert.match(x.visible.at(-1)[1],/lim inn .*tekst|lim inn .*utdrag/iu);
    assert.doesNotMatch(x.visible.at(-1)[1],new RegExp(clue,"u"));
    assert.equal(x.processing.at(-1),false);
    assert.equal(box.value,"");
    assert.deepEqual(x.writes,[]);
  }
});

test("metadataobjekter inneholder aldri analyseutsagn fra utilgjengelig kildetekst",async()=>{
  for(const access of ["metadata_only","paywall","blocked"]){
    const x=setup({saving:false,access});
    const [result]=await x.run().linkReadPromise;
    assert.equal(result.analysis.access_status,access);
    assert.equal(result.analysis.title,"Prøvekilde");
    assert.equal(result.analysis.main_points.length,0);
    assert.equal(result.analysis.transient_fulltext_read,false);
  }
});

test("lesbar lenke og innlimt tekst beholder eksisterende analyseflyt",async()=>{
  const full=setup({saving:false});
  const fromArticle=await full.prepare();
  assert.match(fromArticle.analysisInputText,new RegExp(clue,"u"));
  assert.deepEqual(full.calls(),[1,0]);
  const mixed=setup({saving:false,direct:false,access:"blocked"});
  const fromText=await mixed.prepare();
  assert.match(fromText.analysisInputText,/mine observasjoner/u);
  assert.deepEqual(mixed.calls(),[1,0]);
});


test("tomt fulltekstsvar og transportfeil gir heller ingen konklusjon",async()=>{
  for(const scenario of [{hasContent:false}, {httpOk:false}]){
    const x=setup({saving:false,...scenario});
    const result=await x.submit();
    assert.equal(result.type,"source_unavailable");
    assert.deepEqual(x.calls(),[0,0]);
    assert.deepEqual(x.writes,[]);
  }
});
