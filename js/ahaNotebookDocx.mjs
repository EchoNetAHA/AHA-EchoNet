/* Browser-native, explicit DOCX export. No external fetch, macro, remote image,
 * notebook metadata or auth identity. AHA document model remains authoritative. */
import {exportDocument,documentText} from './ahaNotebookCore.mjs';
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG='http://schemas.openxmlformats.org/package/2006/relationships';
const CT='http://schemas.openxmlformats.org/package/2006/content-types';
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
export const DOCX_MIME='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MAX_ZIP=32*1024*1024;
const fail=code=>{throw new Error(code);};
function esc(value){
 if(typeof value!=='string')fail('invalid_xml_value');
 for(const c of value){const n=c.codePointAt(0);if(!(n===9||n===10||n===13||n>=32&&n<=0xd7ff||n>=0xe000&&n<=0xfffd||n>=0x10000&&n<=0x10ffff))fail('invalid_xml_character');}
 return value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
}
function textNodes(text){
 return text.split(/(\r\n|\r|\n|\t)/).map(t=>t==='\t'?'<w:tab/>':/^[\r\n]+$/.test(t)?'<w:br/>':'<w:t xml:space="preserve">'+esc(t)+'</w:t>').join('');
}
const rel=(id,type,target,external=false)=>'<Relationship Id="'+id+'" Type="'+R+'/'+type+'" Target="'+esc(target)+'"'+(external?' TargetMode="External"':'')+'/>';
function crc32(data){
 let n=0xffffffff;for(const byte of data){n^=byte;for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;
}
function zip(parts){
 const encoder=new TextEncoder(),local=[],central=[];let offset=0,csize=0;
 for(const [path,content] of Object.entries(parts)){
  const name=encoder.encode(path),data=encoder.encode(content),crc=crc32(data);
  const l=new Uint8Array(30+name.length),lv=new DataView(l.buffer);
  const c=new Uint8Array(46+name.length),cv=new DataView(c.buffer);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint16(12,33,true);
  lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);l.set(name,30);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,33,true);
  cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);c.set(name,46);
  local.push(l,data);central.push(c);offset+=l.length+data.length;csize+=c.length;
  if(offset+csize+22>MAX_ZIP)fail('docx_size_limit');
 }
 const end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,central.length,true);v.setUint16(10,central.length,true);v.setUint32(12,csize,true);v.setUint32(16,offset,true);
 const result=new Uint8Array(offset+csize+22);let start=0;for(const a of [...local,...central,end]){result.set(a,start);start+=a.length;}return result;
}
const pstyle=(id,name,style='',outline=null)=>'<w:style w:type="paragraph" w:styleId="'+id+'"'+(id==='Normal'?' w:default="1"':'')+'><w:name w:val="'+name+'"/>'+(id==='Normal'?'':'<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>')+(outline===null?'':'<w:pPr><w:keepNext/><w:outlineLvl w:val="'+outline+'"/></w:pPr>')+(style?'<w:rPr>'+style+'</w:rPr>':'')+'</w:style>';
function styles(){
 return XML+'<w:styles xmlns:w="'+W+'"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="22"/></w:rPr></w:rPrDefault></w:docDefaults>'
 +pstyle('Normal','Normal')+pstyle('Title','Title','<w:b/><w:sz w:val="36"/>')
 +Array.from({length:6},(_,i)=>pstyle('Heading'+(i+1),'heading '+(i+1),'<w:b/><w:sz w:val="'+Math.max(24,32-i*2)+'"/>',i)).join('')
 +pstyle('Quote','Quote','<w:i/>')+'</w:styles>';
}
const borders='<w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(x=>'<w:'+x+' w:val="single" w:sz="4" w:color="C8C8C8"/>').join('')+'</w:tblBorders>';
const listLevel=(ordered,level)=>'<w:lvl w:ilvl="'+level+'"><w:start w:val="1"/><w:numFmt w:val="'+(ordered?'decimal':'bullet')+'"/><w:lvlText w:val="'+(ordered?'%'+(level+1)+'.':'•')+'"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="'+(360+level*360)+'" w:hanging="240"/></w:pPr></w:lvl>';
function abstractNumbering(ordered,id){
 return '<w:abstractNum w:abstractNumId="'+id+'"><w:multiLevelType w:val="multilevel"/>'+Array.from({length:9},(_,i)=>listLevel(ordered,i)).join('')+'</w:abstractNum>';
}
function makeParts(d){
 const links=new Map(),nums=[];
 function run(r){
  const marks=new Set(r.marks||[]),prop=[];
  if(marks.has('code'))prop.push('<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/>');
  if(marks.has('bold'))prop.push('<w:b/>');
  if(marks.has('italic'))prop.push('<w:i/>');
  if(marks.has('strike'))prop.push('<w:strike/>');
  if(r.color)prop.push('<w:color w:val="'+r.color.slice(1)+'"/>');
  if(r.fontSize)prop.push('<w:sz w:val="'+(r.fontSize*2)+'"/>');
  if(marks.has('underline'))prop.push('<w:u w:val="single"/>');
  if(marks.has('superscript')&&marks.has('subscript'))fail('conflicting_vertical_marks');
  if(marks.has('superscript')||marks.has('subscript'))prop.push('<w:vertAlign w:val="'+(marks.has('superscript')?'superscript':'subscript')+'"/>');
  const content='<w:r>'+(prop.length?'<w:rPr>'+prop.join('')+'</w:rPr>':'')+textNodes(r.text)+'</w:r>';
  if(!r.href)return content;
  if(!links.has(r.href))links.set(r.href,'rIdLink'+(links.size+1));
  return '<w:hyperlink r:id="'+links.get(r.href)+'">'+content+'</w:hyperlink>';
 }
 function paragraph(b,n=null,style=null){
  const props=[],s=style||(b.type==='heading'?'Heading'+b.level:b.type==='quote'?'Quote':null);
  if(s)props.push('<w:pStyle w:val="'+s+'"/>');
  if(n)props.push('<w:numPr><w:ilvl w:val="'+n.level+'"/><w:numId w:val="'+n.id+'"/></w:numPr>');
  if(b.align)props.push('<w:jc w:val="'+(b.align==='justify'?'both':b.align)+'"/>');
  return '<w:p>'+(props.length?'<w:pPr>'+props.join('')+'</w:pPr>':'')+(b.runs||[]).map(run).join('')+'</w:p>';
 }
 function blocks(bs,depth=0){
  return bs.map(b=>{
   if(['paragraph','heading','quote'].includes(b.type))return paragraph(b);
   if(b.type==='rule')return '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="808080"/></w:pBdr></w:pPr></w:p>';
   if(b.type==='attachment')fail('unsupported_attachment');
   if(b.type==='list'){
    if(depth>8)fail('unsupported_list_depth');
    const id=nums.length+1;nums.push({id,ordered:b.ordered});
    return b.items.map(i=>{
     const [first,...rest]=i.blocks;const native=first&&['paragraph','heading','quote'].includes(first.type);
     return paragraph(native?first:{runs:[]},{id,level:depth})+blocks(native?rest:i.blocks,depth+1);
    }).join('');
   }
   if(b.type==='table'){
    const width=9000/b.rows[0].length;
    return '<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/>'+borders+'</w:tblPr><w:tblGrid>'+b.rows[0].map(()=>'<w:gridCol w:w="'+Math.floor(width)+'"/>').join('')+'</w:tblGrid>'
      +b.rows.map(row=>'<w:tr>'+row.map(c=>{
       const inner=blocks(c.blocks,depth);
       return '<w:tc><w:tcPr><w:tcW w:w="'+Math.floor(width)+'" w:type="dxa"/></w:tcPr>'+inner+(!inner.endsWith('</w:p>')?'<w:p/>':'')+'</w:tc>';
      }).join('')+'</w:tr>').join('')+'</w:tbl>';
   }
   fail('invalid_block_type');
  }).join('');
 }
 const body=paragraph({runs:[{text:d.title,marks:[]}]},null,'Title')+blocks(d.blocks);
 const doc=XML+'<w:document xmlns:w="'+W+'" xmlns:r="'+R+'"><w:body>'+body+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>';
 const relationships=XML+'<Relationships xmlns="'+PKG+'">'+rel('rIdStyles','styles','styles.xml')+rel('rIdNumbering','numbering','numbering.xml')+[...links].map(([target,id])=>rel(id,'hyperlink',target,true)).join('')+'</Relationships>';
 const numbering=XML+'<w:numbering xmlns:w="'+W+'">'+abstractNumbering(false,0)+abstractNumbering(true,1)+nums.map(n=>'<w:num w:numId="'+n.id+'"><w:abstractNumId w:val="'+(n.ordered?1:0)+'"/></w:num>').join('')+'</w:numbering>';
 return {
  '[Content_Types].xml':XML+'<Types xmlns="'+CT+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>',
  '_rels/.rels':XML+'<Relationships xmlns="'+PKG+'">'+rel('rId1','officeDocument','word/document.xml')+'</Relationships>',
  'word/document.xml':doc,'word/styles.xml':styles(),'word/numbering.xml':numbering,'word/_rels/document.xml.rels':relationships
 };
}
export function exportNotebookDocx(workspace,{ownerId,id}){
 const {document}=JSON.parse(exportDocument(workspace,{ownerId,id}));
 documentText(document); // validates every block, level, mark, link and style before interpolation
 return zip(makeParts(document));
}
