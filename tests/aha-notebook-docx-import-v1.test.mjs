import test from 'node:test';
import assert from 'node:assert/strict';
import {exportNotebookDocx} from '../js/ahaNotebookDocx.mjs';
import * as core from '../js/ahaNotebookCore.mjs';
import {readDocxPackage} from '../js/ahaNotebookDocxImport.mjs';
const owner='test-private-owner',timestamp='2026-12-26T00:00:00Z';
let s=core.createWorkspace(owner);s=core.createNotebook(s,{ownerId:owner,id:'book',title:'Test'});
s=core.saveDocument(s,{ownerId:owner,expectedRevision:0,now:timestamp,document:{id:'note',notebookId:'book',title:'Word',blocks:[{type:'paragraph',runs:[{text:'Hello <&>',marks:['bold']}]}]}});
const bytes=exportNotebookDocx(s,{ownerId:owner,id:'note'});
const copy=()=>bytes.slice();
test('read native Word ZIP with validated central/local headers and CRC',async()=>{
 const parts=await readDocxPackage(bytes);
 assert.ok(parts.has('word/document.xml'));assert.ok(parts.has('[Content_Types].xml'));
 assert.match(new TextDecoder().decode(parts.get('word/document.xml')),/Hello &lt;&amp;&gt;/);
});
test('reject corrupt ZIP, traversal, encryption, size mismatch and wrong CRC without parser or partial output',async()=>{
 await assert.rejects(()=>readDocxPackage(Uint8Array.from([1,2,3])),/invalid_zip/);
 const crc=copy();crc[90]^=1;await assert.rejects(()=>readDocxPackage(crc),/invalid_zip|corrupt_zip|invalid_zip_path/);
 const enc=copy();new DataView(enc.buffer).setUint16(6,0x801,true);await assert.rejects(()=>readDocxPackage(enc),/unsupported_zip|invalid_zip/);
 const badsize=copy();new DataView(badsize.buffer).setUint32(22,0xffffffff,true);await assert.rejects(()=>readDocxPackage(badsize),/invalid_zip|unsupported_zip|zip_size_limit/);
 const travers=copy();travers[30]=46;travers[31]=46;travers[32]=47;await assert.rejects(()=>readDocxPackage(travers),/invalid_zip|invalid_zip_path/);
});
test('central-directory path traversal, declared oversized inflation and a forged matching header CRC are rejected',async()=>{
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),central=view.getUint32(bytes.length-22+16,true);
 const path=copy();path[central+46]=46;path[central+47]=46;path[central+48]=47;await assert.rejects(()=>readDocxPackage(path),/invalid_zip_path/);
 const blowup=copy();new DataView(blowup.buffer).setUint32(central+24,16*1024*1024,true);await assert.rejects(()=>readDocxPackage(blowup),/zip_size_limit/);
 const crc=copy(),cv=new DataView(crc.buffer),forged=(cv.getUint32(central+16,true)+1)>>>0;
 cv.setUint32(central+16,forged,true);cv.setUint32(14,forged,true);await assert.rejects(()=>readDocxPackage(crc),/corrupt_zip/);
});
