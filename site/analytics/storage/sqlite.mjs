import * as sqlite from 'node:sqlite';
import { eventColumns, migrateAnalytics } from './migrations.mjs';
import { prepareReport } from './queries.mjs';

export function openAnalyticsStore(filename) {
  const Database = sqlite.Database ?? sqlite.DatabaseSync;
  const database = new Database(filename);
  try {
    database.exec('PRAGMA busy_timeout = 250');
    migrateAnalytics(database);
    database.exec('PRAGMA journal_mode = WAL');
    return {
      record: prepareRecording(database),
      report: prepareReport(database),
      page: prepareExportPage(database),
      close: () => database.close(),
    };
  } catch (error) {
    database.close();
    throw error;
  }
}

function prepareRecording(database) {
  const fields = eventColumns.filter((name) => name !== 'id');
  const insert = database.prepare(`
    INSERT INTO events (${fields.join(', ')})
    VALUES (${fields.map(() => '?').join(', ')})
  `);
  return (event) => {
    insert.run(...fields.map((name) => storedValue(event[name])));
  };
}

function storedValue(value) {
  return typeof value === 'boolean' ? Number(value) : (value ?? null);
}

function prepareExportPage(database) {
  const select = database.prepare(`
    SELECT ${eventColumns.join(', ')} FROM events NOT INDEXED
    WHERE id > ? AND timestamp >= ? AND timestamp < ?
    ORDER BY id LIMIT ?
  `);
  return ({ start, end }, afterId = 0, limit = 500) => {
    if (!Number.isSafeInteger(afterId) || afterId < 0 || !Number.isSafeInteger(limit) || limit < 1)
      throw new RangeError('Expected a nonnegative event ID and a positive page size.');
    return select.all(afterId, start, end, Math.min(limit, 500)).map(exportEvent);
  };
}

function exportEvent(row) {
  const event = {};
  for (const name of eventColumns) {
    const value = row[name];
    if (value === null && !(name === 'status' && row.source === 'server')) continue;
    event[name] = name === 'firstSelection' || name === 'firstCopy' ? Boolean(value) : value;
  }
  return event;
}
