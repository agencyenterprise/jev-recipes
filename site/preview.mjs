import { createServer } from 'node:http';
import { createAnalyticsAdmin } from './analytics/admin.mjs';
import { createSiteAnalytics } from './analytics/collector.mjs';
import { createFindHandler } from './find.mjs';
import { canonicalAddress, matchesTag, publicFileHeaders } from './delivery.mjs';
import { siteOrigin } from './pages.mjs';
import { readFile, stat } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./dist/', import.meta.url));
const { recipes } = JSON.parse(
  await readFile(new URL('./dist/catalog.json', import.meta.url), 'utf8'),
);
const local = process.argv.includes('--local');
const origin = siteOrigin(process.env.SITE_URL);
const analytics = await createSiteAnalytics({ root, recipes, origin, local });
const admin = createAnalyticsAdmin({
  root,
  origin,
  history: analytics.history,
  password: process.env.JEV_ANALYTICS_PASSWORD,
});
const find = createFindHandler({ recipes, log: analytics.log });
const host = local ? '127.0.0.1' : '0.0.0.0';
const port = Number(process.env.PORT ?? 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw new Error('PORT must be an integer from 1 to 65535.');
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.jsonl': 'application/x-ndjson',
  '.md': 'text/markdown',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
  '.woff2': 'font/woff2',
};
const securityHeaders = {
  'content-security-policy': "default-src 'self'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin',
};
const notFoundPage = await readFile(resolve(root, '404.html')).catch(() => null);

const server = createServer(async (request, response) => {
  for (const [name, value] of Object.entries(securityHeaders)) response.setHeader(name, value);
  response.setHeader('cache-control', 'no-store');
  try {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname.startsWith('/admin/')) {
      await admin(request, response, url);
      return;
    }
    if (url.pathname === '/api/events') {
      await analytics.collect(request, response);
      return;
    }
    if (url.pathname === '/api/find') {
      await find(request, response);
      return;
    }
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { allow: 'GET, HEAD' });
      return response.end();
    }
    const redirect = !local && canonicalAddress(origin, request.headers.host, url);
    if (redirect) return redirectTo(response, redirect);
    await serveFile(request, response, url);
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes(error.code) || error instanceof URIError)
      return notFound(response);
    response.writeHead(500, {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'no-store',
    });
    response.end('The page could not be served. Please try again.');
  }
}).listen(port, host, () => console.log(`Catalog preview: http://127.0.0.1:${port}`));

if (analytics.history) {
  process.once('SIGTERM', () => server.close());
  process.once('SIGINT', () => server.close());
  server.once('close', () => analytics.history.close().catch(() => {}));
}

async function serveFile(request, response, url) {
  const path = decodeURIComponent(url.pathname);
  let file = resolve(root, '.' + path);
  if (relative(root, file).split(sep)[0].toLowerCase() === 'admin') return notFound(response);
  if (file !== resolve(root) && !file.startsWith(root.endsWith(sep) ? root : root + sep))
    return notFound(response);
  let info = await stat(file);
  if (info.isDirectory()) {
    if (!url.pathname.endsWith('/')) return redirectTo(response, url.pathname + '/' + url.search);
    file = resolve(file, 'index.html');
    info = await stat(file);
  } else if (url.pathname.endsWith('/index.html')) {
    return redirectTo(response, url.pathname.slice(0, -'index.html'.length) + url.search);
  }
  const headers = publicFileHeaders('/' + relative(root, file).split(sep).join('/'), info, local);
  if (matchesTag(request.headers['if-none-match'], headers.etag)) {
    response.writeHead(304, headers);
    return response.end();
  }
  const content = request.method === 'HEAD' ? undefined : await readFile(file);
  response.writeHead(200, {
    ...headers,
    'content-length': info.size,
    'content-type': contentType(file),
  });
  response.end(content);
}

function contentType(file) {
  const type = types[extname(file)] ?? 'application/octet-stream';
  return type.startsWith('text/') ? type + '; charset=utf-8' : type;
}

function redirectTo(response, location) {
  response.writeHead(308, { location: location.replace(/^\/{2,}/, '/') });
  response.end();
}

function notFound(response) {
  if (notFoundPage) {
    response.writeHead(404, {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
    });
    response.end(notFoundPage);
    return;
  }
  response.writeHead(404, {
    'content-type': 'text/plain; charset=utf-8',
    'cache-control': 'no-store',
  });
  response.end('Not found. Run npm run site:build before previewing.');
}
