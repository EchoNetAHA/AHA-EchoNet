// Synthetic cryptography experiment only. Not imported by AHA runtime.
// No account, network, storage, real votes or personal information.
const assert = require("node:assert/strict");
const { webcrypto: crypto } = require("node:crypto");
const { subtle } = crypto;
const FORMAT = "aha-private-vault-synthetic-v1";
const AAD = Buffer.from(FORMAT, "utf8");
const FIXTURE = JSON.stringify({ kind: "synthetic", support: ["test-a"], follows: ["test-b"] });
const random = n => crypto.getRandomValues(new Uint8Array(n));
const encode = bytes => Buffer.from(bytes).toString("base64url");
function decode(value, min, max = min) {
  if (typeof value !== "string" || value.length > Math.ceil(max * 4 / 3) ||
      !/^[A-Za-z0-9_-]+$/.test(value)) throw Error("invalid_encoding");
  const bytes = Buffer.from(value, "base64url");
  if (bytes.length < min || bytes.length > max || encode(bytes) !== value) throw Error("invalid_encoding");
  return bytes;
}
function validate(envelope) {
  if (!envelope || typeof envelope !== "object" || Array.isArray(envelope) ||
      Object.keys(envelope).sort().join(",") !== "cipher,data,format,iv,version" ||
      envelope.format !== FORMAT || envelope.version !== 1 || envelope.cipher !== "AES-256-GCM") {
    throw Error("invalid_envelope");
  }
  return { iv: decode(envelope.iv, 12), data: decode(envelope.data, 16, 4096) };
}
const importKey = raw => subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
const params = iv => ({ name: "AES-GCM", iv, additionalData: AAD, tagLength: 128 });
async function seal(key) {
  const iv = random(12);
  const data = await subtle.encrypt(params(iv), key, Buffer.from(FIXTURE));
  return { format: FORMAT, version: 1, cipher: "AES-256-GCM", iv: encode(iv), data: encode(data) };
}
async function open(key, envelope) {
  const { iv, data } = validate(envelope);
  const result = await subtle.decrypt(params(iv), key, data);
  const bytes = Buffer.from(result);
  try {
    // This harness accepts only one synthetic fixture.
    if (bytes.toString("utf8") !== FIXTURE) throw Error("invalid_fixture");
    return bytes.toString("utf8");
  } finally { bytes.fill(0); }
}
function session(decrypt = open) {
  let key = null;
  let generation = 0;
  return {
    async unlock(raw) {
      key = null;
      const ticket = ++generation;
      const imported = await importKey(raw);
      if (ticket !== generation) throw Error("locked");
      key = imported;
    },
    lock() { generation++; key = null; },
    async read(envelope) {
      if (!key) throw Error("locked");
      const ticket = generation;
      const value = await decrypt(key, envelope);
      if (ticket !== generation || !key) throw Error("locked");
      return value;
    }
  };
}
function flip(value) {
  const bytes = Buffer.from(value, "base64url");
  bytes[0] ^= 1;
  return encode(bytes);
}
(async () => {
  let count = 0;
  async function check(name, fn) {
    await fn(); count++; console.log("PASS " + name);
  }
  const raw = random(32);
  const wrongRaw = random(32);
  try {
    const key = await importKey(raw);
    const wrong = await importKey(wrongRaw);
    const envelope = await seal(key);
    await check("non-extractable runtime key", async () => {
      assert.equal(key.extractable, false);
      await assert.rejects(subtle.exportKey("raw", key));
    });
    await check("encrypted envelope contains no fixture or key", () => {
      const text = JSON.stringify(envelope);
      assert(!text.includes("test-a") && !text.includes("test-b") && !text.includes(encode(raw)));
      validate(envelope);
    });
    await check("correct key decrypts fixture", async () => assert.equal(await open(key,envelope),FIXTURE));
    await check("separate recovery import", async () => assert.equal(await open(await importKey(raw), JSON.parse(JSON.stringify(envelope))),FIXTURE));
    await check("wrong key rejected", async () => assert.rejects(open(wrong,envelope)));
    await check("modified ciphertext rejected", async () => assert.rejects(open(key,{...envelope,data:flip(envelope.data)})));
    await check("modified IV rejected", async () => assert.rejects(open(key,{...envelope,iv:flip(envelope.iv)})));
    await check("different authenticated context rejected", async () => {
      const {iv,data}=validate(envelope);
      await assert.rejects(subtle.decrypt({...params(iv),additionalData:Buffer.from("different-context")},key,data));
    });
    await check("strict envelope and encoding", async () => {
      for (const bad of [{...envelope,version:2},{...envelope,format:"other"},{...envelope,extra:"plaintext"},{...envelope,iv:"AA"},{...envelope,data:envelope.data+"="},{...envelope,data:"A".repeat(6000)}]) {
        await assert.rejects(open(key,bad));
      }
    });
    await check("fresh IV and ciphertext in repeated fixture encryptions", async () => {
      const samples = await Promise.all(Array.from({length:16},()=>seal(key)));
      assert.equal(new Set(samples.map(x=>x.iv)).size,16);
      assert.equal(new Set(samples.map(x=>x.data)).size,16);
    });
    await check("locked session and explicit recovery", async () => {
      const s=session();
      await assert.rejects(s.read(envelope),/locked/);
      await s.unlock(raw);
      assert.equal(await s.read(envelope),FIXTURE);
      s.lock();
      await assert.rejects(s.read(envelope),/locked/);
      await s.unlock(raw);
      assert.equal(await s.read(envelope),FIXTURE);
    });
    await check("lock invalidates in-flight decryption", async () => {
      let release;
      const gate=new Promise(resolve=>{release=resolve;});
      const s=session(async (k,e)=>{const value=await open(k,e);await gate;return value;});
      await s.unlock(raw);
      const pending=s.read(envelope);
      s.lock(); release();
      await assert.rejects(pending,/locked/);
    });
    await check("lock invalidates pending unlock", async () => {
      const s=session();
      const pending=s.unlock(raw);
      s.lock();
      await assert.rejects(pending,/locked/);
      await assert.rejects(s.read(envelope),/locked/);
    });
    await check("key change invalidates old session", async () => {
      const s=session();
      await s.unlock(raw);
      await s.unlock(wrongRaw);
      await assert.rejects(s.read(envelope));
    });
    console.log("Synthetic private vault checks: "+count+"/14");
    assert.equal(count,14);
  } finally { raw.fill(0); wrongRaw.fill(0); }
})().catch(error=>{console.error(error);process.exitCode=1;});
