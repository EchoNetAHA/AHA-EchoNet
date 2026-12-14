const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

const source = fs.readFileSync("js/ahaChatPersonalUi.js", "utf8");
const memoryControlsSource = fs.readFileSync("js/ahaChatMemoryControls.js", "utf8");
const chatSource = fs.readFileSync("js/ahaChatAnalysisRunContract.js", "utf8") + "\n" + fs.readFileSync("js/ahaChatAcademicInsightView.js", "utf8") + "\n" + fs.readFileSync("js/ahaChatUiRuntime.js", "utf8") + "\n" + fs.readFileSync("js/ahaChatProviderLoader.js", "utf8") + "\n" + fs.readFileSync("js/ahaChatCapabilityBindings.js", "utf8") + "\n" + fs.readFileSync("js/ahaChatRuntimeFacade.js", "utf8") + "\n" + fs.readFileSync("js/ahaChatRuntimeComposition.js", "utf8") + "\n" + fs.readFileSync('js/ahaChatApplicationComposition.js', 'utf8') + "\n" + fs.readFileSync("js/ahaChat.js", "utf8");
const chatHtml = fs.readFileSync("chat.html", "utf8");
const context = { window: null, console, document: { getElementById() { return null; } } };
context.window = context;
vm.runInNewContext(source, context, { filename: "js/ahaChatPersonalUi.js" });

assert.equal(typeof context.AHAChatPersonalUi?.create, "function");
const ui = context.AHAChatPersonalUi.create({});
for (const name of [
  "buildAhaPersonalMessageContext",
  "buildAhaAnswerPackage",
  "renderAhaAnswerComposer",
  "evaluateAhaAnswerForChat",
  "renderAhaPersonalAiLoopStatus",
  "renderAhaMemoryTransparency",
  "renderAhaMemoryStatus",
  "renderAhaMemoryControls",
  "updateAhaMemoryStatus"
]) {
  assert.equal(typeof ui[name], "function", `${name} must be exported by AHAChatPersonalUi`);
}

const unknown = ui.buildAhaPersonalAiLoopChatReadinessStatus(null);
assert.equal(unknown.state, "unknown");
assert.equal(unknown.compactOnly, true);
assert.equal(unknown.redacted, true);
assert.equal(unknown.requiresManualReview, true);

assert.ok(chatSource.includes('providerLoader.instantiate("personalUi", {'));
assert.ok(chatSource.includes('personalUi: spec("AHAChatPersonalUi"'));
assert.ok(chatSource.includes("memoryControls.bindView({"), "memory controls must bind to Personal UI through the explicit view contract");
assert.equal(chatSource.includes("let personalUi = null"), false, "Personal UI must not rely on a mutable late-binding placeholder");
assert.equal(/function\s+(?:getAhaPersonalContextApi|buildAhaPersonalMessageContext|buildAhaAnswerPackage|renderAhaAnswerComposer|renderAhaAnswerEvaluation|evaluateAhaAnswerForChat|renderAhaPersonalContextStatus|renderAhaPersonalRetrieval|buildAhaPersonalAiLoopChatReadinessStatus|renderAhaPersonalAiLoopStatus|renderAhaMemoryTransparency|renderAhaMemoryStatus|renderAhaMemoryControls|bindAhaMemoryControls|updateAhaMemoryStatus)\s*\(/.test(chatSource), false, "Personal UI methods must be wired directly without orchestration wrappers");
assert.equal(chatSource.includes("Lagre som training example"), false, "Personal AI UI implementation must live outside ahaChat.js");
assert.ok(chatHtml.indexOf("js/ahaChatPersonalUi.js") < chatHtml.indexOf("js/ahaChat.js"));

const storage = new Map();
const memoryContext = {
  window: null,
  localStorage: {
    getItem: (key) => storage.get(key) || null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key)
  }
};
memoryContext.window = memoryContext;
vm.runInNewContext(memoryControlsSource, memoryContext, { filename: "js/ahaChatMemoryControls.js" });
const memoryControls = memoryContext.AHAChatMemoryControls.create();
const notifications = [];
const binding = memoryControls.bindView({
  renderControls: (controls) => notifications.push(["render", controls.saveNewInsights]),
  updateStatus: () => notifications.push(["status"])
});
assert.deepEqual({ ...binding }, { renderControlsBound: true, updateStatusBound: true });
assert.equal(Object.isFrozen(binding), true, "view binding status must be immutable");
memoryControls.setAhaMemoryControl("saveNewInsights", false);
assert.deepEqual(notifications, [["render", false], ["status"]], "bound Personal UI callbacks must receive control changes once");
memoryControls.bindView();
memoryControls.setAhaMemoryControl("saveNewInsights", true);
assert.equal(notifications.length, 2, "empty binding must remove callbacks without hidden UI writes");

console.log("aha-chat-personal-ui passed");

