// Synthetic recovery-key experiment. Not a runtime module or production protocol.
// No real accounts, votes, secrets, network, storage or console key output.
const assert = require("node:assert/strict");
const { webcrypto } = require("node:crypto");
const { subtle } = webcrypto;
const random = n => webcrypto.getRandomValues(new Uint8Array(n));
const encode = bytes => Buffer.from(bytes).toString("base64url");
const FORMAT = "aha-vault-recovery-synthetic-v1";
const fixture = Buffer.from("synthetic-only: test-a/test-b");
const vaultId = "synthetic-vault-a";
function decode(value, length) {
  if (typeof value !== "string" || value.length !== Math.ceil(length*4/3) ||
      !/^[A-Za-z0-9_-]+$/.test(value)) throw Error("invalid_encoding");
  const bytes = Buffer.from(value,"base64url");
  if (bytes.length !== length || encode(bytes) !== value) throw Error("invalid_encoding");
  return bytes;
}
function context(id, epoch, purpose) {
  if (!/^synthetic-vault-[a-z]$/.test(id) || !Number.isSafeInteger(epoch) || epoch < 1) throw Error("invalid_context");
  return Buffer.from(JSON.stringify([FORMAT,id,epoch,purpose]));
}
function params(iv, id, epoch, purpose) {
  return {name:"AES-GCM",iv,tagLength:128,additionalData:context(id,epoch,purpose)};
}
async function recoveryKey(raw) {
  return subtle.importKey("raw",raw,"AES-GCM",false,["wrapKey","unwrapKey"]);
}
async function createDataKey(raw) {
  // Extractable only inside this synthetic key-wrapping experiment.
  return subtle.importKey("raw",raw,"AES-GCM",true,["encrypt","decrypt"]);
}
async function wrap(key, recovery, id, epoch) {
  const iv = random(12);
  const bytes = await subtle.wrapKey("raw",key,recovery,params(iv,id,epoch,"wrap-data-key"));
  return {format:FORMAT,vault:id,epoch,iv:encode(iv),wrapped:encode(bytes)};
}
async function restore(envelope,recovery,expectedId,expectedEpoch) {
  if (!envelope || typeof envelope !== "object" ||
      Object.keys(envelope).sort().join(",") !== "epoch,format,iv,vault,wrapped" ||
      envelope.format !== FORMAT || envelope.vault !== expectedId || envelope.epoch !== expectedEpoch) {
    throw Error("invalid_envelope");
  }
  const iv = decode(envelope.iv,12);
  const wrapped = decode(envelope.wrapped,48);
  return subtle.unwrapKey("raw",wrapped,recovery,params(iv,expectedId,expectedEpoch,"wrap-data-key"),"AES-GCM",false,["encrypt","decrypt"]);
}
function flip(s) {
  const b=Buffer.from(s,"base64url");b[0]^=1;return encode(b);
}
(async()=>{
  let passed=0;
  async function check(label,fn){await fn();passed++;console.log("PASS "+label);}
  const rawData=random(32), rawOld=random(32), rawNew=random(32), rawWrong=random(32);
  try{
    const data=await createDataKey(rawData), old=await recoveryKey(rawOld),
      replacement=await recoveryKey(rawNew), wrong=await recoveryKey(rawWrong);
    const backup=await wrap(data,old,vaultId,1);
    const iv=random(12);
    // Content context deliberately independent of recovery wrapping epoch.
    const payload=await subtle.encrypt(params(iv,vaultId,1,"synthetic-content"),data,fixture);
    async function verify(key){
      assert.deepEqual(Buffer.from(await subtle.decrypt(params(iv,vaultId,1,"synthetic-content"),key,payload)),fixture);
    }
    await check("separate random recovery and content keys",()=>assert.notDeepEqual(rawData,rawOld));
    await check("backup contains neither raw key nor synthetic plaintext",()=>{
      const json=JSON.stringify(backup);
      for(const value of [encode(rawData),encode(rawOld),fixture.toString()])assert(!json.includes(value));
    });
    await check("recover across independent key imports",async()=>{
      const restored=await restore(JSON.parse(JSON.stringify(backup)),await recoveryKey(rawOld),vaultId,1);
      await verify(restored);
    });
    await check("restored content key is not exportable",async()=>{
      const restored=await restore(backup,old,vaultId,1);
      assert.equal(restored.extractable,false);
      await assert.rejects(subtle.exportKey("raw",restored));
    });
    await check("wrong recovery key rejected",async()=>assert.rejects(restore(backup,wrong,vaultId,1)));
    await check("wrapped data manipulation rejected",async()=>assert.rejects(restore({...backup,wrapped:flip(backup.wrapped)},old,vaultId,1)));
    await check("IV manipulation rejected",async()=>assert.rejects(restore({...backup,iv:flip(backup.iv)},old,vaultId,1)));
    await check("cross-vault substitution rejected",async()=>{
      await assert.rejects(restore(backup,old,"synthetic-vault-b",1));
      await assert.rejects(restore({...backup,vault:"synthetic-vault-b"},old,"synthetic-vault-b",1));
    });
    await check("wrong recovery epoch and metadata rejected",async()=>{
      await assert.rejects(restore(backup,old,vaultId,2));
      await assert.rejects(restore({...backup,epoch:2},old,vaultId,2));
    });
    await check("strict encoding and envelope",async()=>{
      for(const bad of [{...backup,extra:"x"},{...backup,iv:"A".repeat(10000)},{...backup,wrapped:backup.wrapped+"="},{...backup,format:"other"}]){
        await assert.rejects(restore(bad,old,vaultId,1));
      }
    });
    const rotated=await wrap(data,replacement,vaultId,2);
    await check("replacement recovery key opens existing content",async()=>verify(await restore(rotated,replacement,vaultId,2)));
    await check("old key cannot open replacement envelope",async()=>assert.rejects(restore(rotated,old,vaultId,2)));
    await check("old backup remains recoverable with old key: no retroactive revocation",async()=>verify(await restore(backup,old,vaultId,1)));
    await check("external expected epoch rejects stale envelope",async()=>assert.rejects(restore(backup,old,vaultId,2)));
    assert.equal(passed,14);
    console.log("Synthetic recovery checks: "+passed+"/14");
  }finally{for(const b of [rawData,rawOld,rawNew,rawWrong])b.fill(0);}
})().catch(error=>{console.error(error);process.exitCode=1;});
