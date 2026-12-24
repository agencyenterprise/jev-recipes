import { eventColumns } from './storage/migrations.mjs';

const pageSize = 500;

export async function exportEvents(response, store, range, format) {
  const end = new Date(Math.min(Date.parse(range.end), Date.now())).toISOString();
  const snapshot = { ...range, end };
  const csv = format === 'csv';
  let afterId = 0;

  while (!response.destroyed) {
    const rows = await store.page(snapshot, afterId, pageSize);
    if (response.destroyed) return;
    const first = afterId === 0;
    if (first) response.writeHead(200, downloadHeaders(range, csv));
    const page = csv ? csvPage(rows, first) : jsonPage(rows, first);
    if (rows.length < pageSize) {
      response.end(csv ? page : page + ']');
      return;
    }
    afterId = rows.at(-1).id;
    if (!response.write(page)) await waitForDrain(response);
  }
}

function downloadHeaders(range, csv) {
  const start = new Date(range.start).toISOString().slice(0, 10);
  const through = new Date(Date.parse(range.end) - 1).toISOString().slice(0, 10);
  const filename = `jev-analytics-${start}-to-${through}.${csv ? 'csv' : 'json'}`;
  return {
    'content-type': csv ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8',
    'content-disposition': `attachment; filename="${filename}"`,
  };
}

function jsonPage(rows, first) {
  const prefix = first ? '[' : rows.length ? ',' : '';
  return prefix + rows.map((row) => JSON.stringify(row, eventColumns)).join(',');
}

function csvPage(rows, first) {
  const lines = first ? [eventColumns.join(',')] : [];
  for (const row of rows) lines.push(eventColumns.map((key) => csvCell(row[key])).join(','));
  return lines.length ? lines.join('\r\n') + '\r\n' : '';
}

function csvCell(value) {
  if (value == null) return '';
  if (typeof value !== 'string') return String(value);
  const text = /^\s*[=+@\-\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + text.replaceAll('"', '""') + '"';
}

function waitForDrain(response) {
  if (response.destroyed) return;
  return new Promise((resolve, reject) => {
    function finish(error) {
      response.off('drain', finish);
      response.off('close', finish);
      response.off('error', finish);
      if (error) reject(error);
      else resolve();
    }
    response.once('drain', finish);
    response.once('close', finish);
    response.once('error', finish);
  });
}
