import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
const BASE="https://echonetaha.github.io/AHA-EchoNet/";
const fixed=["skrivekunstakademiet.html","akademi-sprakverksteder.html","akademi/skrivekunst/aha.html","dikotomiatlas.html","klisjeverksted.html","js/ahaKlisjeverkstedPage.js","js/ahaDikotomiatlas.mjs","js/ahaAcademyWorkshops.mjs"];
export function timelinePath(js){
 const path=js.match(/load\("(knowledge\/klisjebibliotek\/timeline\.paradisavisa\.v\d+\.json)"\)/)?.[1];
 if(!path)throw Error("Missing versioned active timeline");
 return path;
}
export function atlasPath(js){
 const path=js.match(/\.\.\/(knowledge\/dikotomiatlas\/updates\/[0-9]{4}-[0-9]{2}-[0-9]{2}(?:-v[0-9]+(?:-final)?)?\/data\/leksikon\/sprak\/dikotomiatlas\/preview\.json)"/)?.[1];
 if(!path)throw Error("Missing versioned active atlas");
 return path;
}
export function digest(bytes){return createHash("sha256").update(bytes).digest("hex")}
export async function verify({read=readFile,fetcher=fetch,revision="unknown"}={}){
 const js=await read("js/ahaKlisjeverkstedPage.js","utf8");
 const atlas=await read("js/ahaDikotomiatlas.mjs","utf8");
 const paths=[...fixed,timelinePath(js),atlasPath(atlas)];
 const results=[];
 for(const path of paths){
  const local=await read(path);
  const response=await fetcher(new URL(path,BASE),{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error(path+": HTTP "+response.status);
  const remote=Buffer.from(await response.arrayBuffer());
  if(digest(local)!==digest(remote))throw Error(path+": deployed content differs from checked-out revision");
  results.push({path,sha256:digest(remote)});
 }
 return {revision,base:BASE,files:results};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {execFileSync}=await import("node:child_process");
 const revision=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();
 for(let attempt=1;attempt<=5;attempt++){
  try{const result=await verify({revision});console.log(JSON.stringify(result,null,2));break}
  catch(error){console.error("Live attempt "+attempt+": "+error.message);if(attempt===5)process.exitCode=1;else await new Promise(r=>setTimeout(r,15000))}
 }
}
