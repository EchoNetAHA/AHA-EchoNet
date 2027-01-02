/* Browser-local, bounded DOCX reader. Never performs network requests, runs
 * document code, writes a notebook or imports unsupported content silently. */
import {documentText} from './ahaNotebookCore.mjs';
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const P='http://schemas.openxmlformats.org/package/2006/relationships';
const CT='http://schemas.openxmlformats.org/package/2006/content-types';
const MAX_COMPRESSED=16*1024*1024,MAX_EXPANDED=32*1024*1024,MAX_PART=8*1024*1024,MAX_ENTRIES=256;
const fail=code=>{throw Error(code);};
const decoder=new TextDecoder('utf-8',{fatal:true});
function decode(b){try{return decoder.decode(b);}catch{fail('invalid_zip_encoding');}}
function crc32(data){let n=0xffffffff;for(const byte of data){n^=byte;for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;}
function safePath(name){
 if(!name||name.startsWith('/')||/[\\:\u0000-\u001f\u007f]/.test(name))fail('invalid_zip_path');
 const parts=name.replace(/\/$/,'').split('/');
 if(parts.some(x=>!x||x==='.'||x==='..'))fail('invalid_zip_path');
}
async function unpackDeflate(compressed,expected){
 if(typeof DecompressionStream!=='function')fail('deflate_unavailable');
 let reader;try{reader=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();}catch{fail('deflate_unavailable');}
 const chunks=[];let total=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;
   if(total>expected||total>MAX_PART){await reader.cancel();fail('zip_size_limit');}chunks.push(value);}
 }catch(e){if(e?.message==='zip_size_limit')throw e;fail('corrupt_zip');}finally{reader.releaseLock();}
 if(total!==expected)fail('corrupt_zip');
 const result=new Uint8Array(total);let offset=0;for(const chunk of chunks){result.set(chunk,offset);offset+=chunk.length;}return result;
}
export async function readDocxPackage(input){
 const bytes=input instanceof Uint8Array?input:input instanceof ArrayBuffer?new Uint8Array(input):null;
 if(!bytes||bytes.length<22)fail('invalid_zip');if(bytes.length>MAX_COMPRESSED)fail('zip_size_limit');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),u16=o=>view.getUint16(o,true),u32=o=>view.getUint32(o,true);
 let end=-1;for(let o=bytes.length-22;o>=Math.max(0,bytes.length-65557);o--){if(u32(o)===0x06054b50&&o+22+u16(o+20)===bytes.length){end=o;break;}}
 if(end<0)fail('invalid_zip');
 const count=u16(end+10),centralSize=u32(end+12),centralStart=u32(end+16);
 if(u16(end+4)||u16(end+6)||u16(end+8)!==count||count===65535||!count||count>MAX_ENTRIES||centralSize===0xffffffff||centralStart===0xffffffff)fail('unsupported_zip');
 if(centralStart+centralSize!==end||centralStart>=end)fail('invalid_zip');
 let cursor=centralStart,total=0;const records=[],names=new Set();
 for(let i=0;i<count;i++){
  if(cursor+46>end||u32(cursor)!==0x02014b50)fail('invalid_zip');
  const flags=u16(cursor+8),method=u16(cursor+10),crc=u32(cursor+16),compressed=u32(cursor+20),size=u32(cursor+24);
  const n=u16(cursor+28),x=u16(cursor+30),comment=u16(cursor+32),disk=u16(cursor+34),local=u32(cursor+42);
  if(disk||(flags&~0x080e)!==0||![0,8].includes(method)||[compressed,size,local].includes(0xffffffff))fail('unsupported_zip');
  if(cursor+46+n+x+comment>end||!n||size>MAX_PART||compressed>MAX_COMPRESSED)fail('zip_size_limit');
  const name=decode(bytes.subarray(cursor+46,cursor+46+n));safePath(name);
  if(names.has(name))fail('invalid_zip_path');names.add(name);
  total+=size;if(total>MAX_EXPANDED)fail('zip_size_limit');
  if(local+30>centralStart||u32(local)!==0x04034b50||u16(local+6)!==flags||u16(local+8)!==method)fail('invalid_zip');
  const ln=u16(local+26),lx=u16(local+28),start=local+30+ln+lx,finish=start+compressed;
  if(start>centralStart||finish>centralStart||decode(bytes.subarray(local+30,local+30+ln))!==name)fail('invalid_zip');
  if(!(flags&8)&&(u32(local+14)!==crc||u32(local+18)!==compressed||u32(local+22)!==size))fail('invalid_zip');
  if(method===0&&compressed!==size)fail('invalid_zip');
  if(name.endsWith('/')&&(size||compressed))fail('invalid_zip');
  records.push({local,start,finish,name,method,size,crc});cursor+=46+n+x+comment;
 }
 if(cursor!==end)fail('invalid_zip');
 const ranges=[...records].sort((a,b)=>a.local-b.local);for(let i=1;i<ranges.length;i++)if(ranges[i].local<ranges[i-1].finish)fail('invalid_zip');
 const result=new Map();
 for(const q of records){
  if(q.name.endsWith('/'))continue;
  const compressed=bytes.subarray(q.start,q.finish),data=q.method===0?compressed.slice():await unpackDeflate(compressed,q.size);
  if(data.length!==q.size||crc32(data)!==q.crc)fail('corrupt_zip');
  result.set(q.name,data);
 }
 return result;
}
const child=(node,name,ns=W)=>Array.from(node?.children||[]).find(el=>el.namespaceURI===ns&&el.localName===name);
const children=(node,name,ns=W)=>Array.from(node?.children||[]).filter(el=>el.namespaceURI===ns&&(!name||el.localName===name));
const attr=(node,name,ns=W)=>node?.getAttributeNS(ns,name)??null;
const clean=v=>String(v??'').trim();
function enabled(el){return !!el&&!['0','false','off','none'].includes(clean(attr(el,'val')).toLowerCase());}
function safeHyperlink(v){
 if(typeof v!=='string'||v.length>3000||/[\u0000-\u001f\u007f]/.test(v))fail('unsafe_hyperlink');
 let u;try{u=new URL(v);}catch{fail('unsafe_hyperlink');}
 if(!['https:','http:','mailto:'].includes(u.protocol)||u.username||u.password)fail('unsafe_hyperlink');return v;
}
function parseXml(parts,name,parser,required=false){
 const bytes=parts.get(name);if(!bytes){if(required)fail('invalid_docx_package');return null;}
 let text;try{text=decoder.decode(bytes);}catch{fail('invalid_xml');}
 if(/<!DOCTYPE|<!ENTITY/i.test(text))fail('unsafe_xml');
 const doc=parser.parseFromString(text,'application/xml');
 if(doc.doctype||doc.documentElement?.localName==='parsererror'||doc.getElementsByTagName('parsererror').length)fail('invalid_xml');
 return doc.documentElement;
}
function inspectPackage(parts,parser){
 for(const name of parts.keys()){
  if(/^word\/(?:media\/|embeddings\/|activex\/|vbaProject|header\d*\.xml|footer\d*\.xml|footnotes\.xml|endnotes\.xml|comments[^/]*\.xml)/i.test(name))fail('unsupported_docx_content');
 }
 const types=parseXml(parts,'[Content_Types].xml',parser,true);
 if(types.namespaceURI!==CT||types.localName!=='Types')fail('invalid_docx_package');
 let mainType=null;
 for(const item of Array.from(types.children)){
  const type=item.getAttribute('ContentType')||'';
  if(/macroEnabled|vbaProject|oleObject|activeX/i.test(type))fail('unsupported_docx_content');
  if(item.getAttribute('PartName')==='/word/document.xml')mainType=type;
 }
 if(mainType!=='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml')fail('invalid_docx_package');
 const links=new Map();let rootTarget=false;
 for(const name of parts.keys()){
  if(!name.endsWith('.rels'))continue;
  const root=parseXml(parts,name,parser,true);
  if(root.namespaceURI!==P||root.localName!=='Relationships')fail('invalid_docx_package');
  const seen=new Set();
  for(const item of Array.from(root.children)){
   if(item.namespaceURI!==P||item.localName!=='Relationship')fail('invalid_docx_package');
   const id=item.getAttribute('Id'),type=item.getAttribute('Type'),target=item.getAttribute('Target'),mode=item.getAttribute('TargetMode');
   if(!id||!type||!target||seen.has(id))fail('invalid_docx_package');seen.add(id);
   if(name==='_rels/.rels'&&type===R+'/officeDocument'&&(!mode||mode==='Internal')&&target.replace(/^\//,'')==='word/document.xml')rootTarget=true;
   if(mode==='External'){
    if(name!=='word/_rels/document.xml.rels'||type!==R+'/hyperlink')fail('unsafe_external_relationship');
    links.set(id,safeHyperlink(target));
   }else if(mode&&mode!=='Internal')fail('invalid_docx_package');
  }
 }
 if(!rootTarget)fail('invalid_docx_package');return links;
}
function createReader(parts,parser,links,warnings){
 const styles=new Map(),abstracts=new Map(),numbers=new Map(),warn=code=>warnings.add(code);
 const styleRoot=parseXml(parts,'word/styles.xml',parser);
 for(const s of children(styleRoot,'style')){
  if(attr(s,'type')!=='paragraph')continue;const id=attr(s,'styleId');if(!id)continue;
  const p=child(s,'pPr'),n=child(p,'numPr');
  styles.set(id,{name:attr(child(s,'name'),'val')||id,base:attr(child(s,'basedOn'),'val'),numbering:n||null});
 }
 const numberingRoot=parseXml(parts,'word/numbering.xml',parser);
 for(const a of children(numberingRoot,'abstractNum')){
  const levels=new Map();for(const l of children(a,'lvl'))levels.set(Number(attr(l,'ilvl')),{format:attr(child(l,'numFmt'),'val'),start:attr(child(l,'start'),'val')});
  abstracts.set(attr(a,'abstractNumId'),levels);
 }
 for(const n of children(numberingRoot,'num')){
  numbers.set(attr(n,'numId'),{abstract:attr(child(n,'abstractNumId'),'val'),override:children(n,'lvlOverride').length>0});
 }
 function styleNum(id,seen=new Set()){
  if(!id||seen.has(id))return null;seen.add(id);const style=styles.get(id);return style?.numbering||styleNum(style?.base,seen);
 }
 function run(node,href){
  const props=child(node,'rPr'),marks=[],out={text:'',marks};
  for(const [tag,mark] of [['b','bold'],['i','italic'],['u','underline'],['strike','strike']])if(enabled(child(props,tag)))marks.push(mark);
  const underline=attr(child(props,'u'),'val');if(underline&&!['single','none','0','false','off'].includes(underline))warn('advanced_run_format_not_preserved');
  const vert=attr(child(props,'vertAlign'),'val');if(vert==='superscript'||vert==='subscript')marks.push(vert);
  const font=attr(child(props,'rFonts'),'ascii');if(font?.toLowerCase()==='consolas')marks.push('code');else if(font)warn('font_not_preserved');
  const size=attr(child(props,'sz'),'val');if(size!==null){const n=Number(size)/2;if(Number.isInteger(n)&&n>=8&&n<=72)out.fontSize=n;else warn('font_size_not_preserved');}
  const color=attr(child(props,'color'),'val');if(color&&/^[0-9A-Fa-f]{6}$/.test(color))out.color='#'+color.toUpperCase();else if(color&&color!=='auto')warn('color_not_preserved');
  if(child(props,'rStyle'))warn('character_style_not_preserved');
  const handled=new Set(['b','i','u','strike','vertAlign','rFonts','sz','szCs','color','rStyle','lang','noProof','rtl','bCs','iCs']);
  for(const el of children(props))if(!handled.has(el.localName))warn('advanced_run_format_not_preserved');
  for(const el of Array.from(node.children)){
   if(el.namespaceURI!==W)fail('unsupported_docx_content');
   switch(el.localName){
    case 'rPr':break;
    case 't':out.text+=el.textContent;break;
    case 'tab':out.text+='\t';break;
    case 'br':if(!attr(el,'type')||attr(el,'type')==='textWrapping')out.text+='\n';else fail('unsupported_page_break');break;
    case 'cr':out.text+='\n';break;
    case 'noBreakHyphen':out.text+='\u2011';break;
    case 'softHyphen':out.text+='\u00ad';break;
    case 'lastRenderedPageBreak':break;
    default:fail('unsupported_docx_content');
   }
  }
  if(href)out.href=href;
  return out;
 }
 function paragraph(node){
  const pr=child(node,'pPr'),styleId=attr(child(pr,'pStyle'),'val'),styleName=styles.get(styleId)?.name||styleId||'Normal';
  const label=styleName.replace(/\s+/g,'').toLowerCase(),heading=label.match(/^heading([1-6])$/),isTitle=label==='title';
  const b={type:heading?'heading':label==='quote'||label==='intensequote'?'quote':'paragraph',runs:[]};
  if(heading)b.level=Number(heading[1]);
  else if(isTitle)b.type='heading',b.level=1;
  else if(!['normal','bodytext','listparagraph','listbullet','listnumber','quote','intensequote'].includes(label))warn('paragraph_style_not_preserved');
  const allowedParagraph=new Set(['pStyle','numPr','jc','pBdr']);for(const el of children(pr))if(!allowedParagraph.has(el.localName))warn('advanced_paragraph_format_not_preserved');
  const a=attr(child(pr,'jc'),'val');if(a){const alignment={left:'left',center:'center',right:'right',both:'justify',start:'left',end:'right'}[a];if(alignment)b.align=alignment;else warn('paragraph_alignment_not_preserved');}
  for(const el of Array.from(node.children)){
   if(el.namespaceURI!==W)fail('unsupported_docx_content');
   if(el.localName==='pPr')continue;
   if(el.localName==='r'){b.runs.push(run(el));continue;}
   if(el.localName==='hyperlink'){
    const id=attr(el,'id',R),href=id?links.get(id):null;
    if(id&&!href)fail('unsafe_hyperlink');if(!href)warn('internal_bookmark_link_not_preserved');
    for(const r of Array.from(el.children)){if(r.namespaceURI!==W||r.localName!=='r')fail('unsupported_docx_content');b.runs.push(run(r,href));}
    continue;
   }
   if(['bookmarkStart','bookmarkEnd','proofErr'].includes(el.localName)){if(el.localName!=='proofErr')warn('bookmark_not_preserved');continue;}
   fail('unsupported_docx_content');
  }
  const num=child(pr,'numPr')||styleNum(styleId),numId=attr(child(num,'numId'),'val');
  let list=null;
  if(numId&&numId!=='0'){
   const level=Number(attr(child(num,'ilvl'),'val')||0),n=numbers.get(numId),lvl=abstracts.get(n?.abstract)?.get(level);
   if(!Number.isInteger(level)||level<0||level>8||!lvl||!['bullet','decimal'].includes(lvl.format))fail('unsupported_list_numbering');
   if(n.override||lvl.start&&lvl.start!=='1')warn('list_start_reset');
   list={numId,level,ordered:lvl.format==='decimal'};
  }
  if(!list&&child(child(pr,'pBdr'),'bottom')&&!b.runs.some(r=>r.text))return {block:{type:'rule'},list:null,isTitle:false};
  if(!b.runs.length)b.runs=[{text:'',marks:[]}];return {block:b,list,isTitle};
 }
 function table(node,depth){
  if(depth>12)fail('docx_structure_limit');
  const rows=[];
  for(const el of Array.from(node.children)){
   if(el.namespaceURI!==W)fail('unsupported_docx_content');
   if(['tblPr','tblGrid'].includes(el.localName))continue;
   if(el.localName!=='tr')fail('unsupported_docx_content');
   const row=[];
   for(const c of Array.from(el.children)){
    if(c.namespaceURI!==W)fail('unsupported_docx_content');if(c.localName==='trPr')continue;if(c.localName!=='tc')fail('unsupported_docx_content');
    const pr=child(c,'tcPr'),span=attr(child(pr,'gridSpan'),'val');
    if(child(pr,'vMerge')||child(pr,'hMerge')||span&&span!=='1')fail('unsupported_merged_table_cells');
    row.push({blocks:parseBlocks(c,depth+1,false).blocks});
   }
   if(!row.length||rows.length&&row.length!==rows[0].length)fail('unsupported_merged_table_cells');rows.push(row);
  }
  if(!rows.length)fail('invalid_docx_structure');return {type:'table',rows};
 }
 function parseBlocks(parent,depth=0,isRoot=false){
  if(depth>12)fail('docx_structure_limit');
  let title=null;const blocks=[],stack=[];
  for(const node of Array.from(parent.children)){
   if(node.namespaceURI!==W)fail('unsupported_docx_content');
   if(node.localName==='tcPr'&&!isRoot)continue;
   if(node.localName==='sectPr'&&isRoot){
    if(node!==parent.lastElementChild)fail('unsupported_section_break');
    const size=child(node,'pgSz'),margin=child(node,'pgMar');
    if(size&&(attr(size,'w')!=='11906'||attr(size,'h')!=='16838')||margin&&['top','right','bottom','left'].some(k=>attr(margin,k)!=='1440')||children(node).some(x=>!['pgSz','pgMar'].includes(x.localName)))warn('page_layout_not_preserved');
    continue;
   }
   if(node.localName==='tbl'){stack.length=0;blocks.push(table(node,depth+1));continue;}
   if(node.localName!=='p')fail('unsupported_docx_content');
   const {block,list,isTitle}=paragraph(node);
   if(isRoot&&isTitle&&!blocks.length&&!title&&!list){title=clean(block.runs.map(r=>r.text).join(''));continue;}
   if(!list){stack.length=0;blocks.push(block);continue;}
   const {level,numId,ordered}=list;
   while(stack.length&&stack.at(-1).level>level)stack.pop();
   if(stack.length&&stack.at(-1).level===level&&stack.at(-1).numId!==numId)stack.pop();
   let frame=stack.at(-1);
   if(!frame||frame.level!==level){
    if((frame&&level!==frame.level+1)||(!frame&&level!==0))fail('unsupported_orphan_list_level');
    const listBlock={type:'list',ordered,items:[]};
    if(frame){const last=frame.block.items.at(-1);if(!last)fail('unsupported_orphan_list_level');last.blocks.push(listBlock);}else blocks.push(listBlock);
    frame={level,numId,block:listBlock};stack.push(frame);
   }
   frame.block.items.push({blocks:[block]});
  }
  return {title,blocks};
 }
 return {parseBlocks};
}
export async function importNotebookDocx(input,{fallbackTitle='Importert Word-dokument',parser=typeof DOMParser==='function'?new DOMParser():null}={}){
 if(!parser?.parseFromString)fail('docx_parser_unavailable');
 const parts=await readDocxPackage(input),links=inspectPackage(parts,parser),doc=parseXml(parts,'word/document.xml',parser,true);
 if(doc.namespaceURI!==W||doc.localName!=='document')fail('invalid_docx_package');
 const body=child(doc,'body');if(!body)fail('invalid_docx_structure');
 const warnings=new Set(),{parseBlocks}=createReader(parts,parser,links,warnings);
 const parsed=parseBlocks(body,0,true),title=clean(parsed.title||fallbackTitle)||'Importert Word-dokument';
 if(title.length>500)fail('invalid_title');
 const blocks=parsed.blocks.length?parsed.blocks:[{type:'paragraph',runs:[{text:'',marks:[]}]}];
 documentText({blocks});return {title,blocks,warnings:[...warnings]};
}
