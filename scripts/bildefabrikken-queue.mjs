// Single-worker, local durable queue prototype. No provider calls.
import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { buildBatchPlan } from './bildefabrikken-plan.mjs';

// All money is integer USD microdollars. Quotes are trusted server-side inputs,
// not user-provided provider prices. No live prices are bundled.
function positiveAmount(value, name) {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error('Invalid ' + name);
  return value;
}
function validateBudget(budget, requests) {
  if (budget == null) return null;
  const { limitMicros, quoteId, approvedBy, expiresAt, perImageMicros, currency } = budget;
  positiveAmount(limitMicros, 'budget limit');
  positiveAmount(perImageMicros, 'image upper bound');
  if (currency !== 'USD' || typeof quoteId !== 'string' || !quoteId.trim() ||
      typeof approvedBy !== 'string' || !approvedBy.trim() ||
      !Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) throw new Error('Invalid budget authorization');
  if (requests.length && perImageMicros > limitMicros) throw new Error('Budget below one image');
  return { limitMicros, quoteId, approvedBy, expiresAt, perImageMicros, currency, reservedMicros: 0 };
}
export async function openImageQueue(directory) {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const lockPath = join(directory, 'queue.lock');
  const statePath = join(directory, 'queue.json');
  // Exclusive lock: never automatically steal a lock after a crash.
  const lock = await open(lockPath, 'wx', 0o600);
  let state, closed = false, tail = Promise.resolve();
  async function persist(next) {
    const tmp = join(directory, randomUUID() + '.tmp');
    const handle = await open(tmp, 'wx', 0o600);
    try {
      try { await handle.writeFile(JSON.stringify(next)); await handle.sync(); }
      finally { await handle.close(); }
      await rename(tmp, statePath);
    } catch (error) { await unlink(tmp).catch(() => {}); throw error; }
  }
  try {
    await lock.writeFile(String(process.pid));
    try { state = JSON.parse(await readFile(statePath, 'utf8')); }
    catch (error) { if (error.code !== 'ENOENT') throw error; state = { version: 1, jobs: [] }; }
    if (state.version !== 1 || !Array.isArray(state.jobs)) throw new Error('Invalid queue state');
    // A crash could mean the provider accepted a job: never reissue blindly.
    for (const job of state.jobs) for (const task of job.tasks) {
      if (task.status === 'running') task.status = 'uncertain';
    }
    await persist(state);
  } catch (error) { await lock.close(); await unlink(lockPath); throw error; }

  function transact(fn) {
    if (closed) return Promise.reject(new Error('Queue closed'));
    const operation = tail.then(async () => {
      const next = structuredClone(state);
      const result = fn(next);
      await persist(next);
      state = next;
      return structuredClone(result);
    });
    tail = operation.catch(() => {});
    return operation;
  }
  const find = (s, id) => {
    const job = s.jobs.find(x => x.id === id);
    if (!job) throw new Error('Unknown job');
    return job;
  };
  return {
    enqueue(manifest, { maxDurationMs = 7200000, budget = null } = {}) {
      if (!Number.isSafeInteger(maxDurationMs) || maxDurationMs < 1 || maxDurationMs > 86400000) throw new Error('Invalid duration');
      const plan = buildBatchPlan(manifest);
      const authorization = validateBudget(budget, plan.requests);
      return transact(s => {
        const reserved = new Set(s.jobs.flatMap(j => j.tasks.filter(t => t.status !== 'cancelled').map(t => t.request.custom_id)));
        const tasks = plan.requests.filter(r => !reserved.has(r.custom_id)).map(request => ({ id: randomUUID(), request, status: 'queued' }));
        const job = { id: randomUUID(), createdAt: Date.now(), maxDurationMs, startedAt: null, stopped: false, stopReason: null, budget: authorization, tasks, skippedReserved: plan.count - tasks.length };
        s.jobs.push(job);
        return job;
      });
    },
    claim(jobId, { paid = false } = {}) {
      return transact(s => {
        const job = find(s, jobId);
        if (job.stopped || s.jobs.some(j => j.tasks.some(t => t.status === 'running'))) return null;
        // Budgeted work cannot go through the simulation path.
        if (paid !== Boolean(job.budget)) throw new Error('Claim mode does not match job authorization');
        const task = job.tasks.find(t => t.status === 'queued');
        if (!task) return null;
        const now = Date.now();
        if (job.startedAt === null) job.startedAt = now;
        if (now - job.startedAt >= job.maxDurationMs) {
          job.stopped = true;
          job.stopReason = 'time-limit';
          for (const t of job.tasks) if (t.status === 'queued') t.status = 'cancelled';
          return null;
        }
        if (paid) {
          const b = job.budget;
          const reason = now >= b.expiresAt ? 'quote-expired' :
            b.perImageMicros > b.limitMicros - b.reservedMicros ? 'budget-limit' : null;
          if (reason) {
            job.stopped = true;
            job.stopReason = reason;
            for (const t of job.tasks) if (t.status === 'queued') t.status = 'cancelled';
            return null;
          }
          // Persist the full upper bound before returning work to the caller.
          // Never refund on timeout, failure, or uncertain provider status.
          b.reservedMicros += b.perImageMicros;
          task.reservedMicros = b.perImageMicros;
        }
        task.status = 'running';
        task.claimedAt = now;
        return task;
      });
    },
    finish(jobId, taskId, outcome, resultRef = null) {
      if (!['ready','uncertain'].includes(outcome)) throw new Error('Invalid outcome');
      if (outcome === 'ready' && (typeof resultRef !== 'string' || !resultRef.trim())) throw new Error('Stored result reference required');
      return transact(s => {
        const task = find(s, jobId).tasks.find(t => t.id === taskId);
        if (!task || task.status !== 'running') throw new Error('Task not running');
        task.status = outcome;
        task.resultRef = outcome === 'ready' ? resultRef : null;
        return task;
      });
    },
    stop(jobId) {
      return transact(s => {
        const job = find(s, jobId);
        job.stopped = true;
        job.stopReason ??= 'manual-stop';
        for (const t of job.tasks) if (t.status === 'queued') t.status = 'cancelled';
        return job;
      });
    },
    snapshot() { return transact(s => s); },
    async close() {
      if (closed) return;
      closed = true;
      await tail;
      await lock.close();
      await unlink(lockPath);
    }
  };
}
