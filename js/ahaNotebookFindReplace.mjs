// Literal, bounded search and replacement for the versioned notebook body.
// No DOM, persistence, account access or implicit metadata changes.
import {documentText} from './ahaNotebookCore.mjs';
const MAX_QUERY=256,MAX_REPLACEMENT=1000,MAX_MATCHES=1000,MAX_TEXT=2_000_000;
const fail=code=>{throw Error(code)};
const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function validText(value,max,code,allowEmpty=false){
 if(typeof value!=='string'||(!allowEmpty&&!value.length)||value.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value))fail(code);
}
function walk(blocks,visit,path=[]){
 return blocks.map((block,index)=>{
  const at=[...path,index];
  if(Array.isArray(block.runs))return visit(block,at);
  if(block.type==='list')return {...block,items:block.items.map((item,i)=>({...item,blocks:walk(item.blocks,visit,[...at,'items',i,'blocks'])}))};
  if(block.type==='table')return {...block,rows:block.rows.map((row,r)=>row.map((cell,c)=>({...cell,blocks:walk(cell.blocks,visit,[...at,'rows',r,c,'blocks'])})))};
  return block;
 });
}
function collect(blocks,query,caseSensitive){
 validText(query,MAX_QUERY,'invalid_query');
 if(typeof caseSensitive!=='boolean')fail('invalid_query');
 // The core validates canonical block shape, formatting, link safety and size.
 documentText({blocks});
 const re=new RegExp(escapeRE(query),caseSensitive?'gu':'giu'),matches=[];let totalChars=0;
 walk(blocks,(block,path)=>{
  const text=block.runs.map(run=>run.text).join('');totalChars+=text.length;re.lastIndex=0;let m;
  while((m=re.exec(text))!==null){
   if(matches.length>=MAX_MATCHES)fail('too_many_matches');
   const start=m.index,end=start+m[0].length;
   matches.push({path:[...path],start,end,text:m[0],before:(start>30?'…':'')+text.slice(Math.max(0,start-30),start),after:text.slice(end,Math.min(text.length,end+30))+(end+30<text.length?'…':'')});
  }
  return block;
 });
 return {matches,totalChars};
}
export function findNotebookText(blocks,query,{caseSensitive=false}={}){
 return collect(blocks,query,caseSensitive).matches;
}
function replaceRuns(runs,matches,replacement){
 const indexed=[];let offset=0;
 for(const run of runs){if(run.text.length)indexed.push({start:offset,end:offset+run.text.length,run});offset+=run.text.length;}
 const out=[];
 function indexAt(position){
  let lo=0,hi=indexed.length;
  while(lo<hi){const mid=(lo+hi)>>>1;if(indexed[mid].end<=position)lo=mid+1;else hi=mid;}
  return lo;
 }
 function appendRange(start,end){
  for(let i=indexAt(start);i<indexed.length&&indexed[i].start<end;i++){
   const row=indexed[i],a=Math.max(start,row.start)-row.start,b=Math.min(end,row.end)-row.start;
   if(b>a)out.push({...row.run,text:row.run.text.slice(a,b)});
  }
 }
 let cursor=0;
 for(const match of matches){
  appendRange(cursor,match.start);
  if(replacement){
   const first=indexAt(match.start),last=indexAt(match.end-1),style={...indexed[first].run,text:replacement};
   // A mixed hyperlink boundary must never silently extend a link.
   if(indexed.slice(first,last+1).some(row=>row.run.href!==style.href))delete style.href;
   out.push(style);
  }
  cursor=match.end;
 }
 appendRange(cursor,offset);
 return out.length?out:[{text:'',marks:[]}];
}
export function replaceNotebookText(blocks,query,replacement,{caseSensitive=false,indices=null}={}){
 validText(replacement,MAX_REPLACEMENT,'invalid_replacement',true);
 const {matches,totalChars}=collect(blocks,query,caseSensitive);
 if(indices!==null&&(!Array.isArray(indices)||!indices.length||indices.some(i=>!Number.isInteger(i)||i<0||i>=matches.length)||new Set(indices).size!==indices.length))fail('invalid_match_selection');
 const wanted=indices===null?matches:[...indices].sort((a,b)=>a-b).map(i=>matches[i]);
 const changes=wanted.filter(m=>m.text!==replacement);
 const size=totalChars+changes.reduce((n,m)=>n+replacement.length-(m.end-m.start),0);
 if(size>MAX_TEXT)fail('replacement_size_limit');
 if(!changes.length)return {blocks,count:0};
 const grouped=new Map();
 for(const m of changes){const k=m.path.join('/');if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(m);}
 const result=walk(blocks,(block,path)=>{
  const selected=grouped.get(path.join('/'));
  return selected?{...block,runs:replaceRuns(block.runs,selected,replacement)}:block;
 });
 documentText({blocks:result});
 return {blocks:result,count:changes.length};
}
