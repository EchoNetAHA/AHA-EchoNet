import test from 'node:test';
import assert from 'node:assert/strict';
import {projectFormat,supportsSize,validateProjectFormat} from '../scripts/bildefabrikken-formats.mjs';
import {buildBatchPlan,toJsonl} from '../scripts/bildefabrikken-plan.mjs';
import {checkPng} from '../scripts/bildefabrikken-archive.mjs';
import {prepareRunwayRequest} from '../scripts/bildefabrikken-runway.mjs';
const manifest={model:'gpt-image-2.5-flare',quality:'medium',maxImages:3,existing:[],candidates:['fysen','historygo','paradisavisa'].map(project=>({project,id:'example',prompt:'Reviewed example'}))};
test('project-specific OpenAI sizes, backgrounds and exact landscape aspect',()=>{
 const p=buildBatchPlan({...manifest,formatProvider:'openai'});
 assert.deepEqual(p.requests.map(r=>[r.body.size,r.body.background]),[['2048x2048','transparent'],['1536x1024','transparent'],['2048x1152','opaque']]);
 assert.equal(toJsonl(p).trim().split('\n').length,3);
});
test('Runway uses explicitly documented distinct dimensions, not OpenAI JSONL',()=>{
 const p=buildBatchPlan({...manifest,formatProvider:'runway'});
 assert.deepEqual(p.requests.map(r=>r.body.size),['2560x2560','1920x1280','2560x1440']);
 assert.equal(prepareRunwayRequest(p.requests[0],'gpt_image_2_6_flare').ratio,'2560:2560');
 assert.throws(()=>toJsonl(p),/not OpenAI/);
 assert.equal(supportsSize('runway','1024x1024'),false);
});
test('Fysen minimum native resolution and transparent square format are enforced',()=>{
 assert.throws(()=>validateProjectFormat('fysen','openai','1024x1024','transparent'),/1600/);
 assert.throws(()=>validateProjectFormat('fysen','openai','2048x2048','opaque'),/transparent/);
 assert.throws(()=>validateProjectFormat('historygo','openai','1536x1024','opaque'),/transparency/);
 assert.throws(()=>validateProjectFormat('paradisavisa','openai','1536x1024','opaque'),/16:9/);
});
test('portrait map override accepted; unsupported sizes never silently change',()=>{
 const p=buildBatchPlan({...manifest,formatProvider:'openai',candidates:[{...manifest.candidates[1],size:'1024x1536'}]});
 assert.equal(p.requests[0].body.size,'1024x1536');
 assert.throws(()=>buildBatchPlan({...manifest,formatProvider:'runway',candidates:[{...manifest.candidates[1],size:'1024x1536'}]}),/Unsupported/);
 assert.throws(()=>projectFormat('unknown','openai'),/Unknown/);
});
test('PNG header dimensions must match the requested native size',()=>{
 const png=Buffer.from('89504e470d0a1a0a0000000d4948445200000400000004000806000000000000000000000049454e44ae426082','hex');
 assert.throws(()=>checkPng(png,'2048x2048'),/dimensions/);
 png.writeUInt32BE(2048,16);png.writeUInt32BE(1152,20);
 assert.equal(checkPng(png,'2048x1152'),png);
 assert.throws(()=>checkPng(png,'2048x2048'),/dimensions/);
});
