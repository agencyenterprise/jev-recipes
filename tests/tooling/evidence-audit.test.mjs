import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { evaluate, freezePolicy } from '../../dist/evaluation/index.js';
import { auditEvidence } from '../../scripts/lib/evidence-audit.mjs';
import { fixture } from '../../examples/shared/fixtures.mjs';
import { documentAcceptanceChecks } from '../../evals/lib/acceptance.mjs';

test('a failed replay cannot back a checked report or let a duplicate run ID pass', async (t) => {
  const { run, options, archivePath, reportPath } = await createRouteFixture(t);
  const changedDecision = structuredClone(run);
  changedDecision.rows[0].result.route = null;
  await writeFile(archivePath, JSON.stringify(changedDecision));

  const mismatch = await auditEvidence(options);
  assert.match(mismatch.errors[0].message, /changed the outcome for case invoice/);
  assert.deepEqual(mismatch.reports, [], 'A failed replay cannot back a checked report');
  assert.equal(mismatch.errors[1].path, reportPath);
  assert.match(mismatch.errors[1].message, /no validated source archive/);

  const duplicateDirectory = join(options.archivesDirectory, 'second');
  await mkdir(duplicateDirectory);
  await writeFile(join(duplicateDirectory, 'run.json'), JSON.stringify(run));
  const duplicate = await auditEvidence(options);
  assert.match(duplicate.errors[1].message, /Duplicate run ID/);
  assert.deepEqual(duplicate.reports, []);
});

test('offline evidence audit distinguishes damaged archives, stale recipes and unverifiable legacy summaries', async (t) => {
  const { run, options, archivePath, reportPath } = await createRouteFixture(t);
  const clean = await auditEvidence(options);
  assert.deepEqual(clean.errors, []);
  assert.equal(clean.summary.replayed, 1);
  const original = await readFile(archivePath, 'utf8');
  const stale = structuredClone(run);
  stale.recipeFingerprint = stale.report.evidence.recipeFingerprint = 'older-implementation';
  await writeFile(archivePath, JSON.stringify(stale));
  await writeFile(reportPath, JSON.stringify(stale.report));
  const older = await auditEvidence(options);
  assert.deepEqual(older.errors, []);
  assert.equal(older.summary.stale, 1);
  assert.equal(older.summary.replayed, 0);
  await writeFile(archivePath, original);
  await writeFile(reportPath, JSON.stringify({ recipe: 'route', cases: 1, accuracy: 1 }));
  const legacy = await auditEvidence(options);
  assert.equal(legacy.summary.historicalReports, 1);
  assert.equal(legacy.reports[0].kind, 'unknown');
  await writeFile(reportPath, JSON.stringify({ ...run.report, correct: 9 }));
  assert.match((await auditEvidence(options)).errors[0].message, /correct disagrees/);
  for (const [field, value] of [
    ['model', 'other'],
    ['reviewRate', 1],
    ['policy', { minConfidence: 0.9 }],
    ['provenance', [{ method: 'human-reviewed', cases: 1, source: 'Edited' }]],
  ]) {
    const changed = structuredClone(run.report);
    const target = field in changed ? changed : changed.evidence;
    target[field] = value;
    await writeFile(reportPath, JSON.stringify(changed));
    const audit = await auditEvidence({ ...options, replayCurrent: false });
    assert.match(audit.errors[0].message, new RegExp(field + ' disagrees'));
  }
  await writeFile(reportPath, JSON.stringify(run.report));
  const damaged = structuredClone(run);
  delete damaged.rows[0].exchanges[0].response;
  await writeFile(archivePath, JSON.stringify(damaged));
  assert.ok(
    (await auditEvidence(options)).errors.some((error) =>
      /exactly one response or error/.test(error.message),
    ),
  );
  await writeFile(archivePath, original);
  await auditEvidence(options);
  assert.equal(
    await readFile(archivePath, 'utf8'),
    original,
    'Audit never rewrites retained archives',
  );
});

