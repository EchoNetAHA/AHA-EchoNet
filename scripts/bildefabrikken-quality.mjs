// Offline PNG QA: bounded 8-bit RGB/RGBA decoding, CRC, pixel hash and alpha statistics.
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { readFile, readdir, lstat, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkPng, MAX_IMAGE_BYTES } from './bildefabrikken-archive.mjs';
const ID=/^[a-z0-9][a-z0-9_-]{0,95}$/;
const sha256=b=>createHash('sha256').update(b).digest('hex');
const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
export function crc32(buf){let c=0xffffffff;for(const b of buf)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function requireValue(ok,msg){if(!ok)throw new Error(msg);}
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
export function inspectPng(bytes,size){
 checkPng(bytes,size);
 const width=bytes.readUInt32BE(16),height=bytes.readUInt32BE(20);
 const bitDepth=bytes[24],colorType=bytes[25],channels=colorType===6?4:3;
 requireValue(bitDepth===8&&[2,6].includes(colorType)&&bytes[26]===0&&bytes[27]===0&&bytes[28]===0,'Unsupported PNG encoding; manual decoder review required');
 requireValue(width*height<=8_000_000,'Pixel limit exceeded');
 const chunks=[];let offset=8,ended=false,sawData=false,closedData=false;
 while(offset<bytes.length){
  requireValue(offset+12<=bytes.length,'Truncated PNG chunk');
  const n=bytes.readUInt32BE(offset),end=offset+12+n;
  requireValue(end<=bytes.length,'Truncated PNG chunk data');
  const type=bytes.toString('ascii',offset+4,offset+8);
  requireValue(/^[A-Za-z]{4}$/.test(type),'Invalid PNG chunk type');
  requireValue(crc32(bytes.subarray(offset+4,end-4))===bytes.readUInt32BE(end-4),'PNG CRC mismatch');
  if(type==='IHDR')requireValue(offset===8&&n===13,'Invalid IHDR');
  else if(type==='IDAT'){requireValue(!closedData,'Nonconsecutive IDAT');sawData=true;chunks.push(bytes.subarray(offset+8,end-4));}
  else if(type==='IEND'){requireValue(n===0&&sawData&&end===bytes.length,'Invalid IEND');ended=true;}
  else{
   if(sawData)closedData=true;
   requireValue(type!=='tRNS'&&!['acTL','fcTL','fdAT'].includes(type),'Unsupported transparency or animation encoding');
   requireValue(type==='PLTE'||type[0]===type[0].toLowerCase(),'Unsupported critical chunk');
  }
  offset=end;
 }
 requireValue(ended,'Missing PNG end');
 const stride=width*channels,expected=(stride+1)*height;
 const inflated=inflateSync(Buffer.concat(chunks),{maxOutputLength:expected});
 requireValue(inflated.length===expected,'Invalid decoded byte length');
 const hash=createHash('sha256').update(width+'x'+height+':');
 let prev=Buffer.alloc(stride),row=Buffer.alloc(stride),rgba=Buffer.alloc(width*4);
 let transparent=0,partial=0,opaque=0,minX=width,minY=height,maxX=-1,maxY=-1;
 for(let y=0;y<height;y++){
  const base=y*(stride+1),filter=inflated[base];
  requireValue(filter<=4,'Invalid PNG filter');
  for(let i=0;i<stride;i++){
   const left=i>=channels?row[i-channels]:0,up=prev[i],upperLeft=i>=channels?prev[i-channels]:0;
   const predictor=filter===0?0:filter===1?left:filter===2?up:filter===3?Math.floor((left+up)/2):paeth(left,up,upperLeft);
   row[i]=(inflated[base+1+i]+predictor)&255;
  }
  for(let x=0;x<width;x++){
   const i=x*channels,j=x*4,a=channels===4?row[i+3]:255;
   // Canonicalize invisible RGB for identical visible pixel comparison.
   rgba[j]=a?row[i]:0;rgba[j+1]=a?row[i+1]:0;rgba[j+2]=a?row[i+2]:0;rgba[j+3]=a;
   if(a===0)transparent++;else if(a===255)opaque++;else partial++;
   if(a>0){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
  }
  hash.update(rgba);[prev,row]=[row,prev];
 }
 return {width,height,fileSha256:sha256(bytes),pixelSha256:hash.digest('hex'),alpha:{transparent,partial,opaque},bounds:maxX<0?null:{minX,minY,maxX,maxY},touchesEdge:maxX>=0&&(minX===0||minY===0||maxX===width-1||maxY===height-1)};
}
export function evaluateTechnical(metrics,background){
 requireValue(['transparent','opaque'].includes(background),'Explicit expected background required');
 const issues=[],warnings=[];
 if(!metrics.bounds)issues.push('empty-image');
 if(background==='transparent'&&metrics.alpha.transparent===0)issues.push('no-fully-transparent-pixels');
 if(background==='opaque'&&(metrics.alpha.transparent||metrics.alpha.partial))issues.push('unexpected-transparency');
 if(background==='transparent'&&metrics.touchesEdge)warnings.push('visible-pixels-touch-edge');
 return {status:issues.length?'technical-fail':warnings.length?'technical-review':'technical-pass',issues,warnings,visualApproval:false};
}
async function readBounded(path,limit){
 const st=await lstat(path);
 requireValue(st.isFile()&&!st.isSymbolicLink()&&st.size<=limit,'Unsafe or oversized archive file');
 const bytes=await readFile(path);requireValue(bytes.length<=limit,'Archive file exceeds limit');return bytes;
}
export async function auditOriginalArchive(root,expectations){
 requireValue(expectations&&typeof expectations==='object'&&!Array.isArray(expectations),'Expected background map required');
 const base=resolve(root),entries=await readdir(base,{withFileTypes:true});
 const rows=[],hashes=new Map(),pixels=new Map();
 for(const entry of entries.sort((a,b)=>a.name.localeCompare(b.name))){
  if(!entry.isDirectory()||!ID.test(entry.name))continue;
  const taskId=entry.name,folder=join(base,taskId);
  try{
   const m=JSON.parse(await readBounded(join(folder,'metadata.json'),65536));
   requireValue(m.taskId===taskId&&typeof m.assetId==='string','Archive identity mismatch');
   const bytes=await readBounded(join(folder,'original.png'),MAX_IMAGE_BYTES);
   requireValue(m.bytes===bytes.length&&m.sha256===sha256(bytes),'Original hash or length mismatch');
   const metrics=inspectPng(bytes,m.requestedSize);
   requireValue(m.width===metrics.width&&m.height===metrics.height,'Metadata dimensions mismatch');
   const background=Object.hasOwn(expectations,taskId)?expectations[taskId]:null;
   const result=evaluateTechnical(metrics,background);
   const fileDuplicateOf=hashes.get(metrics.fileSha256)??null,pixelDuplicateOf=pixels.get(metrics.pixelSha256)??null;
   if(!fileDuplicateOf)hashes.set(metrics.fileSha256,taskId);
   if(!pixelDuplicateOf)pixels.set(metrics.pixelSha256,taskId);
   if(fileDuplicateOf||pixelDuplicateOf){result.warnings.push('identical-image');if(result.status==='technical-pass')result.status='technical-review';}
   rows.push({taskId,assetId:m.assetId,...metrics,...result,fileDuplicateOf,pixelDuplicateOf});
  }catch(error){rows.push({taskId,status:'technical-review',issues:[error.message],visualApproval:false});}
 }
 return {mode:'read-only-audit',rows,publicationApproved:false};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [,,root,expectationsFile,reportFile]=process.argv;
 requireValue(root&&expectationsFile&&reportFile,'Usage: node scripts/bildefabrikken-quality.mjs PRIVATE_ARCHIVE EXPECTATIONS.json REPORT.json');
 const report=await auditOriginalArchive(root,JSON.parse(await readFile(expectationsFile,'utf8')));
 await writeFile(reportFile,JSON.stringify(report,null,2),{flag:'wx',mode:0o600});
}
