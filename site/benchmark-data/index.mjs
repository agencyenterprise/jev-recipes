import { readdir, readFile } from 'node:fs/promises';
import { compareModels } from './compare.mjs';
import { benchmarkSchema, recordId, recordSchema } from './schema.mjs';

const directory = new URL('./records/', import.meta.url);
const files = (await readdir(directory)).filter((file) => file.endsWith('.json'));
export const records = await Promise.all(files.sort().map(readRecord));
export const benchmarks = comparablePairs(records);

async function readRecord(file) {
  const record = recordSchema.parse(JSON.parse(await readFile(new URL(file, directory), 'utf8')));
  if (file !== recordId(record) + '.json')
    throw new Error(`Expected ${recordId(record)}.json for the snapshot in ${file}.`);
  return record;
}

function comparablePairs(records) {
  const newestFirst = records.toSorted((a, b) => b.version.date.localeCompare(a.version.date));
  const pairs = [];
  for (const after of newestFirst) {
    for (const before of newestFirst) {
      const comparison = compareModels(before, after);
      if (comparison) pairs.push(benchmarkSchema.parse(comparison));
    }
  }
  if (!pairs.length) throw new Error('The benchmark page needs two compatible model records.');
  return pairs;
}
