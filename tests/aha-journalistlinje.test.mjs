import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateCurriculum,validatePlan,createPlan,graphLayout,addNode,replaceNode,removeNode,filterFields} from '../js/ahaJournalistlinje.mjs';
const fixture=()=>JSON.parse(readFileSync(new URL('../knowledge/journalistlinje.json',import.meta.url)));
const data=validateCurriculum(fixture());
const fresh=(overrides={})=>createPlan(data,{fieldIds:['bolig'],caseTypeId:'vedtak',genre:'Nyhetsartikkel',rhythm:'Løpende sak',title:'Øvingssak',...overrides});
test('fagkartet skiller felt, sakstype, sjanger, metode og forløp',()=>{
 assert.equal(data.fields.length,36);assert.equal(data.caseTypes.length,30);
 assert.equal(data.templates.length,6);assert.equal(data.lessons.length,8);
 assert.ok(data.fields.every(f=>f.question&&f.sources&&f.followUp));
});
test('alle 1080 kombinasjoner av felt og sakstype gir gyldig tre',()=>{
 let count=0;
 for(const field of data.fields)for(const type of data.caseTypes){const p=fresh({fieldIds:[field.id],caseTypeId:type.id});assert.equal(validatePlan(p,data),p);assert.ok(graphLayout(p.nodes).edges.length);count++;}
 assert.equal(count,1080);
});
test('malene forgrener og samler artikler uten duplikater',()=>{
 for(const t of data.templates){const g=graphLayout(t.nodes);assert.ok(t.nodes.some(n=>n.parents.length===2));assert.equal(new Set(g.nodes.map(n=>n.id)).size,g.nodes.length);assert.ok(g.nodes.every(n=>n.status==='planlagt'));}
});
test('enkeltsak starter med én selvstendig artikkel',()=>{
 const p=fresh({rhythm:'Enkeltsak'});assert.equal(p.nodes.length,1);assert.deepEqual(p.nodes[0].parents,[]);
});
test('en sak kan dekke flere felt med stabile ID-er',()=>{
 assert.deepEqual(fresh({fieldIds:['bolig','helse']}).fieldIds,['bolig','helse']);
 assert.throws(()=>fresh({fieldIds:['bolig','bolig']}));assert.throws(()=>fresh({fieldIds:['ukjent']}));
});
test('redigering av koblinger avviser sirkel og bevarer opprinnelig plan',()=>{
 const p=fresh(),node={...p.nodes[0],parents:['a5']};assert.throws(()=>replaceNode(p,node,data),/sirkel/);assert.deepEqual(p.nodes[0].parents,[]);
});
test('ukjente foreldre og dupliserte ID-er avvises',()=>{
 const p=fresh();assert.throws(()=>addNode(p,{...p.nodes[0]},data));
 assert.throws(()=>addNode(p,{...p.nodes[0],id:'ny',parents:['ukjent']},data),/forgjenger/);
});
test('nye oppfølginger kan bygge på flere tidligere artikler',()=>{
 const p=fresh(),n={...p.nodes[0],id:'ny',parents:['a2','a3'],role:'oppfolging'};
 const next=addNode(p,n,data);assert.equal(next.nodes.length,p.nodes.length+1);assert.equal(p.nodes.length,5);
});
test('fjerning av forgjenger blokkeres; bladnode kan fjernes',()=>{
 const p=fresh();assert.throws(()=>removeNode(p,'a1',data),/koblingene/);assert.equal(removeNode(p,'a5',data).nodes.length,4);
});
test('eksport og import gir samme arbeidsplan og ingen publiseringsstatus',()=>{
 const p=fresh(),copy=validatePlan(JSON.parse(JSON.stringify(p)),data);assert.deepEqual(copy,p);
 copy.nodes[0].status='publisert';assert.throws(()=>validatePlan(copy,data),/artikkelplan/);
});
test('kontrolldato godtar ikke oppdiktede kalenderdatoer',()=>{
 const p=fresh();p.followUp.date='2026-02-30';assert.throws(()=>validatePlan(p,data),/dato/);p.followUp.date='2026-12-31';assert.equal(validatePlan(p,data),p);
});
test('filtrering finner temaer i tillegg til feltnavn',()=>{
 assert.ok(filterFields(data,'skole').some(f=>f.id==='utdanning'));assert.ok(filterFields(data,'MUSIKK').some(f=>f.id==='musikk'));assert.equal(filterFields(data,'zzzz-ingen-felt-zzzz').length,0);
});
test('fagregisteret avviser ukjent mal og overlappende felt-ID',()=>{
 const d=fixture();d.caseTypes[0].template='ukjent';assert.throws(()=>validateCurriculum(d),/mal/);
 const f=fixture();f.fields.push(structuredClone(f.fields[0]));assert.throws(()=>validateCurriculum(f),/ID/);
});
test('nettsiden lenkes fra eksisterende akademi uten å endre importarkivet',()=>{
 const home=readFileSync(new URL('../skrivekunstakademiet.html',import.meta.url),'utf8');assert.match(home,/href="journalistlinje.html"/);
 const ui=readFileSync(new URL('../js/ahaJournalistlinjeUI.mjs',import.meta.url),'utf8');assert.doesNotMatch(ui,/innerHTML|eval\(/);
});
