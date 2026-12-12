import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const root=new URL("../akademi/skrivekunst/kildebevaring/v5/",import.meta.url);
const m=JSON.parse(readFileSync(new URL("MANIFEST.json",root),"utf8"));
assert.equal(m.source,"Paradispartiet/Skrivekunstakademiet");
assert.equal(m.status,"preserved-not-activated");
assert.equal(m.files.length,16);
const counts=new Map(),paths=new Set();
for(const f of m.files){
 assert.match(f.source_ref,/^[a-f0-9]{40}$/);
 assert.match(f.sha,/^[a-f0-9]{40}$/);
 assert.ok(!f.path.startsWith("/")&&!f.path.split("/").includes("..")&&!paths.has(f.path),f.path);
 paths.add(f.path);
 const group=f.path.split("/")[0];
 assert.equal(f.path,group+"/"+f.source_path);
 counts.set(group,(counts.get(group)||0)+1);
 const data=readFileSync(new URL(f.path,root));
 assert.equal(createHash("sha1").update(Buffer.from("blob "+data.length+"\0")).update(data).digest("hex"),f.sha,f.path);
}
assert.deepEqual(Object.fromEntries(counts),{"main-17":2,"pr-1":3,"pr-11":6,"pr-13":1,"pr-14":2,"pr-15":2});
assert.ok(paths.has("main-17/fag/klisjefangeriet/README.md"));
console.log("Verified 16 preserved academy source files from six snapshots");
