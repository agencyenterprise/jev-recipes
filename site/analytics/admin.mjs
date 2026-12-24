import { createHash, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { exportEvents } from './export.mjs';

const dashboard = '/admin/analytics/';
const day = 86_400_000;

export function createAnalyticsAdmin({ root, origin, history, password }) {
  const site = new URL(origin);
  const enabled = history && site.protocol === 'https:' && validPassword(password);
  const expected = enabled && digest('admin:' + password);

  return async (request, response, url) => {
    response.setHeader('cache-control', 'private, no-store');
    response.setHeader('vary', 'Authorization');
    response.setHeader('x-robots-tag', 'noindex, nofollow');
    response.setHeader('referrer-policy', 'no-referrer');
    response.setHeader('cross-origin-resource-policy', 'same-origin');

    function reply(status, body, headers = {}) {
      response.writeHead(status, { 'content-type': 'text/plain; charset=utf-8', ...headers });
      response.end(body);
    }

    if (!enabled || !secureRequest(request, site)) return reply(404, 'Not found');
    if (request.method !== 'GET') return reply(405, 'Use GET', { allow: 'GET' });
    if (url.pathname === '/admin/analytics')
      return reply(302, '', { location: dashboard + url.search });
    if (!url.pathname.startsWith(dashboard)) return reply(404, 'Not found');
    if (!authorized(request.headers.authorization, expected))
      return reply(401, 'Sign in to view site analytics.', {
        'www-authenticate': 'Basic realm="Jev recipes analytics", charset="UTF-8"',
      });

    const resource = url.pathname.slice(dashboard.length);
    try {
      if (!resource || resource === 'index.html') {
        const page = await readFile(join(root, 'admin/analytics/index.html'));
        return reply(200, page, { 'content-type': 'text/html; charset=utf-8' });
      }
      const range = reportRange(url.searchParams);
      if (!range) return reply(400, 'Choose up to 366 days through today in UTC.');
      if (resource === 'report.json') {
        const report = await history.report(range);
        return reply(200, JSON.stringify({ range, ...report }), {
          'content-type': 'application/json; charset=utf-8',
        });
      }
      if (resource === 'events.csv' || resource === 'events.json')
        return await exportEvents(response, history, range, resource.split('.')[1]);
      return reply(404, 'Not found');
    } catch {
      if (response.headersSent) return response.destroy();
      return reply(503, 'Analytics history is unavailable. Check the volume and try again.');
    }
  };
}

function validPassword(password) {
  return typeof password === 'string' && /^[!-~]{32,256}$/.test(password);
}

function secureRequest(request, site) {
  const forwarded = request.headers['x-forwarded-proto'] === 'https';
  if (!request.socket.encrypted && !forwarded) return false;
  const host = forwarded
    ? (request.headers['x-forwarded-host'] ?? request.headers.host)
    : request.headers.host;
  return host?.toLowerCase() === site.host;
}

function authorized(header, expected) {
  const credentials = /^Basic ([a-z0-9+/]+=*)$/i.exec(header ?? '');
  return credentials && timingSafeEqual(digest(Buffer.from(credentials[1], 'base64')), expected);
}

function digest(value) {
  return createHash('sha256').update(value).digest();
}

export function reportRange(params, now = Date.now()) {
  const tomorrow = (Math.floor(now / day) + 1) * day;
  let end = tomorrow;
  let start;
  if (params.has('from') || params.has('to')) {
    start = midnight(params.get('from'));
    end = midnight(params.get('to')) + day;
  } else {
    const days = params.get('days') ?? '30';
    if (!['7', '30', '365'].includes(days)) return;
    start = end - Number(days) * day;
  }
  const duration = end - start;
  if (!Number.isFinite(duration) || duration <= 0 || duration > 366 * day || end > tomorrow) return;
  return {
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
    previousStart: new Date(start - duration).toISOString(),
  };
}

function midnight(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const time = Date.parse(value + 'T00:00:00Z');
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return NaN;
  return time;
}
