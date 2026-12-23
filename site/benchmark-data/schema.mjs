import { z } from 'zod';
import { isApprovedModel } from '../../evals/lib/models.mjs';

export const historicalId = 'jev-1-13-0-vs-jev-1-14-0';
const historicalVersions = [
  { model: 'jev-1.13.0', date: '2026-10-04', packageVersion: '0.9.12' },
  { model: 'jev-1.14.0', date: '2026-12-23', packageVersion: '0.9.17' },
];

export function isHistoricalVersion(version) {
  return historicalVersions.some(
    (previous) =>
      previous.model === version.model &&
      previous.date === version.date &&
      previous.packageVersion === version.packageVersion,
  );
}

export function recordId({ source, version }) {
  return `${source}-${snapshotName(source, version)}`;
}

export function comparisonId(source, before, after) {
  const pair = [before, after]
    .map((version) => snapshotName(source, version).replaceAll('.', '-'))
    .join('-vs-');
  return source === 'historical' ? pair : 'pinned-' + pair;
}

function snapshotName(source, { model, date }) {
  return source === 'pinned' ? `${model}-${date}` : model;
}

const count = z.int().nonnegative();
const name = z.string().regex(/^[a-z][a-z0-9-]*$/);
const version = z.strictObject({
  model: z.string().regex(/^jev-\d+\.\d+\.\d+$/),
  date: z.iso.date(),
  packageVersion: z.string().regex(/^\d+\.\d+\.\d+$/),
});
const tickets = z.strictObject({ ready: count, review: count, wrongReady: count });
const cutoff = z.number().min(0).max(1);
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const recordedRecipe = z.strictObject({
  id: name,
  recipeFingerprint: digest,
  datasetFingerprint: digest,
  inputFingerprint: digest,
  answerKeyFingerprint: digest,
  policyFingerprint: digest,
  outcomes: z
    .array(z.enum(['correct-ready', 'correct-review', 'wrong-ready', 'wrong-review', 'failed']))
    .nonempty(),
});

export const recordSchema = z
  .strictObject({
    source: z.enum(['pinned', 'historical']),
    scope: z.literal('catalog').optional(),
    version,
    split: z.literal('development'),
    scoringRevision: count,
    excluded: z.array(name),
    recipes: z.array(recordedRecipe).nonempty(),
    tickets: z.array(z.strictObject({ cutoff, counts: tickets })),
  })
  .refine(
    (record) =>
      record.source === 'historical'
        ? isHistoricalVersion(record.version) && record.scoringRevision === 2
        : isApprovedModel(record.version.model),
    'Unapproved model or unrecognized historical record.',
  )
  .refine(
    (record) =>
      record.scope !== 'catalog' ||
      (record.source === 'pinned' &&
        record.excluded.length === 0 &&
        record.recipes.every((recipe) => !recipe.outcomes.includes('failed'))),
    'Catalog benchmarks require a pinned model and complete results.',
  )
  .refine((record) => {
    const names = [...record.recipes.map((recipe) => recipe.id), ...record.excluded];
    return names.length === new Set(names).size;
  }, 'Duplicate recipe in model record.');

const outcome = z.strictObject({
  correct: count,
  ready: count,
  wrongReady: count,
  failed: count,
});
const recipe = z.strictObject({
  id: name,
  cases: count,
  before: outcome,
  after: outcome,
  gains: count,
  losses: count,
  becameReady: count,
  becameReview: count,
});

export const benchmarkSchema = z
  .strictObject({
    id: z.string(),
    before: version,
    after: version,
    split: z.literal('development'),
    scoringRevision: count,
    excluded: z.array(name),
    recipes: z.array(recipe).nonempty(),
    tickets: z.array(z.strictObject({ cutoff, before: tickets, after: tickets })),
  })
  .refine(({ id, before, after }) => {
    if (before.model === after.model && before.date === after.date) return false;
    if (id === comparisonId('historical', before, after))
      return isHistoricalVersion(before) && isHistoricalVersion(after);
    return (
      id === comparisonId('pinned', before, after) &&
      isApprovedModel(before.model) &&
      isApprovedModel(after.model)
    );
  }, 'Expected two distinct compatible historical or approved snapshots.');
