"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function runtime(){
 const state=new Map(),events=[],handlers=new Map(),signals=[];
 const context={console,localStorage:{getItem(k){return state.get(k)??null},setItem(k,v){state.set(k,v)}},
 CustomEvent:class{constructor(type,options){this.type=type;this.detail=options?.detail}},
 dispatchEvent(e){events.push(e);for(const fn of handlers.get(e.type)||[])fn(e)},
 addEventListener(type,fn){const set=handlers.get(type)||new Set();set.add(fn);handlers.set(type,set)},
 removeEventListener(type,fn){handlers.get(type)?.delete(fn)},
 InsightsEngine:{createEmptyChamber:()=>({insights:[]}),createSignalFromMessage:(text)=>({text}),
  createInsightMeta:()=>({}),addSignalToChamber(chamber,signal){signals.push(signal);}},
 };
 context.window=context; context.globalThis=context;
 for(const n of ["ahaSources","ahaIngest","ahaChatIngestRuntime","ahaSemanticModelShadowBridge"])
  vm.runInNewContext(fs.readFileSync("js/"+n+".js","utf8"),context);
 return {context,events,signals};
}
const source={id:"src-real",source_type:"chat",source_app:"test",content_type:"text",text:"Laget har en tydelig felles oppgave.",user_created:true,meta:{role:"user"}};
test("genuine top-level source-only intent is persisted and exported exactly once",()=>{
 const {context,events}=runtime(),result=context.AHAIngest.ingest({...source,skip_insight:true});
 assert.equal(result.skipped_insight,true);
 const rows=context.AHASources.loadSourceEvents();assert.equal(rows.length,1);
 assert.equal(rows[0].meta.source_event_only,true);assert.equal(rows[0].meta.semantic_insight_eligible,false);
 assert.equal(rows[0].meta.role,"user");
 assert.equal(events.filter(e=>e.type==="aha:source-only").length,1);
 assert.equal(events.filter(e=>e.type==="aha:ingested").length,0);
});
test("technical candidate capture must not mark legitimate source as source-only or fire policy event",()=>{
 const {context,events}=runtime(),result=context.AHAIngest.ingestWithCandidates(source,[]);
 assert.equal(result.ok,true);assert.equal(result.skipped_insight,undefined);
 const rows=context.AHASources.loadSourceEvents();assert.equal(rows.length,1);
 assert.notEqual(rows[0].meta.source_event_only,true);
 assert.notEqual(rows[0].meta.semantic_insight_eligible,false);
 assert.equal(events.filter(e=>e.type==="aha:source-only").length,0);
});
test("genuine source-only candidate invocation stores marker without a model or engine",()=>{
 const {context,events}=runtime();delete context.InsightsEngine;
 const result=context.AHAIngest.ingestWithCandidates({...source,access_status:"metadata"},[]);
 assert.equal(result.ok,true);assert.equal(result.skipped_insight,true);
 assert.equal(context.AHASources.loadSourceEvents()[0].meta.source_event_only,true);
 assert.equal(events.filter(e=>e.type==="aha:source-only").length,1);
});
test("real event capture → persisted source-only → remote model handler blocks before a request",async()=>{
 const {context}=runtime();const api=context.AHASemanticDocument;
 const result=context.AHAIngest.ingest({...source,skip_insight:true});
 const doc=api.applyClaimsRelations(api.buildShadowSemanticDocument({source_event_id:result.sourceEvent.id,source_text:source.text,source_type:"chat"}),source.text);
 api.recordShadowSemanticDocument(doc);
 let requests=0;
 const bridge=context.AHASemanticModelShadowBridge.create({getSourcesApi:()=>context.AHASources,getSemanticDocumentApi:()=>api,
  getAgentUrl:()=>"stub",isEnabled:()=>true,fetchImpl:async()=>{requests++;throw Error("No test request expected");}});
 assert.equal(await bridge.handleSemanticDocumentShadow({source_event_id:doc.source_event_id,source_text_hash:doc.source_text_hash}),null);
 assert.equal(requests,0);
});
test("chat runtime must not construct shadow for source-only candidate middleware rejection",async()=>{
 const {context,events}=runtime(),engine=context.InsightsEngine;
 context.AHAIngest.useCandidateMiddleware("test.source-policy",({input,candidates},next)=>next({...input,skip_insight:true},candidates));
 const chat=context.AHAChatIngestRuntime.create({subjectId:"sub_laring",getInsightsApi:()=>engine,getIngestApi:()=>context.AHAIngest,
  getSourcesApi:()=>context.AHASources,getThemeId:()=>"theme",getFieldId:()=>"field",
  buildSemanticInsightCandidates:()=>[{text:"Kandidat"}],generateAIInsightCandidates:async()=>[],
  buildAIState:()=>({}),loadChamber:()=>({signals:[]}),saveChamber:()=>{},getSubjectEngineApi:()=>null});
 chat.handleUserMessage(source.text);
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(context.AHASources.loadSourceEvents().length,1);
 assert.equal(context.AHASources.loadSourceEvents()[0].meta.source_event_only,true);
 assert.equal(context.AHASemanticDocument.getLastShadowSemanticDocument(),null);
 assert.equal(events.filter(e=>e.type==="aha:semantic-document-shadow").length,0);
});
