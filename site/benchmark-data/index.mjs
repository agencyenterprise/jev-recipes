import { compareModels } from './compare.mjs';
import { readRecords } from './records.mjs';
import { benchmarkSchema } from './schema.mjs';

export const records = await readRecords();
export const benchmarks = comparablePairs(records);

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
