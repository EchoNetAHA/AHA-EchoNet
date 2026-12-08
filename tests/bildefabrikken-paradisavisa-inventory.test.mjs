import test from 'node:test';
import assert from 'node:assert/strict';
import {importParadisavisaInventory,validateEditorialBrief} from '../scripts/bildefabrikken-paradisavisa-inventory.mjs';
const revision='a'.repeat(40);
const fixture=()=>[{arbeidsflyt:'fortlopende',artikler:[{id:'article-a',tittel:'Article A',artikkel:'utkast/2026-12-01/a.html',bilde:'utkast/2026-12-01/bilder/a.webp',status:'publisert'},{id:'article-b',tittel:'Article B',artikkel:'utkast/2026-12-01/b.html',status:'utkast'}]},{schemaVersion:1,sourceCommit:revision,sourceNotices:3,alreadyIntegrated:1,queue:[{id:'notis-a',title:'Notice A',file:'notiser.json',imagePath:'bilder/notiser/notis-a.webp',status:'github-ready',localImage:{bytes:100,sha256:'b'.repeat(64),gitSha1:revision}},{id:'notis-b',title:'Notice B',file:'sport-notiser.json',imagePath:'bilder/notiser/notis-b.webp',status:'pending'}]}];
test('preserve image references and ready candidates; never authorize generation from missing metadata',()=>{
 const [a,n]=fixture(),r=importParadisavisaInventory(a,n,{revision,externalHolds:['notis-b']});
 assert.deepEqual(r.rows.map(x=>x.action),['verify-existing','review-new','recover-or-verify','recover-or-verify']);
 assert.deepEqual(r.reviewQueue.map(x=>x.id),['article-b']);assert.equal(r.productionEnabled,false);assert.deepEqual(r.candidates,[]);
});
test('fails on wrong totals, unsafe paths, unknown status, duplicate ID and missing ready evidence',()=>{
 for(const mutate of [(a,n)=>n.sourceNotices++,(a,n)=>a.artikler[0].bilde='../outside.webp',(a,n)=>n.queue[0].status='unknown',(a,n)=>a.artikler[1].id='article-a',(a,n)=>delete n.queue[0].localImage]){
  const [a,n]=fixture();mutate(a,n);assert.throws(()=>importParadisavisaInventory(a,n,{revision}));
 }
});
test('archived article never enters new production queue',()=>{
 const [a,n]=fixture();a.artikler[1].status='arkivert';
 const r=importParadisavisaInventory(a,n,{revision});assert.equal(r.rows[1].action,'preserve-archive');
});
test('brief requires exact source hash, grounded motifs, three prior image reviews and preservation',()=>{
 const h='a'.repeat(64),b={articleSha256:h,fullTextRead:true,motifs:[{motif:'Specific object',articleAnchor:'paragraph 3'}],previousImageReviews:['b','c','d'].map(x=>({imageSha256:x.repeat(64),medium:'ink',composition:'scene',perspective:'side',palette:'blue'})),medium:'gouache',composition:'closeup',perspective:'overhead',palette:'muted red',prompt:'Specific scene',preserveExisting:true};
 assert.equal(validateEditorialBrief(b,{articleHash:h}),true);
 for(const changes of [{fullTextRead:false},{motifs:[]},{previousImageReviews:b.previousImageReviews.slice(0,2)},{preserveExisting:false},{articleSha256:'e'.repeat(64)}])assert.throws(()=>validateEditorialBrief({...b,...changes},{articleHash:h}));
});
test('accepts canonical archived notices but rejects arbitrary archive paths',()=>{const [a,n]=fixture();n.queue[1].file='arkiv/notiser-2025-10.json';assert.equal(importParadisavisaInventory(a,n,{revision}).rows[3].source,n.queue[1].file);n.queue[1].file='arkiv/../notiser.json';assert.throws(()=>importParadisavisaInventory(a,n,{revision}));});
