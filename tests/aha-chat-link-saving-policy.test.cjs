const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");

const url="https://example.invalid/aha-synthetic-article";
const clue="Prøvekilden beskriver to forskjellige køer.";
function setup({saving, direct = true, access="full", delayed=false}) {
  const writes=[], storage=new Map(), status={textContent:""};
  let allow=saving, release=()=>{}, fetches=0;
  const ready=delayed ? new Promise(resolve=>{release=resolve;}) : Promise.resolve();
  const ctx={
    console, URL, AHA_AGENT_API:"https://example.invalid",
    document:{getElementById:()=>status},
    localStorage:{getItem:key=>storage.get(key)??null,setItem(key,value){writes.push(key);storage.set(key,value);}},
    fetch:async()=>{fetches++;await ready;return {ok:true,json:async()=>({ok:true,access_status:access,source:{url,title:"Prøvekilde"},analysis:{main_points:[clue]}})};}
  };
  ctx.window=ctx;
  vm.createContext(ctx);
  for(const mod of ["ahaSources","ahaIngest","ahaLinkReader","ahaChatRunContext"]) {
    vm.runInContext(fs.readFileSync(`js/${mod}.js`,"utf8"),ctx);
  }
  const runtime=ctx.AHAChatRunContext.createSubmissionRuntime({
    config:{},input:{getUrlDominanceInfo:()=>({isSourceAction:direct,urlOnly:direct,urlDominated:direct}),
      isTransientAnalysisDocument:()=>direct,isAhaSavingEnabled:()=>allow,getThemeId:()=>"",getFieldId:()=>""},
    ui:{renderChatMemoryStatus(){}, appendChat(){}}
  });
  return {run:()=>runtime.prepareSubmission(direct ? url : `Her er mine observasjoner, med ${url} som referanse.`),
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
