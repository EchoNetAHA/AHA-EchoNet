import test from 'node:test';
import assert from 'node:assert/strict';
import {findNotebookText,replaceNotebookText} from '../js/ahaNotebookFindReplace.mjs';
const run=(text,marks=[],extra={})=>({text,marks,...extra});
const p=(...runs)=>({type:'paragraph',runs});
const plain=blocks=>blocks[0].runs.map(r=>r.text).join('');
test('literal case-insensitive Unicode search spans styled runs and reports exact non-overlapping offsets',()=>{
 const blocks=[p(run('São '),run('José',['bold']),run(' e SÃO JOSÉ. [x]'))];
 const hits=findNotebookText(blocks,'são josé');
 assert.deepEqual(hits.map(h=>[h.path,h.start,h.end,h.text]),[[[0],0,8,'São José'],[[0],11,19,'SÃO JOSÉ']]);
 assert.equal(findNotebookText(blocks,'são josé',{caseSensitive:true}).length,0);
 assert.equal(findNotebookText(blocks,'[x]').length,1);
 assert.equal(findNotebookText(blocks,'.').length,1);
 assert.equal(hits[0].before,'');assert.equal(hits[0].after,' e SÃO JOSÉ. [x]');
});
test('list and table cells searched independently; title, attachment and block boundaries excluded',()=>{
 const blocks=[p(run('ab')),{type:'list',ordered:false,items:[{blocks:[p(run('cd')),p(run('find'))]}]},{type:'table',rows:[[{blocks:[p(run('find'))]},{blocks:[p(run('end'))]}]]},{type:'attachment',kind:'image',assetId:'a',alt:'find'}];
 const hits=findNotebookText(blocks,'find');
 assert.equal(hits.length,2);assert.notDeepEqual(hits[0].path,hits[1].path);
 assert.equal(findNotebookText(blocks,'abcd').length,0);assert.equal(findNotebookText(blocks,'findend').length,0);
 const result=replaceNotebookText(blocks,'find','Erstatt',{indices:[1]});
 assert.equal(result.count,1);assert.equal(result.blocks[1].items[0].blocks[1].runs[0].text,'find');
 assert.equal(result.blocks[2].rows[0][0].blocks[0].runs[0].text,'Erstatt');assert.deepEqual(result.blocks[3],blocks[3]);
});
test('replace across mixed formatting preserves surrounding run style and avoids extending mixed hyperlinks',()=>{
 const A='https://example.test/a',B='https://example.test/b';
 const blocks=[p(run('before ',['italic']),run('foo',['bold'],{href:A,color:'#123456'}),run('bar afterward',['underline'],{href:B,fontSize:18}))];
 const before=structuredClone(blocks),result=replaceNotebookText(blocks,'foobar','ny');
 assert.equal(result.count,1);assert.deepEqual(result.blocks[0].runs,[run('before ',['italic']),run('ny',['bold'],{color:'#123456'}),run(' afterward',['underline'],{href:B,fontSize:18})]);
 assert.deepEqual(blocks,before);
 const common=[p(run('foo',['bold'],{href:A}),run('bar',[],{href:A}))];
 assert.deepEqual(replaceNotebookText(common,'foobar','min').blocks,[p(run('min',['bold'],{href:A}))]);
});
test('selected and all replacements are deterministic, literal and non-overlapping',()=>{
 const blocks=[p(run('aaaa [x] aa'))];
 assert.equal(findNotebookText(blocks,'aa').length,3);
 assert.equal(plain(replaceNotebookText(blocks,'aa','$&',{indices:[1]}).blocks),'aa$& [x] aa');
 assert.equal(plain(replaceNotebookText(blocks,'aa','').blocks),' [x] ');
 assert.equal(plain(replaceNotebookText([p(run('abc'))],'abc','').blocks),'');
 assert.deepEqual(replaceNotebookText([p(run('abc',['bold'],{href:'https://example.test'}))],'abc','').blocks,[p(run(''))]);
 assert.equal(replaceNotebookText(blocks,'aa','aa').count,0);
 assert.throws(()=>replaceNotebookText(blocks,'aa','b',{indices:[3]}),/invalid_match_selection/);
 assert.throws(()=>replaceNotebookText(blocks,'aa','b',{indices:[0,0]}),/invalid_match_selection/);
});
test('bounded input, too many hits and projected size fail closed before mutation',()=>{
 const b=[p(run('a'.repeat(1001)))];
 assert.throws(()=>findNotebookText(b,'a'),/too_many_matches/);
 assert.throws(()=>findNotebookText(b,''),/invalid_query/);
 assert.throws(()=>findNotebookText(b,'x'.repeat(257)),/invalid_query/);
 assert.throws(()=>replaceNotebookText(b,'b','x'.repeat(1001)),/invalid_replacement/);
 const large=[p(run('b'.repeat(1_999_999)+'a'))];
 assert.throws(()=>replaceNotebookText(large,'a','xx'),/replacement_size_limit/);
 assert.equal(large[0].runs[0].text.length,2_000_000);
});
test('deterministic mixed-run property test preserves the literal text and exact untouched source',()=>{
 let seed=192528;const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
 const alphabet=['a','b','Æ','ã','👩','🎓','\u200d','[',']','.',' '];
 for(let i=0;i<200;i++){
  const chars=Array.from({length:12+rand(40)},()=>alphabet[rand(alphabet.length)]);
  const text=chars.join(''),runs=[];let at=0;
  while(at<chars.length){const size=1+rand(5);runs.push(run(chars.slice(at,at+size).join(''),rand(2)?['bold']:['italic']));at+=size;}
  const query=chars.slice(rand(chars.length),chars.length).slice(0,1+rand(3)).join('');
  const blocks=[p(...runs)],saved=structuredClone(blocks),hits=findNotebookText(blocks,query,{caseSensitive:true});
  const expected=text.replaceAll(query,'§!');
  assert.equal(plain(replaceNotebookText(blocks,query,'§!',{caseSensitive:true}).blocks),expected);
  const chosen=hits[rand(hits.length)];assert.equal(plain(replaceNotebookText(blocks,query,'Z',{caseSensitive:true,indices:[hits.indexOf(chosen)]}).blocks),text.slice(0,chosen.start)+'Z'+text.slice(chosen.end));
  assert.deepEqual(blocks,saved);
 }
});
