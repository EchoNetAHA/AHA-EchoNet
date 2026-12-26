/* DOM adapter for the AHA Notes model. DOM never becomes persisted HTML.
 * HTML paste must be intercepted by the editor and inserted as plain text. */
import { documentText } from './ahaNotebookCore.mjs';
const markTags={bold:'strong',italic:'em',underline:'u',strike:'s',superscript:'sup',subscript:'sub',code:'code'};
const fromTag={STRONG:'bold',B:'bold',EM:'italic',I:'italic',U:'underline',S:'strike',STRIKE:'strike',SUP:'superscript',SUB:'subscript',CODE:'code'};
const blockTags=new Set(['P','DIV','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','UL','OL','TABLE','HR']);
const forbidden=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','FORM','INPUT','BUTTON','VIDEO','AUDIO','IMG','CANVAS','LINK','META']);
const fail=code=>{throw new Error(code);};
function url(value){
 if(typeof value!=='string'||/[\u0000-\u001f\u007f]/.test(value))fail('invalid_link');
 let u;try{u=new URL(value);}catch{fail('invalid_link');}
 if(!['https:','http:','mailto:'].includes(u.protocol)||u.username||u.password)fail('invalid_link');
 return value;
}
function renderRuns(doc,el,runs){
 for(const r of runs){
  let target=el;
  if(r.href){const a=doc.createElement('a');a.setAttribute('href',url(r.href));a.setAttribute('rel','noopener noreferrer');target.append(a);target=a;}
  if(r.fontSize||r.color){const span=doc.createElement('span');if(r.fontSize){span.dataset.noteFontSize=String(r.fontSize);span.style.fontSize=r.fontSize+'pt';}if(r.color){span.dataset.noteColor=r.color;span.style.color=r.color;}target.append(span);target=span;}
  for(const mark of r.marks||[]){const tag=markTags[mark];if(!tag)fail('invalid_mark');const node=doc.createElement(tag);target.append(node);target=node;}
  // Keep whitespace/newlines in text nodes. CSS white-space: pre-wrap.
  target.append(doc.createTextNode(r.text));
 }
}
function renderBlock(doc,b){
 let node;
 if(['paragraph','heading','quote'].includes(b.type)){
  node=doc.createElement(b.type==='heading'?'h'+b.level:b.type==='quote'?'blockquote':'p');
  if(b.align){node.dataset.noteAlign=b.align;node.style.textAlign=b.align;}
  renderRuns(doc,node,b.runs);
  if(!node.childNodes.length)node.append(doc.createElement('br'));
 }else if(b.type==='list'){
  node=doc.createElement(b.ordered?'ol':'ul');
  for(const item of b.items){let li=doc.createElement('li');for(const v of item.blocks)li.append(renderBlock(doc,v));node.append(li);}
 }else if(b.type==='table'){
  node=doc.createElement('table');let tbody=doc.createElement('tbody');
  for(const row of b.rows){let tr=doc.createElement('tr');for(const cell of row){let td=doc.createElement('td');for(const v of cell.blocks)td.append(renderBlock(doc,v));tr.append(td);}tbody.append(tr);}node.append(tbody);
 }else if(b.type==='rule'){node=doc.createElement('hr');}
 else if(b.type==='attachment'){node=doc.createElement('figure');node.dataset.noteAttachment=b.assetId;node.dataset.noteKind=b.kind;node.dataset.noteAlt=b.alt||'';node.contentEditable='false';node.textContent=b.alt||'Vedlegg';}
 else fail('invalid_block_type');
 return node;
}
export function renderDocument(root,document){
 documentText(document); // validate against canonical grammar before touching DOM
 const fragment=root.ownerDocument.createDocumentFragment();
 for(const b of document.blocks)fragment.append(renderBlock(root.ownerDocument,b));
 if(!fragment.childNodes.length){const p=root.ownerDocument.createElement('p');p.append(root.ownerDocument.createElement('br'));fragment.append(p);}
 root.replaceChildren(fragment);
}
function appendRun(runs,text,meta){
 if(!text)return;
 const r={text,marks:[...new Set(meta.marks)]};for(const k of ['href','fontSize','color'])if(meta[k]!=null)r[k]=meta[k];
 const last=runs.at(-1);
 if(last&&JSON.stringify({...last,text:''})===JSON.stringify({...r,text:''}))last.text+=text;else runs.push(r);
}
function walkInline(node,meta,runs){
 if(node.nodeType===3){appendRun(runs,node.nodeValue||'',meta);return;}
 if(node.nodeType!==1)return;
 if(forbidden.has(node.tagName))fail('invalid_edit_node');
 if(blockTags.has(node.tagName))fail('invalid_inline_block');
 if(node.tagName==='BR'){appendRun(runs,'\n',meta);return;}
 const next={...meta,marks:[...meta.marks]};
 if(fromTag[node.tagName])next.marks.push(fromTag[node.tagName]);
 if(node.tagName==='A')next.href=url(node.getAttribute('href'));
 if(node.tagName==='SPAN'){
  if(node.dataset.noteFontSize)next.fontSize=Number(node.dataset.noteFontSize);
  if(node.dataset.noteColor)next.color=node.dataset.noteColor;
  // Browser-generated style from direct editing or local formatting can only
  // map this narrow vocabulary; arbitrary HTML/styles are never stored.
  if(node.style.fontWeight==='bold'||Number(node.style.fontWeight)>=600)next.marks.push('bold');
  if(node.style.fontStyle==='italic')next.marks.push('italic');
  if(node.style.textDecorationLine.includes('underline'))next.marks.push('underline');
  if(node.style.textDecorationLine.includes('line-through'))next.marks.push('strike');
 }
 for(const child of node.childNodes)walkInline(child,next,runs);
}
function inlineRuns(children){
 const runs=[];
 // A browser-created solitary BR denotes an empty block, not content.
 if(children.length===1&&children[0].nodeType===1&&children[0].tagName==='BR')return [];
 for(const n of children)walkInline(n,{marks:[]},runs);
 return runs;
}
function parseBlock(n){
 if(forbidden.has(n.tagName))fail('invalid_edit_node');
 if(/^H[1-6]$/.test(n.tagName)||['P','BLOCKQUOTE','DIV'].includes(n.tagName)){
  if(n.tagName==='DIV'&&Array.from(n.children).some(c=>blockTags.has(c.tagName)))return parseChildren(n);
  const out=n.tagName[0]==='H'?{type:'heading',level:Number(n.tagName[1])}:n.tagName==='BLOCKQUOTE'?{type:'quote'}:{type:'paragraph'};
  out.runs=inlineRuns(Array.from(n.childNodes));
  if(n.dataset.noteAlign)out.align=n.dataset.noteAlign;
  return [out];
 }
 if(n.tagName==='UL'||n.tagName==='OL'){
  const items=Array.from(n.children).map(li=>{if(li.tagName!=='LI')fail('invalid_list_item');return {blocks:parseChildren(li)};});
  return [{type:'list',ordered:n.tagName==='OL',items}];
 }
 if(n.tagName==='TABLE'){
  const direct=Array.from(n.rows||[]);
  let rows=direct.map(r=>Array.from(r.cells).map(c=>({blocks:parseChildren(c)})));
  return [{type:'table',rows}];
 }
 if(n.tagName==='HR')return [{type:'rule'}];
 if(n.tagName==='FIGURE'&&n.dataset.noteAttachment)return [{type:'attachment',kind:n.dataset.noteKind,assetId:n.dataset.noteAttachment,alt:n.dataset.noteAlt||''}];
 fail('invalid_block_type');
}
function parseChildren(parent){
 const result=[];let pending=[];
 const flush=()=>{if(pending.length){const runs=inlineRuns(pending);if(runs.length)result.push({type:'paragraph',runs});pending=[];}};
 for(const child of parent.childNodes){
  if(child.nodeType!==1&&child.nodeType!==3)continue;
  if(child.nodeType===1&&(forbidden.has(child.tagName)||blockTags.has(child.tagName)||child.tagName==='FIGURE')){
   flush();result.push(...parseBlock(child));
  } else pending.push(child);
 }
 flush();return result;
}
export function readDocumentBlocks(root){
 const blocks=parseChildren(root);
 documentText({blocks});return blocks; // canonical contract: strict validation
}
function rangeIn(root,selection,allowCollapsed=false){
 if(!selection?.rangeCount)return null;
 const r=selection.getRangeAt(0);
 if((r.collapsed&&!allowCollapsed)||!root.contains(r.startContainer)||!root.contains(r.endContainer))return null;
 return r;
}
function leafBlock(root,node){
 let el=node.nodeType===1?node:node.parentElement;
 while(el&&el!==root){if(['P','DIV','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','LI','TD','TH'].includes(el.tagName))return el;el=el.parentElement;}
 return null;
}
export function formatSelection(root,mark,selection=root.ownerDocument.getSelection()){
 const r=rangeIn(root,selection),tag=markTags[mark];if(!r||!tag)return false;
 if(leafBlock(root,r.startContainer)!==leafBlock(root,r.endContainer))return false;
 const old=r.cloneContents();
 if(Array.from(old.querySelectorAll?.('*')||[]).some(n=>blockTags.has(n.tagName)))return false;
 const node=root.ownerDocument.createElement(tag);node.append(r.extractContents());r.insertNode(node);
 const next=root.ownerDocument.createRange();next.selectNodeContents(node);selection.removeAllRanges();selection.addRange(next);return true;
}
// Bounded typography support for the existing model, not arbitrary CSS.
export function formatTextStyle(root,property,value,selection=root.ownerDocument.getSelection()){
 const r=rangeIn(root,selection);if(!r)return false;
 const leaf=leafBlock(root,r.startContainer);
 if(!leaf||leaf!==leafBlock(root,r.endContainer)||!['P','DIV','H1','H2','H3','H4','H5','H6','BLOCKQUOTE'].includes(leaf.tagName))return false;
 let key,css,display;
 if(property==='fontSize'){
  if(!Number.isInteger(value)||value<8||value>72)fail('invalid_font_size');
  key='noteFontSize';css='fontSize';display=value+'pt';
 }else if(property==='color'){
  if(typeof value!=='string'||!/^#[0-9a-fA-F]{6}$/.test(value))fail('invalid_color');
  value=value.toUpperCase();key='noteColor';css='color';display=value;
 }else fail('invalid_text_style');
 const check=r.cloneContents();
 if(Array.from(check.querySelectorAll?.('*')||[]).some(n=>blockTags.has(n.tagName)||forbidden.has(n.tagName)||n.tagName==='FIGURE'))return false;
 const fragment=r.extractContents();
 // Only the selected copy loses its old property; other styles and surrounding
 // text stay intact. A new inner span also overrides a containing old span.
 for(const span of fragment.querySelectorAll('span')){delete span.dataset[key];span.style[css]='';}
 const node=root.ownerDocument.createElement('span');node.dataset[key]=String(value);node.style[css]=display;
 node.append(fragment);r.insertNode(node);
 const next=root.ownerDocument.createRange();next.selectNodeContents(node);selection.removeAllRanges();selection.addRange(next);return true;
}
export function setParagraphAlignment(root,align,selection=root.ownerDocument.getSelection()){
 if(!['left','center','right','justify'].includes(align))fail('invalid_alignment');
 const r=rangeIn(root,selection,true);if(!r)return false;
 const el=leafBlock(root,r.startContainer);
 if(!el||el!==leafBlock(root,r.endContainer)||!['P','DIV','H1','H2','H3','H4','H5','H6','BLOCKQUOTE'].includes(el.tagName))return false;
 el.dataset.noteAlign=align;el.style.textAlign=align;return true;
}
export function linkSelection(root,href,selection=root.ownerDocument.getSelection()){
 const r=rangeIn(root,selection);if(!r)return false;
 if(leafBlock(root,r.startContainer)!==leafBlock(root,r.endContainer))return false;
 const a=root.ownerDocument.createElement('a');a.href=url(href);a.rel='noopener noreferrer';a.append(r.extractContents());r.insertNode(a);
 const next=root.ownerDocument.createRange();next.selectNodeContents(a);selection.removeAllRanges();selection.addRange(next);return true;
}
export function setBlockType(root,type,selection=root.ownerDocument.getSelection()){
 const r=rangeIn(root,selection,true);if(!r||!['p','h1','h2','h3','blockquote'].includes(type))return false;
 const old=leafBlock(root,r.startContainer);
 if(!old||old!==leafBlock(root,r.endContainer)||['LI','TD','TH'].includes(old.tagName))return false;
 const el=root.ownerDocument.createElement(type);if(['left','center','right','justify'].includes(old.dataset.noteAlign)){el.dataset.noteAlign=old.dataset.noteAlign;el.style.textAlign=old.dataset.noteAlign;}while(old.firstChild)el.append(old.firstChild);old.replaceWith(el);
 const next=root.ownerDocument.createRange();next.selectNodeContents(el);next.collapse(false);selection.removeAllRanges();selection.addRange(next);return true;
}
export function insertText(root,text,selection=root.ownerDocument.getSelection()){
 const r=rangeIn(root,selection,true);if(!r)return false;
 const n=root.ownerDocument.createTextNode(String(text));r.deleteContents();r.insertNode(n);r.setStartAfter(n);r.collapse(true);selection.removeAllRanges();selection.addRange(r);return true;
}
export function insertBlock(root,block,selection=root.ownerDocument.getSelection()){
 documentText({blocks:[block]});const doc=root.ownerDocument,r=rangeIn(root,selection,true);
 let anchor=r&&leafBlock(root,r.startContainer);
 while(anchor&&anchor.parentElement!==root)anchor=anchor.parentElement;
 const n=renderBlock(doc,block);
 if(anchor&&anchor.parentElement===root)anchor.after(n);else root.append(n);
 const next=doc.createRange();next.selectNodeContents(n);next.collapse(true);selection?.removeAllRanges();selection?.addRange(next);return true;
}
