// Shared, private, append-only original archive for both image providers.
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
export const MAX_IMAGE_BYTES = 32 * 1024 * 1024;
const ID = /^[a-z0-9][a-z0-9_-]{0,95}$/;
const PNG = Buffer.from([137,80,78,71,13,10,26,10]);
export function checkPng(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length > MAX_IMAGE_BYTES || bytes.length < 45 ||
      !bytes.subarray(0,8).equals(PNG) || bytes.readUInt32BE(8)!==13 ||
      bytes.toString('ascii',12,16)!=='IHDR' || bytes.readUInt32BE(16)!==1024 ||
      bytes.readUInt32BE(20)!==1024 ||
      !bytes.subarray(-12).equals(Buffer.from('0000000049454e44ae426082','hex')))
    throw new Error('Unexpected PNG header, dimensions or end marker');
  return bytes;
}
export function createOriginalArchive(directory) {
  if(typeof directory!=='string'||!directory.trim())throw new Error('Private archive directory required');
  const root=resolve(directory);
  return {
    async store(output,{taskId,assetId}){
      const [project,id,...extra]=String(assetId).split(':');
      if(!ID.test(project)||!ID.test(id)||!ID.test(taskId)||extra.length||
         !['openai','runway'].includes(output?.provider)||typeof output.model!=='string'||!output.model)
        throw new Error('Invalid archive input');
      const bytes=checkPng(output.bytes);
      await mkdir(root,{recursive:true,mode:0o700});
      const folder=join(root,taskId);
      await mkdir(folder,{mode:0o700});
      await writeFile(join(folder,'original.png'),bytes,{flag:'wx',mode:0o600});
      await writeFile(join(folder,'metadata.json'),JSON.stringify({
        assetId,taskId,provider:output.provider,model:output.model,
        providerRequestId:output.providerRequestId??null,
        sha256:createHash('sha256').update(bytes).digest('hex'),
        bytes:bytes.length,createdAt:new Date().toISOString(),review:'pending'
      },null,2),{flag:'wx',mode:0o600});
      return taskId+'/original.png';
    }
  };
}
