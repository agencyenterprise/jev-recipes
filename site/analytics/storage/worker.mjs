import { parentPort, workerData } from 'node:worker_threads';
import { openAnalyticsStore } from './sqlite.mjs';

const store = openAnalyticsStore(workerData);
parentPort.postMessage({ id: 0 });

parentPort.on('message', ({ id, operation, args }) => {
  try {
    const result = store[operation](...args);
    parentPort.postMessage({ id, result });
  } catch {
    parentPort.postMessage({ id, failed: true });
  } finally {
    if (operation === 'close') parentPort.close();
  }
});