test('acceptance requires the frozen development policy and sufficient held-out outcomes', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'jev-acceptance-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const archivesDirectory = join(root, 'archives');
  const reportsDirectory = join(root, 'reports');
  await mkdir(reportsDirectory);
  await mkdir(join(root, 'route'));
  const criteria = {
    minConfidence: 0.8,
    minimumHeldOutReadyCases: 1,
    minimumReadyAccuracy: 0.95,
    maximumProviderFailures: 0,
  };
  const dataset = join(root, 'route', 'dataset.json');
  await writeFile(dataset, JSON.stringify({ acceptance: criteria }));
  const cases = ['development', 'held-out'].map((split) => ({
    id: split,
    split,
    input: { request: `Invoice ${split}`, routes: { billing: 'Invoices' } },
    expected: { suggestedRoute: 'billing' },
    rationale: 'Offline test of archive metadata.',
  }));
  const client = { systemOne: fixture({ route: 'billing' }) };
  const development = await evaluate('route', cases, {
    client,
    policy: { minConfidence: criteria.minConfidence },
    out: join(archivesDirectory, 'development'),
  });
  const heldOut = await evaluate('route', cases, {
    client,
    split: 'held-out',
    policy: freezePolicy(development),
    out: join(archivesDirectory, 'held-out'),
  });
  async function audit(run, claimed = criteria) {
    const report = { ...run.report, acceptance: { ...claimed, met: true } };
    await writeFile(join(reportsDirectory, 'route.json'), JSON.stringify(report));
    return auditEvidence({ archivesDirectory, reportsDirectory });
  }
  const accepted = await audit(heldOut);
  assert.deepEqual(accepted.errors, []);
  assert.equal(accepted.reports[0].experimental, false);
  assert.match((await audit(development)).errors[0].message, /held-out measurement/);
  const changed = { ...criteria, minimumHeldOutReadyCases: 2 };
  assert.match((await audit(heldOut, changed)).errors[0].message, /declared policy/);
  await writeFile(dataset, JSON.stringify({ acceptance: changed }));
  assert.match((await audit(heldOut, changed)).errors[0].message, /recorded outcomes/);

  await writeFile(dataset, JSON.stringify({ acceptance: criteria }));
  development.rows[0].result.route = null;
  await writeFile(join(archivesDirectory, 'development', 'run.json'), JSON.stringify(development));
  const invalidPolicySource = await audit(heldOut);
  assert.match(invalidPolicySource.errors[0].message, /changed the outcome for case development/);
  assert.match(invalidPolicySource.errors[1].message, /development archive/);
  assert.deepEqual(invalidPolicySource.reports, []);
});

test('document acceptance checks use each recipe’s own sample and quality constraints', () => {
  const run = {
    report: { completed: 1, review: 0, failed: 0 },
    rows: [{ ready: true, correct: true }],
  };
  const metrics = {
    baselineImprovementInterval95: [0.01, 0.1],
    acceptedPrecisionInterval95: [0.93, 0.99],
    perLabel: [{ cases: 29 }],
    acceptedDecisions: 200,
    acceptedDocuments: 99,
  };
  const roles = documentAcceptanceChecks({ ...run, recipe: 'text-block-role' }, metrics);
  assert.equal(roles.readyAccuracy, true);
  assert.equal(roles.precisionLowerBound, true);
  assert.equal(roles.everyRoleRepresented, false);
  const joins = documentAcceptanceChecks({ ...run, recipe: 'paragraph-boundary' }, metrics);
  assert.equal(joins.acceptedJoins, true);
  assert.equal(joins.precisionLowerBound, false);
  assert.equal(joins.acceptedDocuments, false);
});

async function createRouteFixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'jev-audit-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const archivesDirectory = join(root, 'archives');
  const reportsDirectory = join(root, 'reports');
  await mkdir(reportsDirectory);
  const run = await evaluate(
    'route',
    [
      {
        id: 'invoice',
        input: { request: 'Invoice', routes: { billing: 'Invoices' } },
        expected: { suggestedRoute: 'billing' },
        rationale: 'Authored regression fixture.',
      },
    ],
    {
      mode: 'fixture',
      out: join(archivesDirectory, 'run'),
      client: { systemOne: fixture({ route: 'billing' }) },
    },
  );
  const archivePath = join(archivesDirectory, 'run', 'run.json');
  const reportPath = join(reportsDirectory, 'route.json');
  await writeFile(reportPath, JSON.stringify(run.report));
  return { run, options: { archivesDirectory, reportsDirectory }, archivePath, reportPath };
}
