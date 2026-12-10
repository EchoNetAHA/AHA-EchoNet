const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
function fixture(){
 const context={console};context.window=context;vm.createContext(context);
 for(const name of ["ahaInsightRelationClassifierV2","ahaPersonalRetrieval","ahaDialecticalSourceBridge","ahaDialecticalComparison","ahaDialecticalReview","ahaDialecticalLocalPilot"])vm.runInContext(fs.readFileSync("js/"+name+".js","utf8"),context);
 const source={id:"s",source_type:"note",source_app:"aha",content_type:"text",text:"Faste rammer styrker kreativ utforskning.",user_created:true,meta:{semantic_insight_eligible:true,role:"user"}};
 const rows=[{id:"new",sourceId:"s",title:"Ny kilde",text:source.text,status:"approved",local_only:true,consent:{useForKnowledge:true}},{id:"old",sourceId:"old-insight",sourceType:"insight",title:"Tidligere",text:"Faste rammer svekker kreativ utforskning.",status:"approved",local_only:true,consent:{useForKnowledge:true}}];
 const handlers=new Map(),target={addEventListener(n,f){handlers.set(n,f)},removeEventListener(n){handlers.delete(n)}};
 const pilot=context.AHADialecticalLocalPilot.create({getCorpus:()=>({loadCorpus:()=>rows}),getMemory:()=>({summarizeMemory:()=>({confirmedClaims:[]})}),getSources:()=>({loadSourceEvents:()=>[source]}),target});
 return {pilot,source,rows,handlers};
}
const selection={claim_ids:[],corpus_ids:["old"]};
test("explicit historical source inspection uses actual local comparison and relation classifier",()=>{
 const h=fixture();assert.equal(h.handlers.size,0);
 const choices=h.pilot.list();assert.equal(choices.incoming.length,1);assert.equal(choices.prior.length,1);
 assert.equal(h.handlers.size,0);
 const r=h.pilot.inspect("s",selection);
 assert.equal(r.status,"awaiting_explicit_review");assert.equal(r.packets[0].signals.direction_conflict,true);
 assert.equal(r.truth_verified,false);assert.equal(r.model_called,false);
 h.pilot.stop();assert.equal(h.handlers.size,0);assert.equal(h.pilot.current().status,"not_active");
});
test("historical sources need explicit eligibility and live consent",()=>{
 for(const mutate of [h=>delete h.source.meta.semantic_insight_eligible,h=>h.source.meta.role="assistant",h=>h.rows[0].consent.useForKnowledge=false]){
  const h=fixture();mutate(h);assert.equal(h.pilot.list().incoming.length,0);
  assert.equal(h.pilot.inspect("s",selection).status,"no_eligible_source");
 }
});
test("revoked source or prior cannot reopen comparison",()=>{
 const h=fixture();h.pilot.inspect("s",selection);
 h.rows[1].status="raw";assert.equal(h.pilot.current().status,"no_relevant_prior");
 assert.equal(h.handlers.size,0);
});
test("pilot is explicitly linked from advanced Personal AI, not automatically started",()=>{
 const html=fs.readFileSync("personal-ai.html","utf8"),page=fs.readFileSync("dialectical-pilot.html","utf8");
 assert.ok(html.indexOf('href="dialectical-pilot.html"')>html.indexOf('id="personal-ai-advanced"'));
 assert.match(page,/id="pilot-selection" hidden/);
 assert.match(page,/js\/ahaDialecticalLocalPilotUi\.js/);
 assert.doesNotMatch(page,/https?:\/\//);
});
