import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {inspectPng,evaluateTechnical,auditOriginalArchive,crc32} from '../scripts/bildefabrikken-quality.mjs';
import {createOriginalArchive} from '../scripts/bildefabrikken-archive.mjs';
const signature=Buffer.from('89504e470d0a1a0a','hex');
function chunk(type,data){
 const body=Buffer.concat([Buffer.from(type),data]),head=Buffer.alloc(4),tail=Buffer.alloc(4);
 head.writeUInt32BE(data.length);tail.writeUInt32BE(crc32(body));return Buffer.concat([head,body,tail]);
}
function png({kind='center',filter=0,level=6}={}){
 const width=1024,height=1024,channels=4,stride=width*channels;
 const header=Buffer.alloc(13);header.writeUInt32BE(width,0);header.writeUInt32BE(height,4);header[8]=8;header[9]=6;
 const raw=Buffer.alloc((stride+1)*height);
 for(let y=0;y<height;y++){
  const off=y*(stride+1);raw[off]=filter;
  for(let x=0;x<width;x++){
   const visible=kind==='opaque'||(kind==='edge'&&x<10)||(kind==='center'&&x>=100&&x<200&&y>=100&&y<200);
   const j=off+1+x*4;raw[j]=visible?200:0;raw[j+3]=visible?255:0;
  }
  if(filter===1)for(let i=stride-1;i>=channels;i--)raw[off+1+i]=(raw[off+1+i]-raw[off+1+i-channels])&255;
 }
 return Buffer.concat([signature,chunk('IHDR',header),chunk('IDAT',deflateSync(raw,{level})),chunk('IEND',Buffer.alloc(0))]);
}
test('fully decodes transparent image and measures actual subject bounds',()=>{
 const m=inspectPng(png(),'1024x1024');
 assert.equal(m.alpha.opaque,10000);assert.equal(m.alpha.transparent,1048576-10000);
 assert.deepEqual(m.bounds,{minX:100,minY:100,maxX:199,maxY:199});assert.equal(m.touchesEdge,false);
 assert.equal(evaluateTechnical(m,'transparent').status,'technical-pass');
 assert.equal(evaluateTechnical(m,'opaque').status,'technical-fail');
});
test('rejects corrupt CRC, truncated stream and invalid filters',()=>{
 const bytes=png();const corrupt=Buffer.from(bytes);corrupt[45]^=1;
 assert.throws(()=>inspectPng(corrupt,'1024x1024'),/CRC/);
 assert.throws(()=>inspectPng(bytes.subarray(0,-1),'1024x1024'));
 assert.throws(()=>inspectPng(png({filter:5}),'1024x1024'),/filter/);
});
test('same decoded pixels detected despite PNG encoding changes',()=>{
 const a=inspectPng(png({level:1}),'1024x1024'),b=inspectPng(png({filter:1,level:9}),'1024x1024');
 assert.notEqual(a.fileSha256,b.fileSha256);assert.equal(a.pixelSha256,b.pixelSha256);
});
test('flags empty, opaque and edge-touching transparent images',()=>{
 const status=(kind)=>evaluateTechnical(inspectPng(png({kind}),'1024x1024'),'transparent');
 assert.equal(status('empty').status,'technical-fail');
 assert.ok(status('opaque').issues.includes('no-fully-transparent-pixels'));
 assert.deepEqual(status('edge').warnings,['visible-pixels-touch-edge']);
});
test('archive audit preserves originals, detects exact duplicates, and never approves publication',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'aha-image-quality-'));
 try{
  const archive=createOriginalArchive(dir),bytes=png();
  for(const taskId of ['task-a','task-b'])await archive.store({bytes,provider:'openai',model:'test-model',size:'1024x1024'},{taskId,assetId:'aha:'+taskId});
  const report=await auditOriginalArchive(dir,{'task-a':'transparent','task-b':'transparent'});
  assert.equal(report.rows[0].status,'technical-pass');assert.equal(report.rows[1].status,'technical-review');
  assert.equal(report.rows[1].fileDuplicateOf,'task-a');assert.equal(report.rows[1].pixelDuplicateOf,'task-a');
  assert.equal(report.publicationApproved,false);assert.ok(report.rows.every(r=>!r.visualApproval));
  assert.deepEqual(await readFile(join(dir,'task-b','original.png')),bytes);
  await writeFile(join(dir,'task-b','original.png'),Buffer.from('corrupt'));
  const second=await auditOriginalArchive(dir,{'task-a':'transparent','task-b':'transparent'});
  assert.match(second.rows[1].issues[0],/hash or length/);
 }finally{await rm(dir,{recursive:true,force:true})}
});
test('requires explicit background expectation and handles unsupported encoding safely',()=>{
 const m=inspectPng(png(),'1024x1024');assert.throws(()=>evaluateTechnical(m,null),/background/);
 const b=png(),head=Buffer.from(b.subarray(16,29));head[8]=16;
 const unsupported=Buffer.concat([signature,chunk('IHDR',head),b.subarray(33)]);
 assert.throws(()=>inspectPng(unsupported,'1024x1024'),/Unsupported PNG/);
});
