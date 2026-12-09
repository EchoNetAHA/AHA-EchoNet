import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readInventory,createLocalPlan,loadProjectInventory,selectReviewPackage,buildChatGPTBrief,readOriginalReceipts,addOriginalReceipt,excludeLocalOriginals} from '../js/ahaBildefabrikken.mjs';
const data=()=>({project:'fysen',revision:'a'.repeat(40),productionEnabled:false,rows:[
 {project:'fysen',id:'a',name:'Existing',action:'preserve'},
 {project:'fysen',id:'b',name:'Recover',action:'recover'},
 {project:'fysen',id:'c',name:'New',action:'review-new'},
 {project:'fysen',id:'d',name:'New 2',action:'review-new'}
]});
const settings={project:'fysen',count:100,batchSize:3};
test('inventory import preserves review and recovery distinction',()=>{
 const r=readInventory(data(),'fysen');assert.equal(r.rows.length,4);assert.equal(r.rows[1].action,'recover');
});
test('invalid or duplicate inventory and wrong project fail closed',()=>{
 for(const change of [d=>d.productionEnabled=true,d=>d.revision='main',d=>d.rows[1].id='a',d=>d.rows[0].action='start',d=>d.rows[0].project='aha']){
  const d=data();change(d);assert.throws(()=>readInventory(d,'fysen'));
 }
 assert.throws(()=>readInventory(data(),'aha'));
});
test('ChatGPT plan includes only exact review motifs, no payment or API authorization',()=>{
 const p=createLocalPlan(settings,readInventory(data(),'fysen'));
 assert.deepEqual(p.selectedIds,['c','d']);assert.equal(p.mode,'chatgpt-handoff');assert.equal(p.productionEnabled,false);
 for(const field of ['apiKey','requests','budget','price','provider'])assert.equal(Object.hasOwn(p,field),false);
 const brief=buildChatGPTBrief(p);
 assert.match(brief,/ChatGPT-kvote/);assert.match(brief,/opptil 3 separate bilder/);
 assert.match(brief,/ingen hvit tallerken/);assert.match(brief,/Ikke bruk betalt API/);
 assert.ok(!brief.includes('"id": "a"'));assert.ok(!brief.includes('"id": "b"'));
 assert.throws(()=>createLocalPlan(settings,null));
 assert.throws(()=>createLocalPlan({...settings,batchSize:4},readInventory(data(),'fysen')));
});
test('Kunstrommet links to isolated panel and live controls remain disabled',async()=>{
 const studio=await readFile(new URL('../kunstrommet.html',import.meta.url),'utf8');
 const page=await readFile(new URL('../bildefabrikken.html',import.meta.url),'utf8');
 assert.match(studio,/href="bildefabrikken\.html"/);
 assert.match(page,/href="kunstrommet\.html"/);
   assert.match(page,/Ingen betalte API-bestillinger/);
 assert.match(page,/id="bf-prepare" disabled/);
 assert.match(page,/href="https:\/\/chatgpt\.com\/"/);
 assert.doesNotMatch(page,/id="bf-(price|budget|provider)"/);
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
 assert.equal(inv.revision,'2db5a0ff248576c0f2708955a665db931ac29fe3');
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
test('second package keeps only its selected IDs and exact style instructions',()=>{
 const inv=readInventory(data(),'fysen');
 const p=createLocalPlan({...settings,count:1,packageNumber:2},inv);
 assert.deepEqual(p.selectedIds,['d']);assert.equal(p.productionEnabled,false);
 assert.match(buildChatGPTBrief(p),/"id": "d"/);assert.equal(p.packageNumber,2);
});

test('local original receipts exclude exact IDs across revisions without claiming publication',()=>{
 const inv=readInventory(data(),'fysen');
 const meta={sha256:'a'.repeat(64),bytes:1000,width:1254,height:1254,mime:'image/png'};
 const rows=addOriginalReceipt([],inv,'c',meta);
 assert.equal(rows[0].status,'local-original-seen');assert.equal(rows[0].revision,inv.revision);
 assert.deepEqual(readOriginalReceipts(JSON.stringify(rows)),rows);
 const plan=createLocalPlan(settings,{...inv,revision:'b'.repeat(40)});
 const resumed=excludeLocalOriginals(plan,rows);
 assert.deepEqual(resumed.selectedIds,['d']);
 assert.equal(resumed.productionEnabled,false);
 assert.ok(!buildChatGPTBrief(resumed).includes('"id": "c"'));
 assert.throws(()=>addOriginalReceipt(rows,inv,'d',meta),/duplisert/);
 assert.throws(()=>addOriginalReceipt(rows,inv,'c',{...meta,sha256:'b'.repeat(64)}),/duplisert/);
 assert.throws(()=>addOriginalReceipt([],inv,'a',meta),/gjennomgangskø/);
 assert.throws(()=>addOriginalReceipt([],inv,'d',{...meta,width:0}),/Ugyldig/);
 assert.throws(()=>readOriginalReceipts('{"bad":true}'));
});
