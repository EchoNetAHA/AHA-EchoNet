/* AHA Notebook document engine V1: pure, versioned content and workspace operations.
 * No DOM, network, localStorage, global account state or HTML persistence.
 * AHA Notes / History Go adapters must authenticate owner before hydration. */
import {historyGoContextProvenance} from './ahaNotebookContext.mjs';
export const DOCUMENT_SCHEMA = 'aha-notebook-document-v1';
export const WORKSPACE_SCHEMA = 'aha-notebook-workspace-v1';
const MARKS = new Set(['bold','italic','underline','strike','superscript','subscript','code']);
const MAX_DEPTH=12, MAX_BLOCKS=5000, MAX_TEXT=2_000_000;
const fail = code => { throw new Error(code); };
const copy = value => JSON.parse(JSON.stringify(value));
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function id(value, code='invalid_id') {
  if(typeof value!=='string'||!value.trim()||value.length>200||/[\u0000-\u001f]/.test(value))fail(code);
  return value;
}
function title(value) {
  if(typeof value!=='string'||!value.trim()||value.length>500)fail('invalid_title');
  return value.trim();
}
function when(value) {
  if(typeof value!=='string'||!Number.isFinite(Date.parse(value)))fail('invalid_timestamp');
  return value;
}
function optionalText(value) {return typeof value==='string'?value:null;}
function assertOwner(state,ownerId) {
  if(!object(state)||state.schema!==WORKSPACE_SCHEMA||state.ownerId!==ownerId)fail('owner_mismatch');
  for(const k of ['notebooks','folders','documents','history'])if(!Array.isArray(state[k]))fail('invalid_workspace');
}
function row(state,key,recordId,code) {
  const r=state[key].find(x=>x.id===recordId);
  if(!r)fail(code);return r;
}
function assertLocation(s,notebookId,folderId) {
  row(s,'notebooks',id(notebookId),'notebook_missing');
  if(folderId!=null&&row(s,'folders',id(folderId),'folder_missing').notebookId!==notebookId)fail('folder_notebook_mismatch');
}
function safeHref(href) {
  if(typeof href!=='string'||href.length>3000||/[\u0000-\u001f\u007f]/.test(href))fail('invalid_link');
  let u;
  try{u=new URL(href);}catch{fail('invalid_link');}
  if(!['https:','http:','mailto:'].includes(u.protocol)||u.username||u.password)fail('invalid_link');
  return href;
}
function normalizeRuns(runs,budget) {
  if(!Array.isArray(runs))fail('invalid_runs');
  return runs.map(r=>{
    if(!object(r)||typeof r.text!=='string')fail('invalid_run');
    budget.chars+=r.text.length;if(budget.chars>MAX_TEXT)fail('invalid_document_size');
    const marks=r.marks??[];
    if(!Array.isArray(marks)||marks.some(x=>!MARKS.has(x))||new Set(marks).size!==marks.length)fail('invalid_mark');
    const out={text:r.text,marks:[...marks]};
    if(r.href!=null)out.href=safeHref(r.href);
    // Explicit small formatting vocabulary; no CSS or styles from imported HTML.
    if(r.fontSize!=null){if(!Number.isInteger(r.fontSize)||r.fontSize<8||r.fontSize>72)fail('invalid_font_size');out.fontSize=r.fontSize;}
    if(r.color!=null){if(typeof r.color!=='string'||!/^#[0-9a-fA-F]{6}$/.test(r.color))fail('invalid_color');out.color=r.color.toUpperCase();}
    return out;
  });
}
function blocksOf(blocks,budget,depth=0) {
  if(!Array.isArray(blocks)||depth>MAX_DEPTH)fail('invalid_block_depth');
  return blocks.map(b=>{
    if(!object(b)||typeof b.type!=='string'||++budget.blocks>MAX_BLOCKS)fail('invalid_block');
    let out;
    if(['paragraph','heading','quote'].includes(b.type)){
      out={type:b.type};
      if(b.type==='heading'){if(!Number.isInteger(b.level)||b.level<1||b.level>6)fail('invalid_heading');out.level=b.level;}
      out.runs=normalizeRuns(b.runs,budget);
      if(b.align!=null){if(!['left','center','right','justify'].includes(b.align))fail('invalid_alignment');out.align=b.align;}
      return out;
    }
    if(b.type==='list'){
      if(typeof b.ordered!=='boolean'||!Array.isArray(b.items)||!b.items.length)fail('invalid_list');
      return {type:'list',ordered:b.ordered,items:b.items.map(i=>{if(!object(i))fail('invalid_list_item');return {blocks:blocksOf(i.blocks,budget,depth+1)};})};
    }
    if(b.type==='table'){
      if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>100||!Array.isArray(b.rows[0])||!b.rows[0].length||b.rows[0].length>30)fail('invalid_table');
      const width=b.rows[0].length;
      return {type:'table',rows:b.rows.map(r=>{if(!Array.isArray(r)||r.length!==width)fail('invalid_table_width');return r.map(c=>{if(!object(c))fail('invalid_table_cell');return{blocks:blocksOf(c.blocks,budget,depth+1)};});})};
    }
    if(b.type==='rule')return {type:'rule'};
    if(b.type==='attachment'){
      if(!['image','file'].includes(b.kind))fail('invalid_attachment_kind');
      return {type:'attachment',kind:b.kind,assetId:id(b.assetId,'invalid_attachment_id'),alt:optionalText(b.alt)||''};
    }
    fail('invalid_block_type');
  });
}
function normalizeBlocks(blocks){return blocksOf(blocks,{blocks:0,chars:0});}
function textForBlocks(blocks) {
  return blocks.map(b=>{
    if(Array.isArray(b.runs))return b.runs.map(x=>x.text).join('');
    if(b.type==='list')return b.items.map(i=>textForBlocks(i.blocks)).join('\n');
    if(b.type==='table')return b.rows.map(r=>r.map(c=>textForBlocks(c.blocks)).join('\t')).join('\n');
    if(b.type==='attachment')return b.alt||'';
    return '';
  }).join('\n');
}
export function documentText(document) {
  if(!object(document)||!Array.isArray(document.blocks))fail('invalid_document');
  return textForBlocks(normalizeBlocks(document.blocks));
}
export function createWorkspace(ownerId) {
  return {schema:WORKSPACE_SCHEMA,version:1,ownerId:id(ownerId,'invalid_owner'),notebooks:[],folders:[],documents:[],history:[]};
}
export function createNotebook(s,{ownerId,id:recordId,title:name}) {
  assertOwner(s,ownerId);id(recordId);
  if(s.notebooks.some(x=>x.id===recordId))fail('notebook_id_collision');
  return {...s,notebooks:[...s.notebooks,{id:recordId,title:title(name)}]};
}
export function createFolder(s,{ownerId,id:recordId,notebookId,parentId=null,title:name}) {
  assertOwner(s,ownerId);id(recordId);assertLocation(s,notebookId,parentId);
  if(s.folders.some(x=>x.id===recordId))fail('folder_id_collision');
  return {...s,folders:[...s.folders,{id:recordId,notebookId,parentId,title:title(name)}]};
}
export function renameNotebook(s,{ownerId,id:recordId,title:name}) {
  assertOwner(s,ownerId);const book=row(s,'notebooks',recordId,'notebook_missing'),next=title(name);
  if(book.title===next)return s;
  return {...s,notebooks:s.notebooks.map(b=>b.id===book.id?{...b,title:next}:b)};
}
export function renameFolder(s,{ownerId,id:recordId,title:name}) {
  assertOwner(s,ownerId);const folder=row(s,'folders',recordId,'folder_missing'),next=title(name);
  if(folder.title===next)return s;
  return {...s,folders:s.folders.map(f=>f.id===folder.id?{...f,title:next}:f)};
}
// Return only same-notebook destination IDs, including the notebook root.
// Descendants are not legal parents of their own ancestor.
export function listFolderMoveTargets(s,{ownerId,id:recordId}) {
  assertOwner(s,ownerId);const folder=row(s,'folders',recordId,'folder_missing');
  assertLocation(s,folder.notebookId,folder.parentId);
  const rows=new Map(s.folders.map(f=>[f.id,f])),targets=[null];
  for(const candidate of s.folders){
    if(candidate.notebookId!==folder.notebookId)continue;
    const seen=new Set();let next=candidate.id,descendant=false;
    while(next!=null){
      if(next===folder.id){descendant=true;break;}
      if(seen.has(next))fail('folder_cycle');
      seen.add(next);const f=rows.get(next);
      if(!f||f.notebookId!==folder.notebookId)fail('folder_notebook_mismatch');
      next=f.parentId;
    }
    if(!descendant)targets.push(candidate.id);
  }
  return targets;
}
export function moveFolder(s,{ownerId,id:recordId,parentId=null}) {
  assertOwner(s,ownerId);const f=row(s,'folders',recordId,'folder_missing');
  assertLocation(s,f.notebookId,parentId);
  const seen=new Set([f.id]);let next=parentId;
  while(next!=null){if(seen.has(next))fail('folder_cycle');seen.add(next);next=row(s,'folders',next,'folder_missing').parentId;}
  if(f.parentId===parentId)return s;
  return {...s,folders:s.folders.map(x=>x.id===f.id?{...x,parentId}:x)};
}
function provenanceFromLegacy(note,source) {
  const p={source,legacyId:note.id};
  for(const [key,alt] of [['placeId','place_id'],['personId','person_id'],['categoryId','category_id'],['type','type'],['sourceEventId','last_source_event_id']]){
    const v=optionalText(note[key]??note[alt]);if(v!=null)p[key]=v;
  }
  return p;
}
function checkRevision(old,expected){
  if(!Number.isInteger(expected)||expected!==(old?.revision??0))fail('revision_conflict');
}
function changed(s,old,d) {
  return {...s,documents:old?s.documents.map(x=>x.id===d.id?d:x):[...s.documents,d],history:old?[...s.history,copy(old)]:s.history};
}
export function saveDocument(s,{ownerId,expectedRevision,document:input,now}) {
  assertOwner(s,ownerId);when(now);
  if(!object(input))fail('invalid_document');
  const rid=id(input.id);const old=s.documents.find(x=>x.id===rid);
  if(input.ownerId!=null&&input.ownerId!==ownerId)fail('owner_mismatch');
  checkRevision(old,expectedRevision);
  if(old?.deletedAt)fail('document_trashed');
  // Moving is a separate revision-checked operation. No silently changed owner/location.
  const notebookId=old?.notebookId??input.notebookId,folderId=old?old.folderId:input.folderId??null;
  if(old&&(input.notebookId!=null&&input.notebookId!==old.notebookId||input.folderId!==undefined&&input.folderId!==old.folderId))fail('document_move_required');
  assertLocation(s,notebookId,folderId);
  const blocks=normalizeBlocks(input.blocks);
  const provenance=old?copy(old.provenance):{source:'aha_notes'};
  const out={schema:DOCUMENT_SCHEMA,version:1,id:rid,ownerId,notebookId,folderId,title:title(input.title),blocks,
    text:textForBlocks(blocks),provenance,visibility:'private',createdAt:old?.createdAt??when(input.createdAt??now),
    updatedAt:now,revision:(old?.revision??0)+1,deletedAt:null};
  return changed(s,old,out);
}
// Explicit new private note from a public History Go context. Generic save
// never trusts a caller-supplied provenance, and this cannot import/overwrite
// any prior note. Context identifies a documentary subject, not an auth grant.
export function createHistoryGoContextDocument(s,{ownerId,id:recordId,notebookId,folderId=null,title:name,context,now}) {
  assertOwner(s,ownerId);
  const provenance=historyGoContextProvenance(context);
  const next=saveDocument(s,{ownerId,expectedRevision:0,now,document:{
    id:recordId,notebookId,folderId,title:name,blocks:[{type:'paragraph',runs:[{text:'',marks:[]}]}]
  }});
  return {...next,documents:next.documents.map(d=>d.id===recordId?{...d,provenance}:d)};
}
export function importLegacyNote(s,legacy,{ownerId,source,notebookId,folderId=null}) {
  assertOwner(s,ownerId);assertLocation(s,notebookId,folderId);
  if(!object(legacy)||!['aha_notes','historygo'].includes(source))fail('invalid_legacy_note');
  const rid=id(legacy.id,'invalid_legacy_id');
  if(legacy.profile_id!=null&&legacy.profile_id!==ownerId&&source==='aha_notes')fail('owner_mismatch');
  if(legacy.userId!=null&&legacy.userId!=='local'&&legacy.userId!==ownerId)fail('owner_mismatch');
  const old=s.documents.find(x=>x.id===rid);
  if(old){
    if(old.provenance?.source!==source||old.provenance?.legacyId!==rid)fail('legacy_id_collision');
    // An already imported document is authoritative; re-import must never replace edits.
    return s;
  }
  if(typeof legacy.text!=='string'&&legacy.text!=null)fail('invalid_legacy_text');
  const legacyText=legacy.text??'',createdAt=when(legacy.created_at??legacy.createdAt);
  const updatedAt=when(legacy.updated_at??legacy.updatedAt??createdAt);
  const rawTitle=typeof legacy.title==='string'&&legacy.title.trim()?legacy.title:'Uten tittel';
  const displayTitle=title(rawTitle);
  if(legacyText.length>MAX_TEXT)fail('invalid_document_size');
  const blocks=[{type:'paragraph',runs:[{text:legacyText,marks:[]}]}];
  const provenance=provenanceFromLegacy(legacy,source);
  // Keep original legacy tag vocabulary. The source row itself stays untouched.
  if(source==='aha_notes'&&legacy.tags!=null){
    if(!Array.isArray(legacy.tags)||legacy.tags.some(v=>typeof v!=='string'))fail('invalid_legacy_tags');
    provenance.legacyTags=[...legacy.tags];
  }
  // Retain the literal old title if formatting/whitespace normalization changed it.
  if(rawTitle!==displayTitle)provenance.legacyTitle=rawTitle;
  const deletedAt=legacy.deleted_at?when(legacy.deleted_at):null;
  const d={schema:DOCUMENT_SCHEMA,version:1,id:rid,ownerId,notebookId,folderId,title:displayTitle,blocks,
    text:legacyText,provenance,visibility:'private',createdAt,updatedAt,revision:1,deletedAt};
  return changed(s,null,d);
}
function applyExisting(s,{ownerId,id:recordId,expectedRevision,now},mutation) {
  assertOwner(s,ownerId);when(now);
  const old=row(s,'documents',recordId,'document_missing');
  if(old.ownerId!==ownerId)fail('owner_mismatch');
  checkRevision(old,expectedRevision);
  const d={...copy(old),...mutation(old),updatedAt:now,revision:old.revision+1};
  return changed(s,old,d);
}
export function moveDocument(s,p) {
  return applyExisting(s,p,old=>{
    if(old.deletedAt)fail('document_trashed');
    assertLocation(s,p.notebookId,p.folderId??null);
    return {notebookId:p.notebookId,folderId:p.folderId??null};
  });
}
export function trashDocument(s,p) {return applyExisting(s,p,old=>{if(old.deletedAt)fail('document_trashed');return{deletedAt:p.now};});}
export function restoreDocument(s,p) {return applyExisting(s,p,old=>{if(!old.deletedAt)fail('document_not_trashed');assertLocation(s,old.notebookId,old.folderId);return{deletedAt:null};});}
// Existing immutable document snapshots, never another owner's history.
// Restore content only, as a new revision; location/provenance are separate.
function documentHistory(s,ownerId,recordId){
  assertOwner(s,ownerId);
  const current=row(s,'documents',recordId,'document_missing');
  if(current.ownerId!==ownerId)fail('owner_mismatch');
  if(current.schema!==DOCUMENT_SCHEMA||current.version!==1||current.visibility!=='private'||!Number.isSafeInteger(current.revision)||current.revision<1)fail('invalid_document_history');
  const seen=new Set(),revisions=[];
  for(const prior of s.history){
    if(prior?.id!==recordId)continue;
    if(prior.ownerId!==ownerId)fail('owner_mismatch');
    if(prior.schema!==DOCUMENT_SCHEMA||prior.version!==1||prior.visibility!=='private'||
       !Number.isSafeInteger(prior.revision)||prior.revision<1||prior.revision>=current.revision||seen.has(prior.revision))fail('invalid_document_history');
    when(prior.updatedAt);title(prior.title);
    if(documentText(prior)!==prior.text)fail('invalid_document_history');
    seen.add(prior.revision);revisions.push(prior);
  }
  return {current,revisions:revisions.sort((a,b)=>b.revision-a.revision)};
}
export function listDocumentRevisions(s,{ownerId,id:recordId}){
  const {revisions}=documentHistory(s,ownerId,recordId);
  return revisions.map(x=>({revision:x.revision,updatedAt:x.updatedAt,title:x.title,deletedAt:x.deletedAt}));
}
export function readDocumentRevision(s,{ownerId,id:recordId,revision}){
  const {revisions}=documentHistory(s,ownerId,recordId);
  const snapshot=revisions.find(x=>x.revision===revision);if(!snapshot)fail('revision_missing');
  return copy(snapshot);
}
export function restoreDocumentRevision(s,{ownerId,id:recordId,expectedRevision,revision,now}){
  const {current,revisions}=documentHistory(s,ownerId,recordId);checkRevision(current,expectedRevision);when(now);
  if(current.deletedAt)fail('document_trashed');
  const snapshot=revisions.find(x=>x.revision===revision);if(!snapshot)fail('revision_missing');
  if(current.title===snapshot.title&&JSON.stringify(current.blocks)===JSON.stringify(snapshot.blocks))return s;
  return saveDocument(s,{ownerId,expectedRevision,now,document:{...current,title:snapshot.title,blocks:snapshot.blocks}});
}
export function search(s,{ownerId,query='',notebookId=null,folderId=null,includeTrash=false}) {
  assertOwner(s,ownerId);const q=String(query).normalize('NFC').toLocaleLowerCase();
  return s.documents.filter(d=>d.ownerId===ownerId&&(includeTrash||!d.deletedAt)&&(!notebookId||d.notebookId===notebookId)&&(!folderId||d.folderId===folderId)&&
    [d.title,d.text].some(v=>String(v).normalize('NFC').toLocaleLowerCase().includes(q))).map(copy);
}
export function exportDocument(s,{ownerId,id:recordId}) {
  assertOwner(s,ownerId);const d=row(s,'documents',recordId,'document_missing');
  if(d.ownerId!==ownerId)fail('owner_mismatch');
  return JSON.stringify({schema:DOCUMENT_SCHEMA,document:copy(d)},null,2);
}