const {test: evaluationTest} = require('node:test');
const root=".", question="Syntetisk privat prøve: møtet med prøvekode Blåkaprifol.";
const answer="Et nyttig svar i prøven. Neste steg er å sjekke Blåkaprifol uten å lagre.";
const EVAL="aha_personal_answer_evaluations_v1";
const evalNoop=()=>{};
async function runAnswerEvaluationSavingCase(start, changes) {
 const local=new Map(),writes=[],visible=[];
 const ctx={console,document:{getElementById:()=>null},localStorage:{getItem:key=>local.get(key)??null,setItem(k,v){writes.push(k);local.set(k,v);}}};
 ctx.window=ctx;vm.createContext(ctx);
 for(const file of ["ahaChatPersistence","ahaChatMemoryControls","ahaChatPersonalUi","ahaPersonalAnswerEvaluation","ahaChatRunContext"]){
   vm.runInContext(fs.readFileSync(root+"/js/"+file+".js","utf8"),ctx,{filename:file});
 }
 const controls=ctx.AHAChatMemoryControls.create();
 controls.setAhaMemoryControl("saveNewInsights",start);
 const review=ctx.AHAChatPersonalUi.create({getActiveAnalysisRun:()=>({}),bindAnalysisArtifact:v=>v});
 let unlock; const wait=new Promise(resolve=>{unlock=resolve;});
 const runtime=ctx.AHAChatRunContext.createSubmissionRuntime({
  input:{getUrlDominanceInfo:()=>({isSourceAction:false}),isTransientAnalysisDocument:()=>false,isAhaSavingEnabled:controls.isAhaSavingEnabled,createAhaSavingGuard:controls.createAhaSavingGuard},
  memory:{updateMemoryStatus:evalNoop},ui:{setProcessing:evalNoop,renderChatMemoryStatus:evalNoop,appendChat(role,text){visible.push([role,text]);return null;}},
  analysis:{askAgent:async()=>{await wait;return {reply:answer};},isActiveAnalysisRun:()=>true,cleanArticleText:t=>t,
    enrichSubjectMatchesForClimateConflict:(_a,b)=>b,enrichSubjectMatchesForPublicAdministration:(_a,b)=>b,detectAutoAnalysisDomain:()=>"",
    forceLiteraryFagkoblingerInReply:t=>t,forceInstitutionalMediaHistoryFagkoblingerInReply:t=>t,normalizeVisibleReply:t=>t,
    evaluateAnswerForChat:review.evaluateAhaAnswerForChat,maybeHandleMetaAiAgentReply:evalNoop,renderAutoOutputs:evalNoop,ensureAfterworkForLatestAnalysis:evalNoop}
 });
 const submission=runtime.prepareSubmission(question);
 const run=runtime.executeAnalysis({...submission,analysisRun:{},analysisInputText:question,memoryContext:{},memoryUseEnabled:false});
 for(const value of changes) controls.setAhaMemoryControl("saveNewInsights",value);
 unlock();
 const result=await run, evaluations=JSON.parse(local.get(EVAL)||"[]");
 return {start,changes,type:result.type,saving:result.savingEnabled,answerShown:visible.some(([r,t])=>r==="aha"&&t===answer),evalWrites:writes.filter(k=>k===EVAL).length,copiesInput:evaluations.some(e=>e.trainingSuggestion?.draftExample?.input===question),copiesOutput:evaluations.some(e=>e.trainingSuggestion?.draftExample?.output===answer)};
}

evaluationTest("the Chat saving guard covers the real evaluation store even when a reply is delayed",async()=>{
  for(const [start, changes, allowed] of [
    [false, [], false], [true, [false], false], [true, [false,true], false],
    [false, [true], false], [true, [], true],
  ]){
    const r=await runAnswerEvaluationSavingCase(start,changes);
    assert.equal(r.type,"agent_reply",JSON.stringify(r));
    assert.equal(r.answerShown,true,JSON.stringify(r));
    assert.equal(r.saving,allowed,JSON.stringify(r));
    assert.equal(r.evalWrites,Number(allowed),JSON.stringify(r));
    assert.equal(r.copiesInput,allowed,JSON.stringify(r));
    assert.equal(r.copiesOutput,allowed,JSON.stringify(r));
  }
});

evaluationTest("an evaluation card cannot save a training example after its permission is revoked",()=>{
  const memory=new Map(), examples=[];
  let allowed=true, listener, markup="";
  const button={addEventListener(_type,callback){listener=callback;}};
  const card={set innerHTML(value){markup=value;},querySelector(){return markup.includes("data-save-training-example")?button:null;}};
  const sandbox={console,document:{getElementById:()=>null,createElement:()=>card},
    AHATrainingExamples:{addExample(event){examples.push(event);}},
    AHAPersonalAnswerEvaluation:{evaluateAnswer(){return {score:88,trainingSuggestion:{shouldCreateExample:true,draftExample:{input:"synthetic",output:"test"}}};},saveEvaluation(v){memory.set("eval",v);return v;}}};
  sandbox.window=sandbox;
  vm.runInNewContext(source,sandbox);
  const ui=sandbox.AHAChatPersonalUi.create({getActiveAnalysisRun:()=>null,bindAnalysisArtifact:artifact=>artifact});
  const row={appendChild(){}};
  ui.evaluateAhaAnswerForChat("synthetic","test",null,row,{mayPersist:()=>allowed});
  assert.equal(typeof listener,"function");
  assert.equal(memory.has("eval"),true);
  listener();
  assert.equal(examples.length,1);
  allowed=false;
  listener();
  assert.equal(examples.length,1);
  memory.clear();
  ui.evaluateAhaAnswerForChat("synthetic","test",null,row,{mayPersist:()=>allowed});
  assert.equal(memory.has("eval"),false);
  assert.equal(markup.includes("data-save-training-example"),false);
});
