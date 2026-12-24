import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { recordId, recordSchema } from './schema.mjs';

const directory = fileURLToPath(new URL('./records/', import.meta.url));

export async function readRecords(folder = directory) {
  const files = await readdir(folder).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const snapshots = files.filter((file) => file.endsWith('.json')).sort();
  return Promise.all(snapshots.map((file) => readRecord(folder, file)));
}

async function readRecord(folder, file) {
  const record = recordSchema.parse(JSON.parse(await readFile(join(folder, file), 'utf8')));
  if (file !== recordId(record) + '.json')
    throw new Error(`Expected ${recordId(record)}.json for the snapshot in ${file}.`);
  return record;
}
