import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { format, resolveConfig } from 'prettier';
import { datasetFingerprints } from '../../dist/evaluation/dataset.js';
import { projectRoot } from './harness.mjs';
import { evaluationModel, requireApprovedModel } from './models.mjs';

const REGRESSION_TOLERANCE = 0.05;

export function baselinePath(id, model = evaluationModel) {
  const folder = model === evaluationModel ? '' : requireApprovedModel(model);
  return join(projectRoot, 'evals/baselines', folder, `${id}.json`);
}

export async function readDevelopmentBaseline(id, cases, { expectedScoringRevision, model } = {}) {
  let baseline = await readReport(baselinePath(id, model));
  if (!baseline && (!model || model === evaluationModel))
    baseline = await readReport(join(projectRoot, 'evals/results', `${id}.json`));
  if (model && baseline?.model !== model)
    throw new Error(
      `Cannot compare ${id}: no matching baseline for ${model}. Run make evals-benchmark-${model}.`,
    );
  const development = cases.filter((entry) => entry.split === 'development');
  const { datasetFingerprint } = datasetFingerprints(development);
  if (
    !baseline ||
    baseline.recipe !== id ||
    baseline.evidence?.split !== 'development' ||
    baseline.evidence.datasetFingerprint !== datasetFingerprint ||
    baseline.cases !== development.length
  )
    throw new Error(
      `Cannot compare ${id}: the baseline uses a different dataset or split, or has no recorded dataset identity. Save a development baseline for these cases before using --check.`,
    );
  if (
    !Number.isFinite(baseline.accuracy) ||
    baseline.accuracy < 0 ||
    baseline.accuracy > 1 ||
    !baseline.model ||
    ['mixed', 'unknown'].includes(baseline.model)
  )
    throw new Error(
      `Cannot compare ${id}: the development baseline needs measured accuracy and one known model.`,
    );
  if (
    expectedScoringRevision !== undefined &&
    (baseline.evidence.scoringRevision ?? 1) !== expectedScoringRevision
  )
    throw new Error(
      `Cannot compare ${id}: the baseline uses a different scoring revision. Create a current development baseline before using --check.`,
    );
  return baseline;
}

export function checkAgainstBaseline(report, previous) {
  const drop = previous.accuracy - report.accuracy;
  if (drop <= REGRESSION_TOLERANCE + Number.EPSILON) return false;
  console.error(
    `  REGRESSION ${report.recipe}: accuracy fell from ${previous.accuracy} to ${report.accuracy} on ${report.model}.`,
  );
  return true;
}

export async function saveDevelopmentBaseline(report) {
  if (report.evidence?.split !== 'development')
    throw new Error('Only development reports can become regression baselines.');
  await mkdir(join(projectRoot, 'evals/baselines'), { recursive: true });
  const config = await resolveConfig(join(projectRoot, 'package.json'));
  await writeFile(
    baselinePath(report.recipe),
    await format(JSON.stringify(report), { ...config, parser: 'json' }),
  );
}

export async function readReport(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}
