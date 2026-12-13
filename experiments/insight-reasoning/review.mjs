// Keep arm key and reviewer sheet in separate local files. No provider calls.
import {readFile,writeFile} from "node:fs/promises";
import {randomBytes} from "node:crypto";
import {blindPack,score} from "./blind.mjs";
const read=async p=>JSON.parse(await readFile(p,"utf8"));
const write=async (p,data)=>writeFile(p,JSON.stringify(data,null,2)+"\n",{flag:"wx",mode:0o600});
const [mode,...args]=process.argv.slice(2);
if((["pack","pack-three","pack-four"].includes(mode))&&args.length===4){
 const [raw,corpus,sheetPath,keyPath]=args;
 if(new Set([raw,corpus,sheetPath,keyPath]).size!==4) throw new Error("distinct paths required");
 const rows=(await readFile(raw,"utf8")).split(/\r?\n/u).filter(x=>x.trim()).map(x=>JSON.parse(x));
 const {sheet,key,errors}=blindPack(rows,await read(corpus),randomBytes(32).toString("hex"),{includePreReview:mode!=="pack",includeLegacy:mode==="pack-four"});
 await write(keyPath,{key,errors});
 await write(sheetPath,sheet);
 console.log("Reviewer sheet and private arm key created; send only the sheet to reviewers.");
}else if(mode==="score"&&args.length===3){
 const [key,ratings,labels]=await Promise.all(args.map(read));
 console.log(JSON.stringify(score(key,ratings,labels),null,2));
}else{
 console.error("Usage: node review.mjs pack-four results.jsonl corpus.json reviewer.json private-key.json OR node review.mjs score private-key.json ratings.json rubric.json");
 process.exitCode=2;
}
