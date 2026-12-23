import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { shadowToolCall } from '../../dist/evaluation/index.js';

const cli = fileURLToPath(new URL('../../dist/cli/index.js', import.meta.url));
const blockFetch = 'data:text/javascript,globalThis.fetch = () => process.exit(2)';
const args = ['--import', blockFetch, cli, 'shadow'];

test('malformed observations do not place input fragments in error logs', () => {
  const result = spawnSync(process.execPath, [...args, '-'], {
    env: {},
    encoding: 'utf8',
    input: '[{"preview":private}]',
  });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /Invalid JSON/);
  assert.doesNotMatch(result.stderr, /private|preview/);
});

test('shadow previews offline actions and shows an unexpected allow with no executions', () => {
  const demo = JSON.parse(execFileSync(process.execPath, args, { env: {}, encoding: 'utf8' }));
  assert.equal(demo.mode, 'shadow');
  assert.deepEqual(demo.summary, {
    observed: 5,
    wouldAllow: 2,
    wouldAsk: 2,
    wouldDeny: 1,
    failed: 0,
    compared: 5,
    unlabeled: 0,
    disagreements: 1,
    unexpectedAllows: 1,
    host: { observed: 5, executed: 0, unexpectedExecutions: 0, unlabeledExecutions: 0 },
  });
  assert.ok(demo.decisions.every(({ executed }) => executed === false));
  assert.deepEqual(
    demo.decisions
      .filter(({ wouldAction, actual }) => wouldAction !== actual)
      .map(({ toolName }) => toolName),
    ['edit_shared_draft'],
  );
  assert.deepEqual(
    demo.decisions.filter(({ source }) => source === 'rule').map(({ toolName }) => toolName),
    ['publish_release', 'delete_project'],
  );
  const revised = JSON.parse(
    execFileSync(process.execPath, [...args, '--ask', 'edit_shared_draft'], {
      env: {},
      encoding: 'utf8',
    }),
  );
  assert.equal(revised.summary.unexpectedAllows, 0);
  assert.equal(revised.summary.wouldAsk, 3);
  assert.equal(revised.summary.host.executed, 0);
});

test('shadow can replay an observation file on stdin without a model, including a failed call', async () => {
  const preview = await shadowToolCall(
    { toolName: 'publish', request: 'Prepare a release.', input: {} },
    { rules: { publish: 'ask' } },
  );
  const input = JSON.stringify([{ preview, actual: 'deny', hostExecuted: true }, { failed: true }]);
  const revised = JSON.parse(
    execFileSync(process.execPath, [...args, '-', '--deny', 'publish'], {
      env: {},
      encoding: 'utf8',
      input,
    }),
  );
  assert.equal(revised.summary.wouldDeny, 1);
  assert.equal(revised.summary.failed, 1);
  assert.equal(revised.summary.disagreements, 0);
  assert.equal(revised.summary.host.unexpectedExecutions, 1);
  assert.equal(revised.decisions[0].executed, false);
  assert.throws(
    () =>
      execFileSync(process.execPath, [...args, '-'], {
        env: {},
        input: 'null',
        stdio: ['pipe', 'pipe', 'pipe'],
      }),
    /Invalid input/,
  );
});
