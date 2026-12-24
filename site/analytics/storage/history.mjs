import { Worker } from 'node:worker_threads';

export async function openHistory(filename) {
  const worker = new Worker(new URL('./worker.mjs', import.meta.url), {
    workerData: filename,
    env: {},
  });
  const pending = new Map();
  let nextId = 0;
  let closed = false;

  worker.on('message', finish);
  worker.on('error', stop);
  worker.on('exit', stop);
  await new Promise((resolve, reject) => pending.set(0, { resolve, reject }));

  return {
    record: (event) => request('record', event),
    report: (range) => request('report', range),
    page: (range, afterId, limit) => request('page', range, afterId, limit),
    close: () => request('close'),
  };

  function request(operation, ...args) {
    if (closed || (pending.size >= 2000 && operation !== 'close'))
      return Promise.reject(new Error('Analytics queue unavailable'));
    const id = ++nextId;
    if (operation === 'close') closed = true;
    return new Promise((resolve, reject) => {
      worker.postMessage({ id, operation, args });
      pending.set(id, { resolve, reject });
    });
  }

  function finish({ id, failed, result }) {
    const task = pending.get(id);
    if (!task) return;
    pending.delete(id);
    if (failed) task.reject(new Error('Analytics storage request failed'));
    else task.resolve(result);
  }

  function stop() {
    closed = true;
    for (const task of pending.values()) task.reject(new Error('Analytics worker stopped'));
    pending.clear();
  }
}
