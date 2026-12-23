import { describeRecipe, listRecipes } from '../catalog/index.js';
import type { RecipeEvidence, RecipeName } from '../catalog/index.js';

export function summarizeEvidence(name?: RecipeName) {
  if (!name) return catalogCoverage();

  const { evidence, limitations } = describeRecipe(name);
  const freshness = measurementFreshness(evidence);
  const measurement = summarizeMeasurement(evidence?.measurement);
  return {
    recipe: name,
    freshness,
    kind: evidence?.kind ?? 'unknown',
    experimental: evidence?.experimental ?? true,
    measurement: freshness === 'current' ? measurement : null,
    ...(freshness === 'earlier' && { historicalMeasurement: measurement }),
    limitations,
    warnings: evidenceWarnings(name, freshness, evidence?.measurement),
    next: 'Check errors and review volume on independently labeled, held-out cases from your workflow.',
  };
}

function catalogCoverage() {
  const recipes = listRecipes();
  const coverage = { current: 0, earlier: 0, fixture: 0, unknown: 0 };
  const currentBySplit = { development: 0, heldOut: 0, unspecified: 0 };
  const currentByLabelSource: Record<string, number> = {
    synthetic: 0,
    'public-dataset': 0,
    'human-reviewed': 0,
    mixed: 0,
    unspecified: 0,
  };
  for (const { evidence } of recipes) {
    const freshness = measurementFreshness(evidence);
    coverage[freshness]++;
    if (freshness !== 'current' || !evidence) continue;
    const split = evidence.measurement?.split;
    if (split === 'development') currentBySplit.development++;
    else if (split === 'held-out') currentBySplit.heldOut++;
    else currentBySplit.unspecified++;
    currentByLabelSource[evidence.kind] = (currentByLabelSource[evidence.kind] ?? 0) + 1;
  }
  return {
    recipes: recipes.length,
    coverage,
    currentBySplit,
    currentByLabelSource,
    experimental: recipes.filter(({ evidence }) => evidence?.experimental !== false).length,
    limits: [
      'Current means the saved measurement matches the installed recipe and scoring revision.',
      'Fixtures illustrate behavior. Development cases can inform tuning. Neither establishes production readiness.',
    ],
    next: 'Run jev-recipes evidence <recipe> to inspect the model, cases and limitations.',
  };
}

function measurementFreshness(evidence?: RecipeEvidence) {
  if (!evidence || evidence.kind === 'unknown') return 'unknown';
  if (evidence.kind === 'fixture' || evidence.kind === 'earlier') return evidence.kind;
  return evidence.measurement ? 'current' : 'unknown';
}

function summarizeMeasurement(measurement?: RecipeEvidence['measurement']) {
  if (!measurement) return null;
  const { provenance, ...metrics } = measurement;
  const labels: Record<string, number> = {};
  for (const { method, cases } of provenance) labels[method] = (labels[method] ?? 0) + cases;
  const review =
    metrics.ready === null || metrics.failed === null
      ? null
      : metrics.cases - metrics.ready - metrics.failed;
  return { ...metrics, review, labels };
}

function evidenceWarnings(
  name: RecipeName,
  freshness: ReturnType<typeof measurementFreshness>,
  measurement?: RecipeEvidence['measurement'],
) {
  if (freshness === 'fixture')
    return ['Only an illustrative fixture is available. Accuracy is unknown.'];
  if (freshness === 'unknown') return ['No verified live measurement is available.'];
  const warnings = [];
  if (freshness === 'earlier')
    warnings.push(
      'An earlier recipe or scoring revision produced these results. Reevaluate the installed version.',
    );
  if (measurement?.split === 'development')
    warnings.push(
      'Development cases may have influenced tuning. Use a separate set for validation.',
    );
  if (
    !measurement?.provenance.length ||
    measurement.provenance.some(({ method }) => method !== 'human-reviewed')
  )
    warnings.push('Independent human review is unverified for some or all labels.');
  if (name === 'route-many')
    warnings.push(
      'Each case is a batch. Check individual tickets with jev-recipes demo route-many --compare.',
    );
  warnings.push(
    'Ready accuracy excludes reviews and failures. It cannot guarantee performance on your data.',
  );
  return warnings;
}
