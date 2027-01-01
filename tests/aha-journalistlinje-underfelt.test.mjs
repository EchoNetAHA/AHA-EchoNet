import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateCurriculum,createPlan,validatePlan,filterFields} from '../js/ahaJournalistlinje.mjs';
const data=JSON.parse(readFileSync(new URL('../knowledge/journalistlinje.json',import.meta.url)));
const options={title:'Øvingsplan',fieldIds:['bolig'],caseTypeId:'trend',genre:'Nyhetsartikkel',rhythm:'Løpende sak'};
test('alle 72 underfelt har gyldig forelder og sakstype og kan brukes i en plan',()=>{
 validateCurriculum(data);let n=0;
 for(const f of data.fields)for(const s of f.subfields){const p=createPlan(data,{...options,fieldIds:[f.id],caseTypeId:s.caseTypeIds[0],subfieldIds:[s.id]});assert.deepEqual(validatePlan(JSON.parse(JSON.stringify(p)),data).subfieldIds,[s.id]);n++;}
 assert.equal(n,72);assert.equal(data.fields.length,36);
});
test('eldre saksplaner uten underfelt beholdes',()=>{const p=createPlan(data,options);delete p.subfieldIds;assert.equal(validatePlan(p,data),p);});
test('underfelt fra feil saksfelt eller feil sakstype avvises',()=>{
 const p=createPlan(data,options);p.subfieldIds=['politikk-valgordning'];assert.throws(()=>validatePlan(p,data),/Underfelt/);
 p.subfieldIds=['bolig-leiemarked'];p.caseTypeId='valg';assert.throws(()=>validatePlan(p,data),/Underfelt/);
});
test('dupliserte underfelt og brutte typekoblinger avvises',()=>{
 const d=structuredClone(data);d.fields[0].subfields.push(structuredClone(d.fields[0].subfields[0]));assert.throws(()=>validateCurriculum(d));
 const e=structuredClone(data);e.fields[0].subfields[0].caseTypeIds=['ukjent'];assert.throws(()=>validateCurriculum(e));
});
test('underfeltnavn og spørsmål er søkbare',()=>{assert.ok(filterFields(data,'leiemarked').some(f=>f.id==='bolig'));assert.equal(filterFields(data,'zzzz-ingen-treff').length,0);});
