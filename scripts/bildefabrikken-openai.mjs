// Server-only OpenAI image adapter. Activation must be performed by a trusted
// server after authenticating the operator and binding a verified cost quote.
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
const ENDPOINT = 'https://api.openai.com/v1/images/generations';
const MODELS = new Set(['gpt-image-2.5-flare','gpt-image-2.5-sunburst']);
const PNG = Buffer.from([137,80,78,71,13,10,26,10]);
const MAX_BYTES = 32 * 1024 * 1024;
const ID = /^[a-z0-9][a-z0-9_-]{0,95}$/;
function validateRequest(request) {
  const b = request?.body;
  if (request?.method !== 'POST' || request?.url !== '/v1/images/generations' ||
      !b || !MODELS.has(b.model) || b.n !== 1 || b.size !== '1024x1024' ||
      b.output_format !== 'png' || !['opaque','transparent'].includes(b.background) ||
      !['low','medium','high'].includes(b.quality) ||
      typeof b.prompt !== 'string' || !b.prompt.trim() || b.prompt.length > 9000)
    throw new Error('Unsupported image request');
  const [project,id,...extra] = String(request.custom_id).split(':');
  if (!ID.test(project) || !ID.test(id) || extra.length) throw new Error('Invalid asset ID');
  // Rebuild the body; never forward arbitrary caller-supplied fields.
  const { model, n, size, quality, background, output_format, prompt } = b;
  return { model,n,size,quality,background,output_format,prompt };
}
function pngBytes(encoded) {
  if (typeof encoded !== 'string' || encoded.length > Math.ceil(MAX_BYTES/3)*4 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) throw new Error('Invalid image payload');
  const bytes = Buffer.from(encoded,'base64');
  if (bytes.toString('base64') !== encoded || bytes.length > MAX_BYTES || bytes.length < 45 ||
      !bytes.subarray(0,8).equals(PNG) || bytes.readUInt32BE(8)!==13 ||
      bytes.toString('ascii',12,16)!=='IHDR' || bytes.readUInt32BE(16)!==1024 ||
      bytes.readUInt32BE(20)!==1024 ||
      !bytes.subarray(-12).equals(Buffer.from('0000000049454e44ae426082','hex')))
    throw new Error('Unexpected PNG header, dimensions or end marker');
  // Header/end checks only; full pixel decoding and visual review are separate.
  return bytes;
}
async function boundedJson(response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error('Missing response body');
  const max = Math.ceil(MAX_BYTES/3)*4 + 65536;
  let count = 0; const chunks = [];
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      count += value.byteLength;
      if (count > max) { await reader.cancel(); throw new Error('Image response exceeds limit'); }
      chunks.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } finally { reader.releaseLock(); }
}
export function createOpenAIImageAdapter({ enabled = false, apiKey, archiveDir, fetchImpl = globalThis.fetch, timeoutMs = 180000, authorizeRequest } = {}) {
  if (enabled !== true || typeof apiKey !== 'string' || !apiKey.trim() ||
      typeof archiveDir !== 'string' || !archiveDir.trim() ||
      typeof authorizeRequest !== 'function' || typeof fetchImpl !== 'function' ||
      !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 600000)
    throw new Error('Live adapter not authorized or configured');
  const root = resolve(archiveDir);
  return {
    live: true,
    async generate(request, {taskId}) {
      const body = validateRequest(request);
      if (!ID.test(taskId) || await authorizeRequest({taskId, assetId:request.custom_id, body:structuredClone(body)}) !== true)
        throw new Error('Image request not authorized');
      const response = await fetchImpl(ENDPOINT, {
        method:'POST', redirect:'error', signal:AbortSignal.timeout(timeoutMs),
        headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json','X-Client-Request-Id':taskId},
        body:JSON.stringify(body)
      });
      // Never retry, including 429/5xx. Never log headers or response text.
      if (!response.ok) { await response.body?.cancel(); throw new Error('Image provider HTTP '+response.status); }
      const data = await boundedJson(response);
      if (!Array.isArray(data.data) || data.data.length!==1) throw new Error('Unexpected image count');
      const bytes = pngBytes(data.data[0]?.b64_json);
      return { bytes, providerRequestId:response.headers.get('x-request-id'), model:body.model };
    },
    async store(output,{taskId,assetId}) {
      const [project,id,...extra] = String(assetId).split(':');
      if (!ID.test(project) || !ID.test(id) || !ID.test(taskId) || extra.length || !Buffer.isBuffer(output?.bytes))
        throw new Error('Invalid archive input');
      const bytes=pngBytes(output.bytes.toString('base64'));
      await mkdir(root,{recursive:true,mode:0o700});
      const folder=join(root,taskId);
      // Exclusive directory and files; a partial archive is retained for review.
      await mkdir(folder,{mode:0o700});
      await writeFile(join(folder,'original.png'),bytes,{flag:'wx',mode:0o600});
      await writeFile(join(folder,'metadata.json'),JSON.stringify({assetId,taskId,model:output.model,providerRequestId:output.providerRequestId,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,createdAt:new Date().toISOString(),review:'pending'},null,2),{flag:'wx',mode:0o600});
      return taskId+'/original.png';
    }
  };
}
