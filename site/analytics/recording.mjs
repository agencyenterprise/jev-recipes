import { lstat, realpath } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import manifest from '../../package.json' with { type: 'json' };
import { writeAnalytics } from './request-logger.mjs';
import { openHistory } from './storage/history.mjs';

export async function createRecording({ root, env = process.env, log = writeAnalytics }) {
  const directory = env.JEV_ANALYTICS_DIRECTORY || env.RAILWAY_VOLUME_MOUNT_PATH;
  const history = await openSiteHistory(root, directory);
  const version = env.JEV_SITE_VERSION ?? '';
  const siteVersion = /^[a-zA-Z0-9][a-zA-Z0-9._+-]{0,63}$/.test(version)
    ? version
    : manifest.version;
  return { history, log: createRecorder({ history, siteVersion, log }) };
}

function createRecorder({ history, siteVersion, log }) {
  let nextWarning = 0;

  return (event) => {
    const record = { ...event, timestamp: new Date().toISOString(), siteVersion, schemaVersion: 1 };
    if (history) void history.record(record).catch(warnOncePerMinute);
    return log(record);
  };

  function warnOncePerMinute() {
    if (Date.now() < nextWarning) return;
    nextWarning = Date.now() + 60_000;
    console.warn('Analytics could not save an event. Check the volume and available space.');
  }
}

async function openSiteHistory(root, directory) {
  if (!directory) return;
  try {
    if (!isAbsolute(directory)) throw new Error('Expected an absolute storage directory.');
    const filename = await privateDatabasePath(root, directory);
    return await openHistory(filename);
  } catch {
    console.warn(
      'Analytics history unavailable. Check the private volume path and write permissions. Logging continues.',
    );
  }
}

async function privateDatabasePath(root, directory) {
  const [publicRoot, storage] = await Promise.all([realpath(root), realpath(directory)]);
  const path = relative(publicRoot, storage);
  if (path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path))
    throw new Error('Analytics storage must be outside the public site.');
  const filename = join(storage, 'analytics.sqlite');
  for (const suffix of ['', '-shm', '-wal', '-journal']) {
    try {
      if (!(await lstat(filename + suffix)).isFile()) throw new Error('Expected a regular file.');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return filename;
}
