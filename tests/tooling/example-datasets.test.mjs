import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { describeRecipe } from '../../dist/catalog/index.js';
import { fingerprint, loadEvaluationRecipe, validateCases } from '../../dist/evaluation/dataset.js';
import { readGoldenCases } from '../../evals/lib/harness.mjs';

const recipes = [
  'turn-intent',
  'action-scope',
  'commitment-strength',
  'intent-change',
  'appointment-request-kind',
  'confirmation-match',
  'instruction-conflict',
  'instruction-fit',
  'evidence-conflict',
  'step-complete',
  'delegation-fit',
  'tool-fit',
  'instruction-priority',
  'instruction-clarity',
  'constraint-strength',
  'change-meaning',
  'task-overlap',
  'cancellation-check',
  'slot-fit',
  'correction-target',
  'requirement-testability',
  'task-dependency',
  'task-duplicate',
  'topic-shift',
  'reference-resolve',
  'urgency-signal',
  'escalation-wording',
  'action-compare',
  'tool-compare',
  'intake-question-fit',
];

test('example datasets cover each outcome independently in development and held-out cases', async () => {
  for (const id of recipes) {
    const cases = validateCases(await loadEvaluationRecipe(id), await readGoldenCases(id));
    const fields = { 'commitment-strength': 'commitment', 'instruction-clarity': 'clarity' };
    const field = fields[id] ?? 'verdict';
    const outcomes = new Set(describeRecipe(id).resultSchema.properties[field].enum);
    assert.equal(new Set(cases.map((entry) => fingerprint(entry.input))).size, cases.length, id);
    for (const split of ['development', 'held-out']) {
      const sample = cases.filter((entry) => entry.split === split);
      assert.deepEqual(
        new Set(sample.map((entry) => entry.expected[field])),
        outcomes,
        `${id} ${split}`,
      );
      for (const entry of sample) {
        assert.ok(entry.family && entry.rationale && entry.provenance?.source, entry.id);
        assert.notEqual(entry.provenance.method, 'unspecified', entry.id);
      }
    }
    const guide = await readFile(`recipes/${id}/README.md`, 'utf8');
    assert.match(
      guide,
      /<!-- BEGIN GENERATED: accuracy -->[\s\S]+<!-- END GENERATED: accuracy -->/,
      id,
    );
  }
});
