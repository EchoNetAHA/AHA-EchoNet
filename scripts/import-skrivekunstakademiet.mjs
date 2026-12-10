#!/usr/bin/env node
// One-time, pinned, byte-preserving import. Does not run source code or delete source files.
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, renameSync} from "node:fs";
import {tmpdir} from "node:os";
import {resolve, dirname, join, relative, isAbsolute} from "node:path";
const sources=[
 {repo:"Paradispartiet/Skrivekunstakademiet",commit:"2e3e7d7a6206a0bb3a803ab947df9101579dd5e1",target:"akademi/skrivekunst",select:()=>true,minimum:168},
 {repo:"Paradispartiet/History-Go",commit:"da5ba6bd212ef9da96a9621a967ac5416ec24687",target:"knowledge/dikotomiatlas/original",select:p=>p.startsWith("docs/sprakleksikon/dikotomier-")||p.startsWith("data/leksikon/sprak/dikotomiatlas/")||["css/dikotomiatlas.css","dikotomiatlas.html","js/leksikon/dikotomiatlas.mjs","tests/dikotomiatlas-preview.test.mjs"].includes(p),minimum:54}
];
const root=process.cwd(),apply=process.argv.includes("--apply");
function git(cwd,args){const r=spawnSync("git",args,{cwd,maxBuffer:64*1024*1024});if(r.error||r.status!==0)throw Error("git "+args[0]+" failed: "+(r.error?.message||r.stderr.toString()));return r.stdout;}
function hash(b){return createHash("sha1").update(Buffer.from("blob "+b.length+"\0")).update(b).digest("hex");}
function safe(base,p){const dest=resolve(base,p),rel=relative(base,dest);if(!rel||rel===".."||rel.startsWith("../")||isAbsolute(rel))throw Error("Unsafe path: "+p);return dest;}
const temp=mkdtempSync(join(tmpdir(),"aha-academy-import-")),staged=[];
try{
 for(const [i,s] of sources.entries()){
  const repo=join(temp,"repo-"+i),out=join(temp,"copy-"+i);mkdirSync(repo);mkdirSync(out);
  git(repo,["init","--quiet"]);
  git(repo,["fetch","--quiet","--no-tags","--depth=1","https://github.com/"+s.repo+".git",s.commit]);
  if(git(repo,["rev-parse","FETCH_HEAD"]).toString().trim()!==s.commit)throw Error("Unexpected commit "+s.repo);
  const files=[];
  for(const item of git(repo,["ls-tree","-r","-z",s.commit]).toString().split("\0").filter(Boolean)){
   const tab=item.indexOf("\t"),[mode,type,sha]=item.slice(0,tab).split(" "),path=item.slice(tab+1);
   if(!s.select(path))continue;
   if(type!=="blob"||!["100644","100755"].includes(mode))throw Error("Unsupported source mode "+path);
   const bytes=git(repo,["cat-file","blob",sha]);if(hash(bytes)!==sha)throw Error("Source hash mismatch "+path);
   const dest=safe(out,path);mkdirSync(dirname(dest),{recursive:true});writeFileSync(dest,bytes,{mode:mode==="100755"?0o755:0o644});
   if(hash(readFileSync(dest))!==sha)throw Error("Copy hash mismatch "+path);
   files.push({path,sha,bytes:bytes.length,mode});
  }
  if(files.length<s.minimum)throw Error("Unexpectedly incomplete source: "+s.repo+" "+files.length);
  const manifest={schema:"aha_pinned_import_v1",source:s.repo,commit:s.commit,status:"unreviewed-source-snapshot",files};
  const manifestPath=join(out,"AHA_IMPORT_MANIFEST.json");if(existsSync(manifestPath))throw Error("Manifest collides with source");
  writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+"\n");
  staged.push({out,target:safe(root,s.target),manifest});
  console.log(s.repo+": "+files.length+" verified files; "+files.reduce((n,f)=>n+f.bytes,0)+" bytes");
 }
 if(apply){
  // Fail before moving either tree if any target already exists. Never overwrite ongoing work.
  for(const s of staged)if(existsSync(s.target))throw Error("Target already exists: "+s.target);
  const moved=[];
  try{
   for(const s of staged){mkdirSync(dirname(s.target),{recursive:true});renameSync(s.out,s.target);moved.push(s);}
  }catch(e){for(const s of moved.reverse())renameSync(s.target,s.out);throw e;}
  console.log("Imported both source snapshots. Review and adapt UI before publication.");
 }else console.log("Dry run only. Pass --apply to copy both verified snapshots.");
}finally{rmSync(temp,{recursive:true,force:true});}
