const assert=require("node:assert/strict"),fs=require("node:fs"),crypto=require("node:crypto");
const root="knowledge/dikotomiatlas/";
const manifests=[
 ["original/AHA_IMPORT_MANIFEST.json",54],
 ["updates/2026-12-10/UPDATE_MANIFEST.json",20],
 ["updates/2026-12-12/UPDATE_MANIFEST.json",24],
 ["updates/2026-12-12-v5/UPDATE_MANIFEST.json",9],
 ["updates/2026-12-12-v6/UPDATE_MANIFEST.json",4],
 ["updates/2026-12-12-v7/UPDATE_MANIFEST.json",2]
];
const sourcePaths=new Set(),archivePaths=new Set();
let count=0,atlasCount=0;
for(const [manifest,expected] of manifests){
 const prefix=root+manifest.slice(0,manifest.lastIndexOf("/")+1);
 const data=JSON.parse(fs.readFileSync(root+manifest,"utf8"));
 assert.equal(data.files.length,expected,manifest);
 for(const entry of data.files){
  const path=manifest.startsWith("original/")?prefix+entry.path:entry.path;
  assert.ok(!archivePaths.has(path),"duplicate archive path "+path);
  archivePaths.add(path);
  assert.match(entry.sha,/^[a-f0-9]{40}$/,path);
  const bytes=fs.readFileSync(path);
  if(entry.bytes!==undefined)assert.equal(bytes.length,entry.bytes,path);
  assert.equal(crypto.createHash("sha1").update(Buffer.from("blob "+bytes.length+"\0")).update(bytes).digest("hex"),entry.sha,path);
  count++;
  if(path.startsWith(prefix)){sourcePaths.add(path.slice(prefix.length));atlasCount++}
  else assert.equal(path,"knowledge/klisjebibliotek/timeline.paradisavisa.v1000.json");
 }
}
assert.equal(count,113);
assert.equal(atlasCount,112);
assert.equal(sourcePaths.size,107);
assert.ok(!sourcePaths.has("index.html"),"History Go app index is not an atlas source");
console.log("Frozen V7 archive: 113 manifest entries, 112 atlas blobs, 107 distinct atlas source paths verified.");
