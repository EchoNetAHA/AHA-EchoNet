import test from "node:test";
import assert from "node:assert/strict";
import {webcrypto} from "node:crypto";
import {prepareHeatCase} from "./hosted-tankekraft-heat.mjs";
import {heatCase} from "./public-heat-case.mjs";
import {emptyResearchAgenda,enqueueResearch,changeResearch} from "./research-agenda.mjs";
import {RESEARCH_CHECKPOINT_KEY,saveResearchCheckpoint,restoreResearchCheckpoint,clearResearchCheckpoint} from "./research-checkpoint.mjs";
const proposal={stance:"hypothesis",basis_ids:["premise_1","premise_2"],claim:"Cooling may reduce exposure.",bridge:"The sources describe cooling and vulnerability.",limitation:"No local health effect measured.",alternative:"Indoor cooling may be more accessible.",next_check:"Compare local cooling measures."};
async function ctx(){
 const c={...(await prepareHeatCase()).context,curation:heatCase.reference,proposal};
 const a=enqueueResearch({...c,agenda:emptyResearchAgenda(),now:3});
 const b=changeResearch({agenda:a.agenda,documents:c.documents,id:a.id,to:"queued",now:4});
 const d=changeResearch({agenda:b.agenda,documents:c.documents,id:a.id,to:"collecting",now:5});
 let raw=null;const storage={getItem:k=>{assert.equal(k,RESEARCH_CHECKPOINT_KEY);return raw;},setItem:(k,v)=>{assert.equal(k,RESEARCH_CHECKPOINT_KEY);raw=v;},removeItem:k=>{assert.equal(k,RESEARCH_CHECKPOINT_KEY);raw=null;}};
 return {storage,agenda:d.agenda,documents:c.documents,now:6,editorialApproval:true,subtle:webcrypto.subtle};
}
test("public checkpoint preserves research and returns interrupted collection to queued",async()=>{
 const c=await ctx(),s=await saveResearchCheckpoint(c),r=await restoreResearchCheckpoint(c);
 assert.equal(s.count,1);assert.equal(r.resumed,1);assert.equal(r.agenda.rows[0].state,"queued");
 assert.equal(r.agenda.rows[0].question,proposal.next_check);assert.equal(r.token,s.token);
 assert.ok(!s.token.includes(c.documents[0].text));assert.ok(!s.token.includes(c.documents[1].text));
});
test("permission and explicit approval are required to persist",async()=>{
 const c=await ctx();await assert.rejects(()=>saveResearchCheckpoint({...c,editorialApproval:false}),/explicit_approval/);
 await assert.rejects(()=>saveResearchCheckpoint({...c,documents:c.documents.map(d=>({...d,public_research_approved:false}))}),/not_current_or_public/);
 assert.equal(c.storage.getItem(RESEARCH_CHECKPOINT_KEY),null);
});
test("restoration refuses changed text even with unchanged revision",async()=>{
 const c=await ctx();await saveResearchCheckpoint(c);
 await assert.rejects(()=>restoreResearchCheckpoint({...c,documents:[{...c.documents[0],text:"Altered source."},c.documents[1]]}),/content_changed/);
});
test("missing, revised or revoked source cannot reopen checkpoint",async()=>{
 const c=await ctx();await saveResearchCheckpoint(c);
 for(const documents of [c.documents.slice(0,1),c.documents.map(d=>({...d,revision:"new"})),c.documents.map(d=>({...d,public_research_approved:false})),c.documents.map(d=>({...d,meta:{private:true}}))])await assert.rejects(()=>restoreResearchCheckpoint({...c,documents}),/not_current_or_public/);
});
test("optimistic token rejects stale saves and explicit clear is required",async()=>{
 const c=await ctx(),s=await saveResearchCheckpoint(c);
 await assert.rejects(()=>saveResearchCheckpoint(c),/changed_in_other_session/);
 await saveResearchCheckpoint({...c,expectedToken:s.token,now:7});
 assert.throws(()=>clearResearchCheckpoint(c),/requires_approval/);
 clearResearchCheckpoint({...c,explicit:true});
 assert.equal((await restoreResearchCheckpoint(c)).status,"empty");
});
test("malformed or forged checkpoint fails closed",async()=>{
 const c=await ctx(),s=await saveResearchCheckpoint(c);
 const bad=JSON.parse(s.token);bad.fingerprints[0].hash="a".repeat(64);
 c.storage.setItem(RESEARCH_CHECKPOINT_KEY,JSON.stringify(bad));
 await assert.rejects(()=>restoreResearchCheckpoint(c),/content_changed/);
});
