import assert from 'node:assert/strict';
import {test} from 'node:test';
import {writeFileSync} from 'node:fs';
import * as core from '../js/ahaNotebookCore.mjs';
import * as exporter from '../js/ahaNotebookDocx.mjs';
const owner='private-owner-not-for-export', now='2026-12-26T00:00:00Z';
const p=(text,extra={})=>({type:'paragraph',runs:[{text,marks:[]}],...extra});
const blocks=[
 {type:'heading',level:2,runs:[{text:'Historie & læring <tekst>',marks:['bold','italic']}]},
 {type:'paragraph',align:'center',runs:[{text:' A&B\nNeste\tlinje ',marks:['bold','italic','underline','strike','superscript','code'],fontSize:14,color:'#123456'},{text:'Fonte',marks:[],href:'https://example.org/?a=1&b=2'}]},
 {type:'list',ordered:true,items:[{blocks:[p('Første'),{type:'list',ordered:false,items:[{blocks:[p('Underpunkt')]}]}]},{blocks:[p('Andre')]}]},
 {type:'table',rows:[[{blocks:[p('A1')]},{blocks:[p('B1')]}],[{blocks:[p('A2')]},{blocks:[p('B2')]}]]},
 {type:'quote',runs:[{text:'Citação',marks:[]}]},{type:'rule'}
];
function workspace(body=blocks){
 let s=core.createWorkspace(owner);s=core.createNotebook(s,{ownerId:owner,id:'secret-book-id',title:'Secret book'});
 return core.saveDocument(s,{ownerId:owner,expectedRevision:0,now,document:{id:'demo',notebookId:'secret-book-id',title:'Dokument – São José',blocks:body}});
}
function unpack(bytes){
 assert.ok(bytes instanceof Uint8Array);let view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),off=0,parts={};
 while(view.getUint32(off,true)===0x04034b50){
  assert.equal(view.getUint16(off+8,true),0,'stored ZIP entries');let size=view.getUint32(off+18,true),n=view.getUint16(off+26,true),x=view.getUint16(off+28,true);
  let key=new TextDecoder().decode(bytes.subarray(off+30,off+30+n)),start=off+30+n+x;
  assert.ok(!Object.hasOwn(parts,key));parts[key]=new TextDecoder().decode(bytes.subarray(start,start+size));off=start+size;
 }
 assert.equal(view.getUint32(off,true),0x02014b50);assert.equal(view.getUint32(bytes.length-22,true),0x06054b50);return parts;
}
test('one owner-selected rich document exports as OOXML with native structures, no private metadata',()=>{
 const s=workspace(),before=JSON.stringify(s);
 const bytes=exporter.exportNotebookDocx(s,{ownerId:owner,id:'demo'}),parts=unpack(bytes),xml=parts['word/document.xml'];
 for(const k of ['[Content_Types].xml','_rels/.rels','word/document.xml','word/styles.xml','word/numbering.xml','word/_rels/document.xml.rels'])assert.ok(parts[k],k);
 for(const value of ['Dokument – São José','Historie &amp; læring &lt;tekst&gt;','w:val="Heading2"','<w:jc w:val="center"','<w:b/>','<w:i/>','<w:u','<w:strike/>','<w:vertAlign w:val="superscript"','<w:sz w:val="28"','<w:color w:val="123456"','<w:br/>','<w:tab/>','<w:hyperlink','<w:numPr>','<w:tbl>','Citação','<w:pBdr>'])assert.ok(xml.includes(value),value);
 assert.match(parts['word/_rels/document.xml.rels'],/https:\/\/example\.org\/\?a=1&amp;b=2/);
 assert.match(parts['word/numbering.xml'],/w:val="decimal"/);assert.match(parts['word/numbering.xml'],/w:val="bullet"/);
 const all=Object.values(parts).join('');for(const v of [owner,'secret-book-id','Secret book','vbaProject','attachedTemplate','oleObject'])assert.ok(!all.includes(v),v);
 assert.equal(JSON.stringify(s),before);
 if(process.env.AHA_DOCX_TEST_OUTPUT)writeFileSync(process.env.AHA_DOCX_TEST_OUTPUT,bytes);
});
test('foreign owner, unknown document and attachment fail explicitly',()=>{
 const s=workspace();
 assert.throws(()=>exporter.exportNotebookDocx(s,{ownerId:'other',id:'demo'}),/owner_mismatch/);
 assert.throws(()=>exporter.exportNotebookDocx(s,{ownerId:owner,id:'missing'}),/document_missing/);
 assert.throws(()=>exporter.exportNotebookDocx(workspace([{type:'attachment',kind:'image',assetId:'private-id',alt:'Bilde'}]),{ownerId:owner,id:'demo'}),/unsupported_attachment/);
});
test('invalid XML characters and active URL scheme are rejected',()=>{
 assert.throws(()=>exporter.exportNotebookDocx(workspace([p('bad\0text')]),{ownerId:owner,id:'demo'}),/invalid_xml_character/);
 const s=workspace();s.documents[0].blocks[0].runs[0].href='javascript:alert(1)';
 assert.throws(()=>exporter.exportNotebookDocx(s,{ownerId:owner,id:'demo'}),/invalid_link/);
});
test('the synthetic workbench exposes an explicit DOCX export action',async()=>{
 const {readFile}=await import('node:fs/promises');
 const html=await readFile(new URL('../notes-workbench.html',import.meta.url),'utf8');
 const ui=await readFile(new URL('../js/ahaNotebookWorkbench.mjs',import.meta.url),'utf8');
 assert.match(html,/<button id="exportDocx" type="button">Word \(\.docx\)<\/button>/);
 assert.match(ui,/\$\('exportDocx'\)\.onclick=/);
 assert.match(ui,/exportNotebookDocx\(state,\{ownerId:OWNER,id:d\.id\}\)/);
});
