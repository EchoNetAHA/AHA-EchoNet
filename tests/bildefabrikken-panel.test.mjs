import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readInventory,estimatePlan,createLocalPlan,loadProjectInventory,selectReviewPackage,projectBasePrice} from '../js/ahaBildefabrikken.mjs';
const data=()=>({project:'fysen',revision:'a'.repeat(40),productionEnabled:false,rows:[
 {project:'fysen',id:'a',name:'Existing',action:'preserve'},
 {project:'fysen',id:'b',name:'Recover',action:'recover'},
 {project:'fysen',id:'c',name:'New',action:'review-new'},
 {project:'fysen',id:'d',name:'New 2',action:'review-new'}
]});
const settings={project:'fysen',provider:'runway',count:100,duration:120,budget:0.3,price:0.1};
test('inventory import preserves review and recovery distinction',()=>{
 const r=readInventory(data(),'fysen');assert.equal(r.rows.length,4);assert.equal(r.rows[1].action,'recover');
});
test('invalid or duplicate inventory and wrong project fail closed',()=>{
 for(const change of [d=>d.productionEnabled=true,d=>d.revision='main',d=>d.rows[1].id='a',d=>d.rows[0].action='start',d=>d.rows[0].project='aha']){
  const d=data();change(d);assert.throws(()=>readInventory(d,'fysen'));
 }
 assert.throws(()=>readInventory(data(),'aha'));
});
test('budget estimate uses cents without floating point undercount',()=>{
 assert.equal(estimatePlan(settings).estimatedLimit,3);
 assert.equal(estimatePlan({...settings,count:2}).estimatedLimit,2);
 assert.equal(estimatePlan({...settings,price:0}).estimatedLimit,0);
 for(const overrides of [{count:1001},{duration:0},{budget:-1},{price:0.001},{price:NaN}])assert.throws(()=>estimatePlan({...settings,...overrides}));
});
test('export contains only new review IDs, no production authorization or prompts',()=>{
 const p=createLocalPlan({...settings,budget:0.1},readInventory(data(),'fysen'));
 assert.deepEqual(p.reviewIds,['c']);assert.equal(p.mode,'planning-only');assert.equal(p.productionEnabled,false);
 assert.equal(Object.hasOwn(p,'apiKey'),false);assert.equal(Object.hasOwn(p,'requests'),false);
 assert.throws(()=>createLocalPlan(settings,null));
});
test('Kunstrommet links to isolated panel and live controls remain disabled',async()=>{
 const studio=await readFile(new URL('../kunstrommet.html',import.meta.url),'utf8');
 const page=await readFile(new URL('../bildefabrikken.html',import.meta.url),'utf8');
 assert.match(studio,/href="bildefabrikken\.html"/);
 assert.match(page,/href="kunstrommet\.html"/);
 assert.match(page,/<button type="button" disabled[^>]*>Start produksjon<\/button>/);
 assert.match(page,/<button type="button" disabled[^>]*>Stopp<\/button>/);
 assert.match(page,/Ingen bilder bestilles/);
});

test('hosted rehearsal entry uses fixed GitHub workflow and clearly describes simulation',async()=>{
 const page=await readFile(new URL('../bildefabrikken.html',import.meta.url),'utf8');
 assert.match(page,/id="bf-hosted-open" href="https:\/\/github\.com\/EchoNetAHA\/AHA-EchoNet\/actions\/workflows\/aha-bildefabrikken-rehearsal\.yml" target="_blank" rel="noopener noreferrer"/);
 assert.match(page,/starter ikke en jobb automatisk/);
 assert.match(page,/Ordinære Actions-minutter kan påløpe/);
 assert.match(page,/grenen main/);
});

test('published Fysen inventory loads from fixed relative path and is planning only',async()=>{
 const snapshot=JSON.parse(await readFile(new URL('../data/bildefabrikken/fysen.json',import.meta.url),'utf8'));
 const calls=[];
 const inv=await loadProjectInventory('fysen',{fetchImpl:async(path,opts)=>{calls.push({path,opts});return new Response(JSON.stringify(snapshot));}});
 assert.equal(inv.revision,'ee7e134dfd71b9e7fa4c4d0e5d27f0eddcdd0ccb');
 assert.equal(inv.rows.length,301);assert.equal(inv.rows.filter(r=>r.action==='review-new').length,197);
 assert.equal(inv.rows.filter(r=>r.action==='recover').length,60);assert.equal(inv.rows.filter(r=>r.action==='preserve').length,44);
 assert.equal(snapshot.candidates.length,0);assert.equal(snapshot.productionEnabled,false);
 assert.equal(calls[0].path,'data/bildefabrikken/fysen.json');assert.equal(calls[0].opts.credentials,'omit');assert.equal(calls[0].opts.redirect,'error');
 await assert.rejects(loadProjectInventory('historygo',{fetchImpl:async()=>{throw Error('must not fetch');}}),/ikke tilgjengelig/);
});
test('published inventory rejects unavailable or production-enabled records',async()=>{
 await assert.rejects(loadProjectInventory('fysen',{fetchImpl:async()=>new Response('',{status:404})}));
 await assert.rejects(loadProjectInventory('fysen',{fetchImpl:async()=>new Response(JSON.stringify({...data(),productionEnabled:true}))}));
});

test('197 Fysen review IDs form non-overlapping packages, excluding protected candidates',async()=>{
 const source=JSON.parse(await readFile(new URL('../data/bildefabrikken/fysen.json',import.meta.url),'utf8'));
 const inv=readInventory(source,'fysen');
 const first=selectReviewPackage(inv,100,1),second=selectReviewPackage(inv,100,2);
 assert.equal(first.rows.length,100);assert.equal(second.rows.length,97);
 assert.equal(first.totalPackages,2);assert.equal(new Set([...first.rows,...second.rows].map(r=>r.id)).size,197);
 assert.ok([...first.rows,...second.rows].every(r=>r.action==='review-new'));
 const packages=Array.from({length:10},(_,i)=>selectReviewPackage(inv,20,i+1));
 assert.deepEqual(packages.map(p=>p.rows.length),[20,20,20,20,20,20,20,20,20,17]);
 assert.throws(()=>selectReviewPackage(inv,100,3));assert.throws(()=>selectReviewPackage(inv,0,1));
});
test('selected package survives zero budget as review-only IDs; payable estimate is restricted to chosen package',()=>{
 const inv=readInventory(data(),'fysen');
 const p=createLocalPlan({...settings,count:1,packageNumber:2,budget:0},inv);
 assert.deepEqual(p.selectedIds,['d']);assert.deepEqual(p.reviewIds,[]);assert.equal(p.productionEnabled,false);
 const q=createLocalPlan({...settings,count:1,packageNumber:2,budget:0.1},inv);
 assert.deepEqual(q.reviewIds,['d']);assert.equal(q.packageNumber,2);
});

test('Runway planning price is derived from verified model format and quality',()=>{
 assert.equal(projectBasePrice('fysen','runway','low'),0.02);
 assert.equal(projectBasePrice('fysen','runway','medium'),0.04);
 assert.equal(projectBasePrice('fysen','runway','high'),0.16);
 assert.equal(projectBasePrice('fysen','openai','high'),0);
 assert.equal(projectBasePrice('historygo','runway','high'),0.06);
});
