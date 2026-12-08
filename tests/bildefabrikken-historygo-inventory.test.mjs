import test from 'node:test';
import assert from 'node:assert/strict';
import {importHistoryGoMapLogos} from '../scripts/bildefabrikken-historygo-inventory.mjs';
const revision='a'.repeat(40),blob='b'.repeat(40);
const v=(id, suffix='')=>({placeId:id,placeFile:'data/places/'+id+'.json',canonicalName:id,src:'bilder/kart/steder/'+id+suffix+'.webp',gitBlob:blob,visualReview:{approved:false}});
const fixture=()=>({version:1,approved:[],candidates:[v('a'),v('b')],intakeVariants:[v('a','-v2'),{placeId:null,src:'bilder/kart/steder/unbound.webp',gitBlob:blob,visualReview:{approved:false}}]});
test('keeps multiple variants and blocks new production of existing candidates',()=>{
 const p=importHistoryGoMapLogos(fixture(),{revision,targets:[{id:'c',name:'C'},{id:'d',name:'D'}],externalHolds:['d']});
 assert.deepEqual(p.counts,{legacy:2,intake:2,variants:4,linkedPlaces:2,approved:0,unbound:1});
 assert.deepEqual(p.rows.map(r=>r.action),['review-existing','review-existing','review-new','recover']);
 assert.deepEqual(p.existing.map(r=>r.id),['a','b','d']);
 assert.equal(p.rows[0].variants.length,2);assert.deepEqual(p.candidates,[]);assert.equal(p.productionEnabled,false);
});
test('approval requires the exact reviewed blob and a geographic reference',()=>{
 const r=fixture(),a=r.intakeVariants[0];r.approved=[{placeId:'a',src:a.src}];
 assert.throws(()=>importHistoryGoMapLogos(r,{revision}),/approval/);
 a.visualReview={approved:true,reviewedGitBlob:blob,reference:'verified map'};
 assert.equal(importHistoryGoMapLogos(r,{revision}).rows[0].action,'preserve');
 a.gitBlob='c'.repeat(40);assert.throws(()=>importHistoryGoMapLogos(r,{revision}),/approval/);
});
test('fails on incomplete registry, duplicate path, conflicting identity and unbound approval',()=>{
 for(const mutate of [r=>delete r.intakeVariants,r=>r.intakeVariants.push(r.candidates[0]),r=>r.intakeVariants[0].canonicalName='Other',r=>r.intakeVariants[1].visualReview.approved=true]){
  const r=fixture();mutate(r);assert.throws(()=>importHistoryGoMapLogos(r,{revision}));
 }
});
test('rejects unknown holds, ambiguous target names, unsafe paths and absent revision',()=>{
 assert.throws(()=>importHistoryGoMapLogos(fixture()));
 assert.throws(()=>importHistoryGoMapLogos(fixture(),{revision,externalHolds:['z']}));
 assert.throws(()=>importHistoryGoMapLogos(fixture(),{revision,targets:[{id:'a',name:'Other'}]}));
 const r=fixture();r.candidates[0].placeFile='data/places/../outside.json';
 assert.throws(()=>importHistoryGoMapLogos(r,{revision}));
});
