import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { analyticsEnabled, createEventValidator } from './events.js';
import { createRecording } from './recording.mjs';
import { writeBestEffort } from './request-logger.mjs';

const maxBodyBytes = 1024;

export async function createSiteAnalytics({
  root,
  recipes,
  origin,
  local,
  env = process.env,
  setting = env.JEV_ANALYTICS_ENABLED,
  log,
}) {
  if (!analyticsEnabled(origin, setting, local)) return { collect: discardEvent };
  const recording = await createRecording({ root, env, log });
  try {
    const examples = await readdir(join(root, 'typesafeai-examples'), { withFileTypes: true });
    const index = await readFile(join(root, 'typesafeai-benchmark/index.json'), 'utf8');
    const validate = createEventValidator({
      recipes: recipes.map(({ id }) => id),
      collections: recipes.map(({ collection }) => collection).filter(Boolean),
      examples: examples.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
      comparisons: JSON.parse(index).comparisons.map(({ id }) => id),
    });
    const collect = createEventCollector({ origin, validate, log: recording.log });
    return { collect, ...recording };
  } catch {
    console.warn('Site event collection unavailable. Check the built example and benchmark files.');
    return { collect: discardEvent, ...recording };
  }
}

function discardEvent(request, response) {
  response.writeHead(204, { 'cache-control': 'no-store' });
  response.end();
}

export function createEventCollector({
  origin,
  validate,
  log,
  now = Date.now,
  maxPerSocket = 120,
  maxPerProcess = 1_200,
}) {
  const admit = createMinuteLimit(now, maxPerSocket, maxPerProcess);

  return async (request, response) => {
    function reply(status, headers = {}) {
      response.writeHead(status, { 'cache-control': 'no-store', ...headers });
      response.end();
    }

    if (request.method !== 'POST') return reply(405, { allow: 'POST' });
    if (!origin || request.headers.origin !== origin) return reply(403);
    if (request.url.includes('?')) return reply(400);
    const type = request.headers['content-type']?.split(';')[0].trim().toLowerCase();
    if (type !== 'application/json') return reply(415);
    if (!admit(request.socket)) return reply(429);

    let event;
    try {
      const body = await readBody(request);
      if (body === null) return reply(413, { connection: 'close' });
      event = JSON.parse(body);
      if (typeof event?.event !== 'string' || !validate(event)) return reply(400);
    } catch {
      return reply(400);
    }

    void writeBestEffort(log, { ...event, source: 'browser' });
    reply(204);
  };
}

async function readBody(request) {
  if (Number(request.headers['content-length']) > maxBodyBytes) return null;
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += Buffer.byteLength(chunk);
    if (size > maxBodyBytes) return null;
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8');
}

function createMinuteLimit(now, maxPerSocket, maxPerProcess) {
  let resetAt = now() + 60_000;
  let requests = 0;
  let bySocket = new WeakMap();
  return (socket) => {
    const time = now();
    if (time >= resetAt) {
      resetAt = time + 60_000;
      requests = 0;
      bySocket = new WeakMap();
    }
    const count = bySocket.get(socket) ?? 0;
    if (requests >= maxPerProcess || count >= maxPerSocket) return false;
    bySocket.set(socket, count + 1);
    requests++;
    return true;
  };
}
