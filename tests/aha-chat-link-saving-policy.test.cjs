const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");

const url="https://example.invalid/aha-synthetic-article";
const clue="Prøvekilden beskriver to forskjellige køer.";
function setup({saving, direct = true, access="full", delayed=false, hasContent=true, httpOk=true, ungroundedClaims=[], managed=false, rejectLocalSourceWrite=false, stubRemote=false, linkFixtures=null, inputOverride=null}) {
  const writes=[], remote=[], storage=new Map(), status={textContent:""}, visible=[], processing=[];
  let activeRun, candidateCalls=0, modelCalls=0;
  const draft={id:"run-synthetic"};
  let allow=saving, release=()=>{}, fetches=0;
  const ready=delayed ? new Promise(resolve=>{release=resolve;}) : Promise.resolve();
  const ctx={
    console, URL, AHA_AGENT_API:"https://example.invalid",
    document:{getElementById:()=>status},
    localStorage:{getItem:key=>storage.get(key)??null,setItem(key,value){
      if(rejectLocalSourceWrite && key==="aha_source_events_v1") throw Error("synthesized quota error");
      writes.push(key);storage.set(key,value);
    }},
    AHARepository: stubRemote ? {saveSourceEvent(event){remote.push(event.source_type);return new Promise(()=>{});}} : undefined,
    fetch:async(_endpoint, request)=>{
      fetches++;
      await ready;
      const requested=linkFixtures ? JSON.parse(request.body).url : url;
      const fixture=linkFixtures?.[requested];
      return {ok:httpOk,status:httpOk ? 200 : 503,json:async()=>({
        ok:true,access_status:fixture?.access || access,source:{url:requested,title:fixture?.title || "Prøvekilde"},
        policy:{transient_fulltext_read:true},analysis:fixture ? {main_points:fixture.points || []}
          : hasContent ? {main_points:[clue]} : {claims:ungroundedClaims}
      })};
    }
  };
  ctx.window=ctx;
  vm.createContext(ctx);
  for(const mod of ["ahaSources","ahaIngest","ahaLinkReader","ahaChatMemoryControls","ahaChatRunContext"]) {
    vm.runInContext(fs.readFileSync(`js/${mod}.js`,"utf8"),ctx);
  }
  const controls=managed ? ctx.AHAChatMemoryControls.create() : null;
  if (controls) controls.setAhaMemoryControl("saveNewInsights",saving);
  const runtime=ctx.AHAChatRunContext.createSubmissionRuntime({
    config:{},input:{getUrlDominanceInfo:()=>({isSourceAction:direct,urlOnly:direct,urlDominated:direct}),
      isTransientAnalysisDocument:()=>direct,isAhaSavingEnabled:controls?.isAhaSavingEnabled || (()=>allow),
      createAhaSavingGuard:controls?.createAhaSavingGuard,getThemeId:()=>"",getFieldId:()=>"",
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
  const input=inputOverride || (direct ? url : `Her er mine observasjoner, med ${url} som referanse.`);
  return {run:()=>runtime.prepareSubmission(input), prepareText:text=>runtime.prepareSubmission(text), submit:(box)=>runtime.submitAhaChatMessage(input,box),
    prepare:()=>runtime.prepareRetrieval(runtime.prepareSubmission(input)),visible,processing,
    calls:()=>[candidateCalls,modelCalls],
    release, status, writes, remote, fetches:()=>fetches, saved:()=>Array.from(ctx.AHASources.loadSourceEvents(),x=>x.source_type).sort(), stop:()=>{allow=false; controls?.setAhaMemoryControl("saveNewInsights",false);},
    start:()=>{allow=true; controls?.setAhaMemoryControl("saveNewInsights",true);}};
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

test("an earlier delayed link cannot replace the latest link status or article",async()=>{
  let release;
  const slow = new Promise(resolve=>{release=resolve;});
  const first = "https://example.invalid/eldre";
  const second = "https://example.invalid/ny";
  const status = {textContent:""};
  const ctx = {console,URL,AHA_AGENT_API:"https://example.invalid",
    document:{getElementById:()=>status},
    fetch:async(_endpoint,request)=>{
      const {url}=JSON.parse(request.body);
      if(url===first) await slow;
      return {ok:true,json:async()=>({
        ok:true,access_status:url===first?"full":"paywall",source:{url,domain:"example.invalid",title:url},
        analysis:url===first?{main_points:["Et poeng fra den gamle kilden."]}:{}
      })};
    }
  };
  ctx.window=ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("js/ahaLinkReader.js","utf8"),ctx);
  const unfinished = ctx.AHALinkReader.processUrlsFromMessage(first,{mayPersist:()=>false});
  const denied = await ctx.AHALinkReader.processUrlsFromMessage(second,{mayPersist:()=>false});
  assert.equal(denied[0].url,second);
  assert.match(status.textContent,/innlogging|blokkert/iu);
  release();
  const prior=await unfinished;
  assert.equal(prior[0].url,first,"each caller still gets its own read result");
  assert.match(status.textContent,/innlogging|blokkert/iu,"earlier read must not overwrite the latest visible status");
  assert.equal(ctx.AHALinkReader.getLastLinkReadResults()[0].url,second);
  assert.equal(ctx.AHALinkReader.getLatestArticleAnalysis()?.url,second);
});

test("a new pasted-text submission clears the previous link status even during a read",async()=>{
  const x=setup({saving:false,delayed:true});
  const p=x.run().linkReadPromise;
  assert.match(x.status.textContent,/leser kilden/i);
  x.prepareText("Dette er en ny innlimt tekst uten lenke.");
  assert.equal(x.status.textContent,"");
  x.release();
  const result=await p;
  assert.equal(result[0].analysis.main_points[0],clue);
  assert.equal(x.status.textContent,"","the old link must not replace the pasted-text state");
  assert.deepEqual(x.writes,[]);
});

test("off then on only applies to new work while a reference is loading",async()=>{
  const x=setup({saving:true,delayed:true,direct:false,managed:true});
  const old=x.run();
  x.stop();
  x.start();
  x.release();
  const result=await old.linkReadPromise;
  assert.equal(result[0].analysis.main_points[0],clue);
  assert.equal(result[0].persisted,false);
  assert.deepEqual(x.saved(),[]);
  await x.run().linkReadPromise;
  assert.deepEqual(x.saved(),["web_article"]);
});

test("enabling for the first time does not authorize an already running private read",async()=>{
  const x=setup({saving:false,delayed:true,direct:false,managed:true});
  const old=x.run();
  x.start();
  x.release();
  assert.equal((await old.linkReadPromise)[0].persisted,false);
  assert.deepEqual(x.saved(),[]);
});

test("a local source save is confirmed even when the Insights engine is absent",async()=>{
  for(const access of ["full","metadata_only","blocked"]){
    const x=setup({saving:true,direct:false,access});
    const [result]=await x.run().linkReadPromise;
    assert.deepEqual(x.saved(),["web_article"]);
    assert.equal(result.persisted,true);
    assert.match(x.status.textContent,/lagret lokalt/iu);
    assert.doesNotMatch(x.status.textContent,/ikke lagret lokalt|kunne ikke bekrefte/iu);
  }
});

test("a blocked local write does not become a successful save because remote work was started",async()=>{
  const x=setup({saving:true,direct:false,access:"metadata_only",rejectLocalSourceWrite:true,stubRemote:true});
  const [result]=await x.run().linkReadPromise;
  assert.deepEqual(x.remote,["web_article"]);
  assert.deepEqual(x.saved(),[]);
  assert.equal(result.persisted,false);
  assert.match(x.status.textContent,/kunne ikke bekrefte.*lokal lagring/iu);
});

test("no permission means no local or remote write attempt",async()=>{
  const x=setup({saving:false,direct:false,stubRemote:true});
  const [result]=await x.run().linkReadPromise;
  assert.equal(result.persisted,false);
  assert.deepEqual(x.writes,[]);
  assert.deepEqual(x.remote,[]);
  assert.match(x.status.textContent,/ikke lagret lokalt/iu);
});

test("a readable unrelated link is not substituted for a blocked primary; Chat explains the distinction",async()=>{
  const primary="https://example.invalid/foerste";
  const second="https://example.invalid/andre";
  const x=setup({saving:false,inputOverride:primary+"\n"+second,linkFixtures:{
    [primary]:{access:"paywall",title:"Den utilgjengelige hovedkilden"},
    [second]:{access:"full",title:"Bare referanse",points:["Helt annet emne om solceller."]}
  }});
  const result=await x.submit({value:""});
  assert.equal(result.type,"source_unavailable");
  assert.deepEqual(x.calls(),[0,0]);
  assert.deepEqual(x.writes,[]);
  const response=x.visible.find(x=>x[0]==="aha")[1];
  assert.doesNotMatch(response,/solceller/iu);
  assert.match(response,/første lenken.*annen lenke.*ikke brukt.*send.*alene/iu);
});

test("multiple accessible links do not bleed secondary content into the primary analysis",async()=>{
  const primary="https://example.invalid/primar",second="https://example.invalid/referanse";
  const x=setup({saving:false,inputOverride:primary+"\n"+second,linkFixtures:{
    [primary]:{access:"full",title:"Køløsning",points:["Tre køer på stasjonen."]},
    [second]:{access:"full",title:"Plan for solceller",points:["Solceller på rådhuset."]}
  }});
  const context=await x.prepare();
  assert.match(context.analysisInputText,/Tre køer/);
  assert.doesNotMatch(context.analysisInputText,/solceller/iu);
  assert.deepEqual(x.calls(),[1,0]);
  assert.deepEqual(x.writes,[]);
});

test("Chat does not suggest a separately readable link when all links are blocked",async()=>{
  const a="https://example.invalid/foerste",b="https://example.invalid/andre";
  const x=setup({saving:false,inputOverride:a+"\n"+b,linkFixtures:{
    [a]:{access:"paywall"},[b]:{access:"blocked"}
  }});
  assert.equal((await x.submit({value:""})).type,"source_unavailable");
  assert.doesNotMatch(x.visible.find(x=>x[0]==="aha")[1],/send.*lenke.*alene/iu);
  assert.deepEqual(x.calls(),[0,0]);
  assert.deepEqual(x.writes,[]);
});
