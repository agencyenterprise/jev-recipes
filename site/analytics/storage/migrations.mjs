export const eventColumns = Object.freeze([
  'id',
  'timestamp',
  'siteVersion',
  'schemaVersion',
  'source',
  'event',
  'recipe',
  'method',
  'firstSelection',
  'firstCopy',
  'collection',
  'example',
  'comparison',
  'results',
  'status',
  'outcome',
  'durationMs',
  'model',
  'batches',
  'recipesEvaluated',
]);

export function migrateAnalytics(database) {
  database.exec('BEGIN IMMEDIATE');
  try {
    const { user_version: version } = database.prepare('PRAGMA user_version').get();
    if (version < 0 || version > migrations.length)
      throw new Error('Unsupported site analytics database version.');
    for (const migration of migrations.slice(version)) database.exec(migration);
    if (version < migrations.length) database.exec(`PRAGMA user_version = ${migrations.length}`);
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

const migrations = [
  `
    CREATE TABLE events (
      id INTEGER PRIMARY KEY,
      timestamp TEXT NOT NULL,
      siteVersion TEXT NOT NULL,
      schemaVersion INTEGER NOT NULL,
      source TEXT NOT NULL CHECK (source IN ('browser', 'server')),
      event TEXT NOT NULL,
      recipe TEXT,
      method TEXT,
      firstSelection INTEGER CHECK (firstSelection IN (0, 1)),
      firstCopy INTEGER CHECK (firstCopy IN (0, 1)),
      collection TEXT,
      example TEXT,
      comparison TEXT,
      results INTEGER,
      status INTEGER,
      outcome TEXT,
      durationMs INTEGER,
      model TEXT,
      batches INTEGER,
      recipesEvaluated INTEGER
    ) STRICT;
    CREATE INDEX events_by_timestamp ON events (timestamp);
  `,
];
