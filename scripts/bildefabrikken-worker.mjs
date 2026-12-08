// Provider-neutral worker contract. No live adapter is included.
export async function runImageJob(queue, jobId, { adapter, paid = false }) {
  if (!adapter || typeof adapter.generate !== 'function' || typeof adapter.store !== 'function') throw new Error('Adapter required');
  if (paid && adapter.live !== true) throw new Error('Paid execution requires a live adapter');
  if (!paid && adapter.live !== false) throw new Error('Simulation requires a non-live adapter');
  let completed = 0;
  while (true) {
    const task = await queue.claim(jobId, { paid });
    if (!task) return { completed, reason: 'no-claim' };
    try {
      // Only one attempt. Any ambiguity (including storage failure) is held.
      const output = await adapter.generate(task.request, { taskId: task.id });
      const resultRef = await adapter.store(output, { taskId: task.id, assetId: task.request.custom_id });
      await queue.finish(jobId, task.id, 'ready', resultRef);
      completed += 1;
    } catch {
      await queue.finish(jobId, task.id, 'uncertain');
      await queue.stop(jobId);
      return { completed, reason: 'uncertain' };
    }
  }
}
