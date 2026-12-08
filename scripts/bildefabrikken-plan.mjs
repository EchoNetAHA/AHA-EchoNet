import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const projects = new Set(['fysen', 'historygo', 'paradisavisa', 'paradispartiet', 'aha']);
const models = new Set(['gpt-image-2.5-flare', 'gpt-image-2.5-sunburst']);
const idPattern = /^[a-z0-9][a-z0-9_-]{0,95}$/;
const projectStyle = {
  fysen: 'Photorealistic food, entire dish and plate visible, no white plate, no text.',
  historygo: 'Stylized historical map illustration, readable silhouette, faithful geometry, no invented landmarks.',
  paradisavisa: 'Editorial illustration, matte muted colors, article-specific symbols, avoid generic portraits.',
  paradispartiet: 'Editorial illustration, matte muted colors, clear symbols, no text.',
  aha: 'Follow the supplied visual brief.'
};
function requireValue(ok, message) { if (!ok) throw new Error(message); }
function key(project, id) {
  requireValue(projects.has(project), 'Unknown project');
  requireValue(typeof id === 'string' && idPattern.test(id), 'Invalid stable asset ID');
  return project + ':' + id;
}
export function buildBatchPlan(manifest) {
  requireValue(manifest && typeof manifest === 'object', 'Manifest required');
  const { model, existing, candidates, maxImages, background, quality } = manifest;
  requireValue(models.has(model), 'Unsupported batch model');
  requireValue(Array.isArray(existing) && Array.isArray(candidates), 'Explicit inventory and candidates required');
  requireValue(Number.isSafeInteger(maxImages) && maxImages >= 0 && maxImages <= 1000, 'Invalid image count limit');
  requireValue(['transparent','opaque'].includes(background), 'Explicit background required');
  requireValue(['low','medium','high'].includes(quality), 'Explicit quality required');
  const seen = new Set(existing.map(x => key(x.project, x.id)));
  const rows = [], skipped = [];
  for (const item of candidates) {
    const k = key(item.project, item.id);
    requireValue(typeof item.prompt === 'string' && item.prompt.trim().length > 0 && item.prompt.length <= 8000, 'Invalid visual brief for ' + k);
    if (seen.has(k)) { skipped.push({ key: k, reason: 'existing-or-duplicate' }); continue; }
    if (rows.length >= maxImages) { skipped.push({ key: k, reason: 'count-limit' }); continue; }
    seen.add(k);
    rows.push({
      custom_id: k, method: 'POST', url: '/v1/images/generations',
      body: { model, n: 1, size: '1024x1024', quality, background, output_format: 'png',
        prompt: projectStyle[item.project] + '\n' + item.prompt.trim() }
    });
  }
  return { mode: 'dry-run', requests: rows, skipped, count: rows.length };
}
export function toJsonl(plan) {
  return plan.requests.map(row => JSON.stringify(row)).join('\n') + (plan.count ? '\n' : '');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , input, output] = process.argv;
  if (!input || !output) throw new Error('Usage: node scripts/bildefabrikken-plan.mjs manifest.json batch.jsonl');
  const plan = buildBatchPlan(JSON.parse(await readFile(input, 'utf8')));
  await writeFile(output, toJsonl(plan), { flag: 'wx' });
  console.log(JSON.stringify({ mode: plan.mode, count: plan.count, skipped: plan.skipped }, null, 2));
}
